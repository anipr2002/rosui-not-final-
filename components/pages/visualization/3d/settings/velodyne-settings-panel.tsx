import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SettingsSection } from "@/components/pages/rosbag/settings/settings-section";
import { SettingsField } from "@/components/pages/rosbag/settings/settings-field";
import type {
  VelodyneScanTopicConfig,
  TopicConfig,
  ColorMode,
} from "@/lib/3d/types";

export function VelodyneSettingsPanel({
  topics,
  onUpdateConfig,
}: {
  topics: VelodyneScanTopicConfig[];
  onUpdateConfig: (topic: string, updates: Partial<TopicConfig>) => void;
}) {
  if (topics.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground bg-muted/30 rounded-lg">
        No Velodyne Scan topics available. Enable Velodyne topics from the
        General tab first.
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {topics.map((config) => (
        <SettingsSection
          key={config.topic}
          title={config.topic}
          description="Configure Velodyne scan rendering options."
        >
          <SettingsField label="Point Size" isFirst alignment="center">
            <Input
              type="number"
              min={1}
              max={20}
              value={config.pointSize}
              onChange={(e) =>
                onUpdateConfig(config.topic, {
                  pointSize: parseInt(e.target.value) || 2,
                })
              }
              className="h-8 text-sm"
            />
          </SettingsField>

          <SettingsField label="Color Mode" alignment="center">
            <Select
              value={config.colorMode}
              onValueChange={(value) =>
                onUpdateConfig(config.topic, { colorMode: value as ColorMode })
              }
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="flat">Flat Color</SelectItem>
                <SelectItem value="colorMap">Color Map</SelectItem>
                <SelectItem value="gradient">Gradient</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>

          <SettingsField
            label="Color Field"
            description="intensity, distance, or ring"
            alignment="center"
          >
            <Select
              value={config.colorField}
              onValueChange={(value) =>
                onUpdateConfig(config.topic, { colorField: value })
              }
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="intensity">Intensity</SelectItem>
                <SelectItem value="distance">Distance</SelectItem>
                <SelectItem value="ring">Ring</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>

          <SettingsField label="Flat Color" alignment="center">
            <Input
              type="color"
              value={config.flatColor}
              onChange={(e) =>
                onUpdateConfig(config.topic, { flatColor: e.target.value })
              }
              className="h-8 w-full"
            />
          </SettingsField>

          <SettingsField label="Min Color" alignment="center">
            <Input
              type="color"
              value={config.minColor}
              onChange={(e) =>
                onUpdateConfig(config.topic, { minColor: e.target.value })
              }
              className="h-8 w-full"
            />
          </SettingsField>

          <SettingsField label="Max Color" alignment="center">
            <Input
              type="color"
              value={config.maxColor}
              onChange={(e) =>
                onUpdateConfig(config.topic, { maxColor: e.target.value })
              }
              className="h-8 w-full"
            />
          </SettingsField>

          <SettingsField label="Max Points" alignment="center">
            <Input
              type="number"
              min={1000}
              max={2000000}
              value={config.maxPoints}
              onChange={(e) =>
                onUpdateConfig(config.topic, {
                  maxPoints: parseInt(e.target.value) || 500000,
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
