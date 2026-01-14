"use client";

import React from "react";
import type MapLibreGL from "maplibre-gl";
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
  Navigation,
  Trash2,
  Satellite,
  MapIcon,
  Globe,
  Route,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface MapControlsProps {
  mapRef: React.MutableRefObject<MapLibreGL.Map | null>;
}

export function MapControls({ mapRef }: MapControlsProps) {
  const settings = useMapStore((s) => s.settings);
  const setSettings = useMapStore((s) => s.setSettings);
  const currentPosition = useMapStore((s) => s.currentPosition);
  const gpsTrail = useMapStore((s) => s.gpsTrail);
  const plannedRoute = useMapStore((s) => s.plannedRoute);
  const clearTrail = useMapStore((s) => s.clearTrail);
  const clearPlannedRoute = useMapStore((s) => s.clearPlannedRoute);

  // Toggle follow mode
  const toggleFollowMode = () => {
    const newFollowMode = !settings.followMode;
    setSettings({ followMode: newFollowMode });

    if (newFollowMode && currentPosition && mapRef.current) {
      mapRef.current.flyTo({
        center: [currentPosition.longitude, currentPosition.latitude],
        zoom: Math.max(mapRef.current.getZoom(), 15),
        duration: 500,
      });
    }
  };

  // Cycle tile layer: default -> osm -> satellite -> default
  const cycleTileLayer = () => {
    const layers = ["default", "osm", "satellite"] as const;
    const currentIndex = layers.indexOf(settings.tileLayer);
    const nextIndex = (currentIndex + 1) % layers.length;
    setSettings({ tileLayer: layers[nextIndex] });
  };

  // Toggle marker type
  const toggleMarkerType = () => {
    setSettings({
      markerType: settings.markerType === "dot" ? "car" : "dot",
    });
  };

  // Clear all data
  const handleClearAll = () => {
    clearTrail();
    clearPlannedRoute();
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

  // Get tile layer icon
  const getTileLayerIcon = () => {
    switch (settings.tileLayer) {
      case "default":
        return <Globe className="h-3.5 w-3.5" />;
      case "osm":
        return <MapIcon className="h-3.5 w-3.5" />;
      case "satellite":
        return <Satellite className="h-3.5 w-3.5" />;
    }
  };

  // Get tile layer label
  const getTileLayerLabel = () => {
    switch (settings.tileLayer) {
      case "default":
        return "OSM";
      case "osm":
        return "Satellite";
      case "satellite":
        return "Default";
    }
  };

  return (
    <TooltipProvider>
      {/* Compact control panel - CENTER BOTTOM */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-end gap-2">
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
                onClick={cycleTileLayer}
              >
                {getTileLayerIcon()}
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              Switch to {getTileLayerLabel()}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
                onClick={handleClearAll}
                disabled={gpsTrail.length === 0 && plannedRoute.length === 0}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Clear All</TooltipContent>
          </Tooltip>
        </div>

        {/* Route indicator (if route is loaded) */}
        {plannedRoute.length > 0 && (
          <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm rounded-lg shadow-lg px-2.5 py-1.5 flex items-center gap-1.5">
            <Route className="h-3.5 w-3.5 text-amber-500" />
            <span className="text-xs font-medium text-foreground">
              {plannedRoute.length} pts
            </span>
          </div>
        )}
      </div>
    </TooltipProvider>
  );
}
