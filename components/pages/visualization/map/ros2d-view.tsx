"use client";

import React, { useRef, useEffect, useCallback, useMemo } from "react";
import { useTheme } from "next-themes";
import { useRos2DMapStore } from "@/lib/stores/ros2dMapStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { Ros2DControls } from "./ros2d-controls";
import type {
  OccupancyGridMessage,
  LaserScanMessage,
  PathMessage,
} from "@/lib/map/types";
import { cn } from "@/lib/utils";

const PIXEL_SCALE = 50; // Pixels per meter

// Theme-aware colors
const THEME_COLORS = {
  dark: {
    background: "#18181b", // zinc-900
    gridLine: "#27272a", // zinc-800
    gridAxis: "#3f3f46", // zinc-700
  },
  light: {
    background: "#fafafa", // zinc-50
    gridLine: "#e4e4e7", // zinc-200
    gridAxis: "#a1a1aa", // zinc-400
  },
};

/**
 * Main ROS 2D Map View component.
 * Uses a unified render loop to draw OccupancyGrid, LaserScan, and Path.
 */
export function Ros2DView() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapImageRef = useRef<ImageBitmap | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const [dimensions, setDimensions] = React.useState({
    width: 800,
    height: 600,
  });
  const [isDragging, setIsDragging] = React.useState(false);
  const [lastMousePos, setLastMousePos] = React.useState({ x: 0, y: 0 });

  // Theme detection
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const colors = isDark ? THEME_COLORS.dark : THEME_COLORS.light;

  // Store state
  const viewport = useRos2DMapStore((s) => s.viewport);
  const settings = useRos2DMapStore((s) => s.settings);
  const occupancyGrid = useRos2DMapStore((s) => s.occupancyGrid);
  const laserScan = useRos2DMapStore((s) => s.laserScan);
  const path = useRos2DMapStore((s) => s.path);
  const setOccupancyGrid = useRos2DMapStore((s) => s.setOccupancyGrid);
  const setLaserScan = useRos2DMapStore((s) => s.setLaserScan);
  const setPath = useRos2DMapStore((s) => s.setPath);
  const setMapSubscribed = useRos2DMapStore((s) => s.setMapSubscribed);
  const setScanSubscribed = useRos2DMapStore((s) => s.setScanSubscribed);
  const setPlanSubscribed = useRos2DMapStore((s) => s.setPlanSubscribed);
  const pan = useRos2DMapStore((s) => s.pan);
  const setViewport = useRos2DMapStore((s) => s.setViewport);

  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  // Resize observer for container
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        const { width, height } = entry.contentRect;
        setDimensions({
          width: Math.floor(width),
          height: Math.floor(height),
        });
      }
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []);

  // Subscribe to topics
  useEffect(() => {
    if (!isConnected) return;

    const subscriptions: (() => void)[] = [];

    // Map subscription
    if (settings.mapTopic) {
      const unsub = connectionManager.subscribeToTopic(
        "primary",
        settings.mapTopic,
        "nav_msgs/OccupancyGrid",
        (msg) => setOccupancyGrid(msg as OccupancyGridMessage),
        { throttleRate: settings.throttleRate, priority: "medium" }
      );
      subscriptions.push(unsub);
      setMapSubscribed(true);
    }

    // Scan subscription
    if (settings.scanTopic) {
      const unsub = connectionManager.subscribeToTopic(
        "primary",
        settings.scanTopic,
        "sensor_msgs/LaserScan",
        (msg) => setLaserScan(msg as LaserScanMessage),
        { throttleRate: settings.throttleRate, priority: "high" }
      );
      subscriptions.push(unsub);
      setScanSubscribed(true);
    }

    // Plan subscription
    if (settings.planTopic) {
      const unsub = connectionManager.subscribeToTopic(
        "primary",
        settings.planTopic,
        "nav_msgs/Path",
        (msg) => setPath(msg as PathMessage),
        { throttleRate: settings.throttleRate, priority: "low" }
      );
      subscriptions.push(unsub);
      setPlanSubscribed(true);
    }

    return () => {
      subscriptions.forEach((unsub) => unsub());
      setMapSubscribed(false);
      setScanSubscribed(false);
      setPlanSubscribed(false);
    };
  }, [
    isConnected,
    settings.mapTopic,
    settings.scanTopic,
    settings.planTopic,
    settings.throttleRate,
    setOccupancyGrid,
    setLaserScan,
    setPath,
    setMapSubscribed,
    setScanSubscribed,
    setPlanSubscribed,
  ]);

  // Convert OccupancyGrid to ImageBitmap (cached)
  useEffect(() => {
    if (!occupancyGrid?.info) {
      mapImageRef.current = null;
      return;
    }

    const { width, height } = occupancyGrid.info;
    const { data } = occupancyGrid;

    // Create ImageData
    const imageData = new ImageData(width, height);
    const pixels = imageData.data;

    for (let i = 0; i < data.length; i++) {
      const value = data[i];
      const pixelIndex = i * 4;

      let color: number;
      if (value === -1) {
        color = 128; // Gray - unknown
      } else if (value === 0) {
        color = 255; // White - free
      } else {
        color = Math.floor(255 * (1 - value / 100)); // Darker = more occupied
      }

      pixels[pixelIndex] = color;
      pixels[pixelIndex + 1] = color;
      pixels[pixelIndex + 2] = color;
      pixels[pixelIndex + 3] = 255;
    }

    // Create ImageBitmap for fast rendering
    createImageBitmap(imageData).then((bitmap) => {
      mapImageRef.current = bitmap;
    });
  }, [occupancyGrid]);

  // Unified render function
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear canvas

    // Clear canvas with theme-aware background
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw grid with theme-aware colors
    drawGrid(ctx, canvas.width, canvas.height, viewport, colors);

    // Apply viewport transform for all layers
    ctx.save();
    ctx.translate(
      canvas.width / 2 + viewport.offsetX,
      canvas.height / 2 + viewport.offsetY
    );
    ctx.scale(viewport.zoom, -viewport.zoom); // Flip Y for ROS coordinate system

    // 1. Draw OccupancyGrid
    if (settings.showMap && mapImageRef.current && occupancyGrid?.info) {
      const { resolution, origin } = occupancyGrid.info;
      const { width, height } = occupancyGrid.info;

      ctx.save();
      // Apply map origin
      ctx.translate(
        origin.position.x * PIXEL_SCALE,
        origin.position.y * PIXEL_SCALE
      );
      // Scale to match resolution
      const scale = resolution * PIXEL_SCALE;
      ctx.scale(scale, -scale); // Flip Y back for image
      ctx.drawImage(mapImageRef.current, 0, -height); // Draw at correct position
      ctx.restore();
    }

    // 2. Draw Path
    if (settings.showPlan && path?.poses && path.poses.length >= 2) {
      ctx.strokeStyle = settings.planColor;
      ctx.lineWidth = settings.planWidth / viewport.zoom;
      ctx.setLineDash([10 / viewport.zoom, 5 / viewport.zoom]);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      ctx.beginPath();
      const firstPos = path.poses[0].pose.position;
      ctx.moveTo(firstPos.x * PIXEL_SCALE, firstPos.y * PIXEL_SCALE);

      for (let i = 1; i < path.poses.length; i++) {
        const pos = path.poses[i].pose.position;
        ctx.lineTo(pos.x * PIXEL_SCALE, pos.y * PIXEL_SCALE);
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 3. Draw LaserScan
    if (settings.showScan && laserScan?.ranges) {
      const { ranges, angle_min, angle_increment, range_min, range_max } =
        laserScan;

      ctx.fillStyle = settings.scanColor;
      const pointSize = settings.scanPointSize / viewport.zoom;

      for (let i = 0; i < ranges.length; i++) {
        const range = ranges[i];
        if (range < range_min || range > range_max || !isFinite(range))
          continue;

        const angle = angle_min + i * angle_increment;
        const x = range * Math.cos(angle) * PIXEL_SCALE;
        const y = range * Math.sin(angle) * PIXEL_SCALE;

        ctx.beginPath();
        ctx.arc(x, y, pointSize, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }, [viewport, settings, occupancyGrid, laserScan, path, colors]);

  // Animation loop
  useEffect(() => {
    const animate = () => {
      render();
      animationFrameRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [render]);

  // Mouse handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true);
    setLastMousePos({ x: e.clientX, y: e.clientY });
  }, []);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging) return;
      const deltaX = e.clientX - lastMousePos.x;
      const deltaY = e.clientY - lastMousePos.y;
      pan(deltaX, deltaY);
      setLastMousePos({ x: e.clientX, y: e.clientY });
    },
    [isDragging, lastMousePos, pan]
  );

  const handleMouseUp = useCallback(() => setIsDragging(false), []);
  const handleMouseLeave = useCallback(() => setIsDragging(false), []);

  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      e.preventDefault();
      const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.max(0.1, Math.min(10, viewport.zoom * zoomFactor));
      setViewport({ zoom: newZoom });
    },
    [viewport.zoom, setViewport]
  );

  return (
    <div className="relative w-full h-full min-h-[500px]">
      <div
        ref={containerRef}
        className={cn(
          "relative w-full h-full overflow-hidden",
          isDragging ? "cursor-grabbing" : "cursor-grab"
        )}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseLeave}
        onWheel={handleWheel}
      >
        <canvas
          ref={canvasRef}
          width={dimensions.width}
          height={dimensions.height}
          className="absolute inset-0"
        />
      </div>

      <Ros2DControls />

      {!isConnected && (
        <div className="absolute top-4 right-4 bg-amber-500/90 text-white px-3 py-1.5 rounded-md text-sm font-medium shadow-lg">
          Disconnected - No data
        </div>
      )}

      {occupancyGrid && (
        <div className="absolute top-4 left-4 bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm rounded-lg shadow-lg px-3 py-2">
          <div className="text-xs text-muted-foreground">
            Map: {occupancyGrid.info.width} × {occupancyGrid.info.height} cells
          </div>
          <div className="text-xs text-muted-foreground">
            Resolution: {(occupancyGrid.info.resolution * 100).toFixed(1)}{" "}
            cm/cell
          </div>
        </div>
      )}
    </div>
  );
}

function drawGrid(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  viewport: { zoom: number; offsetX: number; offsetY: number },
  colors: { gridLine: string; gridAxis: string }
) {
  const gridSize = 50 * viewport.zoom;
  const centerX = width / 2 + viewport.offsetX;
  const centerY = height / 2 + viewport.offsetY;

  ctx.save();
  ctx.strokeStyle = colors.gridLine;
  ctx.lineWidth = 1;

  const startX = centerX % gridSize;
  for (let x = startX; x < width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }

  const startY = centerY % gridSize;
  for (let y = startY; y < height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.strokeStyle = colors.gridAxis;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, centerY);
  ctx.lineTo(width, centerY);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(centerX, 0);
  ctx.lineTo(centerX, height);
  ctx.stroke();

  ctx.restore();
}
