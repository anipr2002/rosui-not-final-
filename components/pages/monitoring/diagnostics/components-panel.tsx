"use client";

import React, { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  useDiagnosticsStore,
  useFilteredComponents,
} from "@/lib/stores/diagnosticsStore";
import { DiagnosticLevel, getLevelName } from "./types";
import { DiagnosticLevelBadge, LevelDot } from "./diagnostic-level-badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { ChevronDown, ChevronRight, Filter, Search, X } from "lucide-react";

type LevelFilter = DiagnosticLevel | "all";

export function ComponentsPanel() {
  const components = useFilteredComponents();
  const rawStatuses = useDiagnosticsStore((s) => s.rawStatuses);

  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
  const [expandedComponents, setExpandedComponents] = useState<Set<string>>(
    new Set()
  );

  // Filter components based on search and level
  const filteredComponents = useMemo(() => {
    return components.filter((c) => {
      // Level filter
      if (levelFilter !== "all" && c.level !== levelFilter) {
        return false;
      }

      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          c.name.toLowerCase().includes(query) ||
          c.hardware_id.toLowerCase().includes(query) ||
          c.message.toLowerCase().includes(query)
        );
      }

      return true;
    });
  }, [components, searchQuery, levelFilter]);

  // Get full status details for a component
  const getStatusDetails = (hardwareId: string, name: string) => {
    return rawStatuses.find(
      (s) => s.hardware_id === hardwareId && s.name === name
    );
  };

  const toggleExpanded = (key: string) => {
    setExpandedComponents((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const levelFilters: { value: LevelFilter; label: string }[] = [
    { value: "all", label: "All" },
    { value: DiagnosticLevel.ERROR, label: "Errors" },
    { value: DiagnosticLevel.WARN, label: "Warnings" },
    { value: DiagnosticLevel.OK, label: "OK" },
    { value: DiagnosticLevel.STALE, label: "Stale" },
  ];

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="p-4 border-b border-border bg-background space-y-3">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search components..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-9"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Level Filters */}
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <div className="flex gap-1">
            {levelFilters.map((filter) => (
              <Button
                key={filter.value}
                variant={levelFilter === filter.value ? "default" : "outline"}
                size="sm"
                onClick={() => setLevelFilter(filter.value)}
                className="h-7 text-xs"
              >
                {filter.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Results count */}
        <div className="text-xs text-muted-foreground">
          Showing {filteredComponents.length} of {components.length} components
        </div>
      </div>

      {/* Components List */}
      <ScrollArea className="flex-1">
        <div className="divide-y divide-border">
          {filteredComponents.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              {components.length === 0
                ? "No diagnostic components received yet."
                : "No components match your filters."}
            </div>
          ) : (
            filteredComponents.map((component) => {
              const key = `${component.hardware_id}:${component.name}`;
              const isExpanded = expandedComponents.has(key);
              const details = getStatusDetails(
                component.hardware_id,
                component.name
              );

              return (
                <div key={key} className="bg-white dark:bg-background">
                  {/* Component Header */}
                  <button
                    onClick={() => toggleExpanded(key)}
                    className="w-full px-4 py-3 flex items-center gap-3 hover:bg-muted/50 transition-colors text-left"
                  >
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    )}
                    <LevelDot level={component.level} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">
                        {component.name}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {component.hardware_id || "No hardware ID"}
                      </div>
                    </div>
                    <DiagnosticLevelBadge level={component.level} size="sm" />
                  </button>

                  {/* Expanded Content */}
                  {isExpanded && details && (
                    <div className="px-4 pb-4 pl-12 space-y-3">
                      {/* Message */}
                      <div>
                        <div className="text-xs font-medium text-muted-foreground mb-1">
                          Message
                        </div>
                        <div className="text-sm text-foreground bg-muted/50 rounded-md p-2">
                          {component.message || "No message"}
                        </div>
                      </div>

                      {/* Key-Value Pairs */}
                      {details.values.length > 0 && (
                        <div>
                          <div className="text-xs font-medium text-muted-foreground mb-2">
                            Values ({details.values.length})
                          </div>
                          <div className="bg-muted/50 rounded-md overflow-hidden">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="border-b border-border">
                                  <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">
                                    Key
                                  </th>
                                  <th className="text-left px-3 py-2 text-xs font-medium text-muted-foreground">
                                    Value
                                  </th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-border">
                                {details.values.map((kv, idx) => (
                                  <tr key={idx}>
                                    <td className="px-3 py-2 font-mono text-xs text-foreground">
                                      {kv.key}
                                    </td>
                                    <td className="px-3 py-2 font-mono text-xs text-muted-foreground">
                                      {kv.value}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* Last Updated */}
                      <div className="text-xs text-muted-foreground">
                        Last updated:{" "}
                        {new Date(component.lastUpdated).toLocaleTimeString()}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
