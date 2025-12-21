// 3D Scene Processor Worker
// Handles heavy message parsing off the main thread

import { expose } from "comlink";
import type {
  LaserScanMessage,
  PointCloud2Message,
  ParsedLaserScan,
  ParsedPointCloud,
  PointField,
} from "../3d/types";

// ==================== PointField Datatypes ====================

const POINTFIELD_TYPES: Record<number, { size: number; reader: string }> = {
  1: { size: 1, reader: "getInt8" }, // INT8
  2: { size: 1, reader: "getUint8" }, // UINT8
  3: { size: 2, reader: "getInt16" }, // INT16
  4: { size: 2, reader: "getUint16" }, // UINT16
  5: { size: 4, reader: "getInt32" }, // INT32
  6: { size: 4, reader: "getUint32" }, // UINT32
  7: { size: 4, reader: "getFloat32" }, // FLOAT32
  8: { size: 8, reader: "getFloat64" }, // FLOAT64
};

// ==================== Scene3D Processor ====================

class Scene3DProcessor {
  /**
   * Parse a LaserScan message into renderable point data
   */
  parseLaserScan(msg: LaserScanMessage): ParsedLaserScan {
    const numPoints = msg.ranges.length;
    const points = new Float32Array(numPoints * 3);
    const intensities = new Float32Array(numPoints);
    const ranges = new Float32Array(msg.ranges);

    let validIndex = 0;

    for (let i = 0; i < numPoints; i++) {
      const range = msg.ranges[i];

      // Skip invalid readings
      if (range < msg.range_min || range > msg.range_max || !isFinite(range)) {
        continue;
      }

      // Calculate angle for this reading
      const angle = msg.angle_min + i * msg.angle_increment;

      // Convert polar to Cartesian (assuming Z-up, scan in XY plane)
      const x = range * Math.cos(angle);
      const y = range * Math.sin(angle);
      const z = 0;

      points[validIndex * 3] = x;
      points[validIndex * 3 + 1] = y;
      points[validIndex * 3 + 2] = z;

      intensities[validIndex] = msg.intensities?.[i] ?? 0;
      validIndex++;
    }

    // Trim arrays to valid size
    const trimmedPoints = points.slice(0, validIndex * 3);
    const trimmedIntensities = intensities.slice(0, validIndex);

    return {
      frameId: msg.header.frame_id,
      timestamp:
        msg.header.stamp.sec * 1000 + msg.header.stamp.nanosec / 1_000_000,
      points: trimmedPoints,
      intensities: trimmedIntensities,
      ranges,
    };
  }

  /**
   * Parse a PointCloud2 message into renderable data
   */
  parsePointCloud2(
    msg: PointCloud2Message,
    colorField?: string
  ): ParsedPointCloud {
    const pointCount = msg.width * msg.height;
    const positions = new Float32Array(pointCount * 3);
    const colors = new Float32Array(pointCount * 3);
    const intensities = new Float32Array(pointCount);

    // Get data as Uint8Array
    let data: Uint8Array;
    if (msg.data instanceof Uint8Array) {
      data = msg.data;
    } else if (Array.isArray(msg.data)) {
      data = new Uint8Array(msg.data);
    } else if (typeof msg.data === "string") {
      // Base64 encoded
      data = this.base64ToUint8Array(msg.data);
    } else {
      throw new Error("Unsupported data format");
    }

    const dataView = new DataView(
      data.buffer,
      data.byteOffset,
      data.byteLength
    );
    const littleEndian = !msg.is_bigendian;

    // Find field offsets
    const xField = msg.fields.find((f) => f.name === "x");
    const yField = msg.fields.find((f) => f.name === "y");
    const zField = msg.fields.find((f) => f.name === "z");
    const rgbField = msg.fields.find(
      (f) => f.name === "rgb" || f.name === "rgba"
    );
    const intensityField = msg.fields.find((f) => f.name === "intensity");
    const colorFieldData = colorField
      ? msg.fields.find((f) => f.name === colorField)
      : null;

    if (!xField || !yField || !zField) {
      throw new Error("PointCloud2 missing x, y, or z fields");
    }

    let validIndex = 0;
    let minColorValue = Infinity;
    let maxColorValue = -Infinity;

    // First pass: extract positions and color values
    for (let i = 0; i < pointCount; i++) {
      const offset = i * msg.point_step;

      const x = this.readField(dataView, xField, offset, littleEndian);
      const y = this.readField(dataView, yField, offset, littleEndian);
      const z = this.readField(dataView, zField, offset, littleEndian);

      // Skip NaN points
      if (!isFinite(x) || !isFinite(y) || !isFinite(z)) {
        continue;
      }

      positions[validIndex * 3] = x;
      positions[validIndex * 3 + 1] = y;
      positions[validIndex * 3 + 2] = z;

      // Handle RGB color
      if (rgbField) {
        const rgb = this.readField(dataView, rgbField, offset, littleEndian);
        // RGB is packed as 0xRRGGBB or 0xAARRGGBB
        const r = ((rgb >> 16) & 0xff) / 255;
        const g = ((rgb >> 8) & 0xff) / 255;
        const b = (rgb & 0xff) / 255;
        colors[validIndex * 3] = r;
        colors[validIndex * 3 + 1] = g;
        colors[validIndex * 3 + 2] = b;
      } else if (colorFieldData) {
        const value = this.readField(
          dataView,
          colorFieldData,
          offset,
          littleEndian
        );
        intensities[validIndex] = value;
        minColorValue = Math.min(minColorValue, value);
        maxColorValue = Math.max(maxColorValue, value);
      } else if (intensityField) {
        const intensity = this.readField(
          dataView,
          intensityField,
          offset,
          littleEndian
        );
        intensities[validIndex] = intensity;
        minColorValue = Math.min(minColorValue, intensity);
        maxColorValue = Math.max(maxColorValue, intensity);
      }

      validIndex++;
    }

    // Trim arrays
    const trimmedPositions = positions.slice(0, validIndex * 3);
    const trimmedColors = rgbField
      ? colors.slice(0, validIndex * 3)
      : undefined;
    const trimmedIntensities = intensities.slice(0, validIndex);

    return {
      frameId: msg.header.frame_id,
      timestamp:
        msg.header.stamp.sec * 1000 + msg.header.stamp.nanosec / 1_000_000,
      positions: trimmedPositions,
      colors: trimmedColors,
      intensities: trimmedIntensities,
      pointCount: validIndex,
    };
  }

  /**
   * Read a field value from the DataView
   */
  private readField(
    dataView: DataView,
    field: PointField,
    baseOffset: number,
    littleEndian: boolean
  ): number {
    const offset = baseOffset + field.offset;
    const typeInfo = POINTFIELD_TYPES[field.datatype];

    if (!typeInfo) {
      return 0;
    }

    switch (field.datatype) {
      case 1:
        return dataView.getInt8(offset);
      case 2:
        return dataView.getUint8(offset);
      case 3:
        return dataView.getInt16(offset, littleEndian);
      case 4:
        return dataView.getUint16(offset, littleEndian);
      case 5:
        return dataView.getInt32(offset, littleEndian);
      case 6:
        return dataView.getUint32(offset, littleEndian);
      case 7:
        return dataView.getFloat32(offset, littleEndian);
      case 8:
        return dataView.getFloat64(offset, littleEndian);
      default:
        return 0;
    }
  }

  /**
   * Decode base64 to Uint8Array
   */
  private base64ToUint8Array(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
  }

  /**
   * Apply color mapping to intensity values
   */
  applyColorMap(
    intensities: Float32Array,
    minValue: number,
    maxValue: number,
    minColor: string,
    maxColor: string
  ): Float32Array {
    const colors = new Float32Array(intensities.length * 3);
    const range = maxValue - minValue || 1;

    const minRgb = this.hexToRgb(minColor);
    const maxRgb = this.hexToRgb(maxColor);

    for (let i = 0; i < intensities.length; i++) {
      const t = Math.max(0, Math.min(1, (intensities[i] - minValue) / range));

      colors[i * 3] = minRgb.r + t * (maxRgb.r - minRgb.r);
      colors[i * 3 + 1] = minRgb.g + t * (maxRgb.g - minRgb.g);
      colors[i * 3 + 2] = minRgb.b + t * (maxRgb.b - minRgb.b);
    }

    return colors;
  }

  /**
   * Convert hex color to RGB (0-1 range)
   */
  private hexToRgb(hex: string): { r: number; g: number; b: number } {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!result) {
      return { r: 1, g: 1, b: 1 };
    }
    return {
      r: parseInt(result[1], 16) / 255,
      g: parseInt(result[2], 16) / 255,
      b: parseInt(result[3], 16) / 255,
    };
  }
}

const processor = new Scene3DProcessor();
expose(processor);
