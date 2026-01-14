"use client";

import React from "react";
import { useRos2DMapStore } from "@/lib/stores/ros2dMapStore";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Map,
  Radar,
  Route,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function Ros2DControls() {
  const settings = useRos2DMapStore((s) => s.settings);
  const setSettings = useRos2DMapStore((s) => s.setSettings);
  const viewport = useRos2DMapStore((s) => s.viewport);
  const isMapSubscribed = useRos2DMapStore((s) => s.isMapSubscribed);
  const isScanSubscribed = useRos2DMapStore((s) => s.isScanSubscribed);
  const isPlanSubscribed = useRos2DMapStore((s) => s.isPlanSubscribed);
  const occupancyGrid = useRos2DMapStore((s) => s.occupancyGrid);
  const laserScan = useRos2DMapStore((s) => s.laserScan);
  const path = useRos2DMapStore((s) => s.path);
  const zoomIn = useRos2DMapStore((s) => s.zoomIn);
  const zoomOut = useRos2DMapStore((s) => s.zoomOut);
  const resetViewport = useRos2DMapStore((s) => s.resetViewport);
  const clearAll = useRos2DMapStore((s) => s.clearAll);

  // Toggle layer visibility
  const toggleMap = () => setSettings({ showMap: !settings.showMap });
  const toggleScan = () => setSettings({ showScan: !settings.showScan });
  const togglePlan = () => setSettings({ showPlan: !settings.showPlan });

  // Get status indicator color
  const getStatusColor = (isSubscribed: boolean, hasData: boolean) => {
    if (hasData) return "bg-green-500";
    if (isSubscribed) return "bg-amber-500";
    return "bg-muted-foreground";
  };

  return (
    <TooltipProvider>
      {/* Compact control panel - CENTER BOTTOM */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-end gap-2">
        {/* Topic Status Indicators */}
        <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm rounded-lg shadow-lg px-3 py-2 flex items-center gap-3">
          {/* Map status */}
          <div className="flex items-center gap-1.5">
            <div
              className={cn(
                "w-2 h-2 rounded-full",
                getStatusColor(isMapSubscribed, !!occupancyGrid)
              )}
            />
            <span className="text-xs font-medium text-foreground">Map</span>
          </div>

          {/* Scan status */}
          <div className="flex items-center gap-1.5">
            <div
              className={cn(
                "w-2 h-2 rounded-full",
                getStatusColor(isScanSubscribed, !!laserScan)
              )}
            />
            <span className="text-xs font-medium text-foreground">Scan</span>
          </div>

          {/* Plan status */}
          <div className="flex items-center gap-1.5">
            <div
              className={cn(
                "w-2 h-2 rounded-full",
                getStatusColor(isPlanSubscribed, !!path)
              )}
            />
            <span className="text-xs font-medium text-foreground">Plan</span>
          </div>
        </div>

        {/* Layer toggles */}
        <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm rounded-lg shadow-lg p-1 flex items-center gap-0.5">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={settings.showMap ? "secondary" : "ghost"}
                size="icon"
                className={cn(
                  "h-7 w-7",
                  settings.showMap && "bg-primary/10 text-primary"
                )}
                onClick={toggleMap}
              >
                <Map className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {settings.showMap ? "Hide Map" : "Show Map"}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={settings.showScan ? "secondary" : "ghost"}
                size="icon"
                className={cn(
                  "h-7 w-7",
                  settings.showScan && "bg-primary/10 text-primary"
                )}
                onClick={toggleScan}
              >
                <Radar className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {settings.showScan ? "Hide Scan" : "Show Scan"}
            </TooltipContent>
          </Tooltip>

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant={settings.showPlan ? "secondary" : "ghost"}
                size="icon"
                className={cn(
                  "h-7 w-7",
                  settings.showPlan && "bg-primary/10 text-primary"
                )}
                onClick={togglePlan}
              >
                <Route className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">
              {settings.showPlan ? "Hide Plan" : "Show Plan"}
            </TooltipContent>
          </Tooltip>

          <div className="w-px h-5 bg-border mx-0.5" />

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

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={resetViewport}
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Reset View</TooltipContent>
          </Tooltip>

          <div className="w-px h-5 bg-border mx-0.5" />

          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-destructive hover:text-destructive"
                onClick={clearAll}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="top">Clear All</TooltipContent>
          </Tooltip>
        </div>

        {/* Zoom indicator */}
        <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm rounded-lg shadow-lg px-2.5 py-1.5">
          <span className="text-xs font-mono text-muted-foreground">
            {(viewport.zoom * 100).toFixed(0)}%
          </span>
        </div>
      </div>
    </TooltipProvider>
  );
}
