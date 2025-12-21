# 3D Visualization Specification

This document describes the 3D visualization panel architecture, supported message types, and how to add new renderers.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    3D Visualization Page                     │
├─────────────────────────────────────────────────────────────┤
│  Scene3DNav              │  Settings Tab                    │
│  (Scene / Settings)      │  (scene3d-settings-form.tsx)     │
├──────────────────────────┴──────────────────────────────────┤
│                                                              │
│  Scene3DCanvas (scene3d-canvas.tsx)                         │
│  ├── React Three Fiber Canvas                               │
│  │   ├── Lighting (ambient + directional)                   │
│  │   ├── Grid (configurable)                                │
│  │   ├── Axes Helper                                        │
│  │   ├── OrbitControls                                      │
│  │   ├── GizmoHelper                                        │
│  │   └── [Message Renderers]                                │
│  │       ├── TransformsRenderer                             │
│  │       ├── LaserScanRenderer                              │
│  │       └── PointCloudRenderer                             │
│  └── Overlays (frame info, FPS stats)                       │
│                                                              │
├─────────────────────────────────────────────────────────────┤
│  Zustand Store (scene3dStore.ts)                            │
│  ├── settings (frame, scene, view)                          │
│  ├── topicConfigs (Map<topic, config>)                      │
│  ├── transforms (Map<frameId, transform>)                   │
│  └── parsed data (laserScans, pointClouds)                  │
├─────────────────────────────────────────────────────────────┤
│  Web Worker (scene3dProcessor.worker.ts)                    │
│  ├── parseLaserScan()                                       │
│  ├── parsePointCloud2()                                     │
│  └── applyColorMap()                                        │
└─────────────────────────────────────────────────────────────┘
```

---

## Supported Message Types

### Currently Implemented

| Message Type | ROS 2 Type                                     | Renderer               | Description                       |
| ------------ | ---------------------------------------------- | ---------------------- | --------------------------------- |
| Transforms   | `tf2_msgs/msg/TFMessage`                       | `TransformsRenderer`   | Coordinate frame axes             |
| LaserScan    | `sensor_msgs/msg/LaserScan`                    | `LaserScanRenderer`    | 2D lidar scans                    |
| PointCloud2  | `sensor_msgs/msg/PointCloud2`                  | `PointCloudRenderer`   | 3D point clouds                   |
| VelodyneScan | `velodyne_msgs/msg/VelodyneScan`               | `VelodyneScanRenderer` | Velodyne lidar raw packets        |
| Marker       | `visualization_msgs/msg/Marker`, `MarkerArray` | `MarkerRenderer`       | Visualization markers (all types) |

### Planned Types

| Message Type | ROS 2 Type                                   | Status          |
| ------------ | -------------------------------------------- | --------------- |
| Pose         | `geometry_msgs/msg/PoseArray`, `PoseStamped` | Not implemented |
| Path         | `nav_msgs/msg/Path`                          | Not implemented |
| Grid         | `nav_msgs/msg/OccupancyGrid`                 | Not implemented |
| NavSatFix    | `sensor_msgs/msg/NavSatFix`                  | Not implemented |
| VoxelGrid    | `nav2_msgs/msg/VoxelGrid`                    | Not implemented |

---

## Adding a New Message Type

Follow these steps to add support for a new ROS message type:

### Step 1: Add Type Definitions

Edit `lib/3d/types.ts`:

```typescript
// 1. Add topic config interface
export interface NewTypeTopicConfig extends BaseTopicConfig {
  rendererType: "newType";
  // Add type-specific settings
  myOption: string;
}

// 2. Add to TopicConfig union
export type TopicConfig =
  | TransformTopicConfig
  | LaserScanTopicConfig
  | PointCloudTopicConfig
  | NewTypeTopicConfig; // Add here

// 3. Add default config
export const DEFAULT_NEWTYPE_CONFIG: Omit<NewTypeTopicConfig, "topic" | "messageType"> = {
  rendererType: "newType",
  enabled: false,
  visible: true,
  throttleRate: 30,
  priority: "medium",
  myOption: "default",
};

// 4. Add message type mapping
export const MESSAGE_TYPE_TO_RENDERER: Record<string, RendererType> = {
  // ... existing entries
  "my_msgs/msg/NewType": "newType",
};

// 5. Update getDefaultTopicConfig
export function getDefaultTopicConfig(...) {
  // Add case for new type
  case "newType":
    return { ...DEFAULT_NEWTYPE_CONFIG, topic, messageType };
}
```

### Step 2: Add ROS Message Interface

```typescript
// In lib/3d/types.ts
export interface NewTypeMessage {
  header: {
    stamp: { sec: number; nanosec: number };
    frame_id: string;
  };
  // Add message fields
}
```

### Step 3: Create Renderer Component

Create `components/pages/visualization/3d/renderers/newtype-renderer.tsx`:

```tsx
"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { useScene3DStore } from "@/lib/stores/scene3dStore";
import { useRosSubscription } from "@/hooks/useRosSubscription";
import type { NewTypeTopicConfig, NewTypeMessage } from "@/lib/3d/types";

interface NewTypeRendererProps {
  config: NewTypeTopicConfig;
}

export function NewTypeRenderer({ config }: NewTypeRendererProps) {
  // Subscribe to topic
  const { data } = useRosSubscription<NewTypeMessage>(
    config.topic,
    config.messageType,
    {
      connectionName: "primary",
      throttleRate: config.throttleRate,
      priority: config.priority,
    }
  );

  // Parse data
  const parsedData = useMemo(() => {
    if (!data) return null;
    // Parse message into Three.js-compatible format
    return parseNewType(data);
  }, [data]);

  if (!parsedData) return null;

  // Render using Three.js primitives
  return (
    <group name={`newtype-${config.topic}`}>{/* Three.js elements */}</group>
  );
}
```

### Step 4: Register in Canvas

Edit `scene3d-canvas.tsx`:

```tsx
// Import the renderer
import { NewTypeRenderer } from "./renderers/newtype-renderer";

// In SceneContent component
const enabledNewTypeTopics = Array.from(topicConfigs.values()).filter(
  (c) => c.rendererType === "newType" && c.enabled && c.visible
);

// In render
{
  enabledNewTypeTopics.map((config) => (
    <NewTypeRenderer key={config.topic} config={config} />
  ));
}
```

### Step 5: Add Worker Parsing (Optional)

For heavy parsing, add functions to `scene3dProcessor.worker.ts`:

```typescript
parseNewType(msg: NewTypeMessage): ParsedNewType {
  // Heavy parsing logic here
  return { /* parsed data */ };
}
```

---

## Performance Guidelines

### Point-Based Data

- Use `THREE.BufferGeometry` with `BufferAttribute` for positions/colors
- Limit point counts with `maxPoints` config option
- Use `sizeAttenuation: true` for distance-aware sizing

### Geometry Updates

- Prefer updating buffer attributes over recreating geometry
- Use `geometry.attributes.position.needsUpdate = true`

### Memory Management

```tsx
useEffect(() => {
  return () => {
    geometry.dispose();
    material.dispose();
  };
}, [geometry, material]);
```

### Frame Rate

- Use `throttleRate` to limit ROS message frequency
- Set `frameloop="demand"` in Canvas for on-demand rendering
- Use `useMemo` for expensive computations

---

## Settings Per Topic Type

Each topic type can have specific settings. Add them to the settings form:

```tsx
// In scene3d-settings-form.tsx
function TopicSettings({ config }: { config: TopicConfig }) {
  switch (config.rendererType) {
    case "laserScan":
      return <LaserScanSettings config={config} />;
    case "pointCloud":
      return <PointCloudSettings config={config} />;
    // Add new type settings
    default:
      return null;
  }
}
```

---

## File Structure

```
components/pages/visualization/3d/
├── scene3d-nav.tsx           # Navigation tabs
├── scene3d-canvas.tsx        # Main 3D canvas
├── scene3d-settings-form.tsx # Settings UI
└── renderers/
    ├── transforms-renderer.tsx
    ├── laser-scan-renderer.tsx
    ├── point-cloud-renderer.tsx
    ├── velodyne-scan-renderer.tsx
    ├── marker-renderer.tsx
    └── urdf-renderer.tsx

lib/3d/
└── types.ts                  # Type definitions

lib/stores/
└── scene3dStore.ts           # Zustand store

lib/workers/
└── scene3dProcessor.worker.ts # Message parsing worker
```
