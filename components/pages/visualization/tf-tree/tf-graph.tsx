"use client";

import React, { useEffect, useMemo, useState } from "react";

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
import "./tf-graph.css";

import { Input } from "@/components/ui/input";
import { useTfStore } from "@/lib/stores/tfStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import type { TfGraphSnapshot, TfNodeData } from "@/lib/tf/types";

function FrameNode({ data }: { data: TfNodeData }) {
  return (
    <div className="rosui-tf-node" data-root={String(!!data?.isRoot)}>
      {/* Handles are required for edges. Keep them visually hidden but present. */}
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
      <div className="rosui-tf-nodeHeader">
        <div className="flex items-center justify-between gap-2">
          <div className="rosui-tf-nodeTitle">{data?.label}</div>
          {data?.isRoot && (
            <span className="rounded-full border px-2 py-0.5 text-[11px] text-muted-foreground">
              root
            </span>
          )}
        </div>
      </div>
      <div className="rosui-tf-nodeMeta">
        <div className="flex justify-between gap-3">
          <span>children</span>
          <span className="tabular-nums">{data?.childCount ?? 0}</span>
        </div>
        <div className="flex justify-between gap-3">
          <span>parent</span>
          <span className="font-mono text-[11px] text-muted-foreground">
            {data?.parent ?? "—"}
          </span>
        </div>
      </div>
    </div>
  );
}

// @xyflow/react NodeTypes typing has been strict across versions; keep runtime-safe.
const nodeTypes = { tfFrame: FrameNode } as any;

function buildFlowNodes(snapshot: TfGraphSnapshot): Node[] {
  return snapshot.layout.nodes.map((n) => ({
    id: n.id,
    type: "tfFrame",
    position: n.position,
    data: n.data,
    sourcePosition: Position.Bottom,
    targetPosition: Position.Top,
  }));
}

function buildFlowEdges(snapshot: TfGraphSnapshot): Edge[] {
  return snapshot.layout.edges.map((e) => {
    const cls = e.data.stale
      ? "rosui-tf-edgeStale"
      : e.data.isStatic
        ? "rosui-tf-edgeStatic"
        : "rosui-tf-edgeFresh";
    return {
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: "s",
      targetHandle: "t",
      className: cls,
      data: e.data,
      type: "smoothstep",
      markerEnd: { type: MarkerType.ArrowClosed },
    };
  });
}

interface TfGraphProps {
  onNodeSelect?: (frameId: string | null) => void;
}

export function TfGraph({ onNodeSelect }: TfGraphProps) {
  const snapshot = useTfStore((s) => s.snapshot);
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);

  const [selectedFrame, setSelectedFrame] = useState<string | null>(null);
  const [q, setQ] = useState("");

  const frameList = useMemo(() => {
    const frames = snapshot?.frames?.map((f) => f.frame) ?? [];
    return frames.slice().sort();
  }, [snapshot?.frames]);

  useEffect(() => {
    if (!snapshot) {
      setNodes([]);
      setEdges([]);
      return;
    }
    setNodes(buildFlowNodes(snapshot));
    setEdges(buildFlowEdges(snapshot));
    // If selection no longer exists, clear it.
    if (
      selectedFrame &&
      !snapshot.frames.some((f) => f.frame === selectedFrame)
    ) {
      setSelectedFrame(null);
      onNodeSelect?.(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot?.atMs]);

  const handleNodeClick = (_: React.MouseEvent, node: Node) => {
    setSelectedFrame(node.id);
    onNodeSelect?.(node.id);
  };

  const filteredFrames = useMemo(() => {
    if (!frameList.length) return [];
    const qq = q.trim().toLowerCase();
    if (!qq) return frameList.slice(0, 250);
    return frameList.filter((f) => f.toLowerCase().includes(qq)).slice(0, 250);
  }, [frameList, q]);

  if (!snapshot) {
    return (
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="text-sm text-muted-foreground max-w-md text-center px-4">
          {isConnected
            ? "Waiting for TF data… (make sure your TF topics are publishing and match TF Settings)."
            : "Connect first, then open this view to start TF subscriptions."}
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 flex flex-col">
      {/* Floating search bar */}
      <div className="absolute top-4 left-4 z-10">
        <div className="flex items-center gap-3 bg-background/80 backdrop-blur-sm rounded-lg p-2 border shadow-sm">
          <div className="w-[220px]">
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search frames…"
              className="h-8 text-sm bg-background"
              spellCheck={false}
              autoCapitalize="none"
              autoCorrect="off"
            />
          </div>
          <div className="text-xs text-muted-foreground whitespace-nowrap">
            <span className="font-mono">{filteredFrames.length}</span> /{" "}
            <span className="font-mono">{frameList.length}</span>
          </div>
        </div>
      </div>

      {/* ReactFlow graph */}
      <ReactFlow
        className="rosui-tf-reactflow"
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={handleNodeClick}
        fitView
        minZoom={0.1}
        maxZoom={2}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={true}
        onlyRenderVisibleElements
      >
        <Background gap={20} size={1} />
        <Controls showInteractive={false} className="!bottom-4 !left-4" />
      </ReactFlow>
    </div>
  );
}
