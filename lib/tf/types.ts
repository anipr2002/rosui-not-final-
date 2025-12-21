// TF (Transform Frame) types for the TF Tree visualization

import type { MessagePriority } from "../types";

// A single TF transform from parent to child frame
export interface TfTransform {
  parentFrame: string;
  childFrame: string;
  translation: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; w: number };
  stampMs: number; // ROS header stamp in ms
  isStatic: boolean; // From /tf_static
}

// Per-frame record in the graph
export interface TfFrameRecord {
  frame: string;
  parent: string | null;
  childCount: number;
  lastReceivedAtMs: number; // Monotonic receive time
  lastStampMs: number | null; // ROS stamp
  isStatic: boolean;
}

// Node data for react-flow
export interface TfNodeData {
  label: string;
  parent: string | null;
  childCount: number;
  isRoot: boolean;
  translation?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number; w: number };
  rpyDeg?: { roll: number; pitch: number; yaw: number };
  [key: string]: unknown;
}

// Layout node position
export interface TfLayoutNode {
  id: string;
  position: { x: number; y: number };
  data: TfNodeData;
}

// Edge data for react-flow
export interface TfEdgeData {
  stale: boolean;
  isStatic: boolean;
  ageMs: number;
  [key: string]: unknown;
}

// Layout edge
export interface TfLayoutEdge {
  id: string;
  source: string;
  target: string;
  data: TfEdgeData;
}

// Complete graph snapshot for rendering
export interface TfGraphSnapshot {
  atMs: number; // Timestamp of this snapshot
  frames: TfFrameRecord[];
  layout: {
    nodes: TfLayoutNode[];
    edges: TfLayoutEdge[];
  };
  warnings: string[];
}

// Transform chain link for query results
export interface TfChainLink {
  parent: string;
  child: string;
  direction: "forward" | "inverse";
  isStatic: boolean;
  ageMs: number;
  stale: boolean;
}

// Result of a transform query
export interface TfQueryResult {
  ok: boolean;
  error?: string;
  translation?: { x: number; y: number; z: number };
  rotation?: { x: number; y: number; z: number; w: number };
  rpyRad?: { roll: number; pitch: number; yaw: number };
  matrix4x4RowMajor?: number[];
  chain: TfChainLink[];
}

// Layout configuration
export interface TfLayoutConfig {
  nodeXSpacing: number;
  nodeYSpacing: number;
  maxNodes: number;
  maxEdges: number;
}

// TF Settings
export interface TfSettings {
  tfTopics: string[];
  tfUiHz: number;
  tfPriority: MessagePriority;
  tfStaticUiHz: number;
  tfStaticPriority: MessagePriority;
  stalenessMs: number;
  layout: TfLayoutConfig;
}

// Default settings
export const DEFAULT_TF_SETTINGS: TfSettings = {
  tfTopics: ["/tf", "/tf_static"],
  tfUiHz: 10,
  tfPriority: "high",
  tfStaticUiHz: 1,
  tfStaticPriority: "medium",
  stalenessMs: 500,
  layout: {
    nodeXSpacing: 250,
    nodeYSpacing: 180,
    maxNodes: 500,
    maxEdges: 1000,
  },
};

// Message format from ROS TF topics
export interface TfMessage {
  transforms: Array<{
    header: {
      stamp: { sec: number; nanosec?: number; nsec?: number };
      frame_id: string;
    };
    child_frame_id: string;
    transform: {
      translation: { x: number; y: number; z: number };
      rotation: { x: number; y: number; z: number; w: number };
    };
  }>;
}

// Worker input message
export interface TfWorkerInput {
  type: "UPDATE" | "QUERY";
  transforms?: TfTransform[];
  settings?: TfSettings;
  query?: { source: string; target: string };
}

// Worker output message
export interface TfWorkerOutput {
  type: "SNAPSHOT" | "QUERY_RESULT";
  snapshot?: TfGraphSnapshot;
  queryResult?: TfQueryResult;
}
