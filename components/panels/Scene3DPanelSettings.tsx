// components/panels/Scene3DPanelSettings.tsx
// Settings popover content for the 3D panel

"use client";

import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import type { PanelSettingsProps } from "@/lib/panels/types";

// ==================== Settings Interface ====================

export interface Scene3DPanelSettings {
  /** Show grid helper */
  gridEnabled: boolean;
  /** Show performance stats */
  statsEnabled: boolean;
  /** Background color (hex) */
  backgroundColor: string;
}

// ==================== Default Settings ====================

export const DEFAULT_SCENE3D_PANEL_SETTINGS: Scene3DPanelSettings = {
  gridEnabled: true,
  statsEnabled: false,
  backgroundColor: "#1a1a2e",
};

// ==================== Component ====================

export function Scene3DPanelSettings({
  settings,
  onSettingsChange,
}: PanelSettingsProps<Scene3DPanelSettings>) {
  return (
    <div className="space-y-4">
      {/* Grid Toggle */}
      <div className="flex items-center justify-between">
        <Label htmlFor="grid-toggle" className="text-sm font-medium">
          Show Grid
        </Label>
        <Switch
          id="grid-toggle"
          checked={settings.gridEnabled}
          onCheckedChange={(checked) =>
            onSettingsChange({ gridEnabled: checked })
          }
        />
      </div>

      {/* Stats Toggle */}
      <div className="flex items-center justify-between">
        <Label htmlFor="stats-toggle" className="text-sm font-medium">
          Show Stats
        </Label>
        <Switch
          id="stats-toggle"
          checked={settings.statsEnabled}
          onCheckedChange={(checked) =>
            onSettingsChange({ statsEnabled: checked })
          }
        />
      </div>

      {/* Background Color */}
      <div className="flex items-center justify-between">
        <Label htmlFor="bg-color" className="text-sm font-medium">
          Background Color
        </Label>
        <div className="flex items-center gap-2">
          <Input
            id="bg-color"
            type="color"
            value={settings.backgroundColor}
            onChange={(e) =>
              onSettingsChange({ backgroundColor: e.target.value })
            }
            className="w-10 h-8 p-1 cursor-pointer"
          />
          <Input
            type="text"
            value={settings.backgroundColor}
            onChange={(e) =>
              onSettingsChange({ backgroundColor: e.target.value })
            }
            className="w-24 h-8 text-xs font-mono"
          />
        </div>
      </div>
    </div>
  );
}
