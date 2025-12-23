// components/panels/RqtGraphPanel.tsx
// RQT Graph panel adapter for the dashboard system

"use client";

import { useEffect, useCallback, useRef } from "react";
import {
  RqtGraphStoreProvider,
  useRqtGraphPanelStore,
} from "@/lib/panels/PanelStoreContext";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import type { PanelProps } from "@/lib/panels/types";
import type { RqtGraphPanelSettings } from "./RqtGraphPanelSettings";
import type { RqtNode, RqtTopic, RqtGraphSnapshot } from "@/lib/rqt-graph/types";
import { Network, RefreshCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ==================== Inner Content Component ====================

interface RqtGraphPanelContentProps {
  settings: RqtGraphPanelSettings;
  source: "live" | "playback";
  connectionName?: string;
}

function RqtGraphPanelContent({
  settings,
  source,
  connectionName,
}: RqtGraphPanelContentProps) {
  // Get panel store
  const store = useRqtGraphPanelStore();
  const storeSettings = store((s) => s.settings);
  const snapshot = store((s) => s.snapshot);
  const isLoading = store((s) => s.isLoading);
  const error = store((s) => s.error);
  const selectedNode = store((s) => s.selectedNode);
  const selectedTopic = store((s) => s.selectedTopic);
  const viewMode = store((s) => s.viewMode);
  const setSettings = store((s) => s.setSettings);
  const setSnapshot = store((s) => s.setSnapshot);
  const setLoading = store((s) => s.setLoading);
  const setError = store((s) => s.setError);
  const setSelectedNode = store((s) => s.setSelectedNode);
  const setSelectedTopic = store((s) => s.setSelectedTopic);
  const setViewMode = store((s) => s.setViewMode);

  // Connection state (for live mode)
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = source === "live" ? connectionState.isConnected : true;

  // Sync panel settings with store
  useEffect(() => {
    setSettings({
      refreshIntervalMs: settings.autoRefresh ? 5000 : 0,
    });
  }, [settings, setSettings]);

  // Fetch graph data
  const fetchGraphData = useCallback(async () => {
    if (source !== "live" || !isConnected) return;

    setLoading(true);
    setError(null);

    try {
      // Get nodes and topics
      const nodesResult = await connectionManager.getNodes(connectionName || "primary");
      const topicsResult = await connectionManager.getTopics(connectionName || "primary");

      // Build nodes with empty pub/sub info (basic version)
      const nodes: RqtNode[] = nodesResult.map((name: string) => ({
        name,
        namespace: name.split("/").slice(0, -1).join("/") || "/",
        publishers: [],
        subscribers: [],
      }));

      // Build topics
      const topics: RqtTopic[] = topicsResult.topics.map((name: string, i: number) => ({
        name,
        type: topicsResult.types[i] || "unknown",
        publishers: [],
        subscribers: [],
      }));

      const graphSnapshot: RqtGraphSnapshot = {
        nodes,
        topics,
        atMs: Date.now(),
        stats: {
          nodeCount: nodes.length,
          topicCount: topics.length,
          connectionCount: 0,
        },
      };

      setSnapshot(graphSnapshot);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch graph data");
    } finally {
      setLoading(false);
    }
  }, [source, isConnected, connectionName, setLoading, setError, setSnapshot]);

  // Initial fetch and auto-refresh
  useEffect(() => {
    if (source !== "live" || !isConnected) return;

    fetchGraphData();

    if (storeSettings.refreshIntervalMs > 0) {
      const interval = setInterval(fetchGraphData, storeSettings.refreshIntervalMs);
      return () => clearInterval(interval);
    }
  }, [source, isConnected, storeSettings.refreshIntervalMs, fetchGraphData]);

  const hasData = snapshot && (snapshot.nodes?.length > 0 || snapshot.topics?.length > 0);

  return (
    <div className="relative w-full h-full min-h-[200px] flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-3 py-2 border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <button
            className={cn(
              "px-2 py-1 text-xs rounded",
              viewMode === "list" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
            )}
            onClick={() => setViewMode("list")}
          >
            List
          </button>
          <button
            className={cn(
              "px-2 py-1 text-xs rounded",
              viewMode === "graph" ? "bg-primary text-primary-foreground" : "hover:bg-muted"
            )}
            onClick={() => setViewMode("graph")}
          >
            Graph
          </button>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={fetchGraphData}
          disabled={isLoading}
        >
          <RefreshCcw className={cn("h-4 w-4", isLoading && "animate-spin")} />
        </Button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-2">
        {error ? (
          <div className="flex flex-col items-center justify-center h-full text-red-500">
            <span className="text-sm">{error}</span>
          </div>
        ) : hasData ? (
          viewMode === "list" ? (
            <ListView
              snapshot={snapshot}
              selectedNode={selectedNode}
              selectedTopic={selectedTopic}
              onSelectNode={setSelectedNode}
              onSelectTopic={setSelectedTopic}
            />
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <span className="text-sm">Graph view not yet implemented</span>
            </div>
          )
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <Network className="h-8 w-8 mb-2 opacity-50" />
            <span className="text-sm">
              {isLoading ? "Loading..." : "No graph data"}
            </span>
          </div>
        )}
      </div>

      {/* Status overlay */}
      {source === "live" && !isConnected && (
        <div className="absolute top-10 right-2 bg-amber-500/90 text-white px-2 py-1 rounded text-xs font-medium">
          Disconnected
        </div>
      )}
    </div>
  );
}

// ==================== List View ====================

interface ListViewProps {
  snapshot: RqtGraphSnapshot;
  selectedNode: string | null;
  selectedTopic: string | null;
  onSelectNode: (node: string | null) => void;
  onSelectTopic: (topic: string | null) => void;
}

function ListView({
  snapshot,
  selectedNode,
  selectedTopic,
  onSelectNode,
  onSelectTopic,
}: ListViewProps) {
  return (
    <div className="grid grid-cols-2 gap-4 h-full">
      {/* Nodes */}
      <div className="space-y-1">
        <div className="text-xs font-medium text-muted-foreground mb-2">
          Nodes ({snapshot.nodes.length})
        </div>
        <div className="space-y-0.5">
          {snapshot.nodes.map((node) => (
            <div
              key={node.name}
              className={cn(
                "text-xs font-mono px-2 py-1 rounded cursor-pointer hover:bg-muted",
                selectedNode === node.name && "bg-primary/10 text-primary"
              )}
              onClick={() => onSelectNode(selectedNode === node.name ? null : node.name)}
            >
              {node.name}
            </div>
          ))}
        </div>
      </div>

      {/* Topics */}
      <div className="space-y-1">
        <div className="text-xs font-medium text-muted-foreground mb-2">
          Topics ({snapshot.topics.length})
        </div>
        <div className="space-y-0.5">
          {snapshot.topics.map((topic) => (
            <div
              key={topic.name}
              className={cn(
                "text-xs font-mono px-2 py-1 rounded cursor-pointer hover:bg-muted truncate",
                selectedTopic === topic.name && "bg-primary/10 text-primary"
              )}
              onClick={() => onSelectTopic(selectedTopic === topic.name ? null : topic.name)}
              title={`${topic.name} (${topic.type})`}
            >
              {topic.name}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ==================== Main Panel Component ====================

export function RqtGraphPanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<RqtGraphPanelSettings>) {
  return (
    <RqtGraphStoreProvider key={panelId}>
      <RqtGraphPanelContent
        settings={settings}
        source={source}
        connectionName={connectionName}
      />
    </RqtGraphStoreProvider>
  );
}
