// components/panels/GaugePanelSettings.tsx
// Settings dialog content for the Gauge panel

"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  TopicSelector,
  FieldPathSelector,
  SettingsSection,
  SettingsField,
} from "@/components/panels/shared";
import type { PanelSettingsProps } from "@/lib/panels/types";
import type { ColorStop } from "@/lib/stores/createGaugeStore";

// ==================== Settings Interface ====================

export interface GaugePanelSettings {
  // Topic configuration
  topic: string;
  messageType: string;
  fieldPath: string;

  // Range
  min: number;
  max: number;

  // Color configuration
  colorMode: "preset" | "custom";
  colorMap: "red-to-green" | "rainbow" | "turbo";
  customGradient: ColorStop[];
  reverseColors: boolean;
  reverseDirection: boolean;
}

// ==================== Default Settings ====================

export const DEFAULT_GAUGE_PANEL_SETTINGS: GaugePanelSettings = {
  topic: "",
  messageType: "",
  fieldPath: "",
  min: 0,
  max: 100,
  colorMode: "preset",
  colorMap: "red-to-green",
  customGradient: [
    { offset: 0, color: "#3b82f6" },
    { offset: 1, color: "#8b5cf6" },
  ],
  reverseColors: false,
  reverseDirection: false,
};

// ==================== Component ====================

export function GaugePanelSettings({
  settings,
  onSettingsChange,
  source,
}: PanelSettingsProps<GaugePanelSettings>) {
  return (
    <>
      <SettingsSection title="Topic Configuration">
        <SettingsField label="Topic" description="ROS topic to subscribe to">
          <TopicSelector
            value={settings.topic}
            onChange={(topic, messageType) => {
              onSettingsChange({ topic, messageType: messageType || "" });
            }}
            source={source}
            placeholder="Select topic..."
          />
        </SettingsField>

        <SettingsField
          label="Message Path"
          description="Path to numeric value in message (e.g., 'data' or 'linear.x')"
        >
          <FieldPathSelector
            topic={settings.topic}
            messageType={settings.messageType}
            value={settings.fieldPath}
            onChange={(fieldPath) => onSettingsChange({ fieldPath })}
            source={source}
            placeholder="Select field..."
            disabled={!settings.topic}
          />
        </SettingsField>
      </SettingsSection>

      <SettingsSection title="Range">
        <SettingsField label="Minimum" description="Minimum value for gauge">
          <Input
            type="number"
            value={settings.min}
            onChange={(e) =>
              onSettingsChange({ min: parseFloat(e.target.value) || 0 })
            }
            className="h-8 text-sm"
          />
        </SettingsField>

        <SettingsField label="Maximum" description="Maximum value for gauge">
          <Input
            type="number"
            value={settings.max}
            onChange={(e) =>
              onSettingsChange({ max: parseFloat(e.target.value) || 100 })
            }
            className="h-8 text-sm"
          />
        </SettingsField>
      </SettingsSection>

      <SettingsSection title="Color Configuration">
        <SettingsField label="Color Mode">
          <RadioGroup
            value={settings.colorMode}
            onValueChange={(value: "preset" | "custom") =>
              onSettingsChange({ colorMode: value })
            }
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="preset" id="preset" />
              <Label htmlFor="preset" className="font-normal cursor-pointer">
                Preset Gradient
              </Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="custom" id="custom" />
              <Label htmlFor="custom" className="font-normal cursor-pointer">
                Custom Gradient
              </Label>
            </div>
          </RadioGroup>
        </SettingsField>

        {settings.colorMode === "preset" && (
          <SettingsField
            label="Color Map"
            description="Choose a preset gradient"
          >
            <Select
              value={settings.colorMap}
              onValueChange={(value: "red-to-green" | "rainbow" | "turbo") =>
                onSettingsChange({ colorMap: value })
              }
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="red-to-green">Red to Green</SelectItem>
                <SelectItem value="rainbow">Rainbow</SelectItem>
                <SelectItem value="turbo">Turbo</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>
        )}

        {settings.colorMode === "custom" && (
          <>
            <SettingsField
              label="Start Color"
              description="Color at minimum value"
            >
              <div className="flex items-center gap-2">
                <Input
                  type="color"
                  value={settings.customGradient[0]?.color || "#3b82f6"}
                  onChange={(e) => {
                    const newGradient = [...settings.customGradient];
                    newGradient[0] = { offset: 0, color: e.target.value };
                    onSettingsChange({ customGradient: newGradient });
                  }}
                  className="h-8 w-16 p-1 cursor-pointer"
                />
                <span className="text-xs text-muted-foreground font-mono">
                  {settings.customGradient[0]?.color || "#3b82f6"}
                </span>
              </div>
            </SettingsField>

            <SettingsField
              label="End Color"
              description="Color at maximum value"
            >
              <div className="flex items-center gap-2">
                <Input
                  type="color"
                  value={settings.customGradient[1]?.color || "#8b5cf6"}
                  onChange={(e) => {
                    const newGradient = [...settings.customGradient];
                    newGradient[1] = { offset: 1, color: e.target.value };
                    onSettingsChange({ customGradient: newGradient });
                  }}
                  className="h-8 w-16 p-1 cursor-pointer"
                />
                <span className="text-xs text-muted-foreground font-mono">
                  {settings.customGradient[1]?.color || "#8b5cf6"}
                </span>
              </div>
            </SettingsField>
          </>
        )}
      </SettingsSection>

      <SettingsSection title="Display Options">
        <SettingsField
          label="Reverse Colors"
          description="Reverse the color gradient direction"
        >
          <div className="flex justify-end">
            <Switch
              checked={settings.reverseColors}
              onCheckedChange={(checked) =>
                onSettingsChange({ reverseColors: checked })
              }
            />
          </div>
        </SettingsField>

        <SettingsField
          label="Reverse Direction"
          description="Show minimum on right, maximum on left"
        >
          <div className="flex justify-end">
            <Switch
              checked={settings.reverseDirection}
              onCheckedChange={(checked) =>
                onSettingsChange({ reverseDirection: checked })
              }
            />
          </div>
        </SettingsField>
      </SettingsSection>
    </>
  );
}
