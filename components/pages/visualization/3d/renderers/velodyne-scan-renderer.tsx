"use client";

import { useMemo, useRef, useEffect, useState } from "react";
import * as THREE from "three";
import { useScene3DStore } from "@/lib/panels/PanelStoreContext";
import { useMessageSubscription } from "@/hooks/useMessageSubscription";
import { useThrottledInvalidate } from "@/lib/3d/useThrottledInvalidate";
import type {
  VelodyneScanTopicConfig,
  VelodyneScanMessage,
  VelodynePacket,
} from "@/lib/3d/types";

interface VelodyneScanRendererProps {
  config: VelodyneScanTopicConfig;
}

// ==================== VelodyneScan Points Renderer ====================

function VelodyneScanPoints({
  positions,
  colors,
  pointSize,
}: {
  positions: Float32Array;
  colors: Float32Array;
  pointSize: number;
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

// ==================== Color Mapping ====================

function hexToRgb(hex: string): { r: number; g: number; b: number } {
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

function applyColorMap(
  values: Float32Array,
  minValue: number,
  maxValue: number,
  minColor: string,
  maxColor: string,
  flatColor: string,
  colorMode: string
): Float32Array {
  const count = values.length;
  const colors = new Float32Array(count * 3);

  if (colorMode === "flat") {
    const rgb = hexToRgb(flatColor);
    for (let i = 0; i < count; i++) {
      colors[i * 3] = rgb.r;
      colors[i * 3 + 1] = rgb.g;
      colors[i * 3 + 2] = rgb.b;
    }
    return colors;
  }

  const minRgb = hexToRgb(minColor);
  const maxRgb = hexToRgb(maxColor);
  const range = maxValue - minValue || 1;

  for (let i = 0; i < count; i++) {
    const t = Math.max(0, Math.min(1, (values[i] - minValue) / range));
    colors[i * 3] = minRgb.r + t * (maxRgb.r - minRgb.r);
    colors[i * 3 + 1] = minRgb.g + t * (maxRgb.g - minRgb.g);
    colors[i * 3 + 2] = minRgb.b + t * (maxRgb.b - minRgb.b);
  }

  return colors;
}

// ==================== VelodyneScan Packet Parsing ====================

// Velodyne packet structure constants
const BLOCKS_PER_PACKET = 12;
const CHANNELS_PER_BLOCK = 32;
const BLOCK_SIZE = 100; // bytes per firing block
const DISTANCE_RESOLUTION = 0.002; // 2mm per increment

// VLP-16 vertical angles (degrees)
const VLP16_VERTICAL_ANGLES = [
  -15, 1, -13, 3, -11, 5, -9, 7, -7, 9, -5, 11, -3, 13, -1, 15, -15, 1, -13, 3,
  -11, 5, -9, 7, -7, 9, -5, 11, -3, 13, -1, 15,
];

function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function parseVelodyneScan(
  msg: VelodyneScanMessage,
  maxPoints: number
): {
  positions: Float32Array;
  intensities: Float32Array;
  distances: Float32Array;
  pointCount: number;
} | null {
  if (!msg.packets || msg.packets.length === 0) {
    return null;
  }

  // Estimate max points (12 blocks * 32 channels * packets)
  const estimatedPoints =
    msg.packets.length * BLOCKS_PER_PACKET * CHANNELS_PER_BLOCK;
  const maxPointCount = Math.min(estimatedPoints, maxPoints);

  const positions = new Float32Array(maxPointCount * 3);
  const intensities = new Float32Array(maxPointCount);
  const distances = new Float32Array(maxPointCount);

  let pointIndex = 0;

  for (const packet of msg.packets) {
    if (pointIndex >= maxPointCount) break;

    // Get packet data as Uint8Array
    let data: Uint8Array;
    if (packet.data instanceof Uint8Array) {
      data = packet.data;
    } else if (Array.isArray(packet.data)) {
      data = new Uint8Array(packet.data);
    } else if (typeof packet.data === "string") {
      data = base64ToUint8Array(packet.data);
    } else {
      continue;
    }

    // Skip if packet is too small
    if (data.length < 1200) continue;

    const dataView = new DataView(
      data.buffer,
      data.byteOffset,
      data.byteLength
    );

    // Parse each firing block
    for (let block = 0; block < BLOCKS_PER_PACKET; block++) {
      if (pointIndex >= maxPointCount) break;

      const blockOffset = block * BLOCK_SIZE;

      // Check block flag (0xFFEE for upper block, 0xDDFF for lower)
      const flag = dataView.getUint16(blockOffset, true);
      if (flag !== 0xeeff && flag !== 0xddff) continue;

      // Get azimuth angle (0.01 degrees resolution)
      const azimuth = dataView.getUint16(blockOffset + 2, true) * 0.01;
      const azimuthRad = (azimuth * Math.PI) / 180;

      // Parse each channel
      for (let channel = 0; channel < CHANNELS_PER_BLOCK; channel++) {
        if (pointIndex >= maxPointCount) break;

        const channelOffset = blockOffset + 4 + channel * 3;

        // Get distance (2 bytes, little endian)
        const distanceRaw = dataView.getUint16(channelOffset, true);
        const distance = distanceRaw * DISTANCE_RESOLUTION;

        // Skip invalid distances
        if (distance < 0.1 || distance > 130) continue;

        // Get intensity (1 byte)
        const intensity = data[channelOffset + 2];

        // Get vertical angle for this channel
        const verticalAngle = VLP16_VERTICAL_ANGLES[channel % 16];
        const verticalRad = (verticalAngle * Math.PI) / 180;

        // Calculate 3D coordinates (ROS convention: X forward, Y left, Z up)
        const cosVert = Math.cos(verticalRad);
        const sinVert = Math.sin(verticalRad);
        const cosAzim = Math.cos(azimuthRad);
        const sinAzim = Math.sin(azimuthRad);

        const x = distance * cosVert * Math.cos(azimuthRad);
        const y = distance * cosVert * Math.sin(azimuthRad);
        const z = distance * sinVert;

        positions[pointIndex * 3] = x;
        positions[pointIndex * 3 + 1] = y;
        positions[pointIndex * 3 + 2] = z;
        intensities[pointIndex] = intensity;
        distances[pointIndex] = distance;
        pointIndex++;
      }
    }
  }

  if (pointIndex === 0) return null;

  return {
    positions: positions.slice(0, pointIndex * 3),
    intensities: intensities.slice(0, pointIndex),
    distances: distances.slice(0, pointIndex),
    pointCount: pointIndex,
  };
}

// ==================== Main Renderer ====================

export function VelodyneScanRenderer({ config }: VelodyneScanRendererProps) {
  // Get the store hook (panel-scoped or global fallback)
  const store = useScene3DStore();

  const setVelodyneScan = store((state) => state.setVelodyneScan);
  const source = store((state) => state.source);
  const connectionName = store((state) => state.connectionName);

  // Throttled invalidation for manual frame control (30fps max)
  const throttledInvalidate = useThrottledInvalidate(33);

  const [parsedData, setParsedData] = useState<{
    positions: Float32Array;
    colors: Float32Array;
    pointCount: number;
  } | null>(null);

  // Subscribe to the velodyne scan topic using the unified hook
  const { data } = useMessageSubscription<VelodyneScanMessage>(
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

  // Parse velodyne scan data
  useEffect(() => {
    if (!data) return;

    const parsed = parseVelodyneScan(data, config.maxPoints);
    if (parsed) {
      // Select color values based on colorField
      let colorValues: Float32Array;
      switch (config.colorField) {
        case "distance":
          colorValues = parsed.distances;
          break;
        case "intensity":
        default:
          colorValues = parsed.intensities;
          break;
      }

      const colors = applyColorMap(
        colorValues,
        config.minValue,
        config.maxValue,
        config.minColor,
        config.maxColor,
        config.flatColor,
        config.colorMode
      );

      setParsedData({
        positions: parsed.positions,
        colors,
        pointCount: parsed.pointCount,
      });

      // Update store
      if (setVelodyneScan) {
        setVelodyneScan(config.topic, {
          frameId: data.header.frame_id,
          timestamp:
            data.header.stamp.sec * 1000 +
            data.header.stamp.nanosec / 1_000_000,
          positions: parsed.positions,
          intensities: parsed.intensities,
          distances: parsed.distances,
          rings: new Uint8Array(parsed.pointCount), // Rings not parsed yet
          pointCount: parsed.pointCount,
        });
      }

      // Trigger throttled re-render
      throttledInvalidate();
    }
  }, [data, config, setVelodyneScan, throttledInvalidate]);

  if (!parsedData) {
    return null;
  }

  return (
    <group name={`velodynescan-${config.topic}`}>
      <VelodyneScanPoints
        positions={parsedData.positions}
        colors={parsedData.colors}
        pointSize={config.pointSize / 100}
      />
    </group>
  );
}
