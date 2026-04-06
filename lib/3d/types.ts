// 3D Visualization Types
// Core type definitions for the 3D panel

import type { MessagePriority } from "../types";

// ==================== Scene Settings ====================

export type FollowMode = "pose" | "position" | "fixed";
export type UpAxis = "Y" | "Z";
export type ColorMode = "flat" | "colorMap" | "gradient" | "rgb";
export type PointShape = "circle" | "square";
export type LaserScanStyle = "points" | "lines" | "triangles";

export interface FrameSettings {
  displayFrame: string; // The reference frame for rendering
  followMode: FollowMode;
  labelSize: number;
  showLabels: boolean;
  axisScale: number;
}

export interface SceneSettings {
  backgroundColor: string;
  showGrid: boolean;
  gridSize: number;
  gridDivisions: number;
  gridColor: string;
  showAxes: boolean;
  enableShadows: boolean;
  showStats: boolean; // FPS counter
}

export interface ViewSettings {
  cameraFov: number;
  nearClip: number;
  farClip: number;
  useLogDepth: boolean;
}

export interface Scene3DSettings {
  frame: FrameSettings;
  scene: SceneSettings;
  view: ViewSettings;
}

export const DEFAULT_FRAME_SETTINGS: FrameSettings = {
  displayFrame: "map",
  followMode: "fixed",
  labelSize: 0.15,
  showLabels: true,
  axisScale: 1,
};

export const DEFAULT_SCENE_SETTINGS: SceneSettings = {
  backgroundColor: "#1b1b1f", // Matches dark mode background
  showGrid: true,
  gridSize: 20,
  gridDivisions: 20,
  gridColor: "#444444",
  showAxes: true,
  enableShadows: false,
  showStats: false,
};

export const DEFAULT_VIEW_SETTINGS: ViewSettings = {
  cameraFov: 50,
  nearClip: 0.01,
  farClip: 5000,
  useLogDepth: false,
};

// ==================== URDF Layer Settings ====================

export type URDFSourceType = "url" | "parameter" | "topic" | "file";
export type URDFGeometryType = "auto" | "visual" | "collision";

export interface URDFLayerConfig {
  id: string;
  enabled: boolean;
  sourceType: URDFSourceType;
  url: string; // HTTP(S) URL or package:// path
  parameter: string; // ROS parameter name (e.g., /robot_description)
  topic: string; // Topic containing URDF
  framePrefix: string; // Prefix to add to all frame names
  geometryType: URDFGeometryType;
  opacity: number;
  color: string | null; // Override color, null for original colors
  // For Docker/local file server support
  assetBaseUrl: string; // Base URL for resolving package:// paths (e.g., http://localhost:8080)
  // Joint state animation (optional - for articulated robots)
  jointStateTopic: string; // Topic for sensor_msgs/JointState (e.g., /joint_states), empty to disable
  // For file upload source type
  urdfFileContent?: string; // Raw URDF XML string read from uploaded file
  urdfFileName?: string; // Original filename for display
  meshBlobUrls?: Record<string, string>; // Relative path -> blob URL mapping for mesh files
  // Manual joint control (from slider panel)
  manualJointValues?: Record<string, number>; // Joint name -> position value
  // Frame axes visualization (TF-style arrows + rotation rings at joints)
  showFrameAxes: boolean;
  frameAxesScale: number;
}

export const DEFAULT_URDF_LAYER: Omit<URDFLayerConfig, "id"> = {
  enabled: false,
  sourceType: "url",
  url: "",
  parameter: "/robot_description",
  topic: "/robot_description",
  framePrefix: "",
  geometryType: "auto",
  opacity: 1,
  color: null,
  assetBaseUrl: "http://localhost:8080",
  jointStateTopic: "", // Empty by default - set to "/joint_states" for articulated robots
  showFrameAxes: false,
  frameAxesScale: 0.2,
};

export const DEFAULT_SCENE3D_SETTINGS: Scene3DSettings = {
  frame: DEFAULT_FRAME_SETTINGS,
  scene: DEFAULT_SCENE_SETTINGS,
  view: DEFAULT_VIEW_SETTINGS,
};

// ==================== Topic Configuration ====================

export type RendererType =
  | "transforms"
  | "laserScan"
  | "pointCloud"
  | "pose"
  | "path"
  | "marker"
  | "grid"
  | "polygon"
  | "navSatFix"
  | "velodyneScan"
  | "voxelGrid";

// Base topic config
export interface BaseTopicConfig {
  topic: string;
  messageType: string;
  enabled: boolean;
  visible: boolean;
  throttleRate: number;
  priority: MessagePriority;
}

// Transform topic config
export interface TransformTopicConfig extends BaseTopicConfig {
  rendererType: "transforms";
  showAxes: boolean;
  axisScale: number;
  showLabels: boolean;
  labelSize: number;
}

// LaserScan topic config
export interface LaserScanTopicConfig extends BaseTopicConfig {
  rendererType: "laserScan";
  style: LaserScanStyle;
  pointSize: number;
  colorMode: ColorMode;
  flatColor: string;
  colorField: string; // "intensity" | "range" | "angle"
  minColor: string;
  maxColor: string;
  minValue: number;
  maxValue: number;
  decayTime: number; // Seconds to keep old scans visible
}

// PointCloud2 topic config
export interface PointCloudTopicConfig extends BaseTopicConfig {
  rendererType: "pointCloud";
  pointSize: number;
  pointShape: PointShape;
  colorMode: ColorMode;
  flatColor: string;
  colorField: string; // Field name for coloring (x, y, z, intensity, rgb, etc.)
  minColor: string;
  maxColor: string;
  minValue: number;
  maxValue: number;
  decayTime: number;
  maxPoints: number; // Limit for performance
}

// VelodyneScan topic config
export interface VelodyneScanTopicConfig extends BaseTopicConfig {
  rendererType: "velodyneScan";
  pointSize: number;
  colorMode: ColorMode;
  flatColor: string;
  colorField: string; // "intensity" | "distance" | "ring"
  minColor: string;
  maxColor: string;
  minValue: number;
  maxValue: number;
  maxPoints: number;
}

// Marker action types
export type MarkerAction = 0 | 1 | 2 | 3; // ADD, MODIFY, DELETE, DELETEALL

// Marker types
export type MarkerType =
  | 0 // ARROW
  | 1 // CUBE
  | 2 // SPHERE
  | 3 // CYLINDER
  | 4 // LINE_STRIP
  | 5 // LINE_LIST
  | 6 // CUBE_LIST
  | 7 // SPHERE_LIST
  | 8 // POINTS
  | 9 // TEXT_VIEW_FACING
  | 10 // MESH_RESOURCE
  | 11; // TRIANGLE_LIST

// Marker topic config
export interface MarkerTopicConfig extends BaseTopicConfig {
  rendererType: "marker";
  namespaceFilter: string; // Filter markers by namespace (empty = all)
  showLabels: boolean;
}

export type TopicConfig =
  | TransformTopicConfig
  | LaserScanTopicConfig
  | PointCloudTopicConfig
  | VelodyneScanTopicConfig
  | MarkerTopicConfig;

// ==================== Default Topic Configs ====================

export const DEFAULT_TRANSFORM_CONFIG: Omit<
  TransformTopicConfig,
  "topic" | "messageType"
> = {
  rendererType: "transforms",
  enabled: false,
  visible: true,
  throttleRate: 30,
  priority: "high",
  showAxes: true,
  axisScale: 0.5,
  showLabels: true,
  labelSize: 0.1,
};

export const DEFAULT_LASERSCAN_CONFIG: Omit<
  LaserScanTopicConfig,
  "topic" | "messageType"
> = {
  rendererType: "laserScan",
  enabled: false,
  visible: true,
  throttleRate: 30,
  priority: "high",
  style: "points",
  pointSize: 2,
  colorMode: "colorMap",
  flatColor: "#ff0000",
  colorField: "intensity",
  minColor: "#0000ff",
  maxColor: "#ff0000",
  minValue: 0,
  maxValue: 1,
  decayTime: 0,
};

export const DEFAULT_POINTCLOUD_CONFIG: Omit<
  PointCloudTopicConfig,
  "topic" | "messageType"
> = {
  rendererType: "pointCloud",
  enabled: false,
  visible: true,
  throttleRate: 30,
  priority: "high",
  pointSize: 2,
  pointShape: "circle",
  colorMode: "colorMap",
  flatColor: "#ffffff",
  colorField: "z",
  minColor: "#0000ff",
  maxColor: "#ff0000",
  minValue: 0,
  maxValue: 10,
  decayTime: 0,
  maxPoints: 1000000,
};

export const DEFAULT_VELODYNESCAN_CONFIG: Omit<
  VelodyneScanTopicConfig,
  "topic" | "messageType"
> = {
  rendererType: "velodyneScan",
  enabled: false,
  visible: true,
  throttleRate: 30,
  priority: "high",
  pointSize: 2,
  colorMode: "colorMap",
  flatColor: "#ffffff",
  colorField: "intensity",
  minColor: "#0000ff",
  maxColor: "#ff0000",
  minValue: 0,
  maxValue: 255,
  maxPoints: 500000,
};

export const DEFAULT_MARKER_CONFIG: Omit<
  MarkerTopicConfig,
  "topic" | "messageType"
> = {
  rendererType: "marker",
  enabled: false,
  visible: true,
  throttleRate: 30,
  priority: "medium",
  namespaceFilter: "",
  showLabels: false,
};

// ==================== Message Data Types ====================

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface Quaternion {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface Transform {
  translation: Vector3;
  rotation: Quaternion;
}

export interface TransformStamped {
  header: {
    stamp: { sec: number; nanosec: number };
    frame_id: string;
  };
  child_frame_id: string;
  transform: Transform;
}

export interface TFMessage {
  transforms: TransformStamped[];
}

export interface LaserScanMessage {
  header: {
    stamp: { sec: number; nanosec: number };
    frame_id: string;
  };
  angle_min: number;
  angle_max: number;
  angle_increment: number;
  time_increment: number;
  scan_time: number;
  range_min: number;
  range_max: number;
  ranges: number[];
  intensities: number[];
}

export interface PointField {
  name: string;
  offset: number;
  datatype: number;
  count: number;
}

export interface PointCloud2Message {
  header: {
    stamp: { sec: number; nanosec: number };
    frame_id: string;
  };
  height: number;
  width: number;
  fields: PointField[];
  is_bigendian: boolean;
  point_step: number;
  row_step: number;
  data: Uint8Array | number[]; // Base64 decoded or array
  is_dense: boolean;
}

// VelodyneScan message (velodyne_msgs/msg/VelodyneScan)
export interface VelodynePacket {
  stamp: { sec: number; nanosec: number };
  data: Uint8Array | number[]; // 1206 bytes of raw lidar data
}

export interface VelodyneScanMessage {
  header: {
    stamp: { sec: number; nanosec: number };
    frame_id: string;
  };
  packets: VelodynePacket[];
}

// Marker message (visualization_msgs/msg/Marker)
export interface ColorRGBA {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface Pose {
  position: Vector3;
  orientation: Quaternion;
}

export interface Scale {
  x: number;
  y: number;
  z: number;
}

export interface MarkerMessage {
  header: {
    stamp: { sec: number; nanosec: number };
    frame_id: string;
  };
  ns: string; // Namespace
  id: number;
  type: MarkerType;
  action: MarkerAction;
  pose: Pose;
  scale: Scale;
  color: ColorRGBA;
  lifetime: { sec: number; nanosec: number };
  frame_locked: boolean;
  points: Vector3[];
  colors: ColorRGBA[];
  text: string;
  mesh_resource: string;
  mesh_use_embedded_materials: boolean;
}

export interface MarkerArrayMessage {
  markers: MarkerMessage[];
}

// ==================== Parsed Data for Rendering ====================

export interface ParsedLaserScan {
  frameId: string;
  timestamp: number;
  points: Float32Array; // [x, y, z, x, y, z, ...]
  intensities: Float32Array;
  ranges: Float32Array;
}

export interface ParsedPointCloud {
  frameId: string;
  timestamp: number;
  positions: Float32Array; // [x, y, z, x, y, z, ...]
  colors?: Float32Array; // [r, g, b, r, g, b, ...] normalized 0-1
  intensities?: Float32Array;
  pointCount: number;
}

export interface FrameTransform {
  frameId: string;
  parentFrameId: string;
  translation: Vector3;
  rotation: Quaternion;
  timestamp: number;
  isStatic: boolean;
}

export interface ParsedVelodyneScan {
  frameId: string;
  timestamp: number;
  positions: Float32Array; // [x, y, z, x, y, z, ...]
  intensities: Float32Array;
  distances: Float32Array;
  rings: Uint8Array;
  pointCount: number;
}

export interface ParsedMarker {
  id: string; // namespace + id
  frameId: string;
  timestamp: number;
  type: MarkerType;
  pose: Pose;
  scale: Scale;
  color: ColorRGBA;
  points: Vector3[];
  colors: ColorRGBA[];
  text: string;
  meshResource: string;
}

// ==================== Renderer Type Detection ====================

export const MESSAGE_TYPE_TO_RENDERER: Record<string, RendererType> = {
  "tf2_msgs/msg/TFMessage": "transforms",
  "tf2_msgs/TFMessage": "transforms",
  "sensor_msgs/msg/LaserScan": "laserScan",
  "sensor_msgs/LaserScan": "laserScan",
  "sensor_msgs/msg/PointCloud2": "pointCloud",
  "sensor_msgs/PointCloud2": "pointCloud",
  "geometry_msgs/msg/PoseArray": "pose",
  "geometry_msgs/PoseArray": "pose",
  "geometry_msgs/msg/PoseStamped": "pose",
  "geometry_msgs/PoseStamped": "pose",
  "nav_msgs/msg/Path": "path",
  "nav_msgs/Path": "path",
  "visualization_msgs/msg/Marker": "marker",
  "visualization_msgs/Marker": "marker",
  "visualization_msgs/msg/MarkerArray": "marker",
  "visualization_msgs/MarkerArray": "marker",
  "nav_msgs/msg/OccupancyGrid": "grid",
  "nav_msgs/OccupancyGrid": "grid",
  "grid_map_msgs/msg/GridMap": "grid",
  "geometry_msgs/msg/PolygonStamped": "polygon",
  "geometry_msgs/PolygonStamped": "polygon",
  "sensor_msgs/msg/NavSatFix": "navSatFix",
  "sensor_msgs/NavSatFix": "navSatFix",
  "velodyne_msgs/msg/VelodyneScan": "velodyneScan",
  "velodyne_msgs/VelodyneScan": "velodyneScan",
  "nav2_msgs/msg/VoxelGrid": "voxelGrid",
};

export function getRendererType(messageType: string): RendererType | null {
  return MESSAGE_TYPE_TO_RENDERER[messageType] || null;
}

export function getDefaultTopicConfig(
  topic: string,
  messageType: string
): TopicConfig | null {
  const rendererType = getRendererType(messageType);
  if (!rendererType) return null;

  switch (rendererType) {
    case "transforms":
      return { ...DEFAULT_TRANSFORM_CONFIG, topic, messageType };
    case "laserScan":
      return { ...DEFAULT_LASERSCAN_CONFIG, topic, messageType };
    case "pointCloud":
      return { ...DEFAULT_POINTCLOUD_CONFIG, topic, messageType };
    case "velodyneScan":
      return { ...DEFAULT_VELODYNESCAN_CONFIG, topic, messageType };
    case "marker":
      return { ...DEFAULT_MARKER_CONFIG, topic, messageType };
    default:
      return null;
  }
}
