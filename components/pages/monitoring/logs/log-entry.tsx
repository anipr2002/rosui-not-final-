"use client";

import React from "react";
import { cn } from "@/lib/utils";
import type { LogEntry } from "@/lib/logs/types";
import {
  getLogLevelColor,
  formatTimestamp,
  formatSourceLocation,
} from "@/lib/logs/utils";
import { useLogsStore } from "@/lib/stores/logsStore";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ChevronRight } from "lucide-react";

interface LogEntryRowProps {
  entry: LogEntry;
  isExpanded: boolean;
  onToggle: () => void;
}

export function LogEntryRow({ entry, isExpanded, onToggle }: LogEntryRowProps) {
  const settings = useLogsStore((s) => s.settings);
  const colors = getLogLevelColor(entry.level);

  return (
    <Collapsible open={isExpanded} onOpenChange={onToggle}>
      <div
        className={cn(
          "border-b border-border/50 transition-colors",
          isExpanded && "bg-accent/30"
        )}
      >
        <CollapsibleTrigger asChild>
          <button
            className={cn(
              "w-full text-left px-4 py-2 transition-colors",
              "hover:bg-accent/30 focus:bg-accent/30 focus:outline-none"
            )}
          >
            <div className="flex items-start gap-3">
              {/* Expand chevron */}
              <ChevronRight
                className={cn(
                  "h-4 w-4 mt-0.5 shrink-0 text-muted-foreground transition-transform",
                  isExpanded && "rotate-90"
                )}
              />

              {/* Level Badge */}
              <span
                className={cn(
                  "shrink-0 px-1.5 py-0.5 text-[10px] font-medium rounded border",
                  colors.bg,
                  colors.text,
                  colors.border
                )}
              >
                {entry.level}
              </span>

              {/* Content */}
              <div className="flex-1 min-w-0 space-y-0.5">
                {/* Metadata row */}
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  {settings.showTimestamp && (
                    <span className="font-mono tabular-nums">
                      {formatTimestamp(entry.timestamp)}
                    </span>
                  )}
                  {settings.showNodeName && entry.nodeName && (
                    <span className="font-mono truncate max-w-[200px]">
                      {entry.nodeName}
                    </span>
                  )}
                  {settings.showSourceLocation && (
                    <span className="font-mono truncate max-w-[200px] text-muted-foreground/70">
                      {formatSourceLocation(entry)}
                    </span>
                  )}
                </div>

                {/* Message */}
                <div
                  className={cn(
                    "text-sm text-foreground",
                    !isExpanded && "line-clamp-2"
                  )}
                >
                  {entry.message}
                </div>
              </div>
            </div>
          </button>
        </CollapsibleTrigger>

        {/* Collapsible Details */}
        <CollapsibleContent>
          <div className="px-4 pb-3 pl-11 space-y-3">
            <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
              <div>
                <span className="text-xs text-muted-foreground">Level</span>
                <div className="font-medium">{entry.level}</div>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Node</span>
                <div className="font-mono truncate">
                  {entry.nodeName || "—"}
                </div>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Timestamp</span>
                <div className="font-mono tabular-nums">
                  {entry.timestamp.toLocaleString()}
                </div>
              </div>
              <div>
                <span className="text-xs text-muted-foreground">Source</span>
                <div className="font-mono text-xs truncate">
                  {entry.file || "—"}:{entry.function || "—"}:
                  {entry.line || "—"}
                </div>
              </div>
            </div>

            <div>
              <span className="text-xs text-muted-foreground">
                Full Message
              </span>
              <pre className="mt-1 p-2 bg-muted rounded text-sm whitespace-pre-wrap font-mono max-h-[200px] overflow-auto">
                {entry.message}
              </pre>
            </div>
          </div>
        </CollapsibleContent>
      </div>
    </Collapsible>
  );
}
