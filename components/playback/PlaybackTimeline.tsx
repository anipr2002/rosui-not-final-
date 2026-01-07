// components/playback/PlaybackTimeline.tsx
// Timeline controls for MCAP playback with play/pause, seek, rate, and step controls

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  usePlaybackStore,
  selectIsPlaying,
  selectCurrentTime,
  selectDuration,
  selectPlaybackRate,
} from "@/lib/stores/playbackStore";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  ChevronDown,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ==================== Constants ====================

const PLAYBACK_RATES = [0.25, 0.5, 1, 1.5, 2, 4];

// ==================== Helper Functions ====================

/**
 * Format time in seconds to mm:ss.ms format
 */
function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}.${ms.toString().padStart(2, "0")}`;
}

// ==================== Main Component ====================

export function PlaybackTimeline() {
  const isPlaying = usePlaybackStore(selectIsPlaying);
  const currentTime = usePlaybackStore(selectCurrentTime);
  const duration = usePlaybackStore(selectDuration);
  const playbackRate = usePlaybackStore(selectPlaybackRate);
  const state = usePlaybackStore((s) => s.state);

  const play = usePlaybackStore((s) => s.play);
  const pause = usePlaybackStore((s) => s.pause);
  const seek = usePlaybackStore((s) => s.seek);
  const setPlaybackRate = usePlaybackStore((s) => s.setPlaybackRate);
  const stepForward = usePlaybackStore((s) => s.stepForward);
  const stepBackward = usePlaybackStore((s) => s.stepBackward);
  const setLooping = usePlaybackStore((s) => s.setLooping);

  const isLooping = state?.isLooping ?? false;
  const sliderRef = useRef<HTMLDivElement>(null);

  // Track dragging state to prevent conflicts with playback
  const [isDragging, setIsDragging] = useState(false);
  const [dragValue, setDragValue] = useState<number>(currentTime);
  const wasPlayingRef = useRef(false);
  const dragTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Update dragValue when currentTime changes (but not during dragging)
  useEffect(() => {
    if (!isDragging) {
      setDragValue(currentTime);
    }
  }, [currentTime, isDragging]);

  // Handle play/pause toggle
  const handlePlayPause = useCallback(() => {
    if (isPlaying) {
      pause();
    } else {
      play();
    }
  }, [isPlaying, play, pause]);

  // Handle slider value change - detect drag start and update
  const handleValueChange = useCallback(
    (value: number[]) => {
      const time = value[0];
      if (time !== undefined) {
        // Start dragging if not already
        if (!isDragging) {
          setIsDragging(true);
          wasPlayingRef.current = isPlaying;
          if (isPlaying) {
            pause();
          }
        }

        setDragValue(time);

        // Clear any existing timeout
        if (dragTimeoutRef.current) {
          clearTimeout(dragTimeoutRef.current);
        }
      }
    },
    [isDragging, isPlaying, pause]
  );

  // Handle slider drag end - commit the seek and resume playback if needed
  const handleValueCommit = useCallback(
    (value: number[]) => {
      const time = value[0];
      if (time !== undefined) {
        seek(time);
      }

      // Small delay to ensure drag is fully complete
      dragTimeoutRef.current = setTimeout(() => {
        setIsDragging(false);
        // Resume playback if it was playing before drag
        if (wasPlayingRef.current) {
          play();
        }
      }, 50);
    },
    [seek, play]
  );

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (dragTimeoutRef.current) {
        clearTimeout(dragTimeoutRef.current);
      }
    };
  }, []);

  // Handle keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if typing in an input
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      switch (e.code) {
        case "Space":
          e.preventDefault();
          handlePlayPause();
          break;
        case "ArrowLeft":
          e.preventDefault();
          stepBackward();
          break;
        case "ArrowRight":
          e.preventDefault();
          stepForward();
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handlePlayPause, stepBackward, stepForward]);

  // Calculate progress percentage for visual display
  const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div
      className={cn(
        "shrink-0 flex items-center gap-4 px-4 py-3",
        "bg-white dark:bg-background",
        "border-t border-border"
      )}
    >
      {/* Playback Controls */}
      <div className="flex items-center gap-1">
        {/* Step Backward */}
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={stepBackward}
          title="Step backward (←)"
        >
          <SkipBack className="size-4" />
        </Button>

        {/* Play/Pause */}
        <Button
          variant="ghost"
          size="icon"
          className="size-10"
          onClick={handlePlayPause}
          title={isPlaying ? "Pause (Space)" : "Play (Space)"}
        >
          {isPlaying ? (
            <Pause className="size-5" />
          ) : (
            <Play className="size-5" />
          )}
        </Button>

        {/* Step Forward */}
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={stepForward}
          title="Step forward (→)"
        >
          <SkipForward className="size-4" />
        </Button>
      </div>

      {/* Time Display - Current */}
      <div className="text-sm font-mono text-muted-foreground w-20 text-right">
        {formatTime(currentTime)}
      </div>

      {/* Seek Slider */}
      <div className="flex-1" ref={sliderRef}>
        <Slider
          value={[isDragging ? dragValue : currentTime]}
          min={0}
          max={duration || 1}
          step={0.01}
          onValueChange={handleValueChange}
          onValueCommit={handleValueCommit}
          className="cursor-pointer"
        />
      </div>

      {/* Time Display - Duration */}
      <div className="text-sm font-mono text-muted-foreground w-20">
        {formatTime(duration)}
      </div>

      {/* Playback Rate */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="w-16">
            {playbackRate}x
            <ChevronDown className="size-3 ml-1" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {PLAYBACK_RATES.map((rate) => (
            <DropdownMenuItem
              key={rate}
              onClick={() => setPlaybackRate(rate)}
              className={cn(playbackRate === rate && "bg-accent")}
            >
              {rate}x
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Loop Toggle */}
      <Button
        variant={isLooping ? "secondary" : "ghost"}
        size="icon"
        className="size-8"
        onClick={() => setLooping(!isLooping)}
        title={isLooping ? "Disable loop" : "Enable loop"}
      >
        <Repeat className={cn("size-4", isLooping && "text-primary")} />
      </Button>
    </div>
  );
}
