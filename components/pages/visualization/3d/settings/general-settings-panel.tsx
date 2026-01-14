import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { RefreshCw } from "lucide-react";
import { SettingsSection } from "@/components/pages/rosbag/settings/settings-section";
import { SettingsField } from "@/components/pages/rosbag/settings/settings-field";
import type { Scene3DSettings, TopicConfig } from "@/lib/3d/types";
import { TopicItem } from "./topic-item";

export function GeneralSettingsPanel({
  settings,
  availableFrames,
  topicList,
  isRefreshing,
  onRefreshTopics,
  onUpdateFrameSettings,
  onUpdateSceneSettings,
  onUpdateViewSettings,
  onToggleTopicEnabled,
  onToggleTopicVisible,
}: {
  settings: Scene3DSettings;
  availableFrames: string[];
  topicList: TopicConfig[];
  isRefreshing: boolean;
  onRefreshTopics: () => void;
  onUpdateFrameSettings: (updates: Partial<Scene3DSettings["frame"]>) => void;
  onUpdateSceneSettings: (updates: Partial<Scene3DSettings["scene"]>) => void;
  onUpdateViewSettings: (updates: Partial<Scene3DSettings["view"]>) => void;
  onToggleTopicEnabled: (topic: string) => void;
  onToggleTopicVisible: (topic: string) => void;
}) {
  return (
    <div className="space-y-4">
      {/* Frame Settings */}
      <SettingsSection
        title="Frame"
        description="Configure the reference frame and camera follow mode."
      >
        <SettingsField
          label="Display Frame"
          description="The coordinate frame to use as the scene origin."
          isFirst
          alignment="center"
        >
          <Select
            value={settings.frame.displayFrame}
            onValueChange={(value) =>
              onUpdateFrameSettings({ displayFrame: value })
            }
          >
            <SelectTrigger className="h-8 text-sm">
              <SelectValue placeholder="Select frame" />
            </SelectTrigger>
            <SelectContent>
              {availableFrames.length > 0 ? (
                availableFrames.map((frame) => (
                  <SelectItem key={frame} value={frame}>
                    {frame}
                  </SelectItem>
                ))
              ) : (
                <>
                  <SelectItem value="map">map</SelectItem>
                  <SelectItem value="odom">odom</SelectItem>
                  <SelectItem value="base_link">base_link</SelectItem>
                  <SelectItem value="world">world</SelectItem>
                </>
              )}
            </SelectContent>
          </Select>
        </SettingsField>

        <SettingsField
          label="Follow Mode"
          description="How the camera follows the display frame."
          alignment="center"
        >
          <Select
            value={settings.frame.followMode}
            onValueChange={(value) =>
              onUpdateFrameSettings({
                followMode: value as "pose" | "position" | "fixed",
              })
            }
          >
            <SelectTrigger className="h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="pose">
                Pose (position + orientation)
              </SelectItem>
              <SelectItem value="position">Position only</SelectItem>
              <SelectItem value="fixed">Fixed (no follow)</SelectItem>
            </SelectContent>
          </Select>
        </SettingsField>

        <SettingsField label="Show Frame Labels" alignment="center">
          <Switch
            checked={settings.frame.showLabels}
            onCheckedChange={(checked) =>
              onUpdateFrameSettings({ showLabels: checked })
            }
          />
        </SettingsField>

        <SettingsField
          label="Axis Scale"
          description="Size of coordinate axis helpers."
          alignment="center"
        >
          <Input
            type="number"
            min={0.1}
            max={10}
            step={0.1}
            value={settings.frame.axisScale}
            onChange={(e) =>
              onUpdateFrameSettings({
                axisScale: parseFloat(e.target.value) || 1,
              })
            }
            className="h-8 text-sm"
          />
        </SettingsField>
      </SettingsSection>

      {/* Scene Settings */}
      <SettingsSection
        title="Scene"
        description="Configure the scene appearance and rendering options."
      >
        <SettingsField
          label="Background Color"
          description="The color of the 3D scene background."
          isFirst
          alignment="center"
        >
          <Input
            type="color"
            value={settings.scene.backgroundColor}
            onChange={(e) =>
              onUpdateSceneSettings({ backgroundColor: e.target.value })
            }
            className="h-8 w-full"
          />
        </SettingsField>

        <SettingsField label="Show Grid" alignment="center">
          <Switch
            checked={settings.scene.showGrid}
            onCheckedChange={(checked) =>
              onUpdateSceneSettings({ showGrid: checked })
            }
          />
        </SettingsField>

        <SettingsField label="Show Axes" alignment="center">
          <Switch
            checked={settings.scene.showAxes}
            onCheckedChange={(checked) =>
              onUpdateSceneSettings({ showAxes: checked })
            }
          />
        </SettingsField>

        <SettingsField label="Show FPS Stats" alignment="center">
          <Switch
            checked={settings.scene.showStats}
            onCheckedChange={(checked) =>
              onUpdateSceneSettings({ showStats: checked })
            }
          />
        </SettingsField>

        <SettingsField label="Enable Shadows" alignment="center">
          <Switch
            checked={settings.scene.enableShadows}
            onCheckedChange={(checked) =>
              onUpdateSceneSettings({ enableShadows: checked })
            }
          />
        </SettingsField>
      </SettingsSection>

      {/* View Settings */}
      <SettingsSection
        title="View"
        description="Configure camera and depth rendering settings."
      >
        <SettingsField
          label="Camera FOV"
          description="Field of view in degrees."
          isFirst
          alignment="center"
        >
          <Input
            type="number"
            min={10}
            max={120}
            value={settings.view.cameraFov}
            onChange={(e) =>
              onUpdateViewSettings({
                cameraFov: parseInt(e.target.value) || 50,
              })
            }
            className="h-8 text-sm"
          />
        </SettingsField>

        <SettingsField
          label="Near Clip"
          description="Minimum render distance."
          alignment="center"
        >
          <Input
            type="number"
            min={0.001}
            max={100}
            step={0.01}
            value={settings.view.nearClip}
            onChange={(e) =>
              onUpdateViewSettings({
                nearClip: parseFloat(e.target.value) || 0.01,
              })
            }
            className="h-8 text-sm"
          />
        </SettingsField>

        <SettingsField
          label="Far Clip"
          description="Maximum render distance."
          alignment="center"
        >
          <Input
            type="number"
            min={100}
            max={100000}
            value={settings.view.farClip}
            onChange={(e) =>
              onUpdateViewSettings({
                farClip: parseInt(e.target.value) || 5000,
              })
            }
            className="h-8 text-sm"
          />
        </SettingsField>

        <SettingsField
          label="Logarithmic Depth"
          description="Use logarithmic depth buffer to reduce z-fighting."
          alignment="center"
        >
          <Switch
            checked={settings.view.useLogDepth}
            onCheckedChange={(checked) =>
              onUpdateViewSettings({ useLogDepth: checked })
            }
          />
        </SettingsField>
      </SettingsSection>

      {/* Topics */}
      <SettingsSection
        title="Topics"
        description="Enable visualization topics to display in the 3D scene."
      >
        <div className="p-4">
          <Button
            variant="outline"
            size="sm"
            onClick={onRefreshTopics}
            disabled={isRefreshing}
            className="mb-4"
          >
            <RefreshCw
              className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Refresh Topics
          </Button>
        </div>

        {topicList.length > 0 ? (
          <div className="divide-y divide-border">
            {topicList.map((config) => (
              <TopicItem
                key={config.topic}
                config={config}
                onToggle={() => onToggleTopicEnabled(config.topic)}
                onToggleVisible={() => onToggleTopicVisible(config.topic)}
              />
            ))}
          </div>
        ) : (
          <div className="p-6 text-center text-sm text-muted-foreground">
            No supported topics found. Make sure rosbridge is connected and
            publishing 3D-compatible topics.
          </div>
        )}
      </SettingsSection>
    </div>
  );
}
