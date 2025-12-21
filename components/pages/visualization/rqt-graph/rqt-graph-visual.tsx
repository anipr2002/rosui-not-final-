"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useEdgesState,
  useNodesState,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import "./rqt-graph.css";

import { Button } from "@/components/ui/button";
import { useRqtGraphStore } from "@/lib/stores/rqtGraphStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { buildGraphLayout, refreshRqtGraph } from "@/lib/rqt-graph/client";
import { getBaseName } from "@/lib/rqt-graph/types";
import { RefreshCw, ArrowUp, ArrowDown } from "lucide-react";

// Custom node component for ROS nodes
function RosNodeComponent({
  data,
  selected,
}: {
  data: {
    label: string;
    namespace?: string;
    publisherCount?: number;
    subscriberCount?: number;
  };
  selected?: boolean;
}) {
  return (
    <div className="rosui-rqt-node" data-selected={String(!!selected)}>
      <Handle
        type="target"
        id="t"
        position={Position.Top}
        style={{ opacity: 0, width: 1, height: 1, border: "none" }}
      />
      <Handle
        type="source"
        id="s"
        position={Position.Bottom}
        style={{ opacity: 0, width: 1, height: 1, border: "none" }}
      />

      <div className="rosui-rqt-nodeLabel" title={data.label}>
        {getBaseName(data.label)}
      </div>
      <div className="rosui-rqt-nodeMeta">
        <span className="rosui-rqt-nodePubs">
          <ArrowUp className="h-3 w-3" />
          {data.publisherCount ?? 0}
        </span>
        <span className="rosui-rqt-nodeSubs">
          <ArrowDown className="h-3 w-3" />
          {data.subscriberCount ?? 0}
        </span>
      </div>
    </div>
  );
}

// Custom node component for ROS topics
function RosTopicComponent({
  data,
  selected,
}: {
  data: {
    label: string;
    messageType?: string;
    publisherCount?: number;
    subscriberCount?: number;
  };
  selected?: boolean;
}) {
  return (
    <div className="rosui-rqt-topic" data-selected={String(!!selected)}>
      <Handle
        type="target"
        id="t"
        position={Position.Top}
        style={{ opacity: 0, width: 1, height: 1, border: "none" }}
      />
      <Handle
        type="source"
        id="s"
        position={Position.Bottom}
        style={{ opacity: 0, width: 1, height: 1, border: "none" }}
      />

      <div className="truncate max-w-[120px]" title={data.label}>
        {getBaseName(data.label)}
      </div>
    </div>
  );
}

const nodeTypes = {
  rosNode: RosNodeComponent,
  rosTopic: RosTopicComponent,
} as any;

interface RqtGraphVisualProps {
  onNodeSelect?: (nodeName: string | null) => void;
  onTopicSelect?: (topicName: string | null) => void;
}

export function RqtGraphVisual({
  onNodeSelect,
  onTopicSelect,
}: RqtGraphVisualProps) {
  const snapshot = useRqtGraphStore((s) => s.snapshot);
  const settings = useRqtGraphStore((s) => s.settings);
  const isLoading = useRqtGraphStore((s) => s.isLoading);
  const setSelectedNode = useRqtGraphStore((s) => s.setSelectedNode);
  const setSelectedTopic = useRqtGraphStore((s) => s.setSelectedTopic);
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  // Track user-modified node positions (persisted across refreshes)
  const userPositionsRef = React.useRef<Map<string, { x: number; y: number }>>(
    new Map()
  );

  // Track structure key to detect when nodes are added/removed
  const prevStructureKeyRef = React.useRef<string>("");

  // Custom onNodesChange handler that tracks user drag positions
  const handleNodesChange = useCallback(
    (changes: any) => {
      // Track position changes from user dragging
      changes.forEach((change: any) => {
        if (
          change.type === "position" &&
          change.dragging === false &&
          change.position
        ) {
          // User finished dragging - save the position
          userPositionsRef.current.set(change.id, {
            x: change.position.x,
            y: change.position.y,
          });
        }
      });
      onNodesChange(changes);
    },
    [onNodesChange]
  );

  // Build layout when snapshot changes
  useEffect(() => {
    if (!snapshot) {
      setNodes([]);
      setEdges([]);
      prevStructureKeyRef.current = "";
      return;
    }

    const layout = buildGraphLayout(snapshot, settings);

    // Build structure key from node IDs
    const structureKey = layout.nodes
      .map((n) => n.id)
      .sort()
      .join("|");

    // Check if structure changed (nodes added/removed)
    const structureChanged = structureKey !== prevStructureKeyRef.current;

    const flowNodes: Node[] = layout.nodes.map((n) => {
      // Use user position if available and structure hasn't changed
      const userPos = userPositionsRef.current.get(n.id);
      const position = userPos && !structureChanged ? userPos : n.position;

      return {
        id: n.id,
        type: n.type,
        position,
        data: n.data,
        sourcePosition: Position.Bottom,
        targetPosition: Position.Top,
      };
    });

    const flowEdges: Edge[] = layout.edges.map((e) => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: "s",
      targetHandle: "t",
      className:
        e.data.type === "publish"
          ? "rosui-rqt-edgePublish"
          : "rosui-rqt-edgeSubscribe",
      type: "smoothstep",
      markerEnd: { type: MarkerType.ArrowClosed },
    }));

    // If structure changed, clear saved positions for removed nodes
    if (structureChanged) {
      const currentNodeIds = new Set(layout.nodes.map((n) => n.id));
      userPositionsRef.current.forEach((_, id) => {
        if (!currentNodeIds.has(id)) {
          userPositionsRef.current.delete(id);
        }
      });
      prevStructureKeyRef.current = structureKey;
    }

    setNodes(flowNodes);
    setEdges(flowEdges);
  }, [snapshot, settings, setNodes, setEdges]);

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: Node) => {
      if (node.id.startsWith("node-")) {
        const nodeName = node.id.replace("node-", "");
        setSelectedNode(nodeName);
        onNodeSelect?.(nodeName);
      } else if (node.id.startsWith("topic-")) {
        const topicName = node.id.replace("topic-", "");
        setSelectedTopic(topicName);
        onTopicSelect?.(topicName);
      }
    },
    [onNodeSelect, onTopicSelect, setSelectedNode, setSelectedTopic]
  );

  if (!snapshot) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="text-sm text-muted-foreground max-w-md px-4">
            {isLoading
              ? "Loading graph data..."
              : isConnected
                ? "Click refresh to load graph data."
                : "Connect first, then open this view to load graph data."}
          </div>
          {isConnected && !isLoading && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => refreshRqtGraph()}
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 flex flex-col">
      {/* Floating controls */}
      <div className="absolute top-4 left-4 z-10">
        <div className="flex items-center gap-3 bg-background/80 backdrop-blur-sm rounded-lg p-2 border shadow-sm">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshRqtGraph()}
            disabled={isLoading}
            className="h-8"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
          <div className="text-xs text-muted-foreground whitespace-nowrap">
            <span className="font-mono">{snapshot.stats.nodeCount}</span> nodes
            · <span className="font-mono">{snapshot.stats.topicCount}</span>{" "}
            topics
          </div>
        </div>
      </div>

      {/* ReactFlow graph */}
      <ReactFlow
        className="rosui-rqt-reactflow"
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={handleNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        fitView
        minZoom={0.1}
        maxZoom={2}
        nodesDraggable={true}
        nodesConnectable={false}
        elementsSelectable={true}
        nodeOrigin={[0.5, 0]}
      >
        <Background gap={20} size={1} />
        <Controls showInteractive={false} className="!bottom-4 !left-4" />
      </ReactFlow>
    </div>
  );
}
