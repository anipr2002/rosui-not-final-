// components/panels/PanelWrapper.tsx
// Generic panel wrapper with toolbar, settings dialog, and content area

"use client";

import { useState } from "react";
import { panelRegistry } from "@/lib/panels/registry";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import { Button } from "@/components/ui/button";
import { PanelSettingsDialog } from "@/components/panels/shared/PanelSettingsDialog";
import { Settings, X, Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";

// ==================== Props ====================

interface PanelWrapperProps {
  /** Panel instance ID */
  panelId: string;
  /** Panel type (e.g., "3d", "map") */
  panelType: string;
  /** Data source mode */
  source: "live" | "playback";
  /** Connection name for live mode */
  connectionName?: string;
  /** Called when close button is clicked */
  onClose: () => void;
  /** Called when expand/collapse button is clicked */
  onExpand: () => void;
  /** Whether panel is currently expanded */
  isExpanded: boolean;
}

// ==================== Component ====================

export function PanelWrapper({
  panelId,
  panelType,
  source,
  connectionName,
  onClose,
  onExpand,
  isExpanded,
}: PanelWrapperProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Get panel definition and settings
  const definition = panelRegistry.get(panelType);
  const settings = useDashboardStore((s) => s.getPanelSettings(panelId));
  const updateSettings = useDashboardStore((s) => s.updatePanelSettings);

  // Handle unknown panel type
  if (!definition) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        Unknown panel type: {panelType}
      </div>
    );
  }

  const PanelComponent = definition.component;
  const SettingsComponent = definition.settingsComponent;
  const Icon = definition.icon;

  return (
    <div className="h-full flex flex-col bg-background">
      {/* Toolbar */}
      <div
        className={cn(
          "flex items-center justify-between gap-2 px-3 h-10",
          "bg-white dark:bg-background border-b border-border",
          "shrink-0"
        )}
      >
        {/* Title */}
        <div className="flex items-center gap-2 min-w-0">
          <Icon className="size-4 text-muted-foreground shrink-0" />
          <span className="text-sm font-medium truncate">
            {definition.title}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {/* Settings Button */}
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={() => setSettingsOpen(true)}
          >
            <Settings className="size-4" />
          </Button>

          {/* Expand/Collapse */}
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={onExpand}
          >
            {isExpanded ? (
              <Minimize2 className="size-4" />
            ) : (
              <Maximize2 className="size-4" />
            )}
          </Button>

          {/* Close */}
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={onClose}
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>

      {/* Panel Content */}
      <div className="flex-1 overflow-hidden">
        <PanelComponent
          panelId={panelId}
          settings={settings ?? definition.defaultSettings}
          source={source}
          connectionName={connectionName}
        />
      </div>

      {/* Settings Dialog */}
      <PanelSettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        title={`${definition.title} Settings`}
        size={definition.settingsDialogSize}
      >
        <div className="p-4">
          <SettingsComponent
            panelId={panelId}
            settings={settings ?? definition.defaultSettings}
            onSettingsChange={(partial) =>
              updateSettings(panelId, partial as Record<string, unknown>)
            }
            source={source}
          />
        </div>
      </PanelSettingsDialog>
    </div>
  );
}
