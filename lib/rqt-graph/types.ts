// RQT Graph Types

import type { MessagePriority } from "../types";

/**
 * Represents a ROS node in the graph
 */
export interface RqtNode {
  name: string;
  namespace: string;
  publishers: string[]; // Topics this node publishes to
  subscribers: string[]; // Topics this node subscribes to
}

/**
 * Represents a ROS topic in the graph
 */
export interface RqtTopic {
  name: string;
  type: string;
  publishers: string[]; // Nodes that publish to this topic
  subscribers: string[]; // Nodes that subscribe to this topic
}

/**
 * Snapshot of the RQT graph at a point in time
 */
export interface RqtGraphSnapshot {
  nodes: RqtNode[];
  topics: RqtTopic[];
  atMs: number;
  stats: {
    nodeCount: number;
    topicCount: number;
    connectionCount: number; // Total pub+sub relationships
  };
}

/**
 * Layout node for React Flow
 */
export interface RqtLayoutNode {
  id: string;
  type: "rosNode" | "rosTopic";
  position: { x: number; y: number };
  data: {
    label: string;
    namespace?: string;
    isNode?: boolean;
    isTopic?: boolean;
    publisherCount?: number;
    subscriberCount?: number;
    messageType?: string;
  };
}

/**
 * Layout edge for React Flow
 */
export interface RqtLayoutEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
  data: {
    type: "publish" | "subscribe";
  };
}

/**
 * Settings for RQT graph visualization
 */
export interface RqtSettings {
  refreshIntervalMs: number; // Auto-refresh rate (0 = manual only)
  namespaceFilter: string; // Filter nodes by namespace (e.g., "/robot")
  hidePatterns: string[]; // Hide nodes/topics matching these patterns
  showTopicTypes: boolean; // Show message types in list view
  showDeadNodes: boolean; // Show nodes with no connections
  graphLayout: "hierarchical" | "force"; // Graph layout algorithm
  graphNodeSpacing: number; // Spacing between nodes in graph
  graphGroupByNamespace: boolean; // Group nodes by namespace in graph
  showTopicsInGraph: boolean; // Show topic nodes in graph view
}

/**
 * Default settings
 */
export const DEFAULT_RQT_SETTINGS: RqtSettings = {
  refreshIntervalMs: 2000,
  namespaceFilter: "",
  hidePatterns: ["/rosout", "/parameter_events", "/rosapi"],
  showTopicTypes: true,
  showDeadNodes: false,
  graphLayout: "hierarchical",
  graphNodeSpacing: 180,
  graphGroupByNamespace: true,
  showTopicsInGraph: false, // Hide topics by default for cleaner view
};

/**
 * Extract namespace from a ROS node/topic name
 */
export function extractNamespace(name: string): string {
  if (!name.startsWith("/")) return "";
  const parts = name.split("/").filter(Boolean);
  if (parts.length <= 1) return "/";
  return "/" + parts.slice(0, -1).join("/");
}

/**
 * Get the base name (without namespace) from a ROS node/topic name
 */
export function getBaseName(name: string): string {
  const parts = name.split("/").filter(Boolean);
  return parts[parts.length - 1] || name;
}
