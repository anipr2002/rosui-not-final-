"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { DiagnosticLevel, getLevelName } from "./types";
import { StatusBar } from "./status-bar";
import { MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";

interface MonitorCardProps {
  /** Component name */
  name: string;
  /** Hardware ID or description */
  description?: string;
  /** Current diagnostic level */
  level: DiagnosticLevel;
  /** Health history for status bar */
  history: DiagnosticLevel[];
  /** Status message */
  message?: string;
  /** Number of failing monitors (optional) */
  failingCount?: number;
  /** Total monitors (optional) */
  totalCount?: number;
  /** Asset count (optional) */
  assetCount?: number;
  /** Custom icon component */
  icon?: React.ReactNode;
  /** Click handler */
  onClick?: () => void;
  className?: string;
}

const statusBadgeStyles: Record<DiagnosticLevel, string> = {
  [DiagnosticLevel.OK]: "text-emerald-600 dark:text-emerald-400",
  [DiagnosticLevel.WARN]: "text-amber-600 dark:text-amber-400",
  [DiagnosticLevel.ERROR]: "text-red-600 dark:text-red-400",
  [DiagnosticLevel.STALE]: "text-gray-500 dark:text-gray-400",
};

const statusBadgeLabels: Record<DiagnosticLevel, string> = {
  [DiagnosticLevel.OK]: "ACTIVE",
  [DiagnosticLevel.WARN]: "WARNING",
  [DiagnosticLevel.ERROR]: "ERROR",
  [DiagnosticLevel.STALE]: "STALE",
};

/**
 * MonitorCard - Displays a single diagnostic component in a card format
 * Similar to the Mercury/GitHub/Atlassian cards in the reference design
 */
export function MonitorCard({
  name,
  description,
  level,
  history,
  message,
  failingCount,
  totalCount,
  assetCount,
  icon,
  onClick,
  className,
}: MonitorCardProps) {
  const hasFailures = failingCount !== undefined && failingCount > 0;

  return (
    <div
      className={cn(
        "px-4 py-3 bg-white dark:bg-background border-b border-border/50 last:border-b-0",
        "hover:bg-muted/30 transition-colors cursor-pointer",
        className,
      )}
      onClick={onClick}
    >
      {/* Header row: Icon, Name, Status Badge */}
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          {/* Icon */}
          {icon && (
            <div className="shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center">
              {icon}
            </div>
          )}

          {/* Name and Description */}
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-medium text-foreground truncate">
              {name}
            </h4>
            {description && (
              <p className="text-xs text-muted-foreground truncate">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* Status Badge & Menu */}
        <div className="flex items-center gap-2 shrink-0">
          <span
            className={cn(
              "text-xs font-semibold tracking-wide",
              statusBadgeStyles[level],
            )}
          >
            {statusBadgeLabels[level]}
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
              <DropdownMenuItem>View Details</DropdownMenuItem>
              <DropdownMenuItem>View History</DropdownMenuItem>
              <DropdownMenuItem>Configure Alerts</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Status Bar */}
      <div className="mb-2">
        <StatusBar history={history} maxBars={50} barHeight={14} />
      </div>

      {/* Footer row: Message and Asset Count */}
      <div className="flex items-center justify-between text-xs">
        <span
          className={cn(
            "uppercase tracking-wide",
            hasFailures
              ? "text-red-600 dark:text-red-400"
              : "text-muted-foreground",
          )}
        >
          {hasFailures && totalCount !== undefined
            ? `${failingCount} / ${totalCount} MONITORS FAILING`
            : message || "NO FAILING MONITORS"}
        </span>
        {assetCount !== undefined && (
          <span className="text-muted-foreground tabular-nums">
            {assetCount}_ASSETS
          </span>
        )}
      </div>
    </div>
  );
}

/**
 * MonitorCardSkeleton - Loading state for MonitorCard
 */
export function MonitorCardSkeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "px-4 py-3 bg-white dark:bg-background border-b border-border/50 animate-pulse",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <div className="flex items-center gap-3 flex-1">
          <div className="w-8 h-8 rounded-full bg-muted" />
          <div className="flex-1 space-y-1">
            <div className="h-4 w-32 bg-muted rounded" />
            <div className="h-3 w-24 bg-muted/70 rounded" />
          </div>
        </div>
        <div className="h-4 w-16 bg-muted rounded" />
      </div>
      <div className="h-3.5 bg-muted/50 rounded mb-2" />
      <div className="flex justify-between">
        <div className="h-3 w-40 bg-muted/50 rounded" />
        <div className="h-3 w-16 bg-muted/50 rounded" />
      </div>
    </div>
  );
}
