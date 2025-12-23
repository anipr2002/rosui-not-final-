"use client";

import { useMemo, useRef, useEffect, useState } from "react";
import * as THREE from "three";
import { useScene3DStore } from "@/lib/panels/PanelStoreContext";
import { useMessageSubscription } from "@/hooks/useMessageSubscription";
import { useThrottledInvalidate } from "@/lib/3d/useThrottledInvalidate";
import type {
  PointCloudTopicConfig,
  PointCloud2Message,
  PointField,
} from "@/lib/3d/types";

interface PointCloudRendererProps {
  config: PointCloudTopicConfig;
}

// ==================== PointField Datatypes ====================

const POINTFIELD_TYPES: Record<number, { size: number }> = {
  1: { size: 1 }, // INT8
  2: { size: 1 }, // UINT8
  3: { size: 2 }, // INT16
  4: { size: 2 }, // UINT16
  5: { size: 4 }, // INT32
  6: { size: 4 }, // UINT32
  7: { size: 4 }, // FLOAT32
  8: { size: 8 }, // FLOAT64
};

// ==================== Points Component ====================

function PointCloudPoints({
  positions,
  colors,
  pointSize,
  pointShape,
}: {
  positions: Float32Array;
  colors: Float32Array;
  pointSize: number;
  pointShape: string;
}) {
  const pointsRef = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [positions, colors]);

  const material = useMemo(() => {
    return new THREE.PointsMaterial({
      size: pointSize,
      vertexColors: true,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0.9,
    });
  }, [pointSize]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return <points ref={pointsRef} geometry={geometry} material={material} />;
}

// ==================== Parsing Functions ====================

function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function readField(
  dataView: DataView,
  field: PointField,
  baseOffset: number,
  littleEndian: boolean
): number {
  const offset = baseOffset + field.offset;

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

function parsePointCloud2(
  msg: PointCloud2Message,
  colorField: string,
  maxPoints: number
): {
  positions: Float32Array;
  colors: Float32Array;
  pointCount: number;
} | null {
  const pointCount = Math.min(msg.width * msg.height, maxPoints);

  // Get data as Uint8Array
  let data: Uint8Array;
  if (msg.data instanceof Uint8Array) {
    data = msg.data;
  } else if (Array.isArray(msg.data)) {
    data = new Uint8Array(msg.data);
  } else if (typeof msg.data === "string") {
    data = base64ToUint8Array(msg.data);
  } else {
    return null;
  }

  const dataView = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const littleEndian = !msg.is_bigendian;

  // Find field offsets
  const xField = msg.fields.find((f) => f.name === "x");
  const yField = msg.fields.find((f) => f.name === "y");
  const zField = msg.fields.find((f) => f.name === "z");
  const rgbField = msg.fields.find(
    (f) => f.name === "rgb" || f.name === "rgba"
  );
  const colorFieldData = msg.fields.find((f) => f.name === colorField);

  if (!xField || !yField || !zField) {
    return null;
  }

  const positions = new Float32Array(pointCount * 3);
  const colors = new Float32Array(pointCount * 3);
  const colorValues = new Float32Array(pointCount);

  let validIndex = 0;
  let minValue = Infinity;
  let maxValue = -Infinity;

  // Extract positions and color values
  for (let i = 0; i < pointCount; i++) {
    const offset = i * msg.point_step;

    const x = readField(dataView, xField, offset, littleEndian);
    const y = readField(dataView, yField, offset, littleEndian);
    const z = readField(dataView, zField, offset, littleEndian);

    // Skip NaN points
    if (!isFinite(x) || !isFinite(y) || !isFinite(z)) {
      continue;
    }

    positions[validIndex * 3] = x;
    positions[validIndex * 3 + 1] = y;
    positions[validIndex * 3 + 2] = z;

    // Handle RGB color
    if (rgbField) {
      const rgb = readField(dataView, rgbField, offset, littleEndian);
      colors[validIndex * 3] = ((rgb >> 16) & 0xff) / 255;
      colors[validIndex * 3 + 1] = ((rgb >> 8) & 0xff) / 255;
      colors[validIndex * 3 + 2] = (rgb & 0xff) / 255;
    } else if (colorFieldData) {
      const value = readField(dataView, colorFieldData, offset, littleEndian);
      colorValues[validIndex] = value;
      minValue = Math.min(minValue, value);
      maxValue = Math.max(maxValue, value);
    } else {
      // Use z value for coloring
      colorValues[validIndex] = z;
      minValue = Math.min(minValue, z);
      maxValue = Math.max(maxValue, z);
    }

    validIndex++;
  }

  // Apply color mapping if no RGB field
  if (!rgbField) {
    const range = maxValue - minValue || 1;
    for (let i = 0; i < validIndex; i++) {
      const t = (colorValues[i] - minValue) / range;
      // Rainbow colormap
      colors[i * 3] = Math.min(1, Math.max(0, 1.5 - Math.abs(4 * t - 3)));
      colors[i * 3 + 1] = Math.min(1, Math.max(0, 1.5 - Math.abs(4 * t - 2)));
      colors[i * 3 + 2] = Math.min(1, Math.max(0, 1.5 - Math.abs(4 * t - 1)));
    }
  }

  return {
    positions: positions.slice(0, validIndex * 3),
    colors: colors.slice(0, validIndex * 3),
    pointCount: validIndex,
  };
}

// ==================== Main Renderer ====================

export function PointCloudRenderer({ config }: PointCloudRendererProps) {
  // Get the store hook (panel-scoped or global fallback)
  const store = useScene3DStore();

  const setPointCloud = store((state) => state.setPointCloud);
  const source = store((state) => state.source);
  const connectionName = store((state) => state.connectionName);

  // Throttled invalidation for manual frame control (30fps max)
  const throttledInvalidate = useThrottledInvalidate(33);

  const [parsedData, setParsedData] = useState<{
    positions: Float32Array;
    colors: Float32Array;
    pointCount: number;
  } | null>(null);

  // Subscribe to the point cloud topic using the unified hook
  const { data } = useMessageSubscription<PointCloud2Message>(
    config.topic,
    config.messageType,
    {
      source,
      connectionName,
      throttleRate: config.throttleRate,
      priority: config.priority,
      enableDeduplication: false,
    }
  );

  // Parse point cloud data
  useEffect(() => {
    if (!data) return;

    // Parse in the next frame to not block
    const parsed = parsePointCloud2(data, config.colorField, config.maxPoints);
    if (parsed) {
      setParsedData(parsed);

      // Update store
      setPointCloud(config.topic, {
        frameId: data.header.frame_id,
        timestamp:
          data.header.stamp.sec * 1000 + data.header.stamp.nanosec / 1_000_000,
        positions: parsed.positions,
        colors: parsed.colors,
        pointCount: parsed.pointCount,
      });

      // Trigger throttled re-render
      throttledInvalidate();
    }
  }, [
    data,
    config.colorField,
    config.maxPoints,
    config.topic,
    setPointCloud,
    throttledInvalidate,
  ]);

  if (!parsedData) {
    return null;
  }

  return (
    <group name={`pointcloud-${config.topic}`}>
      <PointCloudPoints
        positions={parsedData.positions}
        colors={parsedData.colors}
        pointSize={config.pointSize / 100}
        pointShape={config.pointShape}
      />
    </group>
  );
}
