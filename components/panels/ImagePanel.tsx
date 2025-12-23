// components/panels/ImagePanel.tsx
// Image panel adapter for the dashboard system

"use client";

import { useEffect, useCallback, useRef } from "react";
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

function ImagePanelContent({
  settings,
  source,
  connectionName,
}: ImagePanelContentProps) {
  const subscriptionRef = useRef<(() => void) | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Get panel store
  const store = useImagePanelStore();
  const storeSettings = store((s) => s.settings);
  const imageDataUrl = store((s) => s.imageDataUrl);
  const metadata = store((s) => s.metadata);
  const isSubscribed = store((s) => s.isSubscribed);
  const zoom = store((s) => s.zoom);
  const panX = store((s) => s.panX);
  const panY = store((s) => s.panY);
  const setSettings = store((s) => s.setSettings);
  const setImageDataUrl = store((s) => s.setImageDataUrl);
  const setMetadata = store((s) => s.setMetadata);
  const setSubscribed = store((s) => s.setSubscribed);
  const setZoom = store((s) => s.setZoom);
  const resetView = store((s) => s.resetView);
  const recordFrame = store((s) => s.recordFrame);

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

  // Handle image message callback
  const handleImageMessage = useCallback(
    (message: unknown) => {
      const msg = message as {
        header?: {
          stamp?: { sec: number; nanosec: number };
          frame_id?: string;
        };
        width?: number;
        height?: number;
        encoding?: string;
        data?: number[] | Uint8Array | string;
        format?: string;
      };

      // Handle compressed image
      if (msg.format && msg.data) {
        const base64 =
          typeof msg.data === "string"
            ? msg.data
            : btoa(String.fromCharCode(...(msg.data as number[])));
        const dataUrl = `data:image/${msg.format};base64,${base64}`;
        setImageDataUrl(dataUrl);
        recordFrame();
        return;
      }

      // Handle raw image
      if (msg.width && msg.height && msg.encoding && msg.data) {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        canvas.width = msg.width;
        canvas.height = msg.height;

        try {
          const imageData = ctx.createImageData(msg.width, msg.height);
          const data = Array.isArray(msg.data)
            ? new Uint8Array(msg.data)
            : (msg.data as Uint8Array);

          // Handle different encodings
          if (msg.encoding === "rgb8" || msg.encoding === "8UC3") {
            for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
              imageData.data[j] = data[i];
              imageData.data[j + 1] = data[i + 1];
              imageData.data[j + 2] = data[i + 2];
              imageData.data[j + 3] = 255;
            }
          } else if (msg.encoding === "bgr8") {
            for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
              imageData.data[j] = data[i + 2];
              imageData.data[j + 1] = data[i + 1];
              imageData.data[j + 2] = data[i];
              imageData.data[j + 3] = 255;
            }
          } else if (msg.encoding === "mono8" || msg.encoding === "8UC1") {
            for (let i = 0, j = 0; i < data.length; i++, j += 4) {
              imageData.data[j] = data[i];
              imageData.data[j + 1] = data[i];
              imageData.data[j + 2] = data[i];
              imageData.data[j + 3] = 255;
            }
          } else if (msg.encoding === "rgba8") {
            imageData.data.set(data);
          }

          ctx.putImageData(imageData, 0, 0);
          setImageDataUrl(canvas.toDataURL());
        } catch (error) {
          console.error("Failed to process image:", error);
        }

        const dataArray = Array.isArray(msg.data)
          ? new Uint8Array(msg.data)
          : (msg.data as Uint8Array);
        setMetadata({
          width: msg.width,
          height: msg.height,
          encoding: msg.encoding,
          frameId: msg.header?.frame_id || "",
          timestamp: Date.now(),
          frameRate: metadata?.frameRate || 0,
          dataSize: dataArray.length,
        });
        recordFrame();
      }
    },
    [setImageDataUrl, setMetadata, metadata, recordFrame]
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
  const getImageStyle = () => {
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
  };

  return (
    <div className="relative w-full h-full min-h-[200px] bg-black flex items-center justify-center overflow-hidden">
      {/* Hidden canvas for raw image processing */}
      <canvas ref={canvasRef} style={{ display: "none" }} />

      {/* Image display */}
      {imageDataUrl ? (
        <img
          src={imageDataUrl}
          alt="ROS Image"
          style={getImageStyle()}
          className={`max-w-full max-h-full ${storeSettings.fitToView ? "object-contain" : ""}`}
          draggable={false}
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-muted-foreground">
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
      {settings.showControls && imageDataUrl && (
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
