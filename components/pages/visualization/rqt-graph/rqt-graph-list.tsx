"use client";

import React, { useMemo, useState } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { cn } from "@/lib/utils";
import { useRqtGraphStore } from "@/lib/stores/rqtGraphStore";
import {
  ChevronRight,
  Circle,
  ArrowUp,
  ArrowDown,
  RefreshCw,
} from "lucide-react";
import { refreshRqtGraph } from "@/lib/rqt-graph/client";
import { getBaseName } from "@/lib/rqt-graph/types";

interface RqtGraphListProps {
  onNodeSelect?: (nodeName: string | null) => void;
  onTopicSelect?: (topicName: string | null) => void;
}

export function RqtGraphList({
  onNodeSelect,
  onTopicSelect,
}: RqtGraphListProps) {
  const snapshot = useRqtGraphStore((s) => s.snapshot);
  const isLoading = useRqtGraphStore((s) => s.isLoading);
  const selectedNode = useRqtGraphStore((s) => s.selectedNode);
  const selectedTopic = useRqtGraphStore((s) => s.selectedTopic);
  const setSelectedNode = useRqtGraphStore((s) => s.setSelectedNode);
  const setSelectedTopic = useRqtGraphStore((s) => s.setSelectedTopic);
  const settings = useRqtGraphStore((s) => s.settings);

  const [searchQuery, setSearchQuery] = useState("");
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [viewTab, setViewTab] = useState<"nodes" | "topics">("nodes");

  // Filter and sort nodes
  const filteredNodes = useMemo(() => {
    if (!snapshot?.nodes) return [];
    const query = searchQuery.toLowerCase().trim();
    let nodes = snapshot.nodes;

    if (query) {
      nodes = nodes.filter(
        (n) =>
          n.name.toLowerCase().includes(query) ||
          n.publishers.some((p) => p.toLowerCase().includes(query)) ||
          n.subscribers.some((s) => s.toLowerCase().includes(query))
      );
    }

    return nodes.slice().sort((a, b) => a.name.localeCompare(b.name));
  }, [snapshot?.nodes, searchQuery]);

  // Filter and sort topics
  const filteredTopics = useMemo(() => {
    if (!snapshot?.topics) return [];
    const query = searchQuery.toLowerCase().trim();
    let topics = snapshot.topics;

    if (query) {
      topics = topics.filter(
        (t) =>
          t.name.toLowerCase().includes(query) ||
          t.type.toLowerCase().includes(query) ||
          t.publishers.some((p) => p.toLowerCase().includes(query)) ||
          t.subscribers.some((s) => s.toLowerCase().includes(query))
      );
    }

    return topics.slice().sort((a, b) => a.name.localeCompare(b.name));
  }, [snapshot?.topics, searchQuery]);

  // Group nodes by namespace
  const groupedNodes = useMemo(() => {
    const groups = new Map<string, typeof filteredNodes>();
    filteredNodes.forEach((node) => {
      const ns = node.namespace || "/";
      if (!groups.has(ns)) {
        groups.set(ns, []);
      }
      groups.get(ns)!.push(node);
    });
    return groups;
  }, [filteredNodes]);

  const toggleNodeExpanded = (nodeName: string) => {
    setExpandedNodes((prev) => {
      const next = new Set(prev);
      if (next.has(nodeName)) {
        next.delete(nodeName);
      } else {
        next.add(nodeName);
      }
      return next;
    });
  };

  const handleNodeClick = (nodeName: string) => {
    setSelectedNode(nodeName);
    onNodeSelect?.(nodeName);
  };

  const handleTopicClick = (topicName: string) => {
    setSelectedTopic(topicName);
    onTopicSelect?.(topicName);
  };

  if (!snapshot) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="text-sm text-muted-foreground">
            {isLoading ? "Loading graph data..." : "No graph data available"}
          </div>
          {!isLoading && (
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
    <div className="flex flex-col h-full">
      {/* Search and tabs */}
      <div className="p-4 border-b border-border space-y-3">
        <div className="flex items-center gap-2">
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search nodes or topics..."
            className="h-8 text-sm bg-background"
            spellCheck={false}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshRqtGraph()}
            disabled={isLoading}
            className="h-8 px-2"
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
          </Button>
        </div>

        {/* Tab switcher */}
        <div className="flex gap-1 p-1 bg-muted rounded-md">
          <button
            onClick={() => setViewTab("nodes")}
            className={cn(
              "flex-1 px-3 py-1.5 text-sm font-medium rounded transition-colors",
              viewTab === "nodes"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Nodes ({snapshot.stats.nodeCount})
          </button>
          <button
            onClick={() => setViewTab("topics")}
            className={cn(
              "flex-1 px-3 py-1.5 text-sm font-medium rounded transition-colors",
              viewTab === "topics"
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            Topics ({snapshot.stats.topicCount})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {viewTab === "nodes" ? (
          <div className="divide-y divide-border">
            {Array.from(groupedNodes.entries()).map(([namespace, nodes]) => (
              <div key={namespace}>
                {/* Namespace header */}
                <div className="px-4 py-2 bg-muted/50 text-xs font-medium text-muted-foreground">
                  {namespace}
                  <span className="ml-2 text-muted-foreground/70">
                    ({nodes.length})
                  </span>
                </div>

                {/* Nodes in namespace */}
                {nodes.map((node) => (
                  <Collapsible
                    key={node.name}
                    open={expandedNodes.has(node.name)}
                    onOpenChange={() => toggleNodeExpanded(node.name)}
                  >
                    <div
                      className={cn(
                        "border-b border-border/50 last:border-b-0",
                        selectedNode === node.name && "bg-accent/50"
                      )}
                    >
                      <CollapsibleTrigger asChild>
                        <button
                          className="w-full px-4 py-3 flex items-center gap-3 hover:bg-accent/30 transition-colors text-left"
                          onClick={() => handleNodeClick(node.name)}
                        >
                          <ChevronRight
                            className={cn(
                              "h-4 w-4 text-muted-foreground transition-transform",
                              expandedNodes.has(node.name) && "rotate-90"
                            )}
                          />
                          <Circle className="h-3 w-3 text-emerald-500 fill-current" />
                          <div className="flex-1 min-w-0">
                            <div className="font-mono text-sm truncate">
                              {getBaseName(node.name)}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                              <span className="flex items-center gap-1">
                                <ArrowUp className="h-3 w-3" />
                                {node.publishers.length} pub
                              </span>
                              <span className="flex items-center gap-1">
                                <ArrowDown className="h-3 w-3" />
                                {node.subscribers.length} sub
                              </span>
                            </div>
                          </div>
                        </button>
                      </CollapsibleTrigger>

                      <CollapsibleContent>
                        <div className="px-4 pb-3 pl-11 space-y-2">
                          {node.publishers.length > 0 && (
                            <div>
                              <div className="text-xs font-medium text-muted-foreground mb-1">
                                Publishes to:
                              </div>
                              <div className="space-y-1">
                                {node.publishers.map((topic) => (
                                  <button
                                    key={topic}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleTopicClick(topic);
                                    }}
                                    className="block w-full text-left font-mono text-xs px-2 py-1 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 truncate"
                                  >
                                    {topic}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                          {node.subscribers.length > 0 && (
                            <div>
                              <div className="text-xs font-medium text-muted-foreground mb-1">
                                Subscribes to:
                              </div>
                              <div className="space-y-1">
                                {node.subscribers.map((topic) => (
                                  <button
                                    key={topic}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleTopicClick(topic);
                                    }}
                                    className="block w-full text-left font-mono text-xs px-2 py-1 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 truncate"
                                  >
                                    {topic}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      </CollapsibleContent>
                    </div>
                  </Collapsible>
                ))}
              </div>
            ))}
          </div>
        ) : (
          <div className="divide-y divide-border">
            {filteredTopics.map((topic) => (
              <button
                key={topic.name}
                onClick={() => handleTopicClick(topic.name)}
                className={cn(
                  "w-full px-4 py-3 text-left hover:bg-accent/30 transition-colors",
                  selectedTopic === topic.name && "bg-accent/50"
                )}
              >
                <div className="font-mono text-sm truncate">{topic.name}</div>
                <div className="flex items-center justify-between mt-1">
                  {settings.showTopicTypes && (
                    <div className="text-xs text-muted-foreground truncate flex-1">
                      {topic.type}
                    </div>
                  )}
                  <div className="flex items-center gap-3 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <ArrowUp className="h-3 w-3 text-emerald-500" />
                      {topic.publishers.length}
                    </span>
                    <span className="flex items-center gap-1">
                      <ArrowDown className="h-3 w-3 text-blue-500" />
                      {topic.subscribers.length}
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
