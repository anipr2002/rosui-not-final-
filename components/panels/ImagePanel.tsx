// components/panels/ImagePanel.tsx
// Image panel adapter for the dashboard system

"use client";

import { useEffect, useCallback, useRef, useState, useMemo } from "react";
import {
  ImageStoreProvider,
  useImagePanelStore,
} from "@/lib/panels/PanelStoreContext";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import type { PanelProps } from "@/lib/panels/types";
import type { ImagePanelSettings } from "./ImagePanelSettings";
import { ZoomIn, ZoomOut, RotateCcw, Info } from "lucide-react";
import { Button } from "@/components/ui/button";

// ==================== Inner Content Component ====================

interface ImagePanelContentProps {
  settings: ImagePanelSettings;
  source: "live" | "playback";
  connectionName?: string;
}

type CompressedImageMsg = {
  header?: {
    stamp?: { sec: number; nanosec: number };
    frame_id?: string;
  };
  format?: string;
  data?: number[] | Uint8Array | string;
};

type RawImageMsg = {
  header?: {
    stamp?: { sec: number; nanosec: number };
    frame_id?: string;
  };
  width?: number;
  height?: number;
  encoding?: string;
  data?: number[] | Uint8Array | string;
};

function base64ToUint8Array(base64: string): Uint8Array {
  const binaryString = atob(base64);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

function toUint8Array(data: unknown): Uint8Array | null {
  if (!data) return null;
  if (data instanceof Uint8Array) return data;
  if (Array.isArray(data)) return new Uint8Array(data);
  if (typeof data === "string") return base64ToUint8Array(data);
  return null;
}

function ImagePanelContent({
  settings,
  source,
  connectionName,
}: ImagePanelContentProps) {
  const subscriptionRef = useRef<(() => void) | null>(null);
  const decodeCanvasRef = useRef<HTMLCanvasElement>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement>(null);

  const drawRafRef = useRef<number | null>(null);
  const pendingRawRef = useRef<RawImageMsg | null>(null);
  const pendingCompressedRef = useRef<CompressedImageMsg | null>(null);
  const imageDataRef = useRef<ImageData | null>(null);

  const fpsWindowStartRef = useRef<number>(performance.now());
  const fpsCountRef = useRef<number>(0);
  const lastFrameRateRef = useRef<number>(0);

  const [hasImage, setHasImage] = useState(false);

  // Get panel store
  const store = useImagePanelStore();
  const storeSettings = store((s) => s.settings);
  const metadata = store((s) => s.metadata);
  const isSubscribed = store((s) => s.isSubscribed);
  const zoom = store((s) => s.zoom);
  const panX = store((s) => s.panX);
  const panY = store((s) => s.panY);
  const setSettings = store((s) => s.setSettings);
  const setMetadata = store((s) => s.setMetadata);
  const setSubscribed = store((s) => s.setSubscribed);
  const setZoom = store((s) => s.setZoom);
  const resetView = store((s) => s.resetView);

  // Connection state (for live mode)
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = source === "live" ? connectionState.isConnected : true;

  // Playback engine (for playback mode)
  const playbackEngine = usePlaybackStore((s) => s.engine);

  // Sync panel settings with store
  useEffect(() => {
    setSettings({
      imageTopic: settings.imageTopic,
      flipHorizontal: settings.flipHorizontal,
      flipVertical: settings.flipVertical,
      rotation: settings.rotation,
      fitToView: settings.fitToView,
    });
  }, [settings, setSettings]);

  const scheduleDraw = useCallback(() => {
    if (drawRafRef.current != null) return;
    drawRafRef.current = requestAnimationFrame(async () => {
      drawRafRef.current = null;

      const displayCanvas = displayCanvasRef.current;
      if (!displayCanvas) return;
      const ctx = displayCanvas.getContext("2d");
      if (!ctx) return;

      try {
        // Prefer compressed if both are queued.
        const compressed = pendingCompressedRef.current;
        const raw = pendingRawRef.current;

        if (compressed) {
          pendingCompressedRef.current = null;
          const bytesView = toUint8Array(compressed.data);
          if (!bytesView || !compressed.format) return;
          // Copy into a fresh ArrayBuffer-backed Uint8Array (avoids SharedArrayBuffer typing issues)
          const bytes = new Uint8Array(bytesView);

          const mime = `image/${compressed.format === "jpg" ? "jpeg" : compressed.format}`;
          const blob = new Blob([bytes.buffer], { type: mime });
          const bitmap = await createImageBitmap(blob);

          displayCanvas.width = bitmap.width;
          displayCanvas.height = bitmap.height;
          ctx.clearRect(0, 0, displayCanvas.width, displayCanvas.height);
          ctx.drawImage(bitmap, 0, 0);
          bitmap.close?.();

          setHasImage(true);

          // Update metadata (lightweight)
          const now = Date.now();
          setMetadata({
            width: bitmap.width,
            height: bitmap.height,
            encoding: compressed.format,
            frameId: compressed.header?.frame_id || "",
            timestamp: now,
            frameRate: lastFrameRateRef.current,
            dataSize: bytes.length,
          });
        } else if (raw) {
          pendingRawRef.current = null;
          if (!raw.width || !raw.height || !raw.encoding) return;
          const bytes = toUint8Array(raw.data);
          if (!bytes) return;

          // Decode raw into a hidden canvas first to avoid disturbing CSS sizing.
          const decodeCanvas = decodeCanvasRef.current;
          const decodeCtx = decodeCanvas?.getContext("2d");
          if (!decodeCanvas || !decodeCtx) return;

          const w = raw.width;
          const h = raw.height;
          decodeCanvas.width = w;
          decodeCanvas.height = h;

          // Reuse ImageData buffer when dimensions match.
          let imageData = imageDataRef.current;
          if (!imageData || imageData.width !== w || imageData.height !== h) {
            imageData = decodeCtx.createImageData(w, h);
            imageDataRef.current = imageData;
          }

          const out = imageData.data;
          const enc = raw.encoding;

          if (enc === "rgb8" || enc === "8UC3") {
            for (let i = 0, j = 0; i < bytes.length; i += 3, j += 4) {
              out[j] = bytes[i];
              out[j + 1] = bytes[i + 1];
              out[j + 2] = bytes[i + 2];
              out[j + 3] = 255;
            }
          } else if (enc === "bgr8") {
            for (let i = 0, j = 0; i < bytes.length; i += 3, j += 4) {
              out[j] = bytes[i + 2];
              out[j + 1] = bytes[i + 1];
              out[j + 2] = bytes[i];
              out[j + 3] = 255;
            }
          } else if (enc === "rgba8") {
            out.set(bytes);
          } else if (enc === "bgra8") {
            for (let i = 0, j = 0; i < bytes.length; i += 4, j += 4) {
              out[j] = bytes[i + 2];
              out[j + 1] = bytes[i + 1];
              out[j + 2] = bytes[i];
              out[j + 3] = bytes[i + 3];
            }
          } else if (enc === "mono8" || enc === "8UC1") {
            for (let i = 0, j = 0; i < bytes.length; i++, j += 4) {
              const v = bytes[i];
              out[j] = v;
              out[j + 1] = v;
              out[j + 2] = v;
              out[j + 3] = 255;
            }
          } else {
            // Unsupported/rare encodings (mono16, bayer, etc.) can be added later.
            return;
          }

          decodeCtx.putImageData(imageData, 0, 0);

          displayCanvas.width = w;
          displayCanvas.height = h;
          ctx.clearRect(0, 0, displayCanvas.width, displayCanvas.height);
          ctx.drawImage(decodeCanvas, 0, 0);

          setHasImage(true);

          const now = Date.now();
          setMetadata({
            width: w,
            height: h,
            encoding: enc,
            frameId: raw.header?.frame_id || "",
            timestamp: now,
            frameRate: lastFrameRateRef.current,
            dataSize: bytes.length,
          });
        } else {
          return;
        }

        // FPS (update ~1Hz, no per-frame store writes)
        fpsCountRef.current += 1;
        const t = performance.now();
        const elapsed = t - fpsWindowStartRef.current;
        if (elapsed >= 1000) {
          const fps = (fpsCountRef.current * 1000) / elapsed;
          lastFrameRateRef.current = fps;
          fpsWindowStartRef.current = t;
          fpsCountRef.current = 0;
        }
      } catch (error) {
        console.error("Failed to draw image frame:", error);
      }
    });
  }, [setMetadata]);

  // Handle image message callback
  const handleImageMessage = useCallback(
    (message: unknown) => {
      const msg = message as CompressedImageMsg & RawImageMsg;

      if (msg.format && msg.data) {
        pendingCompressedRef.current = msg;
        pendingRawRef.current = null;
        scheduleDraw();
        return;
      }

      if (msg.width && msg.height && msg.encoding && msg.data) {
        pendingRawRef.current = msg;
        pendingCompressedRef.current = null;
        scheduleDraw();
      }
    },
    [scheduleDraw]
  );

  // Subscribe to image topic (live mode)
  useEffect(() => {
    if (source !== "live") return;

    if (!isConnected || !storeSettings.imageTopic) {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
      return;
    }

    // Determine message type from topic name
    const messageType = storeSettings.imageTopic.includes("compressed")
      ? "sensor_msgs/CompressedImage"
      : "sensor_msgs/Image";

    const unsubscribe = connectionManager.subscribeToTopic(
      connectionName || "primary",
      storeSettings.imageTopic,
      messageType,
      handleImageMessage,
      {
        throttleRate: storeSettings.throttleRate,
        priority: storeSettings.priority,
      }
    );

    subscriptionRef.current = unsubscribe;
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
    storeSettings.imageTopic,
    storeSettings.throttleRate,
    storeSettings.priority,
    handleImageMessage,
    setSubscribed,
  ]);

  // Subscribe to image topic (playback mode)
  useEffect(() => {
    if (source !== "playback" || !playbackEngine) return;

    if (!storeSettings.imageTopic) {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
      return;
    }

    // Determine message type from topic name
    const messageType = storeSettings.imageTopic.includes("compressed")
      ? "sensor_msgs/CompressedImage"
      : "sensor_msgs/Image";

    const unsubscribe = playbackEngine.subscribe(
      storeSettings.imageTopic,
      messageType,
      handleImageMessage
    );

    subscriptionRef.current = unsubscribe;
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
    storeSettings.imageTopic,
    handleImageMessage,
    setSubscribed,
  ]);

  // Calculate transform styles
  const canvasStyle = useMemo(() => {
    const transforms: string[] = [];

    if (storeSettings.flipHorizontal) transforms.push("scaleX(-1)");
    if (storeSettings.flipVertical) transforms.push("scaleY(-1)");
    if (storeSettings.rotation)
      transforms.push(`rotate(${storeSettings.rotation}deg)`);

    transforms.push(`scale(${zoom})`);
    transforms.push(`translate(${panX}px, ${panY}px)`);

    return {
      transform: transforms.join(" "),
      transformOrigin: "center center",
    };
  }, [
    storeSettings.flipHorizontal,
    storeSettings.flipVertical,
    storeSettings.rotation,
    zoom,
    panX,
    panY,
  ]);

  return (
    <div className="relative w-full h-full min-h-[200px] bg-black flex items-center justify-center overflow-hidden">
      {/* Hidden canvas for raw decode */}
      <canvas ref={decodeCanvasRef} style={{ display: "none" }} />

      {/* Display canvas (always mounted so message draws can happen immediately) */}
      <canvas
        ref={displayCanvasRef}
        style={canvasStyle}
        className="max-w-full max-h-full"
      />

      {/* Empty state overlay */}
      {!hasImage && (
        <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
          <Info className="h-8 w-8 mb-2 opacity-50" />
          <span className="text-sm">No image data</span>
          {storeSettings.imageTopic && (
            <span className="text-xs mt-1 font-mono opacity-70">
              {storeSettings.imageTopic}
            </span>
          )}
        </div>
      )}

      {/* Controls overlay */}
      {settings.showControls && hasImage && (
        <div className="absolute bottom-2 right-2 flex gap-1">
          <Button
            variant="secondary"
            size="icon"
            className="h-7 w-7"
            onClick={() => setZoom(zoom * 1.2)}
          >
            <ZoomIn className="h-4 w-4" />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="h-7 w-7"
            onClick={() => setZoom(zoom / 1.2)}
          >
            <ZoomOut className="h-4 w-4" />
          </Button>
          <Button
            variant="secondary"
            size="icon"
            className="h-7 w-7"
            onClick={resetView}
          >
            <RotateCcw className="h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Info overlay */}
      {settings.showInspector && metadata && (
        <div className="absolute top-2 left-2 bg-black/70 text-white px-2 py-1 rounded text-xs font-mono">
          {metadata.width}×{metadata.height} | {metadata.encoding} |{" "}
          {metadata.frameRate.toFixed(1)} fps
        </div>
      )}

      {/* Status overlay */}
      {source === "live" && !isConnected && (
        <div className="absolute top-2 right-2 bg-amber-500/90 text-white px-2 py-1 rounded text-xs font-medium">
          Disconnected
        </div>
      )}

      {source === "live" &&
        isConnected &&
        !isSubscribed &&
        storeSettings.imageTopic && (
          <div className="absolute top-2 right-2 bg-blue-500/90 text-white px-2 py-1 rounded text-xs font-medium">
            Subscribing...
          </div>
        )}
    </div>
  );
}

// ==================== Main Panel Component ====================

export function ImagePanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<ImagePanelSettings>) {
  return (
    <ImageStoreProvider key={panelId}>
      <ImagePanelContent
        settings={settings}
        source={source}
        connectionName={connectionName}
      />
    </ImageStoreProvider>
  );
}
