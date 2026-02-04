// app/(dashboard)/dashboard/playback/page.tsx
// Playback dashboard page - visualizes recorded MCAP data

"use client";

import { PlaybackMosaicDashboard } from "@/components/pages/dashboard/playback/PlaybackMosaicDashboard";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import { Upload, FileVideo, FileText, HardDrive, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { format } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// ==================== Helper Functions ====================

function formatBytes(bytes: number) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB", "TB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

// ==================== Empty State ====================

function NoFileLoadedState() {
  const loadFile = usePlaybackStore((s) => s.loadFile);
  const loadUrl = usePlaybackStore((s) => s.loadUrl);
  const setMode = useDashboardStore((s) => s.setMode);
  const isLoading = usePlaybackStore((s) => s.isLoading);

  const libraryFiles = useQuery(api.rosbagLibrary.listFiles);
  const isLoadingLibrary = libraryFiles === undefined;

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setMode("playback");
      await loadFile(file);
    }
  };

  const handleSelectFromLibrary = async (url: string, name: string) => {
    setMode("playback");
    await loadUrl(url, name);
  };

  return (
    <div className="h-full flex items-center justify-center p-8">
      <div className="w-full max-w-3xl space-y-6">
        {/* Header */}
        <div className="text-center">
          <FileVideo className="size-12 text-muted-foreground mx-auto mb-3" />
          <h2 className="text-xl font-semibold mb-1">Load MCAP File</h2>
          <p className="text-muted-foreground text-sm">
            Upload a file or select from your library to start playback.
          </p>
        </div>

        {/* Upload Section */}
        <div
          className={cn(
            "rounded-xl p-1",
            "bg-[#f9f9fb] dark:bg-sidebar",
            "shadow-inner"
          )}
        >
          <div
            className={cn(
              "rounded-lg",
              "bg-white dark:bg-background",
              "border border-border shadow-sm"
            )}
          >
            {/* Local Upload */}
            <div className="p-6">
              <div className="text-sm font-medium text-foreground mb-3">
                Upload from Computer
              </div>
              <label
                className={cn(
                  "relative flex cursor-pointer items-center justify-center",
                  "w-full rounded-lg border-2 border-dashed p-6",
                  "hover:bg-muted/50 transition-colors"
                )}
              >
                <input
                  type="file"
                  accept=".mcap"
                  onChange={handleFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  disabled={isLoading}
                />
                <div className="text-center">
                  <Upload className="size-6 mx-auto mb-2 text-muted-foreground" />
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

        {/* Library Section */}
        <div
          className={cn(
            "rounded-xl p-1",
            "bg-[#f9f9fb] dark:bg-sidebar",
            "shadow-inner"
          )}
        >
          <div
            className={cn(
              "rounded-lg",
              "bg-white dark:bg-background",
              "border border-border shadow-sm"
            )}
          >
            <div className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <HardDrive className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">
                  Select from Library
                </span>
                {libraryFiles && libraryFiles.length > 0 && (
                  <span className="text-xs text-muted-foreground">
                    ({libraryFiles.length} file
                    {libraryFiles.length !== 1 ? "s" : ""})
                  </span>
                )}
              </div>

              {isLoadingLibrary ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : libraryFiles && libraryFiles.length > 0 ? (
                <div className="rounded-lg border overflow-hidden max-h-[300px] overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead className="w-32">Size</TableHead>
                        <TableHead className="w-40">Uploaded</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {libraryFiles.map((file) => (
                        <TableRow
                          key={file._id}
                          onClick={() =>
                            !isLoading &&
                            handleSelectFromLibrary(file.url, file.name)
                          }
                          className={cn(
                            "cursor-pointer",
                            isLoading && "opacity-50 cursor-not-allowed"
                          )}
                        >
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-blue-50 dark:bg-blue-950/30 rounded text-blue-600 dark:text-blue-400 shrink-0">
                                <FileText className="h-4 w-4" />
                              </div>
                              <span className="font-medium truncate">
                                {file.name}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-muted-foreground font-mono text-xs">
                            {formatBytes(file.size)}
                          </TableCell>
                          <TableCell className="text-muted-foreground text-xs">
                            {format(file.uploadedAt, "MMM d, yyyy h:mm a")}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <HardDrive className="mx-auto h-8 w-8 opacity-20 mb-2" />
                  <p className="text-sm">No files in library yet.</p>
                  <p className="text-xs mt-1">
                    Upload .mcap files to your library to access them here.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ==================== Loading State ====================

function LoadingState() {
  const fileName = usePlaybackStore((s) => s.fileName);
  const loadingPhase = usePlaybackStore((s) => s.loadingPhase);

  return (
    <div className="h-full flex items-center justify-center">
      <div
        className={cn(
          "w-full max-w-md rounded-xl p-1",
          "bg-[#f9f9fb] dark:bg-sidebar",
          "shadow-lg"
        )}
      >
        <div
          className={cn(
            "rounded-lg p-8",
            "bg-white dark:bg-background",
            "border border-border"
          )}
        >
          {/* File Icon & Name */}
          <div className="flex items-center gap-4 mb-6">
            <div className="p-3 bg-primary/10 rounded-lg">
              <FileVideo className="size-8 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-lg truncate">
                {fileName || "Loading file..."}
              </div>
              <div className="text-sm text-muted-foreground">
                {loadingPhase || "Preparing..."}
              </div>
            </div>
          </div>

          {/* Animated Progress Bar */}
          <div className="space-y-3">
            <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full bg-primary rounded-full",
                  "animate-pulse",
                  "transition-all duration-300"
                )}
                style={{ width: "100%" }}
              />
            </div>

            {/* Skeleton loading indicators */}
            <div className="flex items-center justify-center gap-2 pt-2">
              <div className="animate-spin rounded-full size-4 border-2 border-primary border-t-transparent" />
              <span className="text-sm text-muted-foreground">
                This may take a moment for large files...
              </span>
            </div>
          </div>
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
