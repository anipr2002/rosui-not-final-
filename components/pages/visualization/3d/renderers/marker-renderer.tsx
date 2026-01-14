"use client";

import { useMemo, useRef, useEffect, useState } from "react";
import * as THREE from "three";
import { Text } from "@react-three/drei";
import { useScene3DStore } from "@/lib/panels/PanelStoreContext";
import { useMessageSubscription } from "@/hooks/useMessageSubscription";
import { useThrottledInvalidate } from "@/lib/3d/useThrottledInvalidate";
import type {
  MarkerTopicConfig,
  MarkerMessage,
  MarkerArrayMessage,
  MarkerType,
  Vector3,
  ColorRGBA,
  Pose,
  Scale,
} from "@/lib/3d/types";

interface MarkerRendererProps {
  config: MarkerTopicConfig;
}

// ==================== Marker Type Constants ====================

const MARKER_ARROW = 0;
const MARKER_CUBE = 1;
const MARKER_SPHERE = 2;
const MARKER_CYLINDER = 3;
const MARKER_LINE_STRIP = 4;
const MARKER_LINE_LIST = 5;
const MARKER_CUBE_LIST = 6;
const MARKER_SPHERE_LIST = 7;
const MARKER_POINTS = 8;
const MARKER_TEXT_VIEW_FACING = 9;
const MARKER_MESH_RESOURCE = 10;
const MARKER_TRIANGLE_LIST = 11;

// Marker actions
const MARKER_ADD = 0;
const MARKER_MODIFY = 0; // Same as ADD
const MARKER_DELETE = 2;
const MARKER_DELETEALL = 3;

// ==================== Helper Functions ====================

function toThreeColor(color: ColorRGBA): THREE.Color {
  return new THREE.Color(color.r, color.g, color.b);
}

function toThreeQuaternion(q: {
  x: number;
  y: number;
  z: number;
  w: number;
}): THREE.Quaternion {
  return new THREE.Quaternion(q.x, q.y, q.z, q.w);
}

function toThreeVector(v: Vector3): THREE.Vector3 {
  return new THREE.Vector3(v.x, v.y, v.z);
}

// ==================== Individual Marker Components ====================

function ArrowMarker({ marker }: { marker: MarkerMessage }) {
  const color = toThreeColor(marker.color);
  const position = toThreeVector(marker.pose.position);
  const quaternion = toThreeQuaternion(marker.pose.orientation);

  // Arrow uses points if provided, otherwise uses pose orientation
  const length = marker.scale.x || 1;
  const shaftDiameter = marker.scale.y || 0.1;
  const headDiameter = marker.scale.z || 0.2;

  return (
    <group position={position} quaternion={quaternion}>
      {/* Shaft (cylinder) */}
      <mesh position={[0, 0, length / 3]}>
        <cylinderGeometry
          args={[shaftDiameter / 2, shaftDiameter / 2, (length * 2) / 3, 16]}
        />
        <meshStandardMaterial
          color={color}
          opacity={marker.color.a}
          transparent={marker.color.a < 1}
        />
      </mesh>
      {/* Head (cone) */}
      <mesh position={[0, 0, (length * 2) / 3 + length / 6]}>
        <coneGeometry args={[headDiameter / 2, length / 3, 16]} />
        <meshStandardMaterial
          color={color}
          opacity={marker.color.a}
          transparent={marker.color.a < 1}
        />
      </mesh>
    </group>
  );
}

function CubeMarker({ marker }: { marker: MarkerMessage }) {
  const color = toThreeColor(marker.color);
  const position = toThreeVector(marker.pose.position);
  const quaternion = toThreeQuaternion(marker.pose.orientation);

  return (
    <mesh position={position} quaternion={quaternion}>
      <boxGeometry args={[marker.scale.x, marker.scale.y, marker.scale.z]} />
      <meshStandardMaterial
        color={color}
        opacity={marker.color.a}
        transparent={marker.color.a < 1}
      />
    </mesh>
  );
}

function SphereMarker({ marker }: { marker: MarkerMessage }) {
  const color = toThreeColor(marker.color);
  const position = toThreeVector(marker.pose.position);

  // Use average of scale for radius
  const radius = (marker.scale.x + marker.scale.y + marker.scale.z) / 6;

  return (
    <mesh position={position}>
      <sphereGeometry args={[radius, 32, 16]} />
      <meshStandardMaterial
        color={color}
        opacity={marker.color.a}
        transparent={marker.color.a < 1}
      />
    </mesh>
  );
}

function CylinderMarker({ marker }: { marker: MarkerMessage }) {
  const color = toThreeColor(marker.color);
  const position = toThreeVector(marker.pose.position);
  const quaternion = toThreeQuaternion(marker.pose.orientation);

  return (
    <mesh position={position} quaternion={quaternion}>
      <cylinderGeometry
        args={[marker.scale.x / 2, marker.scale.y / 2, marker.scale.z, 32]}
      />
      <meshStandardMaterial
        color={color}
        opacity={marker.color.a}
        transparent={marker.color.a < 1}
      />
    </mesh>
  );
}

function LineStripMarker({ marker }: { marker: MarkerMessage }) {
  const lineRef = useRef<THREE.Line>(null);

  const { geometry, material } = useMemo(() => {
    const points = marker.points.map((p) => new THREE.Vector3(p.x, p.y, p.z));
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const color = toThreeColor(marker.color);
    const mat = new THREE.LineBasicMaterial({
      color,
      opacity: marker.color.a,
      transparent: marker.color.a < 1,
      linewidth: marker.scale.x,
    });
    return { geometry: geo, material: mat };
  }, [marker.points, marker.color, marker.scale.x]);

  const lineObj = useMemo(() => {
    return new THREE.Line(geometry, material);
  }, [geometry, material]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return <primitive object={lineObj} />;
}

function LineListMarker({ marker }: { marker: MarkerMessage }) {
  const { geometry, material } = useMemo(() => {
    const points = marker.points.map((p) => new THREE.Vector3(p.x, p.y, p.z));
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const color = toThreeColor(marker.color);
    const mat = new THREE.LineBasicMaterial({
      color,
      opacity: marker.color.a,
      transparent: marker.color.a < 1,
      linewidth: marker.scale.x,
    });
    return { geometry: geo, material: mat };
  }, [marker.points, marker.color, marker.scale.x]);

  const lineSegmentsObj = useMemo(() => {
    return new THREE.LineSegments(geometry, material);
  }, [geometry, material]);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  return <primitive object={lineSegmentsObj} />;
}

function CubeListMarker({ marker }: { marker: MarkerMessage }) {
  const color = toThreeColor(marker.color);

  return (
    <group>
      {marker.points.map((point, idx) => {
        const pointColor = marker.colors[idx]
          ? toThreeColor(marker.colors[idx])
          : color;
        const alpha = marker.colors[idx]?.a ?? marker.color.a;

        return (
          <mesh key={idx} position={[point.x, point.y, point.z]}>
            <boxGeometry
              args={[marker.scale.x, marker.scale.y, marker.scale.z]}
            />
            <meshStandardMaterial
              color={pointColor}
              opacity={alpha}
              transparent={alpha < 1}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function SphereListMarker({ marker }: { marker: MarkerMessage }) {
  const color = toThreeColor(marker.color);
  const radius = marker.scale.x / 2;

  return (
    <group>
      {marker.points.map((point, idx) => {
        const pointColor = marker.colors[idx]
          ? toThreeColor(marker.colors[idx])
          : color;
        const alpha = marker.colors[idx]?.a ?? marker.color.a;

        return (
          <mesh key={idx} position={[point.x, point.y, point.z]}>
            <sphereGeometry args={[radius, 16, 8]} />
            <meshStandardMaterial
              color={pointColor}
              opacity={alpha}
              transparent={alpha < 1}
            />
          </mesh>
        );
      })}
    </group>
  );
}

function PointsMarker({ marker }: { marker: MarkerMessage }) {
  const pointsRef = useRef<THREE.Points>(null);

  const { geometry, colors } = useMemo(() => {
    const positions = new Float32Array(marker.points.length * 3);
    const colorArray = new Float32Array(marker.points.length * 3);

    marker.points.forEach((point, idx) => {
      positions[idx * 3] = point.x;
      positions[idx * 3 + 1] = point.y;
      positions[idx * 3 + 2] = point.z;

      const c = marker.colors[idx] || marker.color;
      colorArray[idx * 3] = c.r;
      colorArray[idx * 3 + 1] = c.g;
      colorArray[idx * 3 + 2] = c.b;
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colorArray, 3));

    return { geometry: geo, colors: colorArray };
  }, [marker.points, marker.colors, marker.color]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        size={marker.scale.x || 0.05}
        vertexColors
        sizeAttenuation
        transparent
        opacity={marker.color.a}
      />
    </points>
  );
}

function TextMarker({ marker }: { marker: MarkerMessage }) {
  const color = toThreeColor(marker.color);
  const position = toThreeVector(marker.pose.position);

  return (
    <Text
      position={position}
      fontSize={marker.scale.z || 0.5}
      color={color}
      anchorX="center"
      anchorY="middle"
    >
      {marker.text}
    </Text>
  );
}

function TriangleListMarker({ marker }: { marker: MarkerMessage }) {
  const geometry = useMemo(() => {
    const positions = new Float32Array(marker.points.length * 3);
    const colorArray = new Float32Array(marker.points.length * 3);

    marker.points.forEach((point, idx) => {
      positions[idx * 3] = point.x;
      positions[idx * 3 + 1] = point.y;
      positions[idx * 3 + 2] = point.z;

      const c = marker.colors[idx] || marker.color;
      colorArray[idx * 3] = c.r;
      colorArray[idx * 3 + 1] = c.g;
      colorArray[idx * 3 + 2] = c.b;
    });

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(colorArray, 3));
    geo.computeVertexNormals();

    return geo;
  }, [marker.points, marker.colors, marker.color]);

  const position = toThreeVector(marker.pose.position);
  const quaternion = toThreeQuaternion(marker.pose.orientation);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh position={position} quaternion={quaternion} geometry={geometry}>
      <meshStandardMaterial
        vertexColors
        opacity={marker.color.a}
        transparent={marker.color.a < 1}
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

// ==================== Single Marker Dispatcher ====================

function MarkerComponent({ marker }: { marker: MarkerMessage }) {
  switch (marker.type) {
    case MARKER_ARROW:
      return <ArrowMarker marker={marker} />;
    case MARKER_CUBE:
      return <CubeMarker marker={marker} />;
    case MARKER_SPHERE:
      return <SphereMarker marker={marker} />;
    case MARKER_CYLINDER:
      return <CylinderMarker marker={marker} />;
    case MARKER_LINE_STRIP:
      return <LineStripMarker marker={marker} />;
    case MARKER_LINE_LIST:
      return <LineListMarker marker={marker} />;
    case MARKER_CUBE_LIST:
      return <CubeListMarker marker={marker} />;
    case MARKER_SPHERE_LIST:
      return <SphereListMarker marker={marker} />;
    case MARKER_POINTS:
      return <PointsMarker marker={marker} />;
    case MARKER_TEXT_VIEW_FACING:
      return <TextMarker marker={marker} />;
    case MARKER_TRIANGLE_LIST:
      return <TriangleListMarker marker={marker} />;
    case MARKER_MESH_RESOURCE:
      // Mesh resource loading is complex and requires asset loading
      // For now, render a placeholder cube
      return <CubeMarker marker={marker} />;
    default:
      return null;
  }
}

// ==================== Main Renderer ====================

export function MarkerRenderer({ config }: MarkerRendererProps) {
  // Track markers by namespace:id
  const [markers, setMarkers] = useState<Map<string, MarkerMessage>>(new Map());

  // Get the store hook (panel-scoped or global fallback)
  const store = useScene3DStore();

  const source = store((state) => state.source);
  const connectionName = store((state) => state.connectionName);

  // Throttled invalidation for manual frame control (30fps max)
  const throttledInvalidate = useThrottledInvalidate(33);

  // Determine if subscribing to Marker or MarkerArray
  const isMarkerArray = config.messageType.includes("MarkerArray");

  // Subscribe to the marker topic using the unified hook
  const { data } = useMessageSubscription<MarkerMessage | MarkerArrayMessage>(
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

  // Process incoming messages
  useEffect(() => {
    if (!data) {
      console.log(
        `[MarkerRenderer] No data received for topic: ${config.topic}`
      );
      return;
    }

    console.log(
      `[MarkerRenderer] Received data for topic: ${config.topic}`,
      data
    );

    const incomingMarkers: MarkerMessage[] = isMarkerArray
      ? (data as MarkerArrayMessage).markers || []
      : [data as MarkerMessage];

    console.log(
      `[MarkerRenderer] Processing ${incomingMarkers.length} markers`
    );

    setMarkers((prev) => {
      const updated = new Map(prev);

      for (const marker of incomingMarkers) {
        // Ensure marker has required fields with defaults
        const normalizedMarker: MarkerMessage = {
          ...marker,
          ns: marker.ns || "",
          id: marker.id ?? 0,
          type: marker.type ?? MARKER_CUBE,
          action: marker.action ?? MARKER_ADD,
          pose: marker.pose || {
            position: { x: 0, y: 0, z: 0 },
            orientation: { x: 0, y: 0, z: 0, w: 1 },
          },
          scale: marker.scale || { x: 1, y: 1, z: 1 },
          color: marker.color || { r: 1, g: 1, b: 1, a: 1 },
          points: marker.points || [],
          colors: marker.colors || [],
          text: marker.text || "",
          mesh_resource: marker.mesh_resource || "",
          mesh_use_embedded_materials:
            marker.mesh_use_embedded_materials ?? false,
          lifetime: marker.lifetime || { sec: 0, nanosec: 0 },
          frame_locked: marker.frame_locked ?? false,
          header: marker.header || {
            stamp: { sec: 0, nanosec: 0 },
            frame_id: "",
          },
        };

        const markerId = `${normalizedMarker.ns}:${normalizedMarker.id}`;

        console.log(
          `[MarkerRenderer] Marker ${markerId}: type=${normalizedMarker.type}, action=${normalizedMarker.action}, pos=(${normalizedMarker.pose.position.x}, ${normalizedMarker.pose.position.y}, ${normalizedMarker.pose.position.z}), scale=(${normalizedMarker.scale.x}, ${normalizedMarker.scale.y}, ${normalizedMarker.scale.z}), color=(${normalizedMarker.color.r}, ${normalizedMarker.color.g}, ${normalizedMarker.color.b}, ${normalizedMarker.color.a})`
        );

        // Handle actions
        if (normalizedMarker.action === MARKER_DELETE) {
          updated.delete(markerId);
        } else if (normalizedMarker.action === MARKER_DELETEALL) {
          // Delete all markers in this namespace
          if (normalizedMarker.ns) {
            for (const key of updated.keys()) {
              if (key.startsWith(`${normalizedMarker.ns}:`)) {
                updated.delete(key);
              }
            }
          } else {
            updated.clear();
          }
        } else {
          // ADD or MODIFY
          // Apply namespace filter
          if (
            !config.namespaceFilter ||
            normalizedMarker.ns.includes(config.namespaceFilter)
          ) {
            updated.set(markerId, normalizedMarker);
          }
        }
      }

      console.log(`[MarkerRenderer] Total markers in scene: ${updated.size}`);
      return updated;
    });

    // Trigger throttled re-render
    throttledInvalidate();
  }, [
    data,
    isMarkerArray,
    config.namespaceFilter,
    throttledInvalidate,
    config.topic,
  ]);

  // Convert map to array for rendering
  const markerArray = useMemo(() => Array.from(markers.values()), [markers]);

  if (markerArray.length === 0) {
    return null;
  }

  return (
    <group name={`markers-${config.topic}`}>
      {markerArray.map((marker) => (
        <MarkerComponent key={`${marker.ns}:${marker.id}`} marker={marker} />
      ))}
    </group>
  );
}
