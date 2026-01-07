// components/panels/LogsPanelSettings.tsx
// Settings dialog content for the Logs panel

"use client";

import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import {
  TopicSelector,
  SettingsSection,
  SettingsField,
} from "@/components/panels/shared";
import type { PanelSettingsProps } from "@/lib/panels/types";

// ==================== Settings Interface ====================

export interface LogsPanelSettings {
  topic: string;
  maxEntries: number;
  autoScroll: boolean;
}

// ==================== Default Settings ====================

export const DEFAULT_LOGS_PANEL_SETTINGS: LogsPanelSettings = {
  topic: "/rosout",
  maxEntries: 500,
  autoScroll: true,
};

// ==================== Component ====================

export function LogsPanelSettings({
  settings,
  onSettingsChange,
  source,
}: PanelSettingsProps<LogsPanelSettings>) {
  return (
    <SettingsSection title="Log Configuration">
      <SettingsField label="Log Topic" description="ROS logging topic">
        <TopicSelector
          value={settings.topic}
          onChange={(topic) => onSettingsChange({ topic })}
          source={source}
          filter="rcl_interfaces"
          placeholder="/rosout"
        />
      </SettingsField>

      <SettingsField
        label="Max Entries"
        description="Maximum log entries to keep"
      >
        <Input
          type="number"
          value={settings.maxEntries}
          onChange={(e) =>
            onSettingsChange({
              maxEntries: Math.max(
                50,
                Math.min(5000, parseInt(e.target.value) || 500)
              ),
            })
          }
          min={50}
          max={5000}
          className="h-8 text-sm w-full"
        />
      </SettingsField>

      <SettingsField
        label="Auto-Scroll"
        description="Scroll to newest log entries"
      >
        <div className="flex justify-end">
          <Switch
            checked={settings.autoScroll}
            onCheckedChange={(checked) =>
              onSettingsChange({ autoScroll: checked })
            }
          />
        </div>
      </SettingsField>
    </SettingsSection>
  );
}






