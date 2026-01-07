// components/panels/MapPanelSettings.tsx
// Settings dialog content for the Map panel

"use client";

import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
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
import {
  TILE_LAYERS,
  type TileLayerType,
  type MarkerType,
} from "@/lib/map/types";

// ==================== Settings Interface ====================

export interface MapPanelSettings {
  gpsTopic: string;
  tileLayer: TileLayerType;
  markerType: MarkerType;
  maxTrailLength: number;
  markerColor: string;
  pathColor: string;
  pathWidth: number;
  followMode: boolean;
}

// ==================== Default Settings ====================

export const DEFAULT_MAP_PANEL_SETTINGS: MapPanelSettings = {
  gpsTopic: "/gps/fix",
  tileLayer: "osm",
  markerType: "dot",
  maxTrailLength: 500,
  markerColor: "#3b82f6",
  pathColor: "#22c55e",
  pathWidth: 3,
  followMode: true,
};

// ==================== Component ====================

export function MapPanelSettings({
  settings,
  onSettingsChange,
  source,
}: PanelSettingsProps<MapPanelSettings>) {
  return (
    <>
      <SettingsSection title="GPS Data">
        <SettingsField
          label="GPS Topic"
          description="NavSatFix topic for GPS data"
        >
          <TopicSelector
            value={settings.gpsTopic}
            onChange={(topic) => onSettingsChange({ gpsTopic: topic })}
            source={source}
            filter="NavSatFix"
            placeholder="/gps/fix"
          />
        </SettingsField>
      </SettingsSection>

      <SettingsSection title="Map">
        <SettingsField label="Tile Layer" description="Map tile provider">
          <Select
            value={settings.tileLayer}
            onValueChange={(value: TileLayerType) =>
              onSettingsChange({ tileLayer: value })
            }
          >
            <SelectTrigger className="h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(TILE_LAYERS).map(([key, layer]) => (
                <SelectItem key={key} value={key}>
                  {layer.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingsField>

        <SettingsField
          label="Follow Mode"
          description="Auto-center on position"
        >
          <div className="flex justify-end">
            <Switch
              checked={settings.followMode}
              onCheckedChange={(checked) =>
                onSettingsChange({ followMode: checked })
              }
            />
          </div>
        </SettingsField>
      </SettingsSection>

      <SettingsSection title="Marker">
        <SettingsField label="Marker Type">
          <Select
            value={settings.markerType}
            onValueChange={(value: MarkerType) =>
              onSettingsChange({ markerType: value })
            }
          >
            <SelectTrigger className="h-8 text-sm">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dot">Dot</SelectItem>
              <SelectItem value="car">Car</SelectItem>
            </SelectContent>
          </Select>
        </SettingsField>

        <SettingsField label="Marker Color">
          <div className="flex items-center gap-2">
            <Input
              type="color"
              value={settings.markerColor}
              onChange={(e) =>
                onSettingsChange({ markerColor: e.target.value })
              }
              className="w-10 h-8 p-1 cursor-pointer"
            />
            <Input
              type="text"
              value={settings.markerColor}
              onChange={(e) =>
                onSettingsChange({ markerColor: e.target.value })
              }
              className="w-20 h-8 text-xs font-mono"
            />
          </div>
        </SettingsField>
      </SettingsSection>

      <SettingsSection title="Path">
        <SettingsField label="Path Color">
          <div className="flex items-center gap-2">
            <Input
              type="color"
              value={settings.pathColor}
              onChange={(e) => onSettingsChange({ pathColor: e.target.value })}
              className="w-10 h-8 p-1 cursor-pointer"
            />
            <Input
              type="text"
              value={settings.pathColor}
              onChange={(e) => onSettingsChange({ pathColor: e.target.value })}
              className="w-20 h-8 text-xs font-mono"
            />
          </div>
        </SettingsField>

        <SettingsField
          label="Path Width"
          description={`${settings.pathWidth}px`}
        >
          <Slider
            value={[settings.pathWidth]}
            onValueChange={([value]) => onSettingsChange({ pathWidth: value })}
            min={1}
            max={10}
            step={1}
          />
        </SettingsField>

        <SettingsField label="Max Trail Points">
          <Input
            type="number"
            value={settings.maxTrailLength}
            onChange={(e) =>
              onSettingsChange({
                maxTrailLength: Math.max(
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
      </SettingsSection>
    </>
  );
}






