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
import { MonitorsPanel } from "./monitors-panel";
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
    new Set(),
  );

  const totalComponents = Object.values(levelCounts).reduce((a, b) => a + b, 0);

  // Get critical issues (errors and warnings)
  const criticalIssues = components.filter(
    (c) =>
      c.level === DiagnosticLevel.ERROR || c.level === DiagnosticLevel.WARN,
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
      (s) => s.hardware_id === hardwareId && s.name === name,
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
      {/* <div
        className={cn(
          "rounded-xl p-6 border",
          overallHealth === DiagnosticLevel.OK &&
            "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800",
          overallHealth === DiagnosticLevel.WARN &&
            "bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-800",
          overallHealth === DiagnosticLevel.ERROR &&
            "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800",
          overallHealth === DiagnosticLevel.STALE &&
            "bg-gray-50 dark:bg-gray-800/50 border-gray-200 dark:border-gray-700",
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
                  "bg-gray-200 dark:bg-gray-700",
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
                  : "text-muted-foreground",
              )}
            />
            <span className="text-sm text-muted-foreground">
              {isSubscribed && isConnected ? "Live" : "Not connected"}
            </span>
          </div>
        </div>
      </div> */}

      {/* Monitors Panel - replaces Status Cards Grid */}
      <MonitorsPanel />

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

      {/* Components List - HIDDEN FOR NOW
      <div className="rounded-xl border border-border bg-white dark:bg-background overflow-hidden">
        ... component list code hidden ...
      </div>
      */}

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
