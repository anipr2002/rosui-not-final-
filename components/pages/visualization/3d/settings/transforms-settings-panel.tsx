import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SettingsSection } from "@/components/pages/rosbag/settings/settings-section";
import { SettingsField } from "@/components/pages/rosbag/settings/settings-field";
import type { TransformTopicConfig, TopicConfig } from "@/lib/3d/types";

export function TransformsSettingsPanel({
  topics,
  onUpdateConfig,
}: {
  topics: TransformTopicConfig[];
  onUpdateConfig: (topic: string, updates: Partial<TopicConfig>) => void;
}) {
  if (topics.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground bg-muted/30 rounded-lg">
        No Transform topics available. Enable TF topics from the General tab
        first.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {topics.map((config) => (
        <SettingsSection
          key={config.topic}
          title={config.topic}
          description="Configure transform visualization options."
        >
          <SettingsField label="Show Axes" isFirst alignment="center">
            <Switch
              checked={config.showAxes}
              onCheckedChange={(checked) =>
                onUpdateConfig(config.topic, { showAxes: checked })
              }
            />
          </SettingsField>

          <SettingsField label="Axis Scale" alignment="center">
            <Input
              type="number"
              min={0.1}
              max={5}
              step={0.1}
              value={config.axisScale}
              onChange={(e) =>
                onUpdateConfig(config.topic, {
                  axisScale: parseFloat(e.target.value) || 0.5,
                })
              }
              className="h-8 text-sm"
            />
          </SettingsField>

          <SettingsField label="Show Labels" alignment="center">
            <Switch
              checked={config.showLabels}
              onCheckedChange={(checked) =>
                onUpdateConfig(config.topic, { showLabels: checked })
              }
            />
          </SettingsField>

          <SettingsField label="Label Size" alignment="center">
            <Input
              type="number"
              min={0.01}
              max={1}
              step={0.01}
              value={config.labelSize}
              onChange={(e) =>
                onUpdateConfig(config.topic, {
                  labelSize: parseFloat(e.target.value) || 0.1,
                })
              }
              className="h-8 text-sm"
            />
          </SettingsField>
        </SettingsSection>
      ))}
    </div>
  );
}
