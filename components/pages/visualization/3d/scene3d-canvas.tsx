"use client";

import { Suspense, useRef, useEffect, useState, useCallback } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import {
  OrbitControls,
  Grid,
  GizmoHelper,
  GizmoViewport,
  Stats,
} from "@react-three/drei";
import * as THREE from "three";
import { useScene3DStore } from "@/lib/panels/PanelStoreContext";
import { TransformsRenderer } from "./renderers/transforms-renderer";
import { LaserScanRenderer } from "./renderers/laser-scan-renderer";
import { PointCloudRenderer } from "./renderers/point-cloud-renderer";
import { VelodyneScanRenderer } from "./renderers/velodyne-scan-renderer";
import { MarkerRenderer } from "./renderers/marker-renderer";
import { URDFRenderer } from "./renderers/urdf-renderer";
import { Scene3DControls } from "./scene3d-controls";
import { TfTreeMinimap } from "./tf-tree-minimap";
import { JointControlPanel } from "./joint-control-panel";
import type {
  TopicConfig,
  TransformTopicConfig,
  LaserScanTopicConfig,
  PointCloudTopicConfig,
  VelodyneScanTopicConfig,
  MarkerTopicConfig,
} from "@/lib/3d/types";

// ==================== Type Guards ====================

function isTransformConfig(
  config: TopicConfig
): config is TransformTopicConfig {
  return config.rendererType === "transforms";
}

function isLaserScanConfig(
  config: TopicConfig
): config is LaserScanTopicConfig {
  return config.rendererType === "laserScan";
}

function isPointCloudConfig(
  config: TopicConfig
): config is PointCloudTopicConfig {
  return config.rendererType === "pointCloud";
}

function isVelodyneScanConfig(
  config: TopicConfig
): config is VelodyneScanTopicConfig {
  return config.rendererType === "velodyneScan";
}

function isMarkerConfig(config: TopicConfig): config is MarkerTopicConfig {
  return config.rendererType === "marker";
}

// ==================== Scene Content ====================

function SceneContent() {
  // Get the store hook (panel-scoped or global fallback)
  const store = useScene3DStore();
  const { invalidate } = useThree();
  const controlsRef = useRef<any>(null);

  const settings = store((state) => state.settings);
  const topicConfigs = store((state) => state.topicConfigs);
  const urdfLayers = store((state) => state.urdfLayers);

  // Force render on mount and settings change
  useEffect(() => {
    invalidate();
  }, [invalidate, settings]);

  // Get enabled topics by type with proper type narrowing
  const allConfigs = Array.from(topicConfigs.values());
  const enabledTransformTopics = allConfigs.filter(
    (c): c is TransformTopicConfig =>
      isTransformConfig(c) && c.enabled && c.visible
  );
  const enabledLaserTopics = allConfigs.filter(
    (c): c is LaserScanTopicConfig =>
      isLaserScanConfig(c) && c.enabled && c.visible
  );
  const enabledPointCloudTopics = allConfigs.filter(
    (c): c is PointCloudTopicConfig =>
      isPointCloudConfig(c) && c.enabled && c.visible
  );
  const enabledVelodyneScanTopics = allConfigs.filter(
    (c): c is VelodyneScanTopicConfig =>
      isVelodyneScanConfig(c) && c.enabled && c.visible
  );
  const enabledMarkerTopics = allConfigs.filter(
    (c): c is MarkerTopicConfig => isMarkerConfig(c) && c.enabled && c.visible
  );

  return (
    <>
      <AdaptivePerformance controlsRef={controlsRef} />
      {/* Lighting */}
      <ambientLight intensity={0.5} />
      <directionalLight position={[10, 10, 10]} intensity={1} />

      {/* Coordinate Axes */}
      {settings.scene.showAxes && (
        <axesHelper args={[5]} />
      )}

      {/* Ground Grid - rotated for Z-up convention */}
      {settings.scene.showGrid && (
        <Grid
          args={[settings.scene.gridSize, settings.scene.gridSize]}
          cellSize={1}
          cellThickness={0.5}
          cellColor={settings.scene.gridColor}
          sectionSize={5}
          sectionThickness={1}
          sectionColor={settings.scene.gridColor}
          fadeDistance={50}
          fadeStrength={1}
          followCamera={false}
          infiniteGrid={true}
          rotation={[Math.PI / 2, 0, 0]}
          onUpdate={(self) => {
            if (self.material) {
              (self.material as THREE.Material).side = THREE.DoubleSide;
            }
          }}
        />
      )}

      {/* Transform Renderers */}
      {enabledTransformTopics.map((config) => (
        <TransformsRenderer key={config.topic} config={config} />
      ))}

      {/* LaserScan Renderers */}
      {enabledLaserTopics.map((config) => (
        <LaserScanRenderer key={config.topic} config={config} />
      ))}

      {/* PointCloud Renderers */}
      {enabledPointCloudTopics.map((config) => (
        <PointCloudRenderer key={config.topic} config={config} />
      ))}

      {/* VelodyneScan Renderers */}
      {enabledVelodyneScanTopics.map((config) => (
        <VelodyneScanRenderer key={config.topic} config={config} />
      ))}

      {/* Marker Renderers */}
      {enabledMarkerTopics.map((config) => (
        <MarkerRenderer key={config.topic} config={config} />
      ))}

      {/* URDF Layers */}
      {urdfLayers
        .filter((l) => l.enabled)
        .map((layer) => (
          <URDFRenderer key={layer.id} config={layer} />
        ))}

      {/* Camera Controls - configured for Z-up, triggers invalidation on change */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping
        dampingFactor={0.1}
        rotateSpeed={0.5}
        panSpeed={0.5}
        zoomSpeed={0.5}
      />

      {/* Gizmo Helper */}
      <GizmoHelper alignment="bottom-right" margin={[80, 80]}>
        <GizmoViewport
          axisColors={["#ff4444", "#44ff44", "#4444ff"]}
          labelColor="white"
        />
      </GizmoHelper>
    </>
  );
}

function AdaptivePerformance({
  controlsRef,
}: {
  controlsRef: React.RefObject<any>;
}) {
  const regress = useThree((state) => state.performance.regress);
  const current = useThree((state) => state.performance.current);
  const setDpr = useThree((state) => state.setDpr);
  const gl = useThree((state) => state.gl);

  // Scale DPR based on performance regression factor during movement
  useEffect(() => {
    // Guard: only apply DPR scaling for renderers that support pixel ratio (WebGLRenderer).
    // This avoids crashing in environments where a renderer/context doesn't expose expected limits.
    if (!gl || typeof (gl as any).setPixelRatio !== "function") return;
    const base = Math.min(window.devicePixelRatio || 1, 2);
    const next = Math.max(0.5, Math.min(2, base * current));
    setDpr(next);
  }, [current, setDpr]);

  // Regress quality while controls are actively changing
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls?.addEventListener) return;
    const onChange = () => regress();
    controls.addEventListener("change", onChange);
    return () => controls.removeEventListener("change", onChange);
  }, [controlsRef, regress]);

  return null;
}

// ==================== Loading Fallback ====================

function LoadingFallback() {
  return (
    <div className="flex h-full w-full items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-2">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-muted-foreground border-t-transparent" />
        <span className="text-sm text-muted-foreground">
          Loading 3D Scene...
        </span>
      </div>
    </div>
  );
}

// ==================== Main Canvas Component ====================

export function Scene3DCanvas() {
  // Get the store hook (panel-scoped or global fallback)
  const store = useScene3DStore();

  const settings = store((state) => state.settings);
  const setFps = store((state) => state.setFps);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isReady, setIsReady] = useState(false);

  // Track if WebGL is available
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    // Check WebGL support
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (!gl) {
        setWebglSupported(false);
      }
    } catch {
      setWebglSupported(false);
    }

    setIsReady(true);
  }, []);

  // FPS tracking
  const handleCreated = useCallback(({ gl }: { gl: THREE.WebGLRenderer }) => {
    // Enable better performance settings
    gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }, []);

  if (!webglSupported) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-background">
        <div className="text-center">
          <h3 className="text-lg font-medium text-foreground">
            WebGL Not Supported
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Your browser or device does not support WebGL, which is required for
            3D visualization.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="relative h-full w-full overflow-hidden"
      style={{ backgroundColor: settings.scene.backgroundColor }}
    >
      {isReady && (
        <Suspense fallback={<LoadingFallback />}>
          <Canvas
            camera={{
              position: [5, -5, 5],
              up: [0, 0, 1],
              fov: settings.view.cameraFov,
              near: settings.view.nearClip,
              far: settings.view.farClip,
            }}
            gl={{
              antialias: true,
              alpha: false,
              logarithmicDepthBuffer: settings.view.useLogDepth,
              powerPreference: "high-performance",
            }}
            shadows={settings.scene.enableShadows}
            onCreated={handleCreated}
            frameloop="demand"
            dpr={[1, 2]}
            performance={{ min: 0.5, debounce: 200 }}
          >
            <color
              attach="background"
              args={[settings.scene.backgroundColor]}
            />
            <SceneContent />
          </Canvas>

          {/* FPS Stats Overlay */}
          {settings.scene.showStats && (
            <div className="absolute left-0 top-0">
              <Stats showPanel={0} />
            </div>
          )}
        </Suspense>
      )}

      {/* Scene Info Overlay */}
      <div className="pointer-events-none absolute bottom-4 left-4 flex flex-col gap-1 rounded-md bg-black/50 px-3 py-2 text-xs text-white backdrop-blur-sm">
        <div>Frame: {settings.frame.displayFrame || "world"}</div>
        <div>Follow: {settings.frame.followMode}</div>
      </div>

      {/* Scene Controls */}
      <Scene3DControls />

      {/* TF Tree Minimap */}
      <TfTreeMinimap />

      {/* Joint Control Panel */}
      <JointControlPanel />
    </div>
  );
}
