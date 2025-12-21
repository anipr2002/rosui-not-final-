"use client";

import React, { useMemo } from "react";
import { cn } from "@/lib/utils";
import { useRqtGraphStore } from "@/lib/stores/rqtGraphStore";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { ArrowUp, ArrowDown, Circle, Layers } from "lucide-react";

function TruncatedText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn("truncate block max-w-full", className)}>
          {text}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[300px] break-all">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

export function RqtGraphInspector() {
  const snapshot = useRqtGraphStore((s) => s.snapshot);
  const selectedNode = useRqtGraphStore((s) => s.selectedNode);
  const selectedTopic = useRqtGraphStore((s) => s.selectedTopic);
  const setSelectedNode = useRqtGraphStore((s) => s.setSelectedNode);
  const setSelectedTopic = useRqtGraphStore((s) => s.setSelectedTopic);

  // Get selected node data
  const nodeData = useMemo(() => {
    if (!snapshot || !selectedNode) return null;
    return snapshot.nodes.find((n) => n.name === selectedNode) ?? null;
  }, [snapshot, selectedNode]);

  // Get selected topic data
  const topicData = useMemo(() => {
    if (!snapshot || !selectedTopic) return null;
    return snapshot.topics.find((t) => t.name === selectedTopic) ?? null;
  }, [snapshot, selectedTopic]);

  if (!snapshot) {
    return (
      <div className="w-[340px] border-l border-border bg-background flex-shrink-0 overflow-auto sticky top-0 max-h-screen">
        <div className="p-4 border-b border-border">
          <div className="text-sm font-medium text-foreground">Inspector</div>
          <div className="text-[13px] text-muted-foreground">
            Waiting for graph data...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-[340px] border-l border-border bg-background flex-shrink-0 overflow-auto sticky top-0 max-h-screen">
      <div className="p-4 border-b border-border">
        <div className="text-sm font-medium text-foreground">Inspector</div>
        <div className="text-[13px] text-muted-foreground">
          Select a node or topic to view details.
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Selected Node Details */}
        {nodeData && (
          <div className="rounded-md border p-3 space-y-3">
            <div className="flex items-center gap-2">
              <Circle className="h-4 w-4 text-emerald-500 fill-current" />
              <div className="text-xs text-muted-foreground">Selected Node</div>
            </div>
            <div className="font-mono text-sm overflow-hidden">
              <TruncatedText text={nodeData.name} />
            </div>

            <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
              <div className="text-muted-foreground">namespace</div>
              <div className="font-mono overflow-hidden">
                <TruncatedText text={nodeData.namespace || "/"} />
              </div>
              <div className="text-muted-foreground">publishers</div>
              <div className="font-mono">{nodeData.publishers.length}</div>
              <div className="text-muted-foreground">subscribers</div>
              <div className="font-mono">{nodeData.subscribers.length}</div>
            </div>

            {/* Publishers list */}
            {nodeData.publishers.length > 0 && (
              <div className="mt-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                  <ArrowUp className="h-3 w-3 text-emerald-500" />
                  Publishes to
                </div>
                <div className="max-h-[120px] overflow-auto rounded-md border divide-y divide-border">
                  {nodeData.publishers.map((topic) => (
                    <button
                      key={topic}
                      onClick={() => {
                        setSelectedNode(null);
                        setSelectedTopic(topic);
                      }}
                      className="w-full px-2 py-1.5 text-left font-mono text-[12px] hover:bg-accent/50 truncate"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Subscribers list */}
            {nodeData.subscribers.length > 0 && (
              <div className="mt-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                  <ArrowDown className="h-3 w-3 text-blue-500" />
                  Subscribes to
                </div>
                <div className="max-h-[120px] overflow-auto rounded-md border divide-y divide-border">
                  {nodeData.subscribers.map((topic) => (
                    <button
                      key={topic}
                      onClick={() => {
                        setSelectedNode(null);
                        setSelectedTopic(topic);
                      }}
                      className="w-full px-2 py-1.5 text-left font-mono text-[12px] hover:bg-accent/50 truncate"
                    >
                      {topic}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Selected Topic Details */}
        {topicData && (
          <div className="rounded-md border p-3 space-y-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-violet-500" />
              <div className="text-xs text-muted-foreground">
                Selected Topic
              </div>
            </div>
            <div className="font-mono text-sm overflow-hidden">
              <TruncatedText text={topicData.name} />
            </div>

            <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
              <div className="text-muted-foreground">type</div>
              <div className="font-mono text-[12px] overflow-hidden">
                <TruncatedText text={topicData.type} />
              </div>
              <div className="text-muted-foreground">publishers</div>
              <div className="font-mono">{topicData.publishers.length}</div>
              <div className="text-muted-foreground">subscribers</div>
              <div className="font-mono">{topicData.subscribers.length}</div>
            </div>

            {/* Publishers list */}
            {topicData.publishers.length > 0 && (
              <div className="mt-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                  <ArrowUp className="h-3 w-3 text-emerald-500" />
                  Publishers
                </div>
                <div className="max-h-[100px] overflow-auto rounded-md border divide-y divide-border">
                  {topicData.publishers.map((node) => (
                    <button
                      key={node}
                      onClick={() => {
                        setSelectedTopic(null);
                        setSelectedNode(node);
                      }}
                      className="w-full px-2 py-1.5 text-left font-mono text-[12px] hover:bg-accent/50 truncate"
                    >
                      {node}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Subscribers list */}
            {topicData.subscribers.length > 0 && (
              <div className="mt-3">
                <div className="flex items-center gap-1 text-xs text-muted-foreground mb-2">
                  <ArrowDown className="h-3 w-3 text-blue-500" />
                  Subscribers
                </div>
                <div className="max-h-[100px] overflow-auto rounded-md border divide-y divide-border">
                  {topicData.subscribers.map((node) => (
                    <button
                      key={node}
                      onClick={() => {
                        setSelectedTopic(null);
                        setSelectedNode(node);
                      }}
                      className="w-full px-2 py-1.5 text-left font-mono text-[12px] hover:bg-accent/50 truncate"
                    >
                      {node}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Empty state */}
        {!nodeData && !topicData && (
          <div className="rounded-md border p-3 text-center">
            <div className="text-sm text-muted-foreground">
              Select a node or topic to view details
            </div>
          </div>
        )}

        {/* Stats */}
        <div className="rounded-md border p-3">
          <div className="text-xs text-muted-foreground mb-2">
            Graph Statistics
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-2xl font-semibold tabular-nums">
                {snapshot.stats.nodeCount}
              </div>
              <div className="text-xs text-muted-foreground">nodes</div>
            </div>
            <div>
              <div className="text-2xl font-semibold tabular-nums">
                {snapshot.stats.topicCount}
              </div>
              <div className="text-xs text-muted-foreground">topics</div>
            </div>
            <div className="col-span-2">
              <div className="text-2xl font-semibold tabular-nums">
                {snapshot.stats.connectionCount}
              </div>
              <div className="text-xs text-muted-foreground">connections</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
