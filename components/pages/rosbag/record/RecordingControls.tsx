"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { useRecordingStore } from "@/lib/stores/recordingStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { cn } from "@/lib/utils";
import { Circle, Square, Pause, Play, RotateCcw } from "lucide-react";

export function RecordingControls() {
  const status = useRecordingStore((s) => s.status);
  const selectedTopics = useRecordingStore((s) => s.selectedTopics);
  const error = useRecordingStore((s) => s.error);
  const startRecording = useRecordingStore((s) => s.startRecording);
  const stopRecording = useRecordingStore((s) => s.stopRecording);
  const pauseRecording = useRecordingStore((s) => s.pauseRecording);
  const resumeRecording = useRecordingStore((s) => s.resumeRecording);
  const reset = useRecordingStore((s) => s.reset);

  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  const isIdle = status === "idle";
  const isRecording = status === "recording";
  const isPaused = status === "paused";
  const isStopped = status === "stopped";

  const canStart = isIdle && isConnected && selectedTopics.length > 0;
  const canStop = isRecording || isPaused;
  const canPauseResume = isRecording || isPaused;

  return (
    <div className="space-y-4">
      {/* Main controls */}
      <div className="flex items-center gap-3">
        {/* Start/Stop button */}
        {isIdle && (
          <Button
            onClick={startRecording}
            disabled={!canStart}
            className={cn(
              "gap-2",
              canStart && "bg-red-600 hover:bg-red-700 text-white"
            )}
            size="lg"
          >
            <Circle className="h-4 w-4 fill-current" />
            Start Recording
          </Button>
        )}

        {(isRecording || isPaused) && (
          <>
            <Button
              onClick={stopRecording}
              variant="destructive"
              className="gap-2"
              size="lg"
            >
              <Square className="h-4 w-4 fill-current" />
              Stop
            </Button>

            {isRecording && (
              <Button
                onClick={pauseRecording}
                variant="outline"
                className="gap-2"
                size="lg"
              >
                <Pause className="h-4 w-4" />
                Pause
              </Button>
            )}

            {isPaused && (
              <Button
                onClick={resumeRecording}
                variant="outline"
                className="gap-2"
                size="lg"
              >
                <Play className="h-4 w-4" />
                Resume
              </Button>
            )}
          </>
        )}

        {isStopped && (
          <Button onClick={reset} variant="outline" className="gap-2" size="lg">
            <RotateCcw className="h-4 w-4" />
            New Recording
          </Button>
        )}
      </div>

      {/* Status messages */}
      {!isConnected && (
        <p className="text-sm text-muted-foreground">
          Connect to ROS to start recording
        </p>
      )}

      {isConnected && isIdle && selectedTopics.length === 0 && (
        <p className="text-sm text-muted-foreground">
          Select at least one topic to start recording
        </p>
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}

      {/* Recording indicator */}
      {isRecording && (
        <div className="flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
          </span>
          <span className="text-sm font-medium text-red-600 dark:text-red-400">
            Recording in progress...
          </span>
        </div>
      )}

      {isPaused && (
        <div className="flex items-center gap-2">
          <Pause className="h-4 w-4 text-amber-500" />
          <span className="text-sm font-medium text-amber-600 dark:text-amber-400">
            Recording paused
          </span>
        </div>
      )}

      {isStopped && (
        <div className="flex items-center gap-2">
          <Square className="h-4 w-4 text-green-500" />
          <span className="text-sm font-medium text-green-600 dark:text-green-400">
            Recording complete
          </span>
        </div>
      )}
    </div>
  );
}
