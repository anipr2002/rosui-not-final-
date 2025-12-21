"use client";

import React, { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  useDiagnosticsStore,
  useLevelCounts,
  useOverallHealth,
  useFilteredComponents,
} from "@/lib/stores/diagnosticsStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { DiagnosticLevel, getLevelName } from "./types";
import { StatusCard, StatusCardGrid } from "./status-card";
import { DiagnosticLevelBadge, LevelDot } from "./diagnostic-level-badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Clock,
  Radio,
  ChevronDown,
  ChevronRight,
  Filter,
  Search,
  X,
} from "lucide-react";

type LevelFilter = DiagnosticLevel | "all";

export function OverviewPanel() {
  const levelCounts = useLevelCounts();
  const overallHealth = useOverallHealth();
  const lastUpdate = useDiagnosticsStore((s) => s.lastUpdate);
  const components = useFilteredComponents();
  const rawStatuses = useDiagnosticsStore((s) => s.rawStatuses);
  const isSubscribed = useDiagnosticsStore((s) => s.isSubscribed);
  const isConnected = useConnectionStore((s) => s.connectionState.isConnected);

  // Component list state
  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
  const [expandedComponents, setExpandedComponents] = useState<Set<string>>(
    new Set()
  );

  const totalComponents = Object.values(levelCounts).reduce((a, b) => a + b, 0);

  // Get critical issues (errors and warnings)
  const criticalIssues = components.filter(
    (c) => c.level === DiagnosticLevel.ERROR || c.level === DiagnosticLevel.WARN
  );

  // Filter components based on search and level
  const filteredComponents = useMemo(() => {
    return components.filter((c) => {
      if (levelFilter !== "all" && c.level !== levelFilter) {
        return false;
      }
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
    <div className="p-6 space-y-6">
      {/* Overall Health Card */}
      <div
        className={cn(
          "rounded-xl p-6 border",
          overallHealth === DiagnosticLevel.OK &&
            "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800",
          overallHealth === DiagnosticLevel.WARN &&
            "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800",
          overallHealth === DiagnosticLevel.ERROR &&
            "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800",
          overallHealth === DiagnosticLevel.STALE &&
            "bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700"
        )}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div
              className={cn(
                "p-3 rounded-full",
                overallHealth === DiagnosticLevel.OK &&
                  "bg-emerald-100 dark:bg-emerald-900/50",
                overallHealth === DiagnosticLevel.WARN &&
                  "bg-amber-100 dark:bg-amber-900/50",
                overallHealth === DiagnosticLevel.ERROR &&
                  "bg-red-100 dark:bg-red-900/50",
                overallHealth === DiagnosticLevel.STALE &&
                  "bg-gray-200 dark:bg-gray-700"
              )}
            >
              {overallHealth === DiagnosticLevel.OK && (
                <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400" />
              )}
              {overallHealth === DiagnosticLevel.WARN && (
                <AlertTriangle className="h-8 w-8 text-amber-600 dark:text-amber-400" />
              )}
              {overallHealth === DiagnosticLevel.ERROR && (
                <XCircle className="h-8 w-8 text-red-600 dark:text-red-400" />
              )}
              {overallHealth === DiagnosticLevel.STALE && (
                <Clock className="h-8 w-8 text-gray-500 dark:text-gray-400" />
              )}
            </div>
            <div>
              <h2 className="text-xl font-semibold text-foreground">
                System Health: {getLevelName(overallHealth)}
              </h2>
              <p className="text-sm text-muted-foreground">
                {totalComponents} component{totalComponents !== 1 ? "s" : ""}{" "}
                monitored
                {lastUpdate && (
                  <span className="ml-2">
                    · Last update {new Date(lastUpdate).toLocaleTimeString()}
                  </span>
                )}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Radio
              className={cn(
                "h-4 w-4",
                isSubscribed && isConnected
                  ? "text-emerald-500 animate-pulse"
                  : "text-muted-foreground"
              )}
            />
            <span className="text-sm text-muted-foreground">
              {isSubscribed && isConnected ? "Live" : "Not connected"}
            </span>
          </div>
        </div>
      </div>

      {/* Status Cards Grid */}
      <StatusCardGrid>
        <StatusCard
          title="OK"
          value={levelCounts[DiagnosticLevel.OK]}
          level={DiagnosticLevel.OK}
          subtitle="Components operating normally"
        />
        <StatusCard
          title="Warnings"
          value={levelCounts[DiagnosticLevel.WARN]}
          level={DiagnosticLevel.WARN}
          subtitle="Components with warnings"
        />
        <StatusCard
          title="Errors"
          value={levelCounts[DiagnosticLevel.ERROR]}
          level={DiagnosticLevel.ERROR}
          subtitle="Components with errors"
        />
        <StatusCard
          title="Stale"
          value={levelCounts[DiagnosticLevel.STALE]}
          level={DiagnosticLevel.STALE}
          subtitle="Components not reporting"
        />
      </StatusCardGrid>

      {/* Active Issues Alert */}
      {criticalIssues.length > 0 && (
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          {/* Inner card with alert styling */}
          <div className="rounded-lg overflow-hidden border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-900/20">
            <div className="divide-y divide-red-200 dark:divide-red-800/50">
              {criticalIssues.slice(0, 5).map((issue) => (
                <div
                  key={`alert-${issue.hardware_id}:${issue.name}`}
                  className="px-4 py-3 flex items-center gap-3"
                >
                  <LevelDot level={issue.level} pulse />
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">
                      {issue.name}
                    </div>
                    <div className="text-xs text-muted-foreground truncate">
                      {issue.message || "No message"}
                    </div>
                  </div>
                  <DiagnosticLevelBadge level={issue.level} size="sm" />
                </div>
              ))}
            </div>
          </div>
          {/* Footer */}
          <div className="px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-2 text-sm font-medium text-red-700 dark:text-red-400">
              <AlertTriangle className="h-4 w-4" />
              <span>Active Issues</span>
            </div>
            <span className="text-lg font-semibold text-red-700 dark:text-red-400 tabular-nums">
              {criticalIssues.length}
            </span>
          </div>
        </div>
      )}

      {/* Components List */}
      <div className="rounded-xl border border-border bg-white dark:bg-background overflow-hidden">
        {/* Components Header & Filters */}
        <div className="px-4 py-3 border-b border-border bg-muted/30 space-y-3">
          <h3 className="text-sm font-medium text-foreground flex items-center gap-2">
            <Activity className="h-4 w-4" />
            All Components ({filteredComponents.length})
          </h3>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search components..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 pr-9 h-8"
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
            <div className="flex gap-1 flex-wrap">
              {levelFilters.map((filter) => (
                <Button
                  key={filter.value}
                  variant={levelFilter === filter.value ? "default" : "outline"}
                  size="sm"
                  onClick={() => setLevelFilter(filter.value)}
                  className="h-6 text-xs"
                >
                  {filter.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {/* Components List */}
        <ScrollArea className="max-h-[400px]">
          <div className="divide-y divide-border">
            {filteredComponents.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground text-sm">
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
                  <div key={key}>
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
                      <div className="px-4 pb-4 pl-12 space-y-3 bg-muted/20">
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

      {/* Empty State */}
      {!isConnected && totalComponents === 0 && (
        <div className="rounded-xl border border-border bg-white dark:bg-background p-8 text-center">
          <Activity className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium text-foreground mb-2">
            No Diagnostics Data
          </h3>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            Connect to a ROS instance to start receiving diagnostics data. Make
            sure a node is publishing to the diagnostics topic.
          </p>
        </div>
      )}
    </div>
  );
}
