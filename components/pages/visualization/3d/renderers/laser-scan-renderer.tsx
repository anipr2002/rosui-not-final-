"use client";

import { useMemo, useRef, useEffect } from "react";
import * as THREE from "three";
import { useScene3DStore } from "@/lib/panels/PanelStoreContext";
import { useMessageSubscription } from "@/hooks/useMessageSubscription";
import { useThrottledInvalidate } from "@/lib/3d/useThrottledInvalidate";
import type { LaserScanTopicConfig, LaserScanMessage } from "@/lib/3d/types";

interface LaserScanRendererProps {
  config: LaserScanTopicConfig;
}

// ==================== LaserScan Points Renderer ====================

function LaserScanPoints({
  points,
  colors,
  pointSize,
}: {
  points: Float32Array;
  colors: Float32Array;
  pointSize: number;
}) {
  const pointsRef = useRef<THREE.Points>(null);

  const geometry = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(points, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    return geo;
  }, [points, colors]);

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

function applyColorMap(
  intensities: Float32Array,
  ranges: Float32Array,
  colorField: string,
  minValue: number,
  maxValue: number,
  minColor: string,
  maxColor: string,
  flatColor: string,
  colorMode: string
): Float32Array {
  const count = intensities.length;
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

  // Choose which values to use for coloring
  const values = colorField === "range" ? ranges : intensities;

  for (let i = 0; i < count; i++) {
    const t = Math.max(0, Math.min(1, (values[i] - minValue) / range));
    colors[i * 3] = minRgb.r + t * (maxRgb.r - minRgb.r);
    colors[i * 3 + 1] = minRgb.g + t * (maxRgb.g - minRgb.g);
    colors[i * 3 + 2] = minRgb.b + t * (maxRgb.b - minRgb.b);
  }

  return colors;
}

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

// ==================== Parse LaserScan ====================

function parseLaserScan(msg: LaserScanMessage): {
  points: Float32Array;
  intensities: Float32Array;
  ranges: Float32Array;
} | null {
  // Validate message structure
  if (!msg || !msg.ranges || !Array.isArray(msg.ranges) || msg.ranges.length === 0) {
    return null;
  }
  
  const numPoints = msg.ranges.length;
  const points = new Float32Array(numPoints * 3);
  const intensities = new Float32Array(numPoints);
  const ranges = new Float32Array(numPoints);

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
    ranges[validIndex] = range;
    validIndex++;
  }

  if (validIndex === 0) return null;

  return {
    points: points.slice(0, validIndex * 3),
    intensities: intensities.slice(0, validIndex),
    ranges: ranges.slice(0, validIndex),
  };
}

// ==================== Main Renderer ====================

export function LaserScanRenderer({ config }: LaserScanRendererProps) {
  // Get the store hook (panel-scoped or global fallback)
  const store = useScene3DStore();

  const setLaserScan = store((state) => state.setLaserScan);
  const source = store((state) => state.source);
  const connectionName = store((state) => state.connectionName);

  // Throttled invalidation for manual frame control (30fps max)
  const throttledInvalidate = useThrottledInvalidate(33);

  // Subscribe to the laser scan topic using the unified hook
  const { data } = useMessageSubscription<LaserScanMessage>(
    config.topic,
    config.messageType,
    {
      source,
      connectionName,
      throttleRate: config.throttleRate,
      priority: config.priority,
      enableDeduplication: false, // Scans change frequently
    }
  );

  // Parse and memoize the points
  const parsedData = useMemo(() => {
    if (!data) return null;
    return parseLaserScan(data);
  }, [data]);

  // Apply colors
  const coloredData = useMemo(() => {
    if (!parsedData) return null;

    const colors = applyColorMap(
      parsedData.intensities,
      parsedData.ranges,
      config.colorField,
      config.minValue,
      config.maxValue,
      config.minColor,
      config.maxColor,
      config.flatColor,
      config.colorMode
    );

    return {
      points: parsedData.points,
      colors,
    };
  }, [parsedData, config]);

  // Update store and trigger re-render
  useEffect(() => {
    if (parsedData && data) {
      setLaserScan(config.topic, {
        frameId: data.header.frame_id,
        timestamp:
          data.header.stamp.sec * 1000 + data.header.stamp.nanosec / 1_000_000,
        points: parsedData.points,
        intensities: parsedData.intensities,
        ranges: parsedData.ranges,
      });

      // Trigger throttled re-render
      throttledInvalidate();
    }
  }, [parsedData, data, config.topic, setLaserScan, throttledInvalidate]);

  if (!coloredData) {
    return null;
  }

  return (
    <group name={`laserscan-${config.topic}`}>
      <LaserScanPoints
        points={coloredData.points}
        colors={coloredData.colors}
        pointSize={config.pointSize / 100}
      />
    </group>
  );
}
