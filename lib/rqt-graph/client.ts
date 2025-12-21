// RQT Graph Client
// Main-thread client for fetching and processing RQT graph data

"use client";

import { connectionManager } from "@/lib/connections/ConnectionManager";
import { useRqtGraphStore } from "@/lib/stores/rqtGraphStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import type {
  RqtNode,
  RqtTopic,
  RqtGraphSnapshot,
  RqtSettings,
  RqtLayoutNode,
  RqtLayoutEdge,
} from "./types";
import { extractNamespace } from "./types";

// Singleton state for auto-refresh
let refreshIntervalId: ReturnType<typeof setInterval> | null = null;

/**
 * Fetch the current RQT graph snapshot from rosbridge
 */
export async function fetchRqtGraphSnapshot(): Promise<RqtGraphSnapshot | null> {
  const connectionState = useConnectionStore.getState().connectionState;
  if (!connectionState.isConnected) {
    return null;
  }

  const settings = useRqtGraphStore.getState().settings;

  try {
    // Get topics and their types
    const { topics, types } = await connectionManager.getTopics("primary");

    // Get nodes
    const nodeNames = await connectionManager.getNodes("primary");

    // Get system state (publishers/subscribers for each topic)
    const systemState = await connectionManager.getSystemState("primary");

    // Build topic map
    const topicMap = new Map<string, RqtTopic>();
    topics.forEach((topic, idx) => {
      // Apply hide patterns filter
      if (shouldHide(topic, settings.hidePatterns)) {
        return;
      }

      const pubEntry = systemState.publishers.find((p) => p.topic === topic);
      const subEntry = systemState.subscribers.find((s) => s.topic === topic);

      topicMap.set(topic, {
        name: topic,
        type: types[idx] || "unknown",
        publishers: pubEntry?.nodes || [],
        subscribers: subEntry?.nodes || [],
      });
    });

    // Build node map
    const nodeMap = new Map<string, RqtNode>();
    nodeNames.forEach((nodeName) => {
      // Apply hide patterns filter
      if (shouldHide(nodeName, settings.hidePatterns)) {
        return;
      }

      const node: RqtNode = {
        name: nodeName,
        namespace: extractNamespace(nodeName),
        publishers: [],
        subscribers: [],
      };

      // Find topics this node publishes to
      topicMap.forEach((topic, topicName) => {
        if (topic.publishers.includes(nodeName)) {
          node.publishers.push(topicName);
        }
        if (topic.subscribers.includes(nodeName)) {
          node.subscribers.push(topicName);
        }
      });

      // Apply namespace filter
      if (settings.namespaceFilter) {
        if (!node.namespace.startsWith(settings.namespaceFilter)) {
          return;
        }
      }

      // Apply dead nodes filter
      if (
        !settings.showDeadNodes &&
        node.publishers.length === 0 &&
        node.subscribers.length === 0
      ) {
        return;
      }

      nodeMap.set(nodeName, node);
    });

    // Calculate connection count
    let connectionCount = 0;
    topicMap.forEach((topic) => {
      connectionCount += topic.publishers.length + topic.subscribers.length;
    });

    const snapshot: RqtGraphSnapshot = {
      nodes: Array.from(nodeMap.values()),
      topics: Array.from(topicMap.values()),
      atMs: Date.now(),
      stats: {
        nodeCount: nodeMap.size,
        topicCount: topicMap.size,
        connectionCount,
      },
    };

    return snapshot;
  } catch (error) {
    console.error("Failed to fetch RQT graph snapshot:", error);
    throw error;
  }
}

/**
 * Check if a name should be hidden based on patterns
 */
function shouldHide(name: string, patterns: string[]): boolean {
  return patterns.some((pattern) => {
    if (pattern.includes("*")) {
      // Simple wildcard matching
      const regex = new RegExp(
        "^" + pattern.replace(/\*/g, ".*").replace(/\?/g, ".") + "$"
      );
      return regex.test(name);
    }
    return name.includes(pattern);
  });
}

/**
 * Refresh the graph data and update the store
 */
export async function refreshRqtGraph(): Promise<void> {
  const store = useRqtGraphStore.getState();

  store.setLoading(true);
  store.setError(null);

  try {
    const snapshot = await fetchRqtGraphSnapshot();
    store.setSnapshot(snapshot);
  } catch (error) {
    store.setError(
      error instanceof Error ? error.message : "Failed to fetch graph data"
    );
  } finally {
    store.setLoading(false);
  }
}

/**
 * Start auto-refresh based on current settings
 */
export function startAutoRefresh(): void {
  stopAutoRefresh();

  const settings = useRqtGraphStore.getState().settings;
  if (settings.refreshIntervalMs <= 0) {
    return; // Manual refresh only
  }

  // Initial fetch
  refreshRqtGraph();

  // Set up interval
  refreshIntervalId = setInterval(() => {
    const connectionState = useConnectionStore.getState().connectionState;
    if (connectionState.isConnected) {
      refreshRqtGraph();
    }
  }, settings.refreshIntervalMs);
}

/**
 * Stop auto-refresh
 */
export function stopAutoRefresh(): void {
  if (refreshIntervalId) {
    clearInterval(refreshIntervalId);
    refreshIntervalId = null;
  }
}

/**
 * Build React Flow layout from snapshot using hierarchical layout
 */
export function buildGraphLayout(
  snapshot: RqtGraphSnapshot,
  settings: RqtSettings
): { nodes: RqtLayoutNode[]; edges: RqtLayoutEdge[] } {
  const nodes: RqtLayoutNode[] = [];
  const edges: RqtLayoutEdge[] = [];

  if (!snapshot || !snapshot.nodes.length) {
    return { nodes, edges };
  }

  const spacing = settings.graphNodeSpacing;

  // Build connection graph to determine node levels
  // Level is determined by how "downstream" a node is
  const nodeConnections = new Map<
    string,
    { upstream: Set<string>; downstream: Set<string> }
  >();

  // Initialize connection tracking
  snapshot.nodes.forEach((node) => {
    nodeConnections.set(node.name, {
      upstream: new Set(),
      downstream: new Set(),
    });
  });

  // Build connections from topics
  snapshot.topics.forEach((topic) => {
    topic.publishers.forEach((pub) => {
      topic.subscribers.forEach((sub) => {
        if (pub !== sub) {
          const pubConn = nodeConnections.get(pub);
          const subConn = nodeConnections.get(sub);
          if (pubConn) pubConn.downstream.add(sub);
          if (subConn) subConn.upstream.add(pub);
        }
      });
    });
  });

  // Categorize nodes into layers based on their role
  // Layer 0: Pure sources (only publish, no upstream)
  // Layer 1: Mixed with more publishing
  // Layer 2: Mixed balanced
  // Layer 3: Mixed with more subscribing
  // Layer 4: Pure sinks (only subscribe, no downstream)

  interface NodeLevel {
    node: RqtNode;
    level: number;
    weight: number; // For sorting within level
  }

  const nodeLevels: NodeLevel[] = [];

  snapshot.nodes.forEach((node) => {
    const conn = nodeConnections.get(node.name);
    const upstreamCount = conn?.upstream.size || 0;
    const downstreamCount = conn?.downstream.size || 0;
    const pubCount = node.publishers.length;
    const subCount = node.subscribers.length;

    let level: number;

    if (upstreamCount === 0 && downstreamCount > 0) {
      // Pure source - top
      level = 0;
    } else if (downstreamCount === 0 && upstreamCount > 0) {
      // Pure sink - bottom
      level = 4;
    } else if (upstreamCount === 0 && downstreamCount === 0) {
      // Isolated node
      level = 2;
    } else {
      // Mixed node - determine by ratio
      const ratio = pubCount / (pubCount + subCount || 1);
      if (ratio > 0.7) {
        level = 1; // More publishing
      } else if (ratio < 0.3) {
        level = 3; // More subscribing
      } else {
        level = 2; // Balanced
      }
    }

    // Weight for sorting within level (by connection count)
    const weight = upstreamCount + downstreamCount + pubCount + subCount;

    nodeLevels.push({ node, level, weight });
  });

  // Sort by level, then by weight (more connected nodes first)
  nodeLevels.sort((a, b) => {
    if (a.level !== b.level) return a.level - b.level;
    return b.weight - a.weight;
  });

  // Group by level
  const levelGroups = new Map<number, NodeLevel[]>();
  nodeLevels.forEach((nl) => {
    if (!levelGroups.has(nl.level)) {
      levelGroups.set(nl.level, []);
    }
    levelGroups.get(nl.level)!.push(nl);
  });

  // Calculate positions
  // Each level is a row, nodes in each row are spaced horizontally
  // Center each row based on its width

  const nodeWidth = 160; // Approximate node width
  const nodeHeight = 60; // Approximate node height
  const horizontalGap = spacing;
  const verticalGap = spacing * 1.2;

  // Find the widest level for centering
  let maxLevelWidth = 0;
  levelGroups.forEach((levelNodes) => {
    const width =
      levelNodes.length * (nodeWidth + horizontalGap) - horizontalGap;
    maxLevelWidth = Math.max(maxLevelWidth, width);
  });

  // Position nodes
  let currentY = 0;
  const sortedLevels = Array.from(levelGroups.keys()).sort((a, b) => a - b);

  sortedLevels.forEach((level) => {
    const levelNodes = levelGroups.get(level)!;
    const levelWidth =
      levelNodes.length * (nodeWidth + horizontalGap) - horizontalGap;
    const startX = (maxLevelWidth - levelWidth) / 2; // Center the row

    levelNodes.forEach((nl, idx) => {
      nodes.push({
        id: `node-${nl.node.name}`,
        type: "rosNode",
        position: {
          x: startX + idx * (nodeWidth + horizontalGap),
          y: currentY,
        },
        data: {
          label: nl.node.name,
          namespace: nl.node.namespace,
          isNode: true,
          publisherCount: nl.node.publishers.length,
          subscriberCount: nl.node.subscribers.length,
        },
      });
    });

    currentY += nodeHeight + verticalGap;
  });

  // Add topic nodes if enabled
  if (settings.showTopicsInGraph) {
    const topicY = currentY;
    const topicWidth = 120;
    const topicGap = spacing * 0.6;

    snapshot.topics.forEach((topic, idx) => {
      // Arrange topics in a grid (multiple rows if needed)
      const topicsPerRow = Math.ceil(Math.sqrt(snapshot.topics.length * 2));
      const row = Math.floor(idx / topicsPerRow);
      const col = idx % topicsPerRow;

      nodes.push({
        id: `topic-${topic.name}`,
        type: "rosTopic",
        position: {
          x: col * (topicWidth + topicGap),
          y: topicY + row * (nodeHeight + topicGap),
        },
        data: {
          label: topic.name,
          isTopic: true,
          publisherCount: topic.publishers.length,
          subscriberCount: topic.subscribers.length,
          messageType: topic.type,
        },
      });
    });

    // Add edges: node -> topic (publish) and topic -> node (subscribe)
    snapshot.topics.forEach((topic) => {
      topic.publishers.forEach((nodeName) => {
        // Only add edge if node exists in our layout
        if (snapshot.nodes.some((n) => n.name === nodeName)) {
          edges.push({
            id: `pub-${nodeName}-${topic.name}`,
            source: `node-${nodeName}`,
            target: `topic-${topic.name}`,
            data: { type: "publish" },
          });
        }
      });

      topic.subscribers.forEach((nodeName) => {
        // Only add edge if node exists in our layout
        if (snapshot.nodes.some((n) => n.name === nodeName)) {
          edges.push({
            id: `sub-${topic.name}-${nodeName}`,
            source: `topic-${topic.name}`,
            target: `node-${nodeName}`,
            data: { type: "subscribe" },
          });
        }
      });
    });
  } else {
    // Simplified view: direct node-to-node edges
    const edgeSet = new Set<string>();

    snapshot.topics.forEach((topic) => {
      topic.publishers.forEach((pub) => {
        topic.subscribers.forEach((sub) => {
          if (pub !== sub) {
            // Only add edge if both nodes exist in our layout
            const pubExists = snapshot.nodes.some((n) => n.name === pub);
            const subExists = snapshot.nodes.some((n) => n.name === sub);

            if (pubExists && subExists) {
              const key = `${pub}->${sub}`;
              if (!edgeSet.has(key)) {
                edgeSet.add(key);
                edges.push({
                  id: `edge-${key}`,
                  source: `node-${pub}`,
                  target: `node-${sub}`,
                  data: { type: "publish" },
                });
              }
            }
          }
        });
      });
    });
  }

  return { nodes, edges };
}

/**
 * Push updated settings and restart refresh
 */
export function pushRqtConfigFromStore(): void {
  // Restart auto-refresh with new settings
  startAutoRefresh();
}
