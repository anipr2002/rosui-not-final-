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
  LaserScanTopicConfig,
  TopicConfig,
  LaserScanStyle,
  ColorMode,
} from "@/lib/3d/types";

export function LaserScanSettingsPanel({
  topics,
  onUpdateConfig,
}: {
  topics: LaserScanTopicConfig[];
  onUpdateConfig: (topic: string, updates: Partial<TopicConfig>) => void;
}) {
  if (topics.length === 0) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground bg-muted/30 rounded-lg">
        No Laser Scan topics available. Enable Laser Scan topics from the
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
          description="Configure laser scan rendering options."
        >
          <SettingsField
            label="Style"
            description="How to render the scan."
            isFirst
            alignment="center"
          >
            <Select
              value={config.style}
              onValueChange={(value) =>
                onUpdateConfig(config.topic, { style: value as LaserScanStyle })
              }
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="points">Points</SelectItem>
                <SelectItem value="lines">Lines</SelectItem>
                <SelectItem value="triangles">Triangles</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>

          <SettingsField label="Point Size" alignment="center">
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
            description="intensity or range"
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
                <SelectItem value="range">Range</SelectItem>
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
                  maxValue: parseFloat(e.target.value) || 1,
                })
              }
              className="h-8 text-sm"
            />
          </SettingsField>

          <SettingsField
            label="Decay Time"
            description="Seconds to keep old scans visible."
            alignment="center"
          >
            <Input
              type="number"
              min={0}
              max={60}
              step={0.1}
              value={config.decayTime}
              onChange={(e) =>
                onUpdateConfig(config.topic, {
                  decayTime: parseFloat(e.target.value) || 0,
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
