// components/dashboard/PlaybackMosaicDashboard.tsx
// Playback mode mosaic dashboard with timeline controls

"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Mosaic,
  MosaicContext,
  MosaicNode,
  MosaicPath,
  MosaicWindow,
  MosaicWindowContext,
} from "react-mosaic-component";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { PanelSelector } from "@/components/panels/PanelSelector";
import { PlaybackTimeline } from "@/components/playback/PlaybackTimeline";
import { initializePanelRegistry } from "@/lib/panels/init";
import {
  PlayCircle,
  FileVideo,
  Upload,
  RotateCcw,
  SplitSquareVertical,
  Maximize2,
  X,
  Settings,
  Eye,
  EyeOff,
} from "lucide-react";
import { panelRegistry } from "@/lib/panels/registry";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { PanelSettingsDialog } from "@/components/panels/shared/PanelSettingsDialog";

// ==================== Zero State ====================

function DashboardZeroState({
  onAddPanel,
}: {
  onAddPanel: (id: string) => void;
}) {
  return (
    <div
      className={cn(
        "absolute inset-1 rounded-xl p-1",
        "bg-[#f9f9fb] dark:bg-sidebar",
        "shadow-inner"
      )}
    >
      <div
        className={cn(
          "h-full w-full rounded-lg p-6",
          "bg-white dark:bg-background",
          "border border-border shadow-sm",
          "flex flex-col items-center justify-center gap-4"
        )}
      >
        <PlayCircle className="size-12 text-muted-foreground" />
        <div className="text-center">
          <div className="text-foreground font-medium">No panels yet</div>
          <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
            Add panels to visualize the recorded data. Use the timeline at the
            bottom to control playback.
          </div>
        </div>
        <PanelSelector onSelect={onAddPanel} />
      </div>
    </div>
  );
}

// ==================== File Info ====================

function FileInfo() {
  const fileName = usePlaybackStore((s) => s.fileName);
  const topics = usePlaybackStore((s) => s.topics);
  const error = usePlaybackStore((s) => s.error);
  const loadFile = usePlaybackStore((s) => s.loadFile);
  const dispose = usePlaybackStore((s) => s.dispose);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        await loadFile(file);
        toast.success("File loaded successfully", {
          description: `Loaded ${file.name}`,
        });
      } catch (err) {
        toast.error("Failed to load file", {
          description: err instanceof Error ? err.message : "Unknown error",
        });
      }
    }
  };

  return (
    <div className="flex items-center gap-3 text-sm">
      <div className="flex items-center gap-2 text-muted-foreground">
        <FileVideo className="size-4" />
        <span className="font-medium">{fileName || "No file loaded"}</span>
      </div>
      {topics.length > 0 && (
        <div className="text-muted-foreground">
          {topics.length} topic{topics.length !== 1 && "s"}
        </div>
      )}
      {/* Load new file button */}
      <label className="cursor-pointer">
        <input
          type="file"
          accept=".mcap"
          onChange={handleFileUpload}
          className="hidden"
        />
        <Button
          variant="ghost"
          size="sm"
          className="h-7 text-xs gap-1.5"
          asChild
        >
          <span>
            <Upload className="size-3.5" />
            Load File
          </span>
        </Button>
      </label>
      {/* Show error indicator */}
      {error && (
        <div className="flex items-center gap-2 text-destructive">
          <span className="text-xs">Error: {error}</span>
          <Button
            variant="ghost"
            size="sm"
            className="h-6 text-xs gap-1"
            onClick={() => dispose()}
          >
            <RotateCcw className="size-3" />
            Reset
          </Button>
        </div>
      )}
    </div>
  );
}

// ==================== Panel Toolbar ====================

interface PanelToolbarProps {
  panelId: string;
  panelType: string;
  onClose: (panelId: string) => void;
  onSplit: (
    panelId: string,
    path: MosaicPath,
    direction: "row" | "column"
  ) => void;
}

function PanelToolbar({
  panelId,
  panelType,
  onClose,
  onSplit,
}: PanelToolbarProps) {
  const { mosaicActions } = React.useContext(MosaicContext);
  const { mosaicWindowActions } = React.useContext(MosaicWindowContext);
  const [settingsOpen, setSettingsOpen] = React.useState(false);

  const path = mosaicWindowActions.getPath();
  const definition = panelRegistry.get(panelType);
  const settings = useDashboardStore((s) => s.getPanelSettings(panelId));
  const updateSettings = useDashboardStore((s) => s.updatePanelSettings);

  const title = definition?.title ?? "Panel";
  const Icon = definition?.icon;
  const SettingsComponent = definition?.settingsComponent;

  const titleClasses = cn(
    "min-w-0 flex-1 flex items-center gap-2 overflow-hidden",
    "text-[13px] font-medium text-foreground cursor-grab"
  );

  const draggableTitle = mosaicWindowActions.connectDragSource(
    <div title={title} className={titleClasses}>
      {Icon && <Icon className="size-4 text-muted-foreground shrink-0" />}
      <span className="text-ellipsis whitespace-nowrap overflow-hidden">
        {title}
      </span>
    </div>
  );

  return (
    <div
      className={cn(
        "w-full flex items-center justify-between gap-3",
        "h-10 px-3 rounded-t-xl",
        "bg-white dark:bg-background",
        "border border-border"
      )}
    >
      {draggableTitle ?? (
        <div title={title} className={titleClasses}>
          {Icon && <Icon className="size-4 text-muted-foreground shrink-0" />}
          <span className="text-ellipsis whitespace-nowrap overflow-hidden">
            {title}
          </span>
        </div>
      )}
      <div className="flex items-center gap-1">
        {/* Settings Button */}
        {SettingsComponent && definition && (
          <>
            <Button
              variant="ghost"
              size="icon"
              className="size-7"
              title="Settings"
              onClick={() => setSettingsOpen(true)}
            >
              <Settings className="size-4" />
              <span className="sr-only">Settings</span>
            </Button>
            <PanelSettingsDialog
              open={settingsOpen}
              onOpenChange={setSettingsOpen}
              title={`${definition.title} Settings`}
            >
              <div className="p-4">
                <SettingsComponent
                  panelId={panelId}
                  settings={settings ?? definition.defaultSettings}
                  onSettingsChange={(partial) =>
                    updateSettings(panelId, partial as Record<string, unknown>)
                  }
                  source="playback"
                />
              </div>
            </PanelSettingsDialog>
          </>
        )}

        {/* Split Vertically */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          title="Split Vertical"
          onClick={() => onSplit(panelId, path, "column")}
        >
          <SplitSquareVertical className="size-4" />
          <span className="sr-only">Split Vertical</span>
        </Button>

        {/* Split Horizontally */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          title="Split Horizontal"
          onClick={() => onSplit(panelId, path, "row")}
        >
          <SplitSquareVertical className="size-4 rotate-90" />
          <span className="sr-only">Split Horizontal</span>
        </Button>

        {/* Expand */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          title="Expand"
          onClick={() => mosaicActions.expand(path)}
        >
          <Maximize2 className="size-4" />
          <span className="sr-only">Expand</span>
        </Button>

        {/* Close */}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7"
          title="Close Window"
          onClick={() => onClose(panelId)}
        >
          <X className="size-4" />
          <span className="sr-only">Close Window</span>
        </Button>
      </div>
    </div>
  );
}

const MemoPanelToolbar = React.memo(PanelToolbar);

// ==================== Panel Content Wrapper ====================

interface PanelContentWrapperProps {
  panelId: string;
  panelType: string;
  source: "live" | "playback";
}

function PanelContentWrapper({
  panelId,
  panelType,
  source,
}: PanelContentWrapperProps) {
  const definition = panelRegistry.get(panelType);
  const settings = useDashboardStore((s) => s.getPanelSettings(panelId));

  if (!definition) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        Unknown panel type: {panelType}
      </div>
    );
  }

  const PanelComponent = definition.component;

  return (
    <div className="h-full overflow-hidden bg-background">
      <PanelComponent
        panelId={panelId}
        settings={settings ?? definition.defaultSettings}
        source={source}
      />
    </div>
  );
}

const MemoPanelContentWrapper = React.memo(PanelContentWrapper);

// ==================== Main Component ====================

export function PlaybackMosaicDashboard() {
  const layout = useDashboardStore((s) => s.layout);
  const setLayout = useDashboardStore((s) => s.setLayout);
  const getPanel = useDashboardStore((s) => s.getPanel);
  const removePanel = useDashboardStore((s) => s.removePanel);
  const addPanel = useDashboardStore((s) => s.addPanel);
  const updatePanelSettings = useDashboardStore((s) => s.updatePanelSettings);

  // Initialize panel registry on mount
  useEffect(() => {
    initializePanelRegistry();
  }, []);

  // Distraction-free mode state
  const [isDistractionFree, setIsDistractionFree] = useState(false);

  // Handle adding a new panel to the layout
  const handleAddPanel = useCallback(
    (panelId: string) => {
      if (!layout) {
        // First panel - set as root
        setLayout(panelId);
      } else {
        // Add to existing layout - split horizontally
        setLayout({
          direction: "row",
          first: layout,
          second: panelId,
          splitPercentage: 50,
        });
      }
    },
    [layout, setLayout]
  );

  // Handle removing a panel
  const handleRemovePanel = useCallback(
    (panelId: string) => {
      removePanel(panelId);

      // Clean up layout
      if (layout === panelId) {
        setLayout(null);
      } else if (typeof layout === "object" && layout !== null) {
        // Remove panel from mosaic tree
        const cleanLayout = removePanelFromLayout(layout, panelId);
        setLayout(cleanLayout);
      }
    },
    [layout, removePanel, setLayout]
  );

  // Handle splitting a panel
  const handleSplitPanel = useCallback(
    (panelId: string, path: MosaicPath, direction: "row" | "column") => {
      const sourcePanel = getPanel(panelId);
      if (!sourcePanel) return;

      const newPanelId = addPanel(sourcePanel.type);
      if (!newPanelId) return;

      if (sourcePanel.settings) {
        updatePanelSettings(
          newPanelId,
          sourcePanel.settings as Record<string, unknown>
        );
      }

      const updateLayout = (
        node: MosaicNode<string> | null,
        targetPath: MosaicPath
      ): MosaicNode<string> | null => {
        if (node === null) return null;

        if (targetPath.length === 0) {
          if (typeof node === "string") {
            return {
              direction,
              first: node,
              second: newPanelId,
              splitPercentage: 50,
            };
          }
          return node;
        }

        if (typeof node === "string") {
          return node;
        }

        const [nextDirection, ...remainingPath] = targetPath;
        if (nextDirection === "first") {
          return {
            ...node,
            first: updateLayout(node.first, remainingPath) ?? node.first,
          };
        } else {
          return {
            ...node,
            second: updateLayout(node.second, remainingPath) ?? node.second,
          };
        }
      };

      const newLayout = updateLayout(layout, path);
      setLayout(newLayout);
    },
    [layout, setLayout, getPanel, addPanel, updatePanelSettings]
  );

  // Zero state view
  const zeroStateView = <DashboardZeroState onAddPanel={handleAddPanel} />;

  const renderTile = useCallback(
    (id: string, path: MosaicPath) => {
      const panel = getPanel(id);
      if (!panel) return null;

      return (
        <MosaicWindow<string>
          path={path}
          title=""
          toolbarControls={<></>}
          draggable={false}
          renderToolbar={() =>
            isDistractionFree ? null : (
              <MemoPanelToolbar
                panelId={id}
                panelType={panel.type}
                onClose={handleRemovePanel}
                onSplit={handleSplitPanel}
              />
            )
          }
          renderPreview={() => (
            <div className="mosaic-preview">
              <div className="mosaic-window-toolbar">
                <div className="mosaic-window-title">
                  {panelRegistry.get(panel.type)?.title ?? "Panel"}
                </div>
              </div>
              <div className="mosaic-window-body">
                <div className="text-sm font-medium text-muted-foreground">
                  {panelRegistry.get(panel.type)?.title ?? "Panel"}
                </div>
              </div>
            </div>
          )}
        >
          <MemoPanelContentWrapper
            panelId={id}
            panelType={panel.type}
            source="playback"
          />
        </MosaicWindow>
      );
    },
    [getPanel, handleRemovePanel, handleSplitPanel, isDistractionFree]
  );

  return (
    <div className="h-full flex flex-col">
      {/* Dashboard Header */}
      <div className="flex items-center justify-between gap-4 p-4 border-b border-border bg-background shrink-0">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold">Playback Dashboard</h1>
          <FileInfo />
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            title={
              isDistractionFree ? "Show panel toolbars" : "Hide panel toolbars"
            }
            onClick={() => setIsDistractionFree(!isDistractionFree)}
          >
            {isDistractionFree ? (
              <Eye className="size-4" />
            ) : (
              <EyeOff className="size-4" />
            )}
          </Button>
          <PanelSelector onSelect={handleAddPanel} />
        </div>
      </div>

      {/* Mosaic Area */}
      <div className="flex-1 relative">
        <Mosaic<string>
          className="rosui-mosaic"
          blueprintNamespace="rosui"
          value={layout}
          onChange={setLayout}
          zeroStateView={zeroStateView}
          renderTile={renderTile}
        />
      </div>

      {/* Timeline Controls */}
      <PlaybackTimeline />
    </div>
  );
}

// ==================== Helper Functions ====================

/**
 * Remove a panel from the mosaic layout tree
 */
function removePanelFromLayout(
  node: MosaicNode<string>,
  panelId: string
): MosaicNode<string> | null {
  if (typeof node === "string") {
    return node === panelId ? null : node;
  }

  const first = removePanelFromLayout(node.first, panelId);
  const second = removePanelFromLayout(node.second, panelId);

  if (first === null) return second;
  if (second === null) return first;

  return {
    ...node,
    first,
    second,
  };
}
