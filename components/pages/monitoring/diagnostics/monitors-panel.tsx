"use client";

import React, { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import {
  useDiagnosticsStore,
  useLevelCounts,
  useFilteredComponents,
} from "@/lib/stores/diagnosticsStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { DiagnosticLevel } from "./types";
import { StatusBar } from "./status-bar";
import { DiagnosticLevelBadge } from "./diagnostic-level-badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Search,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  Activity,
  MoreHorizontal,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type LevelFilter = DiagnosticLevel | "all";

interface MonitorsPanelProps {
  className?: string;
}

const statusBadgeLabels: Record<DiagnosticLevel, string> = {
  [DiagnosticLevel.OK]: "ACTIVE",
  [DiagnosticLevel.WARN]: "WARNING",
  [DiagnosticLevel.ERROR]: "ERROR",
  [DiagnosticLevel.STALE]: "STALE",
};

const statusBadgeStyles: Record<DiagnosticLevel, string> = {
  [DiagnosticLevel.OK]: "text-emerald-600 dark:text-emerald-400",
  [DiagnosticLevel.WARN]: "text-amber-600 dark:text-amber-400",
  [DiagnosticLevel.ERROR]: "text-red-600 dark:text-red-400",
  [DiagnosticLevel.STALE]: "text-gray-500 dark:text-gray-400",
};

export function MonitorsPanel({ className }: MonitorsPanelProps) {
  const levelCounts = useLevelCounts();
  const components = useFilteredComponents();
  const healthHistory = useDiagnosticsStore((s) => s.healthHistory);
  const rawStatuses = useDiagnosticsStore((s) => s.rawStatuses);
  const lastUpdate = useDiagnosticsStore((s) => s.lastUpdate);
  const isSubscribed = useDiagnosticsStore((s) => s.isSubscribed);
  const isConnected = useConnectionStore((s) => s.connectionState.isConnected);

  // State
  const [searchQuery, setSearchQuery] = useState("");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
  const [expandedComponents, setExpandedComponents] = useState<Set<string>>(
    new Set(),
  );

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const totalComponents = Object.values(levelCounts).reduce((a, b) => a + b, 0);

  // Filter components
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

  // Paginate
  const totalPages = Math.ceil(filteredComponents.length / itemsPerPage);
  const paginatedComponents = filteredComponents.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  // Get health history for a component - use current level as fallback
  const getComponentHistory = (
    hardwareId: string,
    name: string,
    currentLevel: DiagnosticLevel,
  ): DiagnosticLevel[] => {
    const key = `${hardwareId}:${name}`;
    const history = healthHistory.get(key);
    // If no history, return array filled with current level so bar shows current state
    if (!history || history.length === 0) {
      return Array(30).fill(currentLevel);
    }
    return history;
  };

  // Get status details for expanded view
  const getStatusDetails = (hardwareId: string, name: string) => {
    return rawStatuses.find(
      (s) => s.hardware_id === hardwareId && s.name === name,
    );
  };

  // Toggle expanded state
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

  // Format last checked time
  const formatLastChecked = () => {
    if (!lastUpdate) return "Never";
    const diff = Date.now() - lastUpdate;
    if (diff < 60000) return `${Math.floor(diff / 1000)} sec ago`;
    return `${Math.floor(diff / 60000)} min ago`;
  };

  return (
    // Outer container with Ceramic styling
    <div
      className={cn(
        "bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner",
        className,
      )}
    >
      {/* Header */}
      <div className="px-4 py-3">
        <div className="text-foreground font-medium">Monitors</div>
      </div>

      {/* Inner card */}
      <div className="bg-white dark:bg-background rounded-lg overflow-hidden">
        {/* Filter Tabs */}
        <div className="px-4 py-3 border-b border-border">
          {/* Level filter tabs */}
          <div className="flex items-center gap-1 mb-3 flex-wrap">
            <Button
              variant={levelFilter === "all" ? "default" : "ghost"}
              size="sm"
              className="h-7 rounded-full text-xs"
              onClick={() => setLevelFilter("all")}
            >
              All monitors
            </Button>
            <Button
              variant={
                levelFilter === DiagnosticLevel.ERROR ? "default" : "ghost"
              }
              size="sm"
              className={cn(
                "h-7 rounded-full text-xs gap-1.5",
                levelFilter !== DiagnosticLevel.ERROR &&
                  "hover:bg-red-50 dark:hover:bg-red-900/20",
              )}
              onClick={() => setLevelFilter(DiagnosticLevel.ERROR)}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
              Failing
              <span className="text-muted-foreground">
                {levelCounts[DiagnosticLevel.ERROR]}
              </span>
            </Button>
            <Button
              variant={levelFilter === DiagnosticLevel.OK ? "default" : "ghost"}
              size="sm"
              className={cn(
                "h-7 rounded-full text-xs gap-1.5",
                levelFilter !== DiagnosticLevel.OK &&
                  "hover:bg-emerald-50 dark:hover:bg-emerald-900/20",
              )}
              onClick={() => setLevelFilter(DiagnosticLevel.OK)}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              Compliant
              <span className="text-muted-foreground">
                {levelCounts[DiagnosticLevel.OK]}
              </span>
            </Button>
            <Button
              variant={
                levelFilter === DiagnosticLevel.STALE ? "default" : "ghost"
              }
              size="sm"
              className={cn(
                "h-7 rounded-full text-xs gap-1.5",
                levelFilter !== DiagnosticLevel.STALE &&
                  "hover:bg-gray-100 dark:hover:bg-gray-800",
              )}
              onClick={() => setLevelFilter(DiagnosticLevel.STALE)}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
              Inactive
              <span className="text-muted-foreground">
                {levelCounts[DiagnosticLevel.STALE]}
              </span>
            </Button>
          </div>

          {/* Search */}
          <div className="relative max-w-[300px]">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              placeholder="Search monitors..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 h-8 text-sm bg-background"
            />
          </div>
        </div>

        {/* Monitor List - No max height constraint */}
        <ScrollArea className="flex-1">
          {!isConnected && totalComponents === 0 ? (
            <div className="p-12 text-center">
              <Activity className="h-10 w-10 mx-auto text-muted-foreground/50 mb-3" />
              <h3 className="text-sm font-medium text-foreground mb-1">
                No Monitors
              </h3>
              <p className="text-xs text-muted-foreground">
                Connect to ROS to start receiving diagnostics
              </p>
            </div>
          ) : paginatedComponents.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground text-sm">
              No monitors match your filters
            </div>
          ) : (
            <div className="divide-y divide-border">
              {paginatedComponents.map((component) => {
                const key = `${component.hardware_id}:${component.name}`;
                const isExpanded = expandedComponents.has(key);
                const history = getComponentHistory(
                  component.hardware_id,
                  component.name,
                  component.level,
                );
                const details = getStatusDetails(
                  component.hardware_id,
                  component.name,
                );

                return (
                  <div key={key}>
                    {/* Monitor Row */}
                    <button
                      onClick={() => toggleExpanded(key)}
                      className="w-full px-4 py-4 hover:bg-muted/30 transition-colors text-left"
                    >
                      {/* Header: Name, Status */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="min-w-0 flex-1">
                          <div className="text-lg font-medium text-foreground">
                            {component.name}
                          </div>
                          <div className="text-sm font-mono text-muted-foreground truncate">
                            {component.hardware_id || "No hardware ID"}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={cn(
                              "text-xs font-semibold tracking-wide",
                              statusBadgeStyles[component.level],
                            )}
                          >
                            {statusBadgeLabels[component.level]}
                          </span>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-6 w-6"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem>View History</DropdownMenuItem>
                              <DropdownMenuItem>
                                Configure Alerts
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      </div>

                      {/* Status Bar - MUCH BIGGER */}
                      <div className="mb-3">
                        <StatusBar
                          history={history}
                          maxBars={50}
                          barHeight={28}
                          barWidth={4}
                          gap={2}
                          showTooltips={true}
                        />
                      </div>

                      {/* Message */}
                      <div className="flex items-center justify-between">
                        <span className="text-xs uppercase tracking-wide text-muted-foreground">
                          {component.message || "NO DATA"}
                        </span>
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </button>

                    {/* Expanded Content */}
                    {isExpanded && details && (
                      <div className="px-4 pb-4 space-y-3 bg-muted/20 border-t border-border/50">
                        {/* Message */}
                        <div className="pt-3">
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
              })}
            </div>
          )}
        </ScrollArea>
      </div>

      {/* Footer in outer container */}
      <div className="flex items-center justify-between px-4 py-2 text-xs text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <RefreshCw
            className={cn(
              "h-3 w-3",
              isSubscribed && isConnected && "animate-spin",
            )}
          />
          <span>LAST CHECKED: {formatLastChecked()}</span>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              <ChevronLeft className="h-3 w-3" />
            </Button>
            {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
              let pageNum: number;
              if (totalPages <= 5) {
                pageNum = i + 1;
              } else if (currentPage <= 3) {
                pageNum = i + 1;
              } else if (currentPage >= totalPages - 2) {
                pageNum = totalPages - 4 + i;
              } else {
                pageNum = currentPage - 2 + i;
              }
              return (
                <Button
                  key={pageNum}
                  variant={currentPage === pageNum ? "default" : "ghost"}
                  size="icon"
                  className="h-6 w-6 text-xs"
                  onClick={() => setCurrentPage(pageNum)}
                >
                  {pageNum}
                </Button>
              );
            })}
            {totalPages > 5 && currentPage < totalPages - 2 && (
              <>
                <span className="px-1">...</span>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6 text-xs"
                  onClick={() => setCurrentPage(totalPages)}
                >
                  {totalPages}
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
            >
              <ChevronRight className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
