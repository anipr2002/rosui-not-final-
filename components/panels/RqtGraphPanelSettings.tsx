// components/panels/RqtGraphPanelSettings.tsx
// Settings popover content for the RQT Graph panel

"use client";

import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { PanelSettingsProps } from "@/lib/panels/types";

// ==================== Settings Interface ====================

export interface RqtGraphPanelSettings {
  autoRefresh: boolean;
}

// ==================== Default Settings ====================

export const DEFAULT_RQT_GRAPH_PANEL_SETTINGS: RqtGraphPanelSettings = {
  autoRefresh: true,
};

// ==================== Component ====================

export function RqtGraphPanelSettings({
  settings,
  onSettingsChange,
}: PanelSettingsProps<RqtGraphPanelSettings>) {
  return (
    <div className="space-y-4">
      {/* Auto-Refresh */}
      <div className="flex items-center justify-between">
        <Label htmlFor="auto-refresh" className="text-sm font-medium">
          Auto-Refresh
        </Label>
        <Switch
          id="auto-refresh"
          checked={settings.autoRefresh}
          onCheckedChange={(checked) => onSettingsChange({ autoRefresh: checked })}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        Automatically refresh graph data every 5 seconds.
      </p>
    </div>
  );
}







