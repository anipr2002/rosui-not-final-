"use client";

import React from "react";
import type { MapViewState } from "@deck.gl/core";
import { useMapStore } from "@/lib/stores/mapStore";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Car,
  Circle,
  Crosshair,
  Navigation,
  Trash2,
  ZoomIn,
  ZoomOut,
  Satellite,
  MapIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MapControlsProps {
  viewState: MapViewState;
  setViewState: React.Dispatch<React.SetStateAction<MapViewState>>;
}

export function MapControls({ viewState, setViewState }: MapControlsProps) {
  const settings = useMapStore((s) => s.settings);
  const setSettings = useMapStore((s) => s.setSettings);
  const currentPosition = useMapStore((s) => s.currentPosition);
  const gpsTrail = useMapStore((s) => s.gpsTrail);
  const clearTrail = useMapStore((s) => s.clearTrail);

  // Toggle follow mode
  const toggleFollowMode = () => {
    const newFollowMode = !settings.followMode;
    setSettings({ followMode: newFollowMode });

    if (newFollowMode && currentPosition) {
      setViewState((prev) => ({
        ...prev,
        longitude: currentPosition.longitude,
        latitude: currentPosition.latitude,
      }));
    }
  };

  // Toggle tile layer
  const toggleTileLayer = () => {
    setSettings({
      tileLayer: settings.tileLayer === "osm" ? "satellite" : "osm",
    });
  };

  // Toggle marker type
  const toggleMarkerType = () => {
    setSettings({
      markerType: settings.markerType === "dot" ? "car" : "dot",
    });
  };

  // Zoom controls
  const zoomIn = () => {
    setViewState((prev) => ({
      ...prev,
      zoom: Math.min(prev.zoom + 1, 20),
    }));
  };

  const zoomOut = () => {
    setViewState((prev) => ({
      ...prev,
      zoom: Math.max(prev.zoom - 1, 1),
    }));
  };

  // Center on current position
  const centerOnPosition = () => {
    if (currentPosition) {
      setViewState((prev) => ({
        ...prev,
        longitude: currentPosition.longitude,
        latitude: currentPosition.latitude,
        zoom: Math.max(prev.zoom, 15),
      }));
    }
  };

  // GPS status color
  const getStatusColor = () => {
    if (!currentPosition) return "bg-muted-foreground";
    switch (currentPosition.fixStatus) {
      case "fix_3d":
        return "bg-green-500";
      case "fix_2d":
        return "bg-amber-500";
      default:
        return "bg-red-500";
    }
  };

  return (
    <TooltipProvider>
      {/* Compact control panel - bottom right */}
      <div className="absolute bottom-4 right-4 flex items-end gap-2">
        {/* GPS Status pill - compact inline */}
        <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm rounded-lg shadow-lg px-2.5 py-1.5 flex items-center gap-2">
          <div className={cn("w-2 h-2 rounded-full", getStatusColor())} />
          <span className="text-xs font-medium text-foreground">
            {gpsTrail.length}
          </span>
          {currentPosition && (
            <span className="text-[10px] text-muted-foreground font-mono">
              {currentPosition.latitude.toFixed(4)},
              {currentPosition.longitude.toFixed(4)}
            </span>
          )}
        </div>

        {/* Control buttons - single row */}
        <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm rounded-lg shadow-lg p-1 flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={zoomIn}
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Zoom In</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={zoomOut}
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Zoom Out</TooltipContent>
          </Tooltip>

          <div className="w-px h-5 bg-border mx-0.5" />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={centerOnPosition}
                disabled={!currentPosition}
              >
                <Crosshair className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Center</TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={settings.followMode ? "secondary" : "ghost"}
                size="icon"
                className={cn(
                  "h-7 w-7",
                  settings.followMode && "bg-primary/10 text-primary"
                )}
                onClick={toggleFollowMode}
              >
                <Navigation
                  className={cn(
                    "h-3.5 w-3.5",
                    settings.followMode && "fill-current"
                  )}
                />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              Follow {settings.followMode ? "On" : "Off"}
            </TooltipContent>
          </Tooltip>

          <div className="w-px h-5 bg-border mx-0.5" />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={toggleMarkerType}
              >
                {settings.markerType === "dot" ? (
                  <Car className="h-3.5 w-3.5" />
                ) : (
                  <Circle className="h-3.5 w-3.5" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {settings.markerType === "dot"
                ? "Use Car Marker"
                : "Use Dot Marker"}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={toggleTileLayer}
              >
                {settings.tileLayer === "osm" ? (
                  <Satellite className="h-3.5 w-3.5" />
                ) : (
                  <MapIcon className="h-3.5 w-3.5" />
                )}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {settings.tileLayer === "osm" ? "Satellite" : "Street"}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
                onClick={clearTrail}
                disabled={gpsTrail.length === 0}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Clear</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </TooltipProvider>
  );
}
