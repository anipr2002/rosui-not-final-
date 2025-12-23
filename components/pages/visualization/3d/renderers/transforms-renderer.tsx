"use client";

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { Text } from "@react-three/drei";
import { useScene3DStore } from "@/lib/panels/PanelStoreContext";
import type { TransformTopicConfig, FrameTransform } from "@/lib/3d/types";

interface TransformsRendererProps {
  config: TransformTopicConfig;
}

// ==================== Single Frame Axes ====================

function FrameAxes({
  transform,
  scale,
  showLabel,
  labelSize,
}: {
  transform: FrameTransform;
  scale: number;
  showLabel: boolean;
  labelSize: number;
}) {
  const axesHelper = useMemo(() => {
    const helper = new THREE.AxesHelper(scale);
    return helper;
  }, [scale]);

  // Build quaternion and position from transform
  const quaternion = useMemo(() => {
    return new THREE.Quaternion(
      transform.rotation.x,
      transform.rotation.y,
      transform.rotation.z,
      transform.rotation.w
    );
  }, [transform.rotation]);

  const position = useMemo(() => {
    return new THREE.Vector3(
      transform.translation.x,
      transform.translation.y,
      transform.translation.z
    );
  }, [transform.translation]);

  return (
    <group position={position} quaternion={quaternion}>
      <primitive object={axesHelper} />
      {showLabel && (
        <Text
          position={[0, scale * 1.2, 0]}
          fontSize={labelSize}
          color="white"
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.02}
          outlineColor="black"
        >
          {transform.frameId}
        </Text>
      )}
    </group>
  );
}

// ==================== Transforms Renderer ====================

export function TransformsRenderer({ config }: TransformsRendererProps) {
  // Get the store hook (panel-scoped or global fallback)
  const store = useScene3DStore();

  const transforms = store((state) => state.transforms);
  const displayFrame = store((state) => state.settings.frame.displayFrame);

  // Filter transforms to show
  const visibleTransforms = useMemo(() => {
    return Array.from(transforms.values());
  }, [transforms]);

  if (!config.showAxes) {
    return null;
  }

  return (
    <group name={`transforms-${config.topic}`}>
      {visibleTransforms.map((transform) => (
        <FrameAxes
          key={transform.frameId}
          transform={transform}
          scale={config.axisScale}
          showLabel={config.showLabels}
          labelSize={config.labelSize}
        />
      ))}
    </group>
  );
}
