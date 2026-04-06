"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  Handle,
  Position,
  MarkerType,
  type Node,
  type Edge,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { useTfStore } from "@/lib/stores/tfStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { useScene3DStore } from "@/lib/stores/scene3dStore";
import { startTfSubscriptions } from "@/lib/tf/client";
import type { TfGraphSnapshot, TfNodeData } from "@/lib/tf/types";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp, Network } from "lucide-react";

// ==================== Mini Node ====================

function MiniFrameNode({ data }: { data: TfNodeData }) {
  return (
    <div
      className={cn(
        "px-1.5 py-0.5 rounded border bg-card text-card-foreground border-border",
        "text-[9px] font-mono leading-tight truncate max-w-[100px]",
        data?.isRoot && "border-primary/60 bg-primary/10"
      )}
    >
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
      {data?.label}
    </div>
  );
}

const miniNodeTypes = { tfFrame: MiniFrameNode } as any;

// ==================== TF Snapshot Helpers ====================

function buildMiniNodes(snapshot: TfGraphSnapshot): Node[] {
  return snapshot.layout.nodes.map((n) => ({
    id: n.id,
    type: "tfFrame",
    position: n.position,
    data: n.data,
    sourcePosition: Position.Bottom,
    targetPosition: Position.Top,
  }));
}

function buildMiniEdges(snapshot: TfGraphSnapshot): Edge[] {
  return snapshot.layout.edges.map((e) => ({
    id: e.id,
    source: e.source,
    target: e.target,
    sourceHandle: "s",
    targetHandle: "t",
    type: "smoothstep",
    style: {
      stroke: e.data.stale
        ? "hsl(0 70% 50%)"
        : e.data.isStatic
          ? "hsl(220 10% 50%)"
          : "hsl(220 10% 40%)",
      strokeWidth: 1,
      strokeDasharray: e.data.isStatic ? "3 2" : undefined,
    },
    markerEnd: { type: MarkerType.ArrowClosed, width: 8, height: 8 },
  }));
}

// ==================== URDF XML Parser ====================

interface UrdfLink {
  name: string;
  parent: string | null;
  children: string[];
}

function parseUrdfTree(
  urdfXml: string
): { links: Map<string, UrdfLink>; roots: string[] } | null {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(urdfXml, "text/xml");
    const robotEl = doc.querySelector("robot");
    if (!robotEl) return null;

    const links = new Map<string, UrdfLink>();

    // Collect all links
    const linkEls = robotEl.querySelectorAll("link");
    for (const el of linkEls) {
      const name = el.getAttribute("name");
      if (name) {
        links.set(name, { name, parent: null, children: [] });
      }
    }

    // Process joints to build parent-child relationships
    const jointEls = robotEl.querySelectorAll("joint");
    for (const el of jointEls) {
      const parentEl = el.querySelector("parent");
      const childEl = el.querySelector("child");
      const parentName = parentEl?.getAttribute("link");
      const childName = childEl?.getAttribute("link");

      if (parentName && childName) {
        // Ensure both links exist in map
        if (!links.has(parentName)) {
          links.set(parentName, { name: parentName, parent: null, children: [] });
        }
        if (!links.has(childName)) {
          links.set(childName, { name: childName, parent: null, children: [] });
        }

        links.get(childName)!.parent = parentName;
        links.get(parentName)!.children.push(childName);
      }
    }

    // Find root links (no parent)
    const roots = Array.from(links.values())
      .filter((l) => l.parent === null)
      .map((l) => l.name);

    return { links, roots };
  } catch {
    return null;
  }
}

function layoutUrdfTree(
  links: Map<string, UrdfLink>,
  roots: string[]
): { nodes: Node[]; edges: Edge[] } {
  const nodes: Node[] = [];
  const edges: Edge[] = [];
  const nodeXSpacing = 90;
  const nodeYSpacing = 40;

  // BFS layout
  let xIndex = 0;
  const visited = new Set<string>();

  function layoutSubtree(
    linkName: string,
    depth: number,
    startX: number
  ): number {
    if (visited.has(linkName)) return startX;
    visited.add(linkName);

    const link = links.get(linkName);
    if (!link) return startX;

    const children = link.children.filter((c) => !visited.has(c));

    if (children.length === 0) {
      // Leaf node
      const data: TfNodeData = {
        label: linkName,
        parent: link.parent,
        childCount: 0,
        isRoot: link.parent === null,
      };
      nodes.push({
        id: linkName,
        type: "tfFrame",
        position: { x: startX * nodeXSpacing, y: depth * nodeYSpacing },
        data,
        sourcePosition: Position.Bottom,
        targetPosition: Position.Top,
      });
      return startX + 1;
    }

    // Layout children first to compute center
    let currentX = startX;
    const childXPositions: number[] = [];

    for (const child of children) {
      const childStartX = currentX;
      currentX = layoutSubtree(child, depth + 1, currentX);
      // Get center of this child's subtree
      childXPositions.push((childStartX + currentX - 1) / 2);

      // Create edge
      edges.push({
        id: `${linkName}->${child}`,
        source: linkName,
        target: child,
        sourceHandle: "s",
        targetHandle: "t",
        type: "smoothstep",
        style: {
          stroke: "hsl(220 10% 45%)",
          strokeWidth: 1,
        },
        markerEnd: { type: MarkerType.ArrowClosed, width: 8, height: 8 },
      });
    }

    // Place parent at center of children
    const centerX =
      childXPositions.length > 0
        ? (childXPositions[0] + childXPositions[childXPositions.length - 1]) / 2
        : startX;

    const data: TfNodeData = {
      label: linkName,
      parent: link.parent,
      childCount: children.length,
      isRoot: link.parent === null,
    };
    nodes.push({
      id: linkName,
      type: "tfFrame",
      position: { x: centerX * nodeXSpacing, y: depth * nodeYSpacing },
      data,
      sourcePosition: Position.Bottom,
      targetPosition: Position.Top,
    });

    return currentX;
  }

  let globalX = 0;
  for (const root of roots) {
    globalX = layoutSubtree(root, 0, globalX);
    globalX += 1; // Gap between disconnected trees
  }

  return { nodes, edges };
}

// ==================== Component ====================

export function TfTreeMinimap() {
  const snapshot = useTfStore((s) => s.snapshot);
  const isSubscribed = useTfStore((s) => s.isSubscribed);
  const isConnected = useConnectionStore((s) => s.connectionState.isConnected);
  const urdfLayers = useScene3DStore((s) => s.urdfLayers);

  const [isExpanded, setIsExpanded] = useState(false);

  // Track structure to avoid rebuilding on data-only changes
  const prevStructureKeyRef = useRef("");

  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);

  // Start TF subscriptions if connected
  useEffect(() => {
    if (!isSubscribed && isConnected) {
      startTfSubscriptions();
    }
  }, [isSubscribed, isConnected]);

  // Build URDF-based tree from uploaded files when no live TF
  const urdfTree = useMemo(() => {
    // Collect URDF content from enabled layers that have file content
    const enabledUrdfContents = urdfLayers
      .filter((l) => l.enabled && l.urdfFileContent)
      .map((l) => l.urdfFileContent!);

    if (enabledUrdfContents.length === 0) return null;

    // Parse each URDF and merge
    const allLinks = new Map<string, UrdfLink>();
    const allRoots: string[] = [];

    for (const content of enabledUrdfContents) {
      const parsed = parseUrdfTree(content);
      if (!parsed) continue;

      for (const [name, link] of parsed.links) {
        if (!allLinks.has(name)) {
          allLinks.set(name, link);
        }
      }
      allRoots.push(...parsed.roots);
    }

    if (allLinks.size === 0) return null;

    return layoutUrdfTree(allLinks, allRoots);
  }, [urdfLayers]);

  // Build structure key for live TF
  const tfStructureKey = useMemo(() => {
    if (!snapshot?.frames) return "";
    return snapshot.frames
      .map((f) => f.frame)
      .sort()
      .join("|");
  }, [snapshot?.frames]);

  // Build structure key for URDF tree
  const urdfStructureKey = useMemo(() => {
    if (!urdfTree) return "";
    return urdfTree.nodes
      .map((n) => n.id)
      .sort()
      .join("|");
  }, [urdfTree]);

  // Update nodes/edges: prefer live TF, fall back to URDF tree
  useEffect(() => {
    // Live TF data takes priority
    if (snapshot && snapshot.frames.length > 0) {
      const key = "tf:" + tfStructureKey;
      if (key !== prevStructureKeyRef.current) {
        setNodes(buildMiniNodes(snapshot));
        setEdges(buildMiniEdges(snapshot));
        prevStructureKeyRef.current = key;
      }
      return;
    }

    // Fall back to URDF-parsed tree
    if (urdfTree && urdfTree.nodes.length > 0) {
      const key = "urdf:" + urdfStructureKey;
      if (key !== prevStructureKeyRef.current) {
        setNodes(urdfTree.nodes);
        setEdges(urdfTree.edges);
        prevStructureKeyRef.current = key;
      }
      return;
    }

    // No data
    if (prevStructureKeyRef.current !== "") {
      setNodes([]);
      setEdges([]);
      prevStructureKeyRef.current = "";
    }
  }, [snapshot, tfStructureKey, urdfTree, urdfStructureKey]);

  const frameCount =
    snapshot && snapshot.frames.length > 0
      ? snapshot.frames.length
      : urdfTree
        ? urdfTree.nodes.length
        : 0;

  const sourceLabel =
    snapshot && snapshot.frames.length > 0 ? "TF Tree" : "URDF Tree";

  // Collapsed pill
  if (!isExpanded) {
    return (
      <div className="absolute top-4 right-4 z-10">
        <button
          onClick={() => setIsExpanded(true)}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5",
            "bg-black/60 text-white text-xs backdrop-blur-sm",
            "hover:bg-black/70 transition-colors",
            "border border-white/10"
          )}
        >
          <Network className="h-3 w-3" />
          <span className="font-mono">{frameCount}</span>
          <span className="text-white/70">
            {frameCount === 1 ? "link" : "links"}
          </span>
          <ChevronDown className="h-3 w-3 text-white/50" />
        </button>
      </div>
    );
  }

  // Expanded panel
  return (
    <div className="absolute top-4 right-4 z-10">
      <div
        className={cn(
          "rounded-lg border border-white/10 bg-black/70 backdrop-blur-sm",
          "overflow-hidden shadow-lg"
        )}
        style={{ width: 320, height: 240 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-white/10">
          <div className="flex items-center gap-1.5 text-xs text-white">
            <Network className="h-3 w-3" />
            <span>{sourceLabel}</span>
            <span className="text-white/50 font-mono">({frameCount})</span>
          </div>
          <button
            onClick={() => setIsExpanded(false)}
            className="text-white/50 hover:text-white transition-colors"
          >
            <ChevronUp className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Graph */}
        <div style={{ width: 320, height: 212 }}>
          {nodes.length > 0 ? (
            <ReactFlow
              nodes={nodes}
              edges={edges}
              nodeTypes={miniNodeTypes}
              fitView
              fitViewOptions={{ padding: 0.2 }}
              minZoom={0.02}
              maxZoom={4}
              nodesDraggable={false}
              nodesConnectable={false}
              elementsSelectable={false}
              panOnDrag
              zoomOnScroll
              zoomOnPinch
              zoomOnDoubleClick={false}
              preventScrolling
              nodeOrigin={[0.5, 0]}
              proOptions={{ hideAttribution: true }}
              style={{ background: "transparent" }}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-xs text-white/40">
              {isConnected
                ? "Waiting for TF data..."
                : "Upload a URDF or connect to ROS"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
