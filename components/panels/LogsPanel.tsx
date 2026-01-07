// components/panels/LogsPanel.tsx
// Logs panel adapter for the dashboard system

"use client";

import { useEffect, useCallback, useRef, useMemo } from "react";
import {
  LogsStoreProvider,
  useLogsPanelStore,
} from "@/lib/panels/PanelStoreContext";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { filterLogs } from "@/lib/stores/createLogsStore";
import type { PanelProps } from "@/lib/panels/types";
import type { LogsPanelSettings } from "./LogsPanelSettings";
import type {
  RosLogMessage,
  LogEntry,
  LogLevel,
  LOG_LEVEL,
} from "@/lib/logs/types";
import { ScrollText, Pause, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ==================== Inner Content Component ====================

interface LogsPanelContentProps {
  settings: LogsPanelSettings;
  source: "live" | "playback";
  connectionName?: string;
}

function LogsPanelContent({
  settings,
  source,
  connectionName,
}: LogsPanelContentProps) {
  const subscriptionRef = useRef<(() => void) | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const msgIdRef = useRef(0);

  // Get panel store
  const store = useLogsPanelStore();
  const logs = store((s) => s.logs);
  const filters = store((s) => s.filters);
  const isPaused = store((s) => s.isPaused);
  const isSubscribed = store((s) => s.isSubscribed);
  const storeSettings = store((s) => s.settings);
  const addLog = store((s) => s.addLog);
  const clearLogs = store((s) => s.clearLogs);
  const setSettings = store((s) => s.setSettings);
  const setPaused = store((s) => s.setPaused);
  const setSubscribed = store((s) => s.setSubscribed);

  // Connection state (for live mode)
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = source === "live" ? connectionState.isConnected : true;

  // Playback engine (for playback mode)
  const playbackEngine = usePlaybackStore((s) => s.engine);

  // Sync panel settings with store
  useEffect(() => {
    setSettings({
      topic: settings.topic,
      maxEntries: settings.maxEntries,
      autoScroll: settings.autoScroll,
    });
  }, [settings, setSettings]);

  // Convert ROS log level to string
  const levelToString = (level: number): LogLevel => {
    if (level <= 10) return "DEBUG";
    if (level <= 20) return "INFO";
    if (level <= 30) return "WARN";
    if (level <= 40) return "ERROR";
    return "FATAL";
  };

  // Handle log message callback
  const handleLogMessage = useCallback(
    (message: unknown) => {
      const msg = message as RosLogMessage;

      const entry: LogEntry = {
        id: `log-${msgIdRef.current++}`,
        timestamp: new Date(msg.stamp.sec * 1000 + msg.stamp.nanosec / 1e6),
        level: levelToString(msg.level),
        levelNum: msg.level,
        nodeName: msg.name,
        message: msg.msg,
        file: msg.file,
        function: msg.function,
        line: msg.line,
        raw: msg,
      };

      addLog(entry);
    },
    [addLog]
  );

  // Subscribe to rosout topic (live mode)
  useEffect(() => {
    if (source !== "live") return;

    if (!isConnected || !storeSettings.topic) {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
      return;
    }

    const unsub = connectionManager.subscribeToTopic(
      connectionName || "primary",
      storeSettings.topic,
      "rcl_interfaces/Log",
      handleLogMessage,
      {
        throttleRate: storeSettings.throttleRate,
        priority: "low",
      }
    );

    subscriptionRef.current = unsub;
    setSubscribed(true);

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
    };
  }, [
    source,
    isConnected,
    connectionName,
    storeSettings.topic,
    storeSettings.throttleRate,
    handleLogMessage,
    setSubscribed,
  ]);

  // Subscribe to rosout topic (playback mode)
  useEffect(() => {
    if (source !== "playback" || !playbackEngine) return;

    if (!storeSettings.topic) {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
      return;
    }

    const unsub = playbackEngine.subscribe(
      storeSettings.topic,
      "rcl_interfaces/Log",
      handleLogMessage
    );

    subscriptionRef.current = unsub;
    setSubscribed(true);

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
    };
  }, [
    source,
    playbackEngine,
    storeSettings.topic,
    handleLogMessage,
    setSubscribed,
  ]);

  // Auto-scroll to bottom
  useEffect(() => {
    if (storeSettings.autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs.length, storeSettings.autoScroll]);

  // Filter logs
  const filteredLogs = useMemo(
    () => filterLogs(logs, filters),
    [logs, filters]
  );

  const hasLogs = filteredLogs.length > 0;

  return (
    <div className="relative w-full h-full min-h-[200px] flex flex-col">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-2 py-1.5 border-b bg-muted/30">
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => setPaused(!isPaused)}
          >
            {isPaused ? (
              <Play className="h-4 w-4" />
            ) : (
              <Pause className="h-4 w-4" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={clearLogs}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
        <span className="text-xs text-muted-foreground">
          {filteredLogs.length} / {logs.length} entries
        </span>
      </div>

      {/* Log entries */}
      <div ref={scrollRef} className="flex-1 overflow-auto font-mono text-xs">
        {hasLogs ? (
          filteredLogs.map((log) => <LogEntryRow key={log.id} entry={log} />)
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <ScrollText className="h-8 w-8 mb-2 opacity-50" />
            <span className="text-sm">No log entries</span>
          </div>
        )}
      </div>

      {/* Paused indicator */}
      {isPaused && (
        <div className="absolute top-10 left-2 bg-amber-500/90 text-white px-2 py-1 rounded text-xs font-medium">
          Paused
        </div>
      )}

      {/* Status overlay */}
      {source === "live" && !isConnected && (
        <div className="absolute top-10 right-2 bg-amber-500/90 text-white px-2 py-1 rounded text-xs font-medium">
          Disconnected
        </div>
      )}
    </div>
  );
}

// ==================== Log Entry Row ====================

interface LogEntryRowProps {
  entry: LogEntry;
}

const levelColors: Record<LogLevel, string> = {
  DEBUG: "text-gray-500",
  INFO: "text-blue-500",
  WARN: "text-amber-500",
  ERROR: "text-red-500",
  FATAL: "text-red-700 font-bold",
};

const levelBgColors: Record<LogLevel, string> = {
  DEBUG: "bg-gray-500/10",
  INFO: "bg-blue-500/10",
  WARN: "bg-amber-500/10",
  ERROR: "bg-red-500/10",
  FATAL: "bg-red-500/20",
};

function LogEntryRow({ entry }: LogEntryRowProps) {
  const time = entry.timestamp.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
  });

  return (
    <div
      className={cn(
        "flex items-start gap-2 px-2 py-1 border-b border-border/30 hover:bg-muted/50",
        levelBgColors[entry.level]
      )}
    >
      <span className="text-muted-foreground shrink-0 w-[85px]">{time}</span>
      <span className={cn("shrink-0 w-12 uppercase", levelColors[entry.level])}>
        {entry.level}
      </span>
      <span className="text-muted-foreground shrink-0 max-w-[100px] truncate">
        {entry.nodeName}
      </span>
      <span className="flex-1 break-all">{entry.message}</span>
    </div>
  );
}

// ==================== Main Panel Component ====================

export function LogsPanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<LogsPanelSettings>) {
  return (
    <LogsStoreProvider key={panelId}>
      <LogsPanelContent
        settings={settings}
        source={source}
        connectionName={connectionName}
      />
    </LogsStoreProvider>
  );
}





