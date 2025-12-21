"use client";

import React, { useEffect, useRef, useCallback, useState } from "react";
import { cn } from "@/lib/utils";
import { useLogsStore, useFilteredLogs } from "@/lib/stores/logsStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { rosMessageToLogEntry } from "@/lib/logs/utils";
import type { RosLogMessage } from "@/lib/logs/types";
import { LogsToolbar } from "./logs-toolbar";
import { LogEntryRow } from "./log-entry";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { ArrowDown, Radio, WifiOff as RadioOff } from "lucide-react";

export function LogsDisplay() {
  const settings = useLogsStore((s) => s.settings);
  const addLog = useLogsStore((s) => s.addLog);
  const isPaused = useLogsStore((s) => s.isPaused);
  const isSubscribed = useLogsStore((s) => s.isSubscribed);
  const setSubscribed = useLogsStore((s) => s.setSubscribed);
  const filteredLogs = useFilteredLogs();
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  // Track expanded log entries
  const [expandedLogs, setExpandedLogs] = useState<Set<string>>(new Set());

  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [isAtBottom, setIsAtBottom] = React.useState(true);

  const toggleExpanded = useCallback((logId: string) => {
    setExpandedLogs((prev) => {
      const next = new Set(prev);
      if (next.has(logId)) {
        next.delete(logId);
      } else {
        next.add(logId);
      }
      return next;
    });
  }, []);

  // Auto-scroll effect
  useEffect(() => {
    if (settings.autoScroll && isAtBottom && !isPaused && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [filteredLogs.length, settings.autoScroll, isAtBottom, isPaused]);

  // Check if scrolled to bottom
  const handleScroll = useCallback((e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    const threshold = 50;
    const atBottom =
      target.scrollHeight - target.scrollTop - target.clientHeight < threshold;
    setIsAtBottom(atBottom);
  }, []);

  // Scroll to bottom button
  const scrollToBottom = useCallback(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  // Subscribe to /rosout topic
  useEffect(() => {
    if (!isConnected) {
      setSubscribed(false);
      return;
    }

    try {
      const unsubscribe = connectionManager.subscribeToTopic(
        "primary",
        settings.topic,
        "rcl_interfaces/msg/Log",
        (message) => {
          const logEntry = rosMessageToLogEntry(message as RosLogMessage);
          addLog(logEntry);
        },
        {
          throttleRate: settings.throttleRate,
          priority: "low",
        }
      );

      setSubscribed(true);

      return () => {
        unsubscribe();
        setSubscribed(false);
      };
    } catch (error) {
      console.error("Failed to subscribe to logs:", error);
      setSubscribed(false);
    }
  }, [
    isConnected,
    settings.topic,
    settings.throttleRate,
    addLog,
    setSubscribed,
  ]);

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <LogsToolbar />

      {/* Connection status banner */}
      {!isConnected && (
        <div className="px-4 py-2 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-sm flex items-center gap-2 border-b border-amber-200 dark:border-amber-800">
          <RadioOff className="h-4 w-4" />
          Not connected to ROS. Connect to start receiving logs.
        </div>
      )}

      {/* Subscription status */}
      {isConnected && (
        <div
          className={cn(
            "px-4 py-1.5 text-xs flex items-center gap-2 border-b border-border",
            isSubscribed
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-muted-foreground"
          )}
        >
          <Radio
            className={cn(
              "h-3 w-3",
              isSubscribed && "animate-pulse text-emerald-500"
            )}
          />
          {isSubscribed ? (
            <>
              Subscribed to <code className="font-mono">{settings.topic}</code>
              {isPaused && " (paused)"}
            </>
          ) : (
            "Subscribing..."
          )}
        </div>
      )}

      {/* Log list */}
      <div className="flex-1 relative overflow-hidden">
        <ScrollArea
          ref={scrollRef}
          className="h-full"
          onScrollCapture={handleScroll}
        >
          {filteredLogs.length === 0 ? (
            <div className="flex items-center justify-center h-full min-h-[200px] text-muted-foreground text-sm">
              {isConnected
                ? "No logs received yet. Waiting for messages..."
                : "Connect to ROS to start receiving logs."}
            </div>
          ) : (
            <div>
              {filteredLogs.map((log) => (
                <LogEntryRow
                  key={log.id}
                  entry={log}
                  isExpanded={expandedLogs.has(log.id)}
                  onToggle={() => toggleExpanded(log.id)}
                />
              ))}
              <div ref={bottomRef} className="h-1" />
            </div>
          )}
        </ScrollArea>

        {/* Scroll to bottom button */}
        {!isAtBottom && filteredLogs.length > 0 && (
          <Button
            variant="secondary"
            size="sm"
            className={cn(
              "absolute bottom-4 right-4 shadow-lg",
              "transition-all duration-300 ease-out"
            )}
            onClick={scrollToBottom}
          >
            <ArrowDown className="h-4 w-4 mr-2" />
            New logs
          </Button>
        )}
      </div>
    </div>
  );
}
