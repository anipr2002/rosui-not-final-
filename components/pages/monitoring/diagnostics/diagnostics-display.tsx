"use client";

import React, { useEffect } from "react";
import { cn } from "@/lib/utils";
import { useDiagnosticsStore } from "@/lib/stores/diagnosticsStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { DiagnosticsNav } from "./diagnostics-nav";
import { OverviewPanel } from "./overview-panel";
import type { DiagnosticArrayMessage, DiagnosticStatus } from "./types";
import { Radio, WifiOff as RadioOff } from "lucide-react";

interface DiagnosticsDisplayProps {
  activeTab?: "overview" | "hardware" | "network" | "settings";
  children?: React.ReactNode;
}

export function DiagnosticsDisplay({
  activeTab = "overview",
  children,
}: DiagnosticsDisplayProps) {
  const settings = useDiagnosticsStore((s) => s.settings);
  const addDiagnosticMessage = useDiagnosticsStore(
    (s) => s.addDiagnosticMessage
  );
  const setSubscribed = useDiagnosticsStore((s) => s.setSubscribed);
  const isSubscribed = useDiagnosticsStore((s) => s.isSubscribed);
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  // Subscribe to diagnostics topic
  useEffect(() => {
    if (!isConnected) {
      setSubscribed(false);
      return;
    }

    try {
      const unsubscribe = connectionManager.subscribeToTopic(
        "primary",
        settings.topic,
        "diagnostic_msgs/msg/DiagnosticArray",
        (message) => {
          const diagMsg = message as DiagnosticArrayMessage;
          if (diagMsg.status && Array.isArray(diagMsg.status)) {
            // Convert ROS message to our interface
            const statuses: DiagnosticStatus[] = diagMsg.status.map((s) => ({
              level: s.level,
              name: s.name,
              message: s.message,
              hardware_id: s.hardware_id,
              values: s.values || [],
            }));
            addDiagnosticMessage(statuses);
          }
        },
        {
          throttleRate: settings.refreshRate,
          priority: "medium",
        }
      );

      setSubscribed(true);

      return () => {
        unsubscribe();
        setSubscribed(false);
      };
    } catch (error) {
      console.error("Failed to subscribe to diagnostics:", error);
      setSubscribed(false);
    }
  }, [
    isConnected,
    settings.topic,
    settings.refreshRate,
    addDiagnosticMessage,
    setSubscribed,
  ]);

  return (
    <div className="flex flex-col h-full">
      {/* Navigation */}
      <DiagnosticsNav />

      {/* Connection status banner */}
      {!isConnected && (
        <div className="px-4 py-2 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-sm flex items-center gap-2 border-b border-amber-200 dark:border-amber-800">
          <RadioOff className="h-4 w-4" />
          Not connected to ROS. Connect to start receiving diagnostics.
        </div>
      )}

      {/* Subscription status bar */}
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
            </>
          ) : (
            "Subscribing..."
          )}
        </div>
      )}

      {/* Tab Content */}
      <div className="flex-1 overflow-auto bg-[#f9f9fb] dark:bg-background">
        {children || <OverviewPanel />}
      </div>
    </div>
  );
}
