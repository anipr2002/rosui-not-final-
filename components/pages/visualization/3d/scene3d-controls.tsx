"use client";

import React from "react";
import { useScene3DStore } from "@/lib/panels/PanelStoreContext";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Grid3X3,
  Axis3D,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Move3D,
} from "lucide-react";
import { cn } from "@/lib/utils";

export function Scene3DControls() {
  const store = useScene3DStore();
  const settings = store((s) => s.settings);
  const setSceneSettings = store((s) => s.setSceneSettings);
  const topicConfigs = store((s) => s.topicConfigs);
  const urdfLayers = store((s) => s.urdfLayers);
  const updateUrdfLayer = store((s) => s.updateUrdfLayer);

  const [showTopics, setShowTopics] = React.useState(false);

  // Frame axes: on if any enabled URDF layer has it on
  const hasUrdfLayers = urdfLayers.some((l) => l.enabled);
  const frameAxesOn = urdfLayers.some((l) => l.enabled && l.showFrameAxes);
  const toggleFrameAxes = () => {
    const next = !frameAxesOn;
    urdfLayers.forEach((l) => {
      if (l.enabled) updateUrdfLayer(l.id, { showFrameAxes: next });
    });
  };

  // Get visible topics
  const visibleTopics = Array.from(topicConfigs.values()).filter(
    (c) => c.enabled && c.visible
  );

  // Toggle scene settings
  const toggleGrid = () =>
    setSceneSettings({ showGrid: !settings.scene.showGrid });
  const toggleAxes = () =>
    setSceneSettings({ showAxes: !settings.scene.showAxes });
  const toggleStats = () =>
    setSceneSettings({ showStats: !settings.scene.showStats });

  // Get renderer type color
  const getRendererColor = (type: string) => {
    switch (type) {
      case "transforms":
        return "bg-blue-500";
      case "laserScan":
        return "bg-orange-500";
      case "pointCloud":
        return "bg-green-500";
      case "velodyneScan":
        return "bg-purple-500";
      case "marker":
        return "bg-pink-500";
      default:
        return "bg-muted-foreground";
    }
  };

  return (
    <TooltipProvider>
      {/* Compact control panel - bottom center */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        {/* Topics list - collapsible */}
        {showTopics && visibleTopics.length > 0 && (
          <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm rounded-lg shadow-lg px-2.5 py-2 max-w-[200px] max-h-[150px] overflow-y-auto">
            <div className="text-[10px] font-medium text-muted-foreground uppercase tracking-wider mb-1.5">
              Active Topics
            </div>
            <div className="flex flex-col gap-1">
              {visibleTopics.map((config) => (
                <div
                  key={config.topic}
                  className="flex items-center gap-1.5 text-xs"
                >
                  <div
                    className={cn(
                      "w-1.5 h-1.5 rounded-full flex-shrink-0",
                      getRendererColor(config.rendererType)
                    )}
                  />
                  <span className="truncate text-foreground/80 font-mono text-[10px]">
                    {config.topic}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main control row */}
        <div className="flex items-end gap-2">
          {/* Topic count pill */}
          <button
            onClick={() => setShowTopics(!showTopics)}
            className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm rounded-lg shadow-lg px-2.5 py-1.5 flex items-center gap-2 hover:bg-white dark:hover:bg-zinc-800 transition-colors"
          >
            <div
              className={cn(
                "w-2 h-2 rounded-full",
                visibleTopics.length > 0
                  ? "bg-green-500"
                  : "bg-muted-foreground"
              )}
            />
            <span className="text-xs font-medium text-foreground">
              {visibleTopics.length}
            </span>
            <span className="text-[10px] text-muted-foreground">topics</span>
            {showTopics ? (
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            ) : (
              <ChevronUp className="h-3 w-3 text-muted-foreground" />
            )}
          </button>

          {/* Control buttons */}
          <div className="bg-white/95 dark:bg-zinc-900/95 backdrop-blur-sm rounded-lg shadow-lg p-1 flex items-center gap-0.5">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={settings.scene.showGrid ? "secondary" : "ghost"}
                  size="icon"
                  className={cn(
                    "h-7 w-7",
                    settings.scene.showGrid && "bg-primary/10 text-primary"
                  )}
                  onClick={toggleGrid}
                >
                  <Grid3X3 className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                Grid {settings.scene.showGrid ? "On" : "Off"}
              </TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={settings.scene.showAxes ? "secondary" : "ghost"}
                  size="icon"
                  className={cn(
                    "h-7 w-7",
                    settings.scene.showAxes && "bg-primary/10 text-primary"
                  )}
                  onClick={toggleAxes}
                >
                  <Axis3D className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                Axes {settings.scene.showAxes ? "On" : "Off"}
              </TooltipContent>
            </Tooltip>

            {hasUrdfLayers && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant={frameAxesOn ? "secondary" : "ghost"}
                    size="icon"
                    className={cn(
                      "h-7 w-7",
                      frameAxesOn && "bg-primary/10 text-primary"
                    )}
                    onClick={toggleFrameAxes}
                  >
                    <Move3D className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  Frame Axes {frameAxesOn ? "On" : "Off"}
                </TooltipContent>
              </Tooltip>
            )}

            <div className="w-px h-5 bg-border mx-0.5" />

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant={settings.scene.showStats ? "secondary" : "ghost"}
                  size="icon"
                  className={cn(
                    "h-7 w-7",
                    settings.scene.showStats && "bg-primary/10 text-primary"
                  )}
                  onClick={toggleStats}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                Stats {settings.scene.showStats ? "On" : "Off"}
              </TooltipContent>
            </Tooltip>
          </div>
        </div>
      </div>
    </TooltipProvider>
  );
}
