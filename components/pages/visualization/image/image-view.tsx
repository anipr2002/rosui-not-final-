"use client";

import React, { useRef, useEffect, useCallback, useState } from "react";
import {
  ZoomIn,
  ZoomOut,
  Maximize,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  PanelRight,
  Image as ImageIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useImageStore, type RotationType } from "@/lib/stores/imageStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { cn } from "@/lib/utils";

// Turbo colormap (Google's colormap for depth images)
const TURBO_COLORMAP = [
  [48, 18, 59],
  [50, 21, 67],
  [51, 24, 74],
  [52, 27, 81],
  [53, 30, 88],
  [54, 33, 95],
  [55, 36, 102],
  [56, 39, 109],
  [57, 42, 115],
  [58, 45, 121],
  [59, 47, 128],
  [60, 50, 134],
  [61, 53, 139],
  [62, 56, 145],
  [63, 59, 151],
  [63, 62, 156],
  [64, 64, 162],
  [65, 67, 167],
  [65, 70, 172],
  [66, 73, 177],
  [66, 75, 181],
  [67, 78, 186],
  [68, 81, 191],
  [68, 84, 195],
  [68, 86, 199],
  [69, 89, 203],
  [69, 92, 207],
  [69, 94, 211],
  [70, 97, 214],
  [70, 100, 218],
  [70, 102, 221],
  [70, 105, 224],
  [70, 107, 227],
  [71, 110, 230],
  [71, 113, 233],
  [71, 115, 235],
  [71, 118, 238],
  [71, 120, 240],
  [71, 123, 242],
  [70, 125, 244],
  [70, 128, 246],
  [70, 130, 248],
  [70, 133, 250],
  [70, 135, 251],
  [69, 138, 252],
  [69, 140, 253],
  [68, 143, 254],
  [67, 145, 254],
  [66, 148, 255],
  [65, 150, 255],
  [64, 153, 255],
  [62, 155, 254],
  [61, 158, 254],
  [59, 160, 253],
  [58, 163, 252],
  [56, 165, 251],
  [55, 168, 250],
  [53, 171, 248],
  [51, 173, 247],
  [49, 175, 245],
  [47, 178, 244],
  [46, 180, 242],
  [44, 183, 240],
  [42, 185, 238],
  [40, 188, 235],
  [39, 190, 233],
  [37, 192, 231],
  [35, 195, 228],
  [34, 197, 226],
  [32, 199, 223],
  [31, 201, 221],
  [30, 203, 218],
  [28, 205, 216],
  [27, 208, 213],
  [26, 210, 210],
  [26, 212, 208],
  [25, 213, 205],
  [24, 215, 202],
  [24, 217, 200],
  [24, 219, 197],
  [24, 221, 194],
  [24, 222, 192],
  [24, 224, 189],
  [25, 226, 187],
  [25, 227, 185],
  [26, 228, 182],
  [28, 230, 180],
  [29, 231, 178],
  [31, 233, 175],
  [32, 234, 172],
  [34, 235, 170],
  [37, 236, 167],
  [39, 238, 164],
  [42, 239, 161],
  [44, 240, 158],
  [47, 241, 155],
  [50, 242, 152],
  [53, 243, 148],
  [56, 244, 145],
  [60, 245, 142],
  [63, 246, 138],
  [67, 247, 135],
  [70, 248, 132],
  [74, 248, 128],
  [78, 249, 125],
  [82, 250, 122],
  [85, 250, 118],
  [89, 251, 115],
  [93, 252, 111],
  [97, 252, 108],
  [101, 253, 105],
  [105, 253, 102],
  [109, 254, 98],
  [113, 254, 95],
  [117, 254, 92],
  [121, 254, 89],
  [125, 255, 86],
  [128, 255, 83],
  [132, 255, 81],
  [136, 255, 78],
  [139, 255, 75],
  [143, 255, 73],
  [146, 255, 71],
  [150, 254, 68],
  [153, 254, 66],
  [156, 254, 64],
  [159, 253, 63],
  [161, 253, 61],
  [164, 252, 60],
  [167, 252, 58],
  [169, 251, 57],
  [172, 251, 56],
  [175, 250, 55],
  [177, 249, 54],
  [180, 248, 54],
  [183, 247, 53],
  [185, 246, 53],
  [188, 245, 52],
  [190, 244, 52],
  [193, 243, 52],
  [195, 241, 52],
  [198, 240, 52],
  [200, 239, 52],
  [203, 237, 52],
  [205, 236, 52],
  [208, 234, 52],
  [210, 233, 53],
  [212, 231, 53],
  [215, 229, 53],
  [217, 228, 54],
  [219, 226, 54],
  [221, 224, 55],
  [223, 223, 55],
  [225, 221, 55],
  [227, 219, 56],
  [229, 217, 56],
  [231, 215, 57],
  [233, 213, 57],
  [235, 211, 57],
  [236, 209, 58],
  [238, 207, 58],
  [239, 205, 58],
  [241, 203, 58],
  [242, 201, 58],
  [244, 199, 58],
  [245, 197, 58],
  [246, 195, 58],
  [247, 193, 58],
  [248, 190, 57],
  [249, 188, 57],
  [250, 186, 57],
  [251, 184, 56],
  [251, 182, 55],
  [252, 179, 54],
  [252, 177, 54],
  [253, 174, 53],
  [253, 172, 52],
  [254, 169, 51],
  [254, 167, 50],
  [254, 164, 49],
  [254, 161, 48],
  [254, 158, 47],
  [254, 155, 45],
  [254, 153, 44],
  [254, 150, 43],
  [254, 147, 42],
  [254, 144, 41],
  [253, 141, 39],
  [253, 138, 38],
  [252, 135, 37],
  [252, 132, 35],
  [251, 129, 34],
  [251, 126, 33],
  [250, 123, 31],
  [249, 120, 30],
  [249, 117, 29],
  [248, 114, 28],
  [247, 111, 26],
  [246, 108, 25],
  [245, 105, 24],
  [244, 102, 23],
  [243, 99, 21],
  [242, 96, 20],
  [241, 93, 19],
  [240, 91, 18],
  [239, 88, 17],
  [237, 85, 16],
  [236, 83, 15],
  [235, 80, 14],
  [234, 78, 13],
  [232, 75, 12],
  [231, 73, 12],
  [229, 71, 11],
  [228, 69, 10],
  [226, 67, 10],
  [225, 65, 9],
  [223, 63, 8],
  [221, 61, 8],
  [220, 59, 7],
  [218, 57, 7],
  [216, 55, 6],
  [214, 53, 6],
  [212, 51, 5],
  [210, 49, 5],
  [208, 47, 5],
  [206, 45, 4],
  [204, 43, 4],
  [202, 42, 4],
  [200, 40, 3],
  [197, 38, 3],
  [195, 37, 3],
  [193, 35, 2],
  [190, 33, 2],
  [188, 32, 2],
  [185, 30, 2],
  [183, 29, 2],
  [180, 27, 1],
  [178, 26, 1],
  [175, 24, 1],
  [172, 23, 1],
  [169, 22, 1],
  [167, 20, 1],
  [164, 19, 1],
  [161, 18, 1],
  [158, 16, 1],
  [155, 15, 1],
  [152, 14, 1],
  [149, 13, 1],
  [146, 11, 1],
  [142, 10, 1],
  [139, 9, 2],
  [136, 8, 2],
  [133, 7, 2],
  [129, 6, 2],
  [126, 5, 2],
  [122, 4, 3],
];

// Rainbow colormap (RViz style)
const RAINBOW_COLORMAP = Array.from({ length: 256 }, (_, i) => {
  const h = (i / 255) * 300; // Hue from 0 to 300 (red to violet)
  const s = 1;
  const l = 0.5;
  // HSL to RGB conversion
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) {
    r = c;
    g = x;
    b = 0;
  } else if (h < 120) {
    r = x;
    g = c;
    b = 0;
  } else if (h < 180) {
    r = 0;
    g = c;
    b = x;
  } else if (h < 240) {
    r = 0;
    g = x;
    b = c;
  } else if (h < 300) {
    r = x;
    g = 0;
    b = c;
  } else {
    r = c;
    g = 0;
    b = x;
  }
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
});

interface ImageViewProps {
  className?: string;
}

export function ImageView({ className }: ImageViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const unsubscribeRef = useRef<(() => void) | null>(null);

  const settings = useImageStore((s) => s.settings);
  const setSettings = useImageStore((s) => s.setSettings);
  const setMetadata = useImageStore((s) => s.setMetadata);
  const setImageDataUrl = useImageStore((s) => s.setImageDataUrl);
  const setSubscribed = useImageStore((s) => s.setSubscribed);
  const availableTopics = useImageStore((s) => s.availableTopics);
  const setAvailableTopics = useImageStore((s) => s.setAvailableTopics);
  const recordFrame = useImageStore((s) => s.recordFrame);

  const zoom = useImageStore((s) => s.zoom);
  const panX = useImageStore((s) => s.panX);
  const panY = useImageStore((s) => s.panY);
  const setZoom = useImageStore((s) => s.setZoom);
  const setPan = useImageStore((s) => s.setPan);
  const resetView = useImageStore((s) => s.resetView);

  const connectionState = useConnectionStore((s) => s.connectionState);

  // Fetch available image topics
  useEffect(() => {
    if (!connectionState.isConnected) return;

    const fetchTopics = async () => {
      try {
        const result = await connectionManager.getTopics("primary");
        const imageTopics = result.topics
          .map((topic, i) => ({ topic, type: result.types[i] }))
          .filter(
            (t) =>
              t.type === "sensor_msgs/msg/Image" ||
              t.type === "sensor_msgs/msg/CompressedImage" ||
              t.type === "sensor_msgs/Image" ||
              t.type === "sensor_msgs/CompressedImage"
          );
        setAvailableTopics(imageTopics);
      } catch (err) {
        console.error("Failed to fetch topics:", err);
      }
    };

    fetchTopics();
    const interval = setInterval(fetchTopics, 5000);
    return () => clearInterval(interval);
  }, [connectionState.isConnected, setAvailableTopics]);

  // Decode and render image
  const renderImage = useCallback(
    (message: unknown) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const msg = message as {
        header?: {
          stamp?: { sec: number; nanosec: number };
          frame_id?: string;
        };
        height?: number;
        width?: number;
        encoding?: string;
        data?: number[] | Uint8Array | string;
        format?: string;
      };

      const isCompressed = settings.messageType.includes("CompressedImage");

      if (isCompressed) {
        // Handle compressed image (JPEG, PNG, etc.)
        const format = msg.format || "jpeg";
        let imageData: Uint8Array;

        if (typeof msg.data === "string") {
          // Base64 encoded
          const binaryString = atob(msg.data);
          imageData = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            imageData[i] = binaryString.charCodeAt(i);
          }
        } else if (Array.isArray(msg.data)) {
          imageData = new Uint8Array(msg.data);
        } else {
          imageData = msg.data as Uint8Array;
        }

        // Copy to a new ArrayBuffer to ensure Blob API compatibility
        const buffer = new ArrayBuffer(imageData.length);
        const blobData = new Uint8Array(buffer);
        blobData.set(imageData);
        const blob = new Blob([blobData], { type: `image/${format}` });
        const url = URL.createObjectURL(blob);

        const img = new Image();
        img.onload = () => {
          canvas.width = img.width;
          canvas.height = img.height;

          // Apply transformations
          ctx.save();
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate((settings.rotation * Math.PI) / 180);
          ctx.scale(
            settings.flipHorizontal ? -1 : 1,
            settings.flipVertical ? -1 : 1
          );

          const drawWidth =
            settings.rotation === 90 || settings.rotation === 270
              ? canvas.height
              : canvas.width;
          const drawHeight =
            settings.rotation === 90 || settings.rotation === 270
              ? canvas.width
              : canvas.height;

          ctx.drawImage(
            img,
            -drawWidth / 2,
            -drawHeight / 2,
            drawWidth,
            drawHeight
          );
          ctx.restore();

          URL.revokeObjectURL(url);
          setImageDataUrl(canvas.toDataURL());

          const timestamp = msg.header?.stamp
            ? msg.header.stamp.sec * 1000 + msg.header.stamp.nanosec / 1e6
            : Date.now();

          setMetadata({
            width: img.width,
            height: img.height,
            encoding: format,
            frameId: msg.header?.frame_id || "",
            timestamp,
            frameRate: 0,
            dataSize: imageData.length,
          });
          recordFrame();
        };
        img.src = url;
      } else {
        // Handle raw image
        const width = msg.width || 0;
        const height = msg.height || 0;
        const encoding = msg.encoding || "rgb8";

        if (width === 0 || height === 0) return;

        canvas.width = width;
        canvas.height = height;

        let rawData: Uint8Array;
        if (typeof msg.data === "string") {
          const binaryString = atob(msg.data);
          rawData = new Uint8Array(binaryString.length);
          for (let i = 0; i < binaryString.length; i++) {
            rawData[i] = binaryString.charCodeAt(i);
          }
        } else if (Array.isArray(msg.data)) {
          rawData = new Uint8Array(msg.data);
        } else {
          rawData = msg.data as Uint8Array;
        }

        const imageData = ctx.createImageData(width, height);
        const pixels = imageData.data;

        // Decode based on encoding
        switch (encoding.toLowerCase()) {
          case "rgb8":
            for (let i = 0; i < width * height; i++) {
              pixels[i * 4] = rawData[i * 3];
              pixels[i * 4 + 1] = rawData[i * 3 + 1];
              pixels[i * 4 + 2] = rawData[i * 3 + 2];
              pixels[i * 4 + 3] = 255;
            }
            break;

          case "bgr8":
            for (let i = 0; i < width * height; i++) {
              pixels[i * 4] = rawData[i * 3 + 2];
              pixels[i * 4 + 1] = rawData[i * 3 + 1];
              pixels[i * 4 + 2] = rawData[i * 3];
              pixels[i * 4 + 3] = 255;
            }
            break;

          case "rgba8":
            for (let i = 0; i < width * height; i++) {
              pixels[i * 4] = rawData[i * 4];
              pixels[i * 4 + 1] = rawData[i * 4 + 1];
              pixels[i * 4 + 2] = rawData[i * 4 + 2];
              pixels[i * 4 + 3] = rawData[i * 4 + 3];
            }
            break;

          case "bgra8":
            for (let i = 0; i < width * height; i++) {
              pixels[i * 4] = rawData[i * 4 + 2];
              pixels[i * 4 + 1] = rawData[i * 4 + 1];
              pixels[i * 4 + 2] = rawData[i * 4];
              pixels[i * 4 + 3] = rawData[i * 4 + 3];
            }
            break;

          case "mono8":
          case "8uc1":
            for (let i = 0; i < width * height; i++) {
              const v = rawData[i];
              pixels[i * 4] = v;
              pixels[i * 4 + 1] = v;
              pixels[i * 4 + 2] = v;
              pixels[i * 4 + 3] = 255;
            }
            break;

          case "mono16":
          case "16uc1": {
            const colormap =
              settings.colorMap === "turbo" ? TURBO_COLORMAP : RAINBOW_COLORMAP;
            const minVal = settings.minValue;
            const maxVal = settings.maxValue;
            const range = maxVal - minVal;

            for (let i = 0; i < width * height; i++) {
              // Little-endian 16-bit
              const val = rawData[i * 2] | (rawData[i * 2 + 1] << 8);
              const normalized = Math.max(
                0,
                Math.min(255, Math.floor(((val - minVal) / range) * 255))
              );

              if (settings.colorMode === "colorMap") {
                const [r, g, b] = colormap[normalized];
                pixels[i * 4] = r;
                pixels[i * 4 + 1] = g;
                pixels[i * 4 + 2] = b;
              } else {
                pixels[i * 4] = normalized;
                pixels[i * 4 + 1] = normalized;
                pixels[i * 4 + 2] = normalized;
              }
              pixels[i * 4 + 3] = 255;
            }
            break;
          }

          default:
            // Fallback: try to decode as RGB
            for (
              let i = 0;
              i < width * height && i * 3 + 2 < rawData.length;
              i++
            ) {
              pixels[i * 4] = rawData[i * 3];
              pixels[i * 4 + 1] = rawData[i * 3 + 1];
              pixels[i * 4 + 2] = rawData[i * 3 + 2];
              pixels[i * 4 + 3] = 255;
            }
        }

        // Apply transformations
        ctx.save();
        ctx.putImageData(imageData, 0, 0);

        if (
          settings.flipHorizontal ||
          settings.flipVertical ||
          settings.rotation !== 0
        ) {
          const tempCanvas = document.createElement("canvas");
          tempCanvas.width = width;
          tempCanvas.height = height;
          const tempCtx = tempCanvas.getContext("2d")!;
          tempCtx.putImageData(imageData, 0, 0);

          ctx.clearRect(0, 0, width, height);
          ctx.translate(width / 2, height / 2);
          ctx.rotate((settings.rotation * Math.PI) / 180);
          ctx.scale(
            settings.flipHorizontal ? -1 : 1,
            settings.flipVertical ? -1 : 1
          );
          ctx.drawImage(tempCanvas, -width / 2, -height / 2);
        }
        ctx.restore();

        setImageDataUrl(canvas.toDataURL());

        const timestamp = msg.header?.stamp
          ? msg.header.stamp.sec * 1000 + msg.header.stamp.nanosec / 1e6
          : Date.now();

        setMetadata({
          width,
          height,
          encoding,
          frameId: msg.header?.frame_id || "",
          timestamp,
          frameRate: 0,
          dataSize: rawData.length,
        });
        recordFrame();
      }
    },
    [settings, setMetadata, setImageDataUrl, recordFrame]
  );

  // Subscribe to topic
  useEffect(() => {
    if (
      !settings.imageTopic ||
      !settings.messageType ||
      !connectionState.isConnected
    ) {
      setSubscribed(false);
      return;
    }

    // Unsubscribe from previous topic
    if (unsubscribeRef.current) {
      unsubscribeRef.current();
    }

    try {
      unsubscribeRef.current = connectionManager.subscribeToTopic(
        "primary",
        settings.imageTopic,
        settings.messageType,
        renderImage,
        {
          throttleRate: settings.throttleRate,
          priority: settings.priority,
        }
      );
      setSubscribed(true);
    } catch (err) {
      console.error("Failed to subscribe:", err);
      setSubscribed(false);
    }

    return () => {
      if (unsubscribeRef.current) {
        unsubscribeRef.current();
        unsubscribeRef.current = null;
      }
      setSubscribed(false);
    };
  }, [
    settings.imageTopic,
    settings.messageType,
    settings.throttleRate,
    settings.priority,
    connectionState.isConnected,
    renderImage,
    setSubscribed,
  ]);

  // Handle topic selection
  const handleTopicSelect = (topic: string) => {
    const topicInfo = availableTopics.find((t) => t.topic === topic);
    if (topicInfo) {
      setSettings({
        imageTopic: topic,
        messageType: topicInfo.type as
          | "sensor_msgs/msg/Image"
          | "sensor_msgs/msg/CompressedImage",
      });
      resetView();
    }
  };

  // Zoom handlers
  const handleWheel = useCallback(
    (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.1 : 0.1;
      setZoom(zoom + delta);
    },
    [zoom, setZoom]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => container.removeEventListener("wheel", handleWheel);
  }, [handleWheel]);

  // Pan handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - panX, y: e.clientY - panY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    setPan(e.clientX - dragStart.x, e.clientY - dragStart.y);
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Rotation cycle
  const cycleRotation = () => {
    const rotations: RotationType[] = [0, 90, 180, 270];
    const currentIndex = rotations.indexOf(settings.rotation);
    const nextIndex = (currentIndex + 1) % rotations.length;
    setSettings({ rotation: rotations[nextIndex] });
  };

  return (
    <div className={cn("flex flex-col h-full", className)}>
      {/* Toolbar */}
      {settings.showControls && (
        <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-background">
          {/* Topic selector */}
          <div className="flex items-center gap-3">
            <Select
              value={settings.imageTopic || undefined}
              onValueChange={handleTopicSelect}
            >
              <SelectTrigger className="w-[300px] h-8">
                <div className="flex items-center gap-2">
                  <ImageIcon className="h-4 w-4 text-muted-foreground" />
                  <SelectValue placeholder="Select image topic..." />
                </div>
              </SelectTrigger>
              <SelectContent>
                {availableTopics.length === 0 ? (
                  <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                    No image topics found
                  </div>
                ) : (
                  availableTopics.map((t) => (
                    <SelectItem key={t.topic} value={t.topic}>
                      <div className="flex flex-col items-start">
                        <span className="font-mono text-sm">{t.topic}</span>
                        <span className="text-xs text-muted-foreground">
                          {t.type}
                        </span>
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>

          {/* View controls */}
          <div className="flex items-center gap-1">
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() =>
                      setSettings({ flipHorizontal: !settings.flipHorizontal })
                    }
                  >
                    <FlipHorizontal
                      className={cn(
                        "h-4 w-4",
                        settings.flipHorizontal && "text-primary"
                      )}
                    />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Flip Horizontal</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() =>
                      setSettings({ flipVertical: !settings.flipVertical })
                    }
                  >
                    <FlipVertical
                      className={cn(
                        "h-4 w-4",
                        settings.flipVertical && "text-primary"
                      )}
                    />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Flip Vertical</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={cycleRotation}
                  >
                    <RotateCw className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Rotate ({settings.rotation}°)</TooltipContent>
              </Tooltip>

              <div className="w-px h-6 bg-border mx-1" />

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setZoom(zoom - 0.25)}
                    disabled={zoom <= 0.1}
                  >
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom Out</TooltipContent>
              </Tooltip>

              <span className="text-xs font-mono text-muted-foreground min-w-[48px] text-center">
                {Math.round(zoom * 100)}%
              </span>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setZoom(zoom + 0.25)}
                    disabled={zoom >= 10}
                  >
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Zoom In</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={resetView}
                  >
                    <Maximize className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Fit to View</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() =>
                      setSettings({ showInspector: !settings.showInspector })
                    }
                  >
                    <PanelRight
                      className={cn(
                        "h-4 w-4",
                        settings.showInspector && "text-primary"
                      )}
                    />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>Toggle Inspector</TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        </div>
      )}

      {/* Canvas container */}
      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden bg-muted/30"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: isDragging ? "grabbing" : "grab" }}
      >
        {settings.imageTopic ? (
          <div
            className="absolute inset-0 flex items-center justify-center"
            style={{
              transform: `translate(${panX}px, ${panY}px) scale(${zoom})`,
              transformOrigin: "center center",
            }}
          >
            <canvas
              ref={canvasRef}
              className="max-w-none shadow-lg"
              style={{ imageRendering: zoom > 2 ? "pixelated" : "auto" }}
            />
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-muted-foreground">
              <ImageIcon className="h-16 w-16 mx-auto mb-4 opacity-30" />
              <p className="text-lg font-medium">No Image Selected</p>
              <p className="text-sm mt-1">
                Select an image topic from the dropdown above
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
