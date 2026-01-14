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
  PointCloudTopicConfig,
  TopicConfig,
  PointShape,
  ColorMode,
} from "@/lib/3d/types";

export function PointCloudSettingsPanel({
  topics,
  onUpdateConfig,
}: {
  topics: PointCloudTopicConfig[];
  onUpdateConfig: (topic: string, updates: Partial<TopicConfig>) => void;
}) {
  if (topics.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground bg-muted/30 rounded-lg">
        No Point Cloud topics available. Enable Point Cloud topics from the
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
          description="Configure point cloud rendering options."
        >
          <SettingsField
            label="Point Size"
            description="Size of each point in pixels."
            isFirst
            alignment="center"
          >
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

          <SettingsField
            label="Point Shape"
            description="Shape of each point."
            alignment="center"
          >
            <Select
              value={config.pointShape}
              onValueChange={(value) =>
                onUpdateConfig(config.topic, {
                  pointShape: value as PointShape,
                })
              }
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="circle">Circle</SelectItem>
                <SelectItem value="square">Square</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>

          <SettingsField
            label="Color Mode"
            description="How to color the points."
            alignment="center"
          >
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
                <SelectItem value="rgb">RGB</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>

          <SettingsField
            label="Color Field"
            description="Field to use for coloring (e.g., z, intensity)."
            alignment="center"
          >
            <Input
              type="text"
              value={config.colorField}
              onChange={(e) =>
                onUpdateConfig(config.topic, { colorField: e.target.value })
              }
              className="h-8 text-sm"
            />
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

          <SettingsField label="Min Value" alignment="center">
            <Input
              type="number"
              value={config.minValue}
              onChange={(e) =>
                onUpdateConfig(config.topic, {
                  minValue: parseFloat(e.target.value) || 0,
                })
              }
              className="h-8 text-sm"
            />
          </SettingsField>

          <SettingsField label="Max Value" alignment="center">
            <Input
              type="number"
              value={config.maxValue}
              onChange={(e) =>
                onUpdateConfig(config.topic, {
                  maxValue: parseFloat(e.target.value) || 10,
                })
              }
              className="h-8 text-sm"
            />
          </SettingsField>

          <SettingsField
            label="Max Points"
            description="Maximum points to render (for performance)."
            alignment="center"
          >
            <Input
              type="number"
              min={1000}
              max={5000000}
              value={config.maxPoints}
              onChange={(e) =>
                onUpdateConfig(config.topic, {
                  maxPoints: parseInt(e.target.value) || 1000000,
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
