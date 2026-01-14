import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { SettingsSection } from "@/components/pages/rosbag/settings/settings-section";
import { SettingsField } from "@/components/pages/rosbag/settings/settings-field";
import type { MarkerTopicConfig, TopicConfig } from "@/lib/3d/types";

export function MarkerSettingsPanel({
  topics,
  onUpdateConfig,
}: {
  topics: MarkerTopicConfig[];
  onUpdateConfig: (topic: string, updates: Partial<TopicConfig>) => void;
}) {
  if (topics.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground bg-muted/30 rounded-lg">
        No Marker topics available. Enable Marker topics from the General tab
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
          description="Configure marker rendering options."
        >
          <SettingsField
            label="Namespace Filter"
            description="Filter markers by namespace (empty = all)."
            isFirst
            alignment="center"
          >
            <Input
              type="text"
              value={config.namespaceFilter}
              onChange={(e) =>
                onUpdateConfig(config.topic, {
                  namespaceFilter: e.target.value,
                })
              }
              placeholder="Leave empty for all"
              className="h-8 text-sm"
            />
          </SettingsField>

          <SettingsField
            label="Show Labels"
            description="Show text labels for markers."
            alignment="center"
          >
            <Switch
              checked={config.showLabels}
              onCheckedChange={(checked) =>
                onUpdateConfig(config.topic, { showLabels: checked })
              }
            />
          </SettingsField>
        </SettingsSection>
      ))}
    </div>
  );
}
