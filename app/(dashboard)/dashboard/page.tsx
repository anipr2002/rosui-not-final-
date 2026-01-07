// app/(dashboard)/dashboard/page.tsx
// Dashboard entry page - Mode selection between Live and Playback

"use client";

import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  Radio,
  FileVideo,
  Upload,
  Link2,
  ArrowRight,
  Wifi,
  Clock,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

// ==================== Mode Card ====================

interface ModeCardProps {
  title: string;
  description: string;
  icon: React.ReactNode;
  features: string[];
  isSelected: boolean;
  onClick: () => void;
}

function ModeCard({
  title,
  description,
  icon,
  features,
  isSelected,
  onClick,
}: ModeCardProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "relative flex flex-col items-start text-left w-full",
        "rounded-xl p-6 transition-all duration-200",
        "border-2",
        isSelected
          ? "border-primary bg-primary/5 dark:bg-primary/10"
          : "border-border bg-background hover:border-muted-foreground/30"
      )}
    >
      {/* Selection indicator */}
      <div
        className={cn(
          "absolute top-4 right-4 size-5 rounded-full border-2 transition-all",
          isSelected
            ? "border-primary bg-primary"
            : "border-muted-foreground/30"
        )}
      >
        {isSelected && (
          <svg
            className="size-full text-primary-foreground"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
          >
            <path d="M5 12l5 5L20 7" />
          </svg>
        )}
      </div>

      {/* Icon */}
      <div
        className={cn(
          "mb-4 p-3 rounded-lg",
          isSelected
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground"
        )}
      >
        {icon}
      </div>

      {/* Content */}
      <h3 className="text-lg font-semibold mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground mb-4">{description}</p>

      {/* Features */}
      <ul className="space-y-1.5 text-sm text-muted-foreground">
        {features.map((feature, i) => (
          <li key={i} className="flex items-center gap-2">
            <div className="size-1.5 rounded-full bg-primary/60" />
            {feature}
          </li>
        ))}
      </ul>
    </button>
  );
}

// ==================== File Upload Section ====================

function FileUploadSection({
  onFileSelect,
  isLoading,
}: {
  onFileSelect: (file: File) => void;
  isLoading: boolean;
}) {
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file && file.name.endsWith(".mcap")) {
        onFileSelect(file);
      } else {
        toast.error("Invalid file", {
          description: "Please upload an MCAP file",
        });
      }
    },
    [onFileSelect]
  );

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onFileSelect(file);
      }
    },
    [onFileSelect]
  );

  return (
    <div
      className={cn(
        "relative rounded-lg border-2 border-dashed p-8",
        "transition-colors duration-200",
        isDragging
          ? "border-primary bg-primary/5"
          : "border-border hover:border-muted-foreground/50",
        isLoading && "pointer-events-none opacity-50"
      )}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <input
        type="file"
        accept=".mcap"
        onChange={handleFileChange}
        className="absolute inset-0 opacity-0 cursor-pointer"
        disabled={isLoading}
      />
      <div className="flex flex-col items-center text-center">
        {isLoading ? (
          <Loader2 className="size-10 text-muted-foreground animate-spin mb-3" />
        ) : (
          <Upload className="size-10 text-muted-foreground mb-3" />
        )}
        <div className="text-sm font-medium">
          {isLoading ? "Loading file..." : "Drop MCAP file or click to browse"}
        </div>
        <div className="text-xs text-muted-foreground mt-1">
          Supports .mcap files from ROS 2 bag recordings
        </div>
      </div>
    </div>
  );
}

// ==================== URL Input Section ====================

function UrlInputSection({
  onUrlSubmit,
  isLoading,
}: {
  onUrlSubmit: (url: string) => void;
  isLoading: boolean;
}) {
  const [url, setUrl] = useState("");

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      if (url.trim()) {
        onUrlSubmit(url.trim());
      }
    },
    [url, onUrlSubmit]
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
        <Link2 className="size-4" />
        <span>Or load from URL</span>
      </div>
      <div className="flex gap-2">
        <Input
          type="url"
          placeholder="https://example.com/recording.mcap"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="flex-1 h-10 font-mono text-sm"
          disabled={isLoading}
        />
        <Button
          type="submit"
          variant="outline"
          disabled={!url.trim() || isLoading}
          className="shrink-0"
        >
          {isLoading ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            "Load"
          )}
        </Button>
      </div>
    </form>
  );
}

// ==================== Main Page ====================

export default function DashboardEntryPage() {
  const router = useRouter();
  const setMode = useDashboardStore((s) => s.setMode);
  const loadFile = usePlaybackStore((s) => s.loadFile);
  const loadUrl = usePlaybackStore((s) => s.loadUrl);
  const isLoading = usePlaybackStore((s) => s.isLoading);
  const error = usePlaybackStore((s) => s.error);

  const [selectedMode, setSelectedMode] = useState<"live" | "playback">("live");

  // Handle Live mode selection
  const handleStartLive = useCallback(() => {
    setMode("live");
    router.push("/dashboard/live");
  }, [setMode, router]);

  // Handle file upload for Playback mode
  const handleFileUpload = useCallback(
    async (file: File) => {
      try {
        setMode("playback");
        await loadFile(file);
        router.push("/dashboard/playback");
      } catch (err) {
        toast.error("Failed to load file", {
          description: err instanceof Error ? err.message : "Unknown error",
        });
      }
    },
    [setMode, loadFile, router]
  );

  // Handle URL input for Playback mode
  const handleUrlLoad = useCallback(
    async (url: string) => {
      try {
        setMode("playback");
        await loadUrl(url);
        router.push("/dashboard/playback");
      } catch (err) {
        toast.error("Failed to load URL", {
          description: err instanceof Error ? err.message : "Unknown error",
        });
      }
    },
    [setMode, loadUrl, router]
  );

  // Handle continue button
  const handleContinue = useCallback(() => {
    if (selectedMode === "live") {
      handleStartLive();
    }
    // For playback mode, user must upload file or enter URL
  }, [selectedMode, handleStartLive]);

  return (
    <div className="min-h-full flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-3xl">
        {/* Header */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold tracking-tight mb-2">
            Dashboard Mode
          </h1>
          <p className="text-muted-foreground text-lg">
            Choose how you want to visualize ROS data
          </p>
        </div>

        {/* Mode Selection Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          <ModeCard
            title="Live Mode"
            description="Connect to a running ROS system and visualize data in real-time."
            icon={<Wifi className="size-6" />}
            features={[
              "Real-time data streaming",
              "Topic subscription",
              "Service interaction",
              "Parameter tuning",
            ]}
            isSelected={selectedMode === "live"}
            onClick={() => setSelectedMode("live")}
          />
          <ModeCard
            title="Playback Mode"
            description="Load recorded MCAP files and replay ROS data."
            icon={<Clock className="size-6" />}
            features={[
              "MCAP file support",
              "Timeline scrubbing",
              "Variable playback speed",
              "Frame-by-frame stepping",
            ]}
            isSelected={selectedMode === "playback"}
            onClick={() => setSelectedMode("playback")}
          />
        </div>

        {/* Playback File Section - Only show when playback is selected */}
        {selectedMode === "playback" && (
          <div
            className={cn(
              "rounded-xl p-1 mb-8",
              "bg-[#f9f9fb] dark:bg-sidebar",
              "shadow-inner"
            )}
          >
            <div
              className={cn(
                "rounded-lg p-6",
                "bg-white dark:bg-background",
                "border border-border shadow-sm"
              )}
            >
              <div className="flex items-center gap-3 mb-6">
                <FileVideo className="size-5 text-muted-foreground" />
                <div>
                  <h3 className="font-medium">Load Recording</h3>
                  <p className="text-sm text-muted-foreground">
                    Upload an MCAP file or load from a URL
                  </p>
                </div>
              </div>

              <div className="space-y-6">
                <FileUploadSection
                  onFileSelect={handleFileUpload}
                  isLoading={isLoading}
                />
                <UrlInputSection
                  onUrlSubmit={handleUrlLoad}
                  isLoading={isLoading}
                />
              </div>

              {/* Error display */}
              {error && (
                <div className="mt-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                  {error}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Continue Button - Only for Live mode */}
        {selectedMode === "live" && (
          <div className="flex justify-center">
            <Button
              size="lg"
              onClick={handleContinue}
              className="gap-2 px-8"
            >
              Continue to Live Dashboard
              <ArrowRight className="size-4" />
            </Button>
          </div>
        )}

        {/* Quick Links */}
        <div className="mt-12 text-center">
          <p className="text-sm text-muted-foreground mb-3">
            Already know where you want to go?
          </p>
          <div className="flex justify-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleStartLive}
              className="text-muted-foreground hover:text-foreground"
            >
              <Radio className="size-4 mr-2" />
              Go to Live Dashboard
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/dashboard/playback")}
              className="text-muted-foreground hover:text-foreground"
            >
              <FileVideo className="size-4 mr-2" />
              Go to Playback Dashboard
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}







