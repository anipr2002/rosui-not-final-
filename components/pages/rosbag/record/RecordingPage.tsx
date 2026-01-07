"use client";

import React, { useEffect } from "react";
import { TopicSelector } from "./TopicSelector";
import { RecordingControls } from "./RecordingControls";
import { RecordingStatus } from "./RecordingStatus";
import { RecordingActions } from "./RecordingActions";
import { useRecordingStore } from "@/lib/stores/recordingStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { Circle, Wifi, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function RecordingPage() {
  const status = useRecordingStore((s) => s.status);
  const initListeners = useRecordingStore((s) => s._initListeners);
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  // Initialize recording engine listeners on mount
  useEffect(() => {
    initListeners();
  }, [initListeners]);

  const isRecording = status === "recording";
  const isPaused = status === "paused";
  const isStopped = status === "stopped";
  const isActive = isRecording || isPaused;

  return (
    <div className="flex flex-col w-full px-4 py-6">
      <div className="w-full max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-foreground">
              Record Rosbag
            </h1>
            <p className="text-[13px] text-muted-foreground mt-1">
              Record ROS topics to MCAP format for later playback and analysis
            </p>
          </div>

          {/* Connection status badge */}
          <div
            className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium",
              isConnected
                ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
                : "bg-muted text-muted-foreground"
            )}
          >
            {isConnected ? (
              <>
                <Wifi className="h-4 w-4" />
                Connected
              </>
            ) : (
              <>
                <WifiOff className="h-4 w-4" />
                Disconnected
              </>
            )}
          </div>
        </div>

        {/* Recording Controls - always visible */}
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="bg-background rounded-lg shadow-sm p-6">
            <RecordingControls />
          </div>
        </div>

        {/* Recording Status - shown when recording/paused/stopped */}
        <RecordingStatus />

        {/* Topic Selector - shown when idle or recording */}
        {!isStopped && <TopicSelector />}

        {/* Recording Actions - shown when stopped with a recording */}
        <RecordingActions />

        {/* Floating recording bar */}
        {isActive && (
          <div
            className={cn(
              "fixed bottom-6 left-1/2 -translate-x-1/2 z-50",
              "bg-zinc-900/95 backdrop-blur-md text-white",
              "px-6 py-3 rounded-lg shadow-lg",
              "border border-zinc-700/50",
              "flex items-center gap-4",
              "transition-all duration-[400ms] ease-[cubic-bezier(1,-0.004,0.039,0.997)]"
            )}
          >
            {/* Recording indicator */}
            <div className="flex items-center gap-2">
              {isRecording && (
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
                </span>
              )}
              {isPaused && (
                <Circle className="h-3 w-3 fill-amber-500 text-amber-500" />
              )}
              <span className="text-sm font-medium">
                {isRecording ? "Recording" : "Paused"}
              </span>
            </div>

            {/* Divider */}
            <div className="h-4 w-px bg-zinc-600" />

            {/* Quick stats */}
            <RecordingBarStats />
          </div>
        )}
      </div>
    </div>
  );
}

// Compact stats for the floating bar
function RecordingBarStats() {
  const stats = useRecordingStore((s) => s.stats);

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const formatSize = (bytes: number): string => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <div className="flex items-center gap-4 text-sm">
      <div className="flex items-center gap-1.5">
        <span className="text-zinc-400">Duration:</span>
        <span className="font-mono tabular-nums">
          {formatDuration(stats.duration)}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-zinc-400">Messages:</span>
        <span className="font-mono tabular-nums">
          {stats.messageCount.toLocaleString()}
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-zinc-400">Size:</span>
        <span className="font-mono tabular-nums">
          {formatSize(stats.estimatedSize)}
        </span>
      </div>
    </div>
  );
}
