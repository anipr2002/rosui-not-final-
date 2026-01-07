// components/panels/ImagePanelSettings.tsx
// Settings dialog content for the Image panel

"use client";

import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TopicSelector,
  SettingsSection,
  SettingsField,
} from "@/components/panels/shared";
import type { PanelSettingsProps } from "@/lib/panels/types";
import type { RotationType } from "@/lib/stores/createImageStore";

// ==================== Settings Interface ====================

export interface ImagePanelSettings {
  imageTopic: string;
  flipHorizontal: boolean;
  flipVertical: boolean;
  rotation: RotationType;
  fitToView: boolean;
  showInspector: boolean;
  showControls: boolean;
}

// ==================== Default Settings ====================

export const DEFAULT_IMAGE_PANEL_SETTINGS: ImagePanelSettings = {
  imageTopic: "",
  flipHorizontal: false,
  flipVertical: false,
  rotation: 0,
  fitToView: true,
  showInspector: true,
  showControls: true,
};

// ==================== Component ====================

export function ImagePanelSettings({
  settings,
  onSettingsChange,
  source,
}: PanelSettingsProps<ImagePanelSettings>) {
  return (
    <>
      <SettingsSection title="Image Source">
        <SettingsField label="Image Topic" description="Camera image topic">
          <TopicSelector
            value={settings.imageTopic}
            onChange={(topic) => onSettingsChange({ imageTopic: topic })}
            source={source}
            filter={[
              "sensor_msgs/msg/Image",
              "sensor_msgs/msg/CompressedImage",
              "sensor_msgs/Image",
              "sensor_msgs/CompressedImage",
            ]}
            placeholder="/camera/image_raw"
          />
        </SettingsField>
      </SettingsSection>

      <SettingsSection title="Transform">
        <SettingsField label="Rotation" description="Rotate image">
          <Select
            value={String(settings.rotation)}
            onValueChange={(value) =>
              onSettingsChange({ rotation: parseInt(value) as RotationType })
            }
          >
            <SelectTrigger className="h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">0°</SelectItem>
              <SelectItem value="90">90°</SelectItem>
              <SelectItem value="180">180°</SelectItem>
              <SelectItem value="270">270°</SelectItem>
            </SelectContent>
          </Select>
        </SettingsField>

        <SettingsField label="Flip Horizontal">
          <div className="flex justify-end">
            <Switch
              checked={settings.flipHorizontal}
              onCheckedChange={(checked) =>
                onSettingsChange({ flipHorizontal: checked })
              }
            />
          </div>
        </SettingsField>

        <SettingsField label="Flip Vertical">
          <div className="flex justify-end">
            <Switch
              checked={settings.flipVertical}
              onCheckedChange={(checked) =>
                onSettingsChange({ flipVertical: checked })
              }
            />
          </div>
        </SettingsField>
      </SettingsSection>

      <SettingsSection title="Display">
        <SettingsField
          label="Fit to View"
          description="Scale image to fit panel"
        >
          <div className="flex justify-end">
            <Switch
              checked={settings.fitToView}
              onCheckedChange={(checked) =>
                onSettingsChange({ fitToView: checked })
              }
            />
          </div>
        </SettingsField>

        <SettingsField label="Show Info Overlay">
          <div className="flex justify-end">
            <Switch
              checked={settings.showInspector}
              onCheckedChange={(checked) =>
                onSettingsChange({ showInspector: checked })
              }
            />
          </div>
        </SettingsField>

        <SettingsField label="Show Zoom Controls">
          <div className="flex justify-end">
            <Switch
              checked={settings.showControls}
              onCheckedChange={(checked) =>
                onSettingsChange({ showControls: checked })
              }
            />
          </div>
        </SettingsField>
      </SettingsSection>
    </>
  );
}






