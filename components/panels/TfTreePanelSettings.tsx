// components/panels/TfTreePanelSettings.tsx
// Settings popover content for the TF Tree panel

"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import type { PanelSettingsProps } from "@/lib/panels/types";

// ==================== Settings Interface ====================

export interface TfTreePanelSettings {
  tfTopics: string[];
  stalenessMs: number;
}

// ==================== Default Settings ====================

export const DEFAULT_TF_TREE_PANEL_SETTINGS: TfTreePanelSettings = {
  tfTopics: ["/tf", "/tf_static"],
  stalenessMs: 500,
};

// ==================== Component ====================

export function TfTreePanelSettings({
  settings,
  onSettingsChange,
}: PanelSettingsProps<TfTreePanelSettings>) {
  return (
    <div className="space-y-4">
      {/* TF Topics */}
      <div className="space-y-2">
        <Label className="text-sm font-medium">TF Topics</Label>
        <div className="space-y-2">
          <Input
            value={settings.tfTopics[0] || "/tf"}
            onChange={(e) =>
              onSettingsChange({
                tfTopics: [e.target.value, settings.tfTopics[1] || "/tf_static"],
              })
            }
            placeholder="/tf"
            className="h-8 text-sm font-mono"
          />
          <Input
            value={settings.tfTopics[1] || "/tf_static"}
            onChange={(e) =>
              onSettingsChange({
                tfTopics: [settings.tfTopics[0] || "/tf", e.target.value],
              })
            }
            placeholder="/tf_static"
            className="h-8 text-sm font-mono"
          />
        </div>
      </div>

      {/* Staleness Threshold */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-medium">Staleness Threshold</Label>
          <span className="text-xs text-muted-foreground">{settings.stalenessMs}ms</span>
        </div>
        <Slider
          value={[settings.stalenessMs]}
          onValueChange={([value]) => onSettingsChange({ stalenessMs: value })}
          min={100}
          max={5000}
          step={100}
        />
        <p className="text-[11px] text-muted-foreground">
          Frames not updated within this time are marked as stale
        </p>
      </div>
    </div>
  );
}







