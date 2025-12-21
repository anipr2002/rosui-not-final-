"use client";

import React from "react";
import {
  Image as ImageIcon,
  Clock,
  Box,
  Hash,
  Activity,
  Database,
  Camera,
  Gauge,
  Settings2,
} from "lucide-react";
import { useImageStore } from "@/lib/stores/imageStore";
import { cn } from "@/lib/utils";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

function TruncatedText({
  text,
  className,
}: {
  text: string;
  className?: string;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className={cn("truncate block max-w-full", className)}>
          {text}
        </span>
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-[300px] break-all">
        {text}
      </TooltipContent>
    </Tooltip>
  );
}

interface ImageInspectorProps {
  className?: string;
}

export function ImageInspector({ className }: ImageInspectorProps) {
  const metadata = useImageStore((s) => s.metadata);
  const cameraInfo = useImageStore((s) => s.cameraInfo);
  const settings = useImageStore((s) => s.settings);
  const isSubscribed = useImageStore((s) => s.isSubscribed);
  const zoom = useImageStore((s) => s.zoom);

  return (
    <div
      className={cn(
        "w-[320px] border-l border-border bg-background flex-shrink-0 overflow-auto sticky top-0 max-h-screen",
        className
      )}
    >
      {/* Header */}
      <div className="p-4 border-b border-border">
        <div className="text-sm font-medium text-foreground">Inspector</div>
        <div className="text-[13px] text-muted-foreground">
          Image properties and metadata
        </div>
      </div>

      <div className="p-4 space-y-4">
        {/* Topic Info */}
        <div className="rounded-md border p-3 space-y-3">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-violet-500" />
            <div className="text-xs text-muted-foreground">Image Topic</div>
          </div>
          {settings.imageTopic ? (
            <>
              <div className="font-mono text-sm overflow-hidden">
                <TruncatedText text={settings.imageTopic} />
              </div>
              <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
                <div className="text-muted-foreground">type</div>
                <div className="font-mono text-[12px] overflow-hidden">
                  <TruncatedText text={settings.messageType || "unknown"} />
                </div>
                <div className="text-muted-foreground">status</div>
                <div className="font-mono">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1",
                      isSubscribed
                        ? "text-emerald-600"
                        : "text-muted-foreground"
                    )}
                  >
                    <span
                      className={cn(
                        "h-2 w-2 rounded-full",
                        isSubscribed ? "bg-emerald-500" : "bg-muted-foreground"
                      )}
                    />
                    {isSubscribed ? "subscribed" : "not subscribed"}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="text-sm text-muted-foreground">
              No topic selected
            </div>
          )}
        </div>

        {/* Image Metadata */}
        {metadata && (
          <div className="rounded-md border p-3 space-y-3">
            <div className="flex items-center gap-2">
              <Box className="h-4 w-4 text-blue-500" />
              <div className="text-xs text-muted-foreground">
                Image Metadata
              </div>
            </div>

            <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
              <div className="text-muted-foreground">dimensions</div>
              <div className="font-mono">
                {metadata.width} × {metadata.height}
              </div>

              <div className="text-muted-foreground">encoding</div>
              <div className="font-mono">{metadata.encoding}</div>

              <div className="text-muted-foreground">frame rate</div>
              <div className="font-mono">
                {metadata.frameRate.toFixed(1)} Hz
              </div>

              <div className="text-muted-foreground">data size</div>
              <div className="font-mono">
                {metadata.dataSize < 1024
                  ? `${metadata.dataSize} B`
                  : metadata.dataSize < 1024 * 1024
                    ? `${(metadata.dataSize / 1024).toFixed(1)} KB`
                    : `${(metadata.dataSize / 1024 / 1024).toFixed(2)} MB`}
              </div>

              {metadata.frameId && (
                <>
                  <div className="text-muted-foreground">frame ID</div>
                  <div className="font-mono overflow-hidden">
                    <TruncatedText text={metadata.frameId} />
                  </div>
                </>
              )}

              <div className="text-muted-foreground">timestamp</div>
              <div className="font-mono text-[12px]">
                {new Date(metadata.timestamp).toLocaleTimeString("en-US", {
                  hour12: false,
                  hour: "2-digit",
                  minute: "2-digit",
                  second: "2-digit",
                })}
              </div>
            </div>
          </div>
        )}

        {/* Camera Calibration */}
        {cameraInfo && (
          <div className="rounded-md border p-3 space-y-3">
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-amber-500" />
              <div className="text-xs text-muted-foreground">
                Camera Calibration
              </div>
            </div>

            <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
              <div className="text-muted-foreground">resolution</div>
              <div className="font-mono">
                {cameraInfo.width} × {cameraInfo.height}
              </div>

              <div className="text-muted-foreground">distortion</div>
              <div className="font-mono">
                {cameraInfo.distortionModel || "none"}
              </div>

              {cameraInfo.frameId && (
                <>
                  <div className="text-muted-foreground">frame</div>
                  <div className="font-mono overflow-hidden">
                    <TruncatedText text={cameraInfo.frameId} />
                  </div>
                </>
              )}
            </div>

            {/* Intrinsic Matrix Preview */}
            {cameraInfo.K && cameraInfo.K.length === 9 && (
              <div className="mt-2">
                <div className="text-xs text-muted-foreground mb-1">
                  Intrinsic Matrix (K)
                </div>
                <div className="font-mono text-[10px] bg-muted rounded px-2 py-1 grid grid-cols-3 gap-1 text-center">
                  {cameraInfo.K.slice(0, 9).map((v, i) => (
                    <span key={i}>{v.toFixed(1)}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* View Settings */}
        <div className="rounded-md border p-3 space-y-3">
          <div className="flex items-center gap-2">
            <Settings2 className="h-4 w-4 text-muted-foreground" />
            <div className="text-xs text-muted-foreground">View Settings</div>
          </div>

          <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-sm">
            <div className="text-muted-foreground">zoom</div>
            <div className="font-mono">{Math.round(zoom * 100)}%</div>

            <div className="text-muted-foreground">rotation</div>
            <div className="font-mono">{settings.rotation}°</div>

            <div className="text-muted-foreground">flip H</div>
            <div className="font-mono">
              {settings.flipHorizontal ? "yes" : "no"}
            </div>

            <div className="text-muted-foreground">flip V</div>
            <div className="font-mono">
              {settings.flipVertical ? "yes" : "no"}
            </div>

            {settings.messageType.includes("Image") &&
              !settings.messageType.includes("Compressed") && (
                <>
                  <div className="text-muted-foreground">color mode</div>
                  <div className="font-mono">{settings.colorMode}</div>
                </>
              )}
          </div>
        </div>

        {/* Performance Stats */}
        <div className="rounded-md border p-3">
          <div className="flex items-center gap-2 mb-2">
            <Gauge className="h-4 w-4 text-muted-foreground" />
            <div className="text-xs text-muted-foreground">Performance</div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-2xl font-semibold tabular-nums">
                {metadata ? metadata.frameRate.toFixed(1) : "—"}
              </div>
              <div className="text-xs text-muted-foreground">fps</div>
            </div>
            <div>
              <div className="text-2xl font-semibold tabular-nums">
                {settings.throttleRate}
              </div>
              <div className="text-xs text-muted-foreground">throttle (Hz)</div>
            </div>
          </div>
        </div>

        {/* Empty state when no topic */}
        {!settings.imageTopic && (
          <div className="rounded-md border border-dashed p-4 text-center">
            <ImageIcon className="h-8 w-8 mx-auto mb-2 text-muted-foreground/40" />
            <div className="text-sm text-muted-foreground">
              Select an image topic to view properties
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
