// components/panels/DiagnosticsPanel.tsx
// Diagnostics panel adapter for the dashboard system

"use client";

import { useEffect, useCallback, useRef } from "react";
import {
  DiagnosticsStoreProvider,
  useDiagnosticsPanelStore,
} from "@/lib/panels/PanelStoreContext";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import type { PanelProps } from "@/lib/panels/types";
import type { DiagnosticsPanelSettings } from "./DiagnosticsPanelSettings";
import type { DiagnosticStatus } from "@/components/pages/monitoring/diagnostics/types";
import { DiagnosticLevel } from "@/components/pages/monitoring/diagnostics/types";
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ==================== Inner Content Component ====================

interface DiagnosticsPanelContentProps {
  settings: DiagnosticsPanelSettings;
  source: "live" | "playback";
  connectionName?: string;
}

function DiagnosticsPanelContent({
  settings,
  source,
  connectionName,
}: DiagnosticsPanelContentProps) {
  const subscriptionRef = useRef<(() => void) | null>(null);

  // Get panel store
  const store = useDiagnosticsPanelStore();
  const storeSettings = store((s) => s.settings);
  const components = store((s) => s.components);
  const isSubscribed = store((s) => s.isSubscribed);
  const updateSettings = store((s) => s.updateSettings);
  const addDiagnosticMessage = store((s) => s.addDiagnosticMessage);
  const setSubscribed = store((s) => s.setSubscribed);
  const getLevelCounts = store((s) => s.getLevelCounts);

  // Connection state (for live mode)
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = source === "live" ? connectionState.isConnected : true;

  // Playback engine (for playback mode)
  const playbackEngine = usePlaybackStore((s) => s.engine);

  // Sync panel settings with store
  useEffect(() => {
    updateSettings({
      topic: settings.topic,
      showStale: settings.showStale,
    });
  }, [settings, updateSettings]);

  // Handle diagnostics message callback
  const handleDiagnosticsMessage = useCallback(
    (message: unknown) => {
      const msg = message as { status?: DiagnosticStatus[] };
      if (msg.status && Array.isArray(msg.status)) {
        addDiagnosticMessage(msg.status);
      }
    },
    [addDiagnosticMessage]
  );

  // Subscribe to diagnostics topic (live mode)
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
      "diagnostic_msgs/DiagnosticArray",
      handleDiagnosticsMessage,
      {
        throttleRate: storeSettings.refreshRate,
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
    storeSettings.refreshRate,
    handleDiagnosticsMessage,
    setSubscribed,
  ]);

  // Subscribe to diagnostics topic (playback mode)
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
      "diagnostic_msgs/DiagnosticArray",
      handleDiagnosticsMessage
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
    handleDiagnosticsMessage,
    setSubscribed,
  ]);

  // Get level counts
  const counts = getLevelCounts();
  const componentsList = Array.from(components.values()).filter(
    (c) => storeSettings.showStale || c.level !== DiagnosticLevel.STALE
  );

  const hasData = componentsList.length > 0;

  return (
    <div className="relative w-full h-full min-h-[200px] flex flex-col">
      {/* Summary bar */}
      <div className="flex items-center gap-4 px-3 py-2 border-b bg-muted/30 text-xs">
        <StatusBadge
          level={DiagnosticLevel.OK}
          count={counts[DiagnosticLevel.OK]}
        />
        <StatusBadge
          level={DiagnosticLevel.WARN}
          count={counts[DiagnosticLevel.WARN]}
        />
        <StatusBadge
          level={DiagnosticLevel.ERROR}
          count={counts[DiagnosticLevel.ERROR]}
        />
        {storeSettings.showStale && (
          <StatusBadge
            level={DiagnosticLevel.STALE}
            count={counts[DiagnosticLevel.STALE]}
          />
        )}
      </div>

      {/* Components list */}
      <div className="flex-1 overflow-auto">
        {hasData ? (
          <div className="divide-y divide-border/50">
            {componentsList.map((component) => (
              <ComponentRow
                key={`${component.hardware_id}:${component.name}`}
                component={component}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
            <Activity className="h-8 w-8 mb-2 opacity-50" />
            <span className="text-sm">No diagnostics data</span>
            <span className="text-xs mt-1 font-mono opacity-70">
              {storeSettings.topic}
            </span>
          </div>
        )}
      </div>

      {/* Status overlay */}
      {source === "live" && !isConnected && (
        <div className="absolute top-10 right-2 bg-amber-500/90 text-white px-2 py-1 rounded text-xs font-medium">
          Disconnected
        </div>
      )}
    </div>
  );
}

// ==================== Status Badge ====================

interface StatusBadgeProps {
  level: DiagnosticLevel;
  count: number;
}

const levelIcons: Record<DiagnosticLevel, React.ReactNode> = {
  [DiagnosticLevel.OK]: <CheckCircle2 className="h-3 w-3" />,
  [DiagnosticLevel.WARN]: <AlertTriangle className="h-3 w-3" />,
  [DiagnosticLevel.ERROR]: <XCircle className="h-3 w-3" />,
  [DiagnosticLevel.STALE]: <Clock className="h-3 w-3" />,
};

const levelStyles: Record<DiagnosticLevel, string> = {
  [DiagnosticLevel.OK]: "text-green-500",
  [DiagnosticLevel.WARN]: "text-amber-500",
  [DiagnosticLevel.ERROR]: "text-red-500",
  [DiagnosticLevel.STALE]: "text-gray-500",
};

function StatusBadge({ level, count }: StatusBadgeProps) {
  return (
    <div className={cn("flex items-center gap-1", levelStyles[level])}>
      {levelIcons[level]}
      <span className="font-medium">{count}</span>
    </div>
  );
}

// ==================== Component Row ====================

interface ComponentRowProps {
  component: {
    name: string;
    hardware_id: string;
    level: DiagnosticLevel;
    message: string;
    lastUpdated: number;
  };
}

function ComponentRow({ component }: ComponentRowProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 px-3 py-2 hover:bg-muted/50",
        component.level === DiagnosticLevel.ERROR && "bg-red-500/5",
        component.level === DiagnosticLevel.WARN && "bg-amber-500/5"
      )}
    >
      <div className={levelStyles[component.level]}>
        {levelIcons[component.level]}
      </div>
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium truncate">{component.name}</div>
        {component.hardware_id && (
          <div className="text-xs text-muted-foreground truncate">
            {component.hardware_id}
          </div>
        )}
      </div>
      <div className="text-xs text-muted-foreground max-w-[200px] truncate">
        {component.message}
      </div>
    </div>
  );
}

// ==================== Main Panel Component ====================

export function DiagnosticsPanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<DiagnosticsPanelSettings>) {
  return (
    <DiagnosticsStoreProvider key={panelId}>
      <DiagnosticsPanelContent
        settings={settings}
        source={source}
        connectionName={connectionName}
      />
    </DiagnosticsStoreProvider>
  );
}





