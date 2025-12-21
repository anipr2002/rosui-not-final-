"use client";

import React, { useEffect } from "react";
import { RqtGraphNav } from "@/components/pages/visualization/rqt-graph/rqt-graph-nav";
import { RqtGraphList } from "@/components/pages/visualization/rqt-graph/rqt-graph-list";
import { RqtGraphVisual } from "@/components/pages/visualization/rqt-graph/rqt-graph-visual";
import { RqtGraphInspector } from "@/components/pages/visualization/rqt-graph/rqt-graph-inspector";
import { useRqtGraphStore } from "@/lib/stores/rqtGraphStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import {
  startAutoRefresh,
  stopAutoRefresh,
  refreshRqtGraph,
} from "@/lib/rqt-graph/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LayoutList, Network } from "lucide-react";

function RqtGraphHeader() {
  return (
    <div className="bg-background border-b border-border">
      <div className="px-6 py-4 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-foreground font-medium">RQT Graph</div>
          <div className="text-[13px] text-muted-foreground text-pretty max-w-[720px]">
            Visualize the ROS computation graph showing nodes, topics, and their
            connections. Toggle between list and graph views for different
            perspectives.
          </div>
        </div>
      </div>
    </div>
  );
}

function ViewModeToggle() {
  const viewMode = useRqtGraphStore((s) => s.viewMode);
  const setViewMode = useRqtGraphStore((s) => s.setViewMode);

  return (
    <div className="flex gap-1 p-1 bg-muted rounded-md">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setViewMode("list")}
        className={cn(
          "h-8 px-3 gap-2",
          viewMode === "list"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <LayoutList className="h-4 w-4" />
        List
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setViewMode("graph")}
        className={cn(
          "h-8 px-3 gap-2",
          viewMode === "graph"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground"
        )}
      >
        <Network className="h-4 w-4" />
        Graph
      </Button>
    </div>
  );
}

export default function RqtGraphPage() {
  const viewMode = useRqtGraphStore((s) => s.viewMode);
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  // Start auto-refresh when connected
  useEffect(() => {
    if (isConnected) {
      // Initial refresh
      refreshRqtGraph();
      // Start auto-refresh
      startAutoRefresh();
    }
    return () => {
      stopAutoRefresh();
    };
  }, [isConnected]);

  return (
    <div className="flex flex-col h-full">
      <RqtGraphNav />
      <RqtGraphHeader />

      {/* View mode toggle bar */}
      <div className="bg-background border-b border-border px-4 py-2">
        <ViewModeToggle />
      </div>

      {/* Main content */}
      <div className="flex flex-1 min-h-0 relative">
        {/* Main view area */}
        <div className="flex-1 relative">
          {viewMode === "list" ? <RqtGraphList /> : <RqtGraphVisual />}
        </div>

        {/* Inspector sidebar */}
        <RqtGraphInspector />
      </div>
    </div>
  );
}
