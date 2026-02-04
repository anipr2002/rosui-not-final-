"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { DiagnosticLevel, getLevelName } from "./types";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface HistoryPoint {
  level: DiagnosticLevel;
  timestamp?: number;
  message?: string;
}

interface StatusBarProps {
  /** Array of levels or history points representing recent health history (newest last) */
  history: DiagnosticLevel[] | HistoryPoint[];
  /** Maximum number of bars to display */
  maxBars?: number;
  /** Height of the bars in pixels */
  barHeight?: number;
  /** Width of each bar in pixels */
  barWidth?: number;
  /** Gap between bars in pixels */
  gap?: number;
  /** Show tooltips on hover */
  showTooltips?: boolean;
  className?: string;
}

const levelColors: Record<DiagnosticLevel, string> = {
  [DiagnosticLevel.OK]: "bg-emerald-500",
  [DiagnosticLevel.WARN]: "bg-amber-500",
  [DiagnosticLevel.ERROR]: "bg-red-500",
  [DiagnosticLevel.STALE]: "bg-gray-300 dark:bg-gray-600",
};

const levelHoverColors: Record<DiagnosticLevel, string> = {
  [DiagnosticLevel.OK]: "hover:bg-emerald-400",
  [DiagnosticLevel.WARN]: "hover:bg-amber-400",
  [DiagnosticLevel.ERROR]: "hover:bg-red-400",
  [DiagnosticLevel.STALE]: "hover:bg-gray-400",
};

/**
 * Helper to normalize history to HistoryPoint format
 */
function normalizeHistory(
  history: DiagnosticLevel[] | HistoryPoint[],
): HistoryPoint[] {
  if (history.length === 0) return [];
  // Check if first item is an object (HistoryPoint) or number (DiagnosticLevel)
  if (typeof history[0] === "object" && "level" in history[0]) {
    return history as HistoryPoint[];
  }
  // Convert simple levels to HistoryPoint
  return (history as DiagnosticLevel[]).map((level) => ({ level }));
}

/**
 * StatusBar - Displays a row of vertical bars representing health history
 * Similar to the monitor visualization in the reference design
 */
export function StatusBar({
  history,
  maxBars = 40,
  barHeight = 16,
  barWidth = 3,
  gap = 2,
  showTooltips = true,
  className,
}: StatusBarProps) {
  const normalizedHistory = normalizeHistory(history);

  // Pad or trim history to match maxBars
  const bars: (HistoryPoint | null)[] = React.useMemo(() => {
    if (normalizedHistory.length >= maxBars) {
      return normalizedHistory.slice(-maxBars);
    }
    // Pad with empty slots on the left
    const padding: null[] = Array(maxBars - normalizedHistory.length).fill(
      null,
    );
    return [...padding, ...normalizedHistory];
  }, [normalizedHistory, maxBars]);

  const formatTime = (timestamp?: number) => {
    if (!timestamp) return null;
    return new Date(timestamp).toLocaleTimeString();
  };

  return (
    <div
      className={cn("flex items-center", className)}
      style={{ gap: `${gap}px` }}
      role="img"
      aria-label={`Health status: ${normalizedHistory.length} data points`}
    >
      {bars.map((point, index) => {
        const level = point?.level ?? null;
        const barElement = (
          <div
            key={index}
            className={cn(
              "rounded-full transition-colors cursor-default",
              level !== null
                ? cn(levelColors[level], levelHoverColors[level])
                : "bg-gray-200 dark:bg-gray-700/50",
            )}
            style={{
              height: `${barHeight}px`,
              width: `${barWidth}px`,
            }}
          />
        );

        // Only show tooltip if there's data and tooltips are enabled
        if (showTooltips && point && level !== null) {
          return (
            <Tooltip key={index} delayDuration={100}>
              <TooltipTrigger asChild>{barElement}</TooltipTrigger>
              <TooltipContent side="top" className="text-xs max-w-[200px]">
                <div className="space-y-1">
                  <div className="font-medium">{getLevelName(level)}</div>
                  {point.message && (
                    <div className="text-muted-foreground truncate">
                      {point.message}
                    </div>
                  )}
                  {point.timestamp && (
                    <div className="text-muted-foreground">
                      {formatTime(point.timestamp)}
                    </div>
                  )}
                </div>
              </TooltipContent>
            </Tooltip>
          );
        }

        return barElement;
      })}
    </div>
  );
}

/**
 * MiniStatusBar - Compact version for smaller spaces
 */
export function MiniStatusBar({
  history,
  maxBars = 30,
  className,
}: Omit<StatusBarProps, "barHeight" | "gap" | "barWidth">) {
  return (
    <StatusBar
      history={history}
      maxBars={maxBars}
      barHeight={12}
      barWidth={2}
      gap={1}
      showTooltips={false}
      className={className}
    />
  );
}

/**
 * StatusBarSkeleton - Loading state
 */
export function StatusBarSkeleton({
  maxBars = 40,
  barHeight = 16,
  barWidth = 3,
  gap = 2,
  className,
}: Omit<StatusBarProps, "history">) {
  return (
    <div
      className={cn("flex items-center animate-pulse", className)}
      style={{ gap: `${gap}px` }}
    >
      {Array(maxBars)
        .fill(null)
        .map((_, index) => (
          <div
            key={index}
            className="rounded-full bg-gray-200 dark:bg-gray-700/50"
            style={{
              height: `${barHeight}px`,
              width: `${barWidth}px`,
            }}
          />
        ))}
    </div>
  );
}
