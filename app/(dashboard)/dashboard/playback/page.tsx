// app/(dashboard)/dashboard/playback/page.tsx
// Playback dashboard page - visualizes recorded MCAP data

"use client";

import { PlaybackMosaicDashboard } from "@/components/pages/dashboard/playback/PlaybackMosaicDashboard";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import { Button } from "@/components/ui/button";
import { Upload, FileVideo } from "lucide-react";
import { cn } from "@/lib/utils";

// ==================== Empty State ====================

function NoFileLoadedState() {
  const loadFile = usePlaybackStore((s) => s.loadFile);
  const setMode = useDashboardStore((s) => s.setMode);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setMode("playback");
      await loadFile(file);
    }
  };

  return (
    <div className="h-full flex items-center justify-center p-8">
      <div
        className={cn(
          "max-w-md w-full rounded-xl p-1",
          "bg-[#f9f9fb] dark:bg-sidebar",
          "shadow-inner"
        )}
      >
        <div
          className={cn(
            "rounded-lg p-8",
            "bg-white dark:bg-background",
            "border border-border shadow-sm",
            "flex flex-col items-center gap-6"
          )}
        >
          <FileVideo className="size-16 text-muted-foreground" />
          <div className="text-center">
            <h2 className="text-xl font-semibold mb-2">No MCAP File Loaded</h2>
            <p className="text-muted-foreground text-sm">
              Upload an MCAP file to start visualizing recorded ROS data.
            </p>
          </div>

          {/* File Upload */}
          <label
            className={cn(
              "relative flex cursor-pointer items-center justify-center",
              "w-full rounded-lg border-2 border-dashed p-8",
              "hover:bg-muted/50 transition-colors"
            )}
          >
            <input
              type="file"
              accept=".mcap"
              onChange={handleFileUpload}
              className="absolute inset-0 opacity-0 cursor-pointer"
            />
            <div className="text-center">
              <Upload className="size-8 mx-auto mb-2 text-muted-foreground" />
              <div className="text-sm font-medium">
                Drop MCAP file or click to browse
              </div>
              <div className="text-xs text-muted-foreground mt-1">
                Supports .mcap files
              </div>
            </div>
          </label>
        </div>
      </div>
    </div>
  );
}

// ==================== Loading State ====================

function LoadingState() {
  const fileName = usePlaybackStore((s) => s.fileName);

  return (
    <div className="h-full flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="animate-spin rounded-full size-12 border-4 border-primary border-t-transparent" />
        <div className="text-muted-foreground">
          Loading {fileName || "file"}...
        </div>
      </div>
    </div>
  );
}

// ==================== Error State ====================

function ErrorState({ error }: { error: string }) {
  return (
    <div className="h-full flex items-center justify-center p-8">
      <div
        className={cn(
          "max-w-md w-full rounded-lg p-6",
          "bg-red-50 dark:bg-red-900/20",
          "border border-red-200 dark:border-red-800"
        )}
      >
        <h3 className="text-lg font-semibold text-red-700 dark:text-red-400 mb-2">
          Failed to Load File
        </h3>
        <p className="text-sm text-red-600 dark:text-red-300">{error}</p>
      </div>
    </div>
  );
}

// ==================== Main Page ====================

export default function PlaybackDashboardPage() {
  const engine = usePlaybackStore((s) => s.engine);
  const isLoading = usePlaybackStore((s) => s.isLoading);
  const error = usePlaybackStore((s) => s.error);

  // Show loading state
  if (isLoading) {
    return <LoadingState />;
  }

  // Show error state
  if (error) {
    return <ErrorState error={error} />;
  }

  // Show empty state if no engine loaded
  if (!engine) {
    return <NoFileLoadedState />;
  }

  // Show dashboard
  return <PlaybackMosaicDashboard />;
}
