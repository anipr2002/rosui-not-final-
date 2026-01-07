// components/panels/DiagnosticsPanelSettings.tsx
// Settings dialog content for the Diagnostics panel

"use client";

import { Switch } from "@/components/ui/switch";
import {
  TopicSelector,
  SettingsSection,
  SettingsField,
} from "@/components/panels/shared";
import type { PanelSettingsProps } from "@/lib/panels/types";

// ==================== Settings Interface ====================

export interface DiagnosticsPanelSettings {
  topic: string;
  showStale: boolean;
}

// ==================== Default Settings ====================

export const DEFAULT_DIAGNOSTICS_PANEL_SETTINGS: DiagnosticsPanelSettings = {
  topic: "/diagnostics",
  showStale: true,
};

// ==================== Component ====================

export function DiagnosticsPanelSettings({
  settings,
  onSettingsChange,
  source,
}: PanelSettingsProps<DiagnosticsPanelSettings>) {
  return (
    <SettingsSection title="Data Source">
      <SettingsField
        label="Diagnostics Topic"
        description="ROS diagnostics aggregator topic"
      >
        <TopicSelector
          value={settings.topic}
          onChange={(topic) => onSettingsChange({ topic })}
          source={source}
          filter="diagnostic_msgs"
          placeholder="/diagnostics"
        />
      </SettingsField>

      <SettingsField label="Show Stale" description="Display stale components">
        <div className="flex justify-end">
          <Switch
            checked={settings.showStale}
            onCheckedChange={(checked) =>
              onSettingsChange({ showStale: checked })
            }
          />
        </div>
      </SettingsField>
    </SettingsSection>
  );
}






