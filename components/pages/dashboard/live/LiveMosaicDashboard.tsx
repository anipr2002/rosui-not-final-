// components/dashboard/LiveMosaicDashboard.tsx
// Live mode mosaic dashboard with panel management

"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Mosaic,
  MosaicContext,
  MosaicNode,
  MosaicPath,
  MosaicWindow,
  MosaicWindowContext,
} from "react-mosaic-component";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import { PanelWrapper } from "@/components/panels/PanelWrapper";
import { PanelSelector } from "@/components/panels/PanelSelector";
import { initializePanelRegistry } from "@/lib/panels/init";
import {
  Radio,
  Wifi,
  WifiOff,
  AlertCircle,
  SplitSquareVertical,
  Maximize2,
  X,
  Settings,
  Eye,
  EyeOff,
} from "lucide-react";
import { panelRegistry } from "@/lib/panels/registry";
import { cn } from "@/lib/utils";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { PanelSettingsDialog } from "@/components/panels/shared";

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
        <Radio className="size-12 text-muted-foreground" />
        <div className="text-center">
          <div className="text-foreground font-medium">No panels yet</div>
          <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
            Add panels to visualize live ROS data. Each panel can be resized,
            moved, or removed.
          </div>
        </div>
        <PanelSelector onSelect={onAddPanel} />
      </div>
    </div>
  );
}

// ==================== Connection Status ====================

function ConnectionStatus({ connectionName }: { connectionName: string }) {
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;
  const reconnectAttempts = connectionState.reconnectAttempts;
  const isReconnecting = reconnectAttempts > 0 && !isConnected;

  return (
    <div className="flex items-center gap-2">
      <div
        className={cn(
          "flex items-center gap-2 px-3 py-1.5 rounded-full text-sm",
          isConnected
            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400"
            : isReconnecting
              ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
              : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400"
        )}
      >
        {isConnected ? (
          <Wifi className="size-4" />
        ) : (
          <WifiOff className="size-4" />
        )}
        <span>
          {isConnected
            ? "Connected"
            : isReconnecting
              ? `Reconnecting (${reconnectAttempts})`
              : "Disconnected"}
        </span>
      </div>
      {!isConnected && !isReconnecting && (
        <Button asChild variant="outline" size="sm" className="h-7 text-xs">
          <Link href="/connection">Configure</Link>
        </Button>
      )}
    </div>
  );
}

// ==================== Disconnected Warning ====================

function DisconnectedWarning() {
  return (
    <div
      className={cn(
        "mx-4 mt-4 rounded-lg p-4",
        "bg-amber-50 dark:bg-amber-900/20",
        "border border-amber-200 dark:border-amber-800",
        "flex items-start gap-3"
      )}
    >
      <AlertCircle className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
      <div className="flex-1 min-w-0">
        <h4 className="text-sm font-medium text-amber-800 dark:text-amber-200">
          Not Connected to ROS
        </h4>
        <p className="text-sm text-amber-700 dark:text-amber-300 mt-1">
          Connect to a ROS system to receive live data. Panels will show data
          once connected.
        </p>
        <Button asChild variant="outline" size="sm" className="mt-3">
          <Link href="/connection">Go to Connection Settings</Link>
        </Button>
      </div>
    </div>
  );
}

// ==================== Panel Toolbar ====================

interface PanelToolbarProps {
  panelId: string;
  panelType: string;
  onClose: () => void;
  onSplit: (direction: "row" | "column") => void;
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
        {/* Settings Dialog */}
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
                  source="live"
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
          onClick={() => onSplit("column")}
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
          onClick={() => onSplit("row")}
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
          onClick={onClose}
        >
          <X className="size-4" />
          <span className="sr-only">Close Window</span>
        </Button>
      </div>
    </div>
  );
}

// ==================== Panel Content Wrapper ====================

interface PanelContentWrapperProps {
  panelId: string;
  panelType: string;
  source: "live" | "playback";
  connectionName?: string;
}

function PanelContentWrapper({
  panelId,
  panelType,
  source,
  connectionName,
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
        connectionName={connectionName}
      />
    </div>
  );
}

// ==================== Main Component ====================

export function LiveMosaicDashboard() {
  const layout = useDashboardStore((s) => s.layout);
  const setLayout = useDashboardStore((s) => s.setLayout);
  const panels = useDashboardStore((s) => s.panels);
  const connectionName = useDashboardStore((s) => s.connectionName);
  const removePanel = useDashboardStore((s) => s.removePanel);
  const addPanel = useDashboardStore((s) => s.addPanel);
  const updatePanelSettings = useDashboardStore((s) => s.updatePanelSettings);
  const isConnected = useConnectionStore((s) => s.connectionState.isConnected);
  const reconnectAttempts = useConnectionStore(
    (s) => s.connectionState.reconnectAttempts
  );

  // Track previous connection state for toast notifications
  const wasConnectedRef = useRef(isConnected);

  // Distraction-free mode state
  const [isDistractionFree, setIsDistractionFree] = useState(false);
  const prevReconnectRef = useRef(reconnectAttempts);

  // Initialize panel registry on mount
  useEffect(() => {
    initializePanelRegistry();
  }, []);

  // Connection event listeners for toast notifications
  useEffect(() => {
    const unsubConnected = connectionManager.on("connected", () => {
      toast.success("Connected to ROS", {
        description: "Live data streaming is now active",
      });
    });

    const unsubDisconnected = connectionManager.on("disconnected", () => {
      toast.warning("Disconnected from ROS", {
        description: "Attempting to reconnect...",
      });
    });

    const unsubError = connectionManager.on("error", (data) => {
      const errorData = data as { error: Error } | undefined;
      toast.error("Connection Error", {
        description: errorData?.error?.message || "Failed to connect to ROS",
      });
    });

    return () => {
      unsubConnected();
      unsubDisconnected();
      unsubError();
    };
  }, []);

  // Show toast when connection state changes
  useEffect(() => {
    // Don't show toasts on initial mount
    if (wasConnectedRef.current === isConnected) return;

    if (!isConnected && wasConnectedRef.current) {
      // Just disconnected - toast is handled by event listener
    } else if (isConnected && !wasConnectedRef.current) {
      // Just connected - toast is handled by event listener
    }

    wasConnectedRef.current = isConnected;
    prevReconnectRef.current = reconnectAttempts;
  }, [isConnected, reconnectAttempts]);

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
      // Get the panel being split to determine its type
      const sourcePanel = panels.get(panelId);
      if (!sourcePanel) return;

      // Create a new panel of the same type
      const newPanelId = addPanel(sourcePanel.type);
      if (!newPanelId) return;

      // Copy settings from source panel to new panel
      if (sourcePanel.settings) {
        updatePanelSettings(
          newPanelId,
          sourcePanel.settings as Record<string, unknown>
        );
      }

      // Update the layout by replacing the current panel with a split node
      const updateLayout = (
        node: MosaicNode<string> | null,
        targetPath: MosaicPath
      ): MosaicNode<string> | null => {
        if (node === null) return null;

        // If we've reached the end of the path, this is the node to split
        if (targetPath.length === 0) {
          if (typeof node === "string") {
            // Create a new split node
            return {
              direction,
              first: node,
              second: newPanelId,
              splitPercentage: 50,
            };
          }
          return node;
        }

        // Navigate into the tree
        if (typeof node === "string") {
          // Path continues but we hit a leaf - shouldn't happen with correct path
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
    [layout, setLayout, panels, addPanel, updatePanelSettings]
  );

  // Zero state view
  const zeroStateView = <DashboardZeroState onAddPanel={handleAddPanel} />;

  return (
    <div className="h-full flex flex-col">
      {/* Dashboard Header */}
      <div className="flex items-center justify-between gap-4 p-4 border-b border-border bg-background shrink-0">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold">Live Dashboard</h1>
          <ConnectionStatus connectionName={connectionName} />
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

      {/* Disconnected Warning */}
      {!isConnected && <DisconnectedWarning />}

      {/* Mosaic Area */}
      <div className="flex-1 relative">
        <Mosaic<string>
          className="rosui-mosaic"
          blueprintNamespace="rosui"
          value={layout}
          onChange={setLayout}
          zeroStateView={zeroStateView}
          renderTile={(id, path) => {
            const panel = panels.get(id);
            if (!panel) return null;

            return (
              <MosaicWindow<string>
                path={path}
                title=""
                toolbarControls={<></>}
                draggable={false}
                renderToolbar={() =>
                  isDistractionFree ? null : (
                    <PanelToolbar
                      panelId={id}
                      panelType={panel.type}
                      onClose={() => handleRemovePanel(id)}
                      onSplit={(direction) =>
                        handleSplitPanel(id, path, direction)
                      }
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
                {/* Panel content without its own toolbar */}
                <PanelContentWrapper
                  panelId={id}
                  panelType={panel.type}
                  source="live"
                  connectionName={connectionName}
                />
              </MosaicWindow>
            );
          }}
        />
      </div>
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
