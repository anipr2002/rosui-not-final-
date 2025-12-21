"use client";

import React, { useEffect, useCallback } from "react";
import { cn } from "@/lib/utils";
import { useLifecycleStore } from "@/lib/stores/lifecycleStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { LifecycleNav } from "./lifecycle-nav";
import { SeriesPanel } from "./series-panel";
import { StateTransitionsChart } from "./state-transitions-chart";
import type { TransitionEventMessage } from "./types";
import { Radio, WifiOff as RadioOff } from "lucide-react";

interface LifecycleDisplayProps {
  activeTab?: "overview" | "settings";
  children?: React.ReactNode;
}

export function LifecycleDisplay({
  activeTab = "overview",
  children,
}: LifecycleDisplayProps) {
  const series = useLifecycleStore((s) => s.series);
  const addTransition = useLifecycleStore((s) => s.addTransition);
  const setSubscribed = useLifecycleStore((s) => s.setSubscribed);
  const isSubscribed = useLifecycleStore((s) => s.isSubscribed);
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  // Generate unique ID for events
  const generateEventId = useCallback(() => {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }, []);

  // Subscribe to all enabled series topics
  useEffect(() => {
    if (!isConnected) {
      setSubscribed(false);
      return;
    }

    const enabledSeries = series.filter((s) => s.enabled);

    if (enabledSeries.length === 0) {
      setSubscribed(false);
      return;
    }

    const unsubscribers: (() => void)[] = [];

    try {
      for (const s of enabledSeries) {
        const unsubscribe = connectionManager.subscribeToTopic(
          "primary",
          s.messagePath,
          "lifecycle_msgs/msg/TransitionEvent",
          (message) => {
            const transitionMsg = message as TransitionEventMessage;

            // Extract state based on series config
            const timestamp =
              s.timestampField === "header_stamp"
                ? transitionMsg.timestamp.sec * 1000 +
                  transitionMsg.timestamp.nanosec / 1e6
                : Date.now();

            addTransition(s.id, {
              id: generateEventId(),
              timestamp,
              startState: transitionMsg.start_state.id,
              goalState: transitionMsg.goal_state.id,
              transitionId: transitionMsg.transition.id,
            });
          },
          {
            throttleRate: 30,
            priority: "medium",
          }
        );

        unsubscribers.push(unsubscribe);
      }

      setSubscribed(true);

      return () => {
        unsubscribers.forEach((unsub) => unsub());
        setSubscribed(false);
      };
    } catch (error) {
      console.error("Failed to subscribe to lifecycle topics:", error);
      setSubscribed(false);
    }
  }, [isConnected, series, addTransition, setSubscribed, generateEventId]);

  // Count enabled series
  const enabledCount = series.filter((s) => s.enabled).length;

  return (
    <div className="flex flex-col h-full">
      {/* Navigation */}
      <LifecycleNav />

      {/* Connection status banner */}
      {!isConnected && (
        <div className="px-4 py-2 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-sm flex items-center gap-2 border-b border-amber-200 dark:border-amber-800">
          <RadioOff className="h-4 w-4" />
          Not connected to ROS. Connect to start receiving lifecycle events.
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
            <>Monitoring {enabledCount} series</>
          ) : enabledCount > 0 ? (
            "Subscribing..."
          ) : (
            "No series configured. Add a series in Settings."
          )}
        </div>
      )}

      {/* Tab Content */}
      <div className="flex-1 overflow-hidden bg-[#f9f9fb] dark:bg-background">
        {children || (
          <div className="flex h-full">
            {/* Left sidebar - Series panel */}
            <div className="w-[280px] border-r border-border bg-background overflow-y-auto">
              <SeriesPanel />
            </div>

            {/* Main content - Chart */}
            <div className="flex-1 overflow-hidden p-4">
              <StateTransitionsChart />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
