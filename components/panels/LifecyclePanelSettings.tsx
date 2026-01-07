// components/panels/LifecyclePanelSettings.tsx
// Settings popover content for the Lifecycle panel

"use client";

import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { PanelSettingsProps } from "@/lib/panels/types";

// ==================== Settings Interface ====================

export interface LifecyclePanelSettings {
  showLegend: boolean;
}

// ==================== Default Settings ====================

export const DEFAULT_LIFECYCLE_PANEL_SETTINGS: LifecyclePanelSettings = {
  showLegend: true,
};

// ==================== Component ====================

export function LifecyclePanelSettings({
  settings,
  onSettingsChange,
}: PanelSettingsProps<LifecyclePanelSettings>) {
  return (
    <div className="space-y-4">
      {/* Show Legend */}
      <div className="flex items-center justify-between">
        <Label htmlFor="show-legend" className="text-sm font-medium">
          Show Legend
        </Label>
        <Switch
          id="show-legend"
          checked={settings.showLegend}
          onCheckedChange={(checked) => onSettingsChange({ showLegend: checked })}
        />
      </div>

      <p className="text-xs text-muted-foreground">
        Configure lifecycle series in the full settings page.
      </p>
    </div>
  );
}







