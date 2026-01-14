"use client";

import React, { useEffect, useMemo, useState } from "react";
import { SettingsSection } from "@/components/pages/rosbag/settings/settings-section";
import { SettingsField } from "@/components/pages/rosbag/settings/settings-field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMapStore } from "@/lib/stores/mapStore";
import {
  DEFAULT_MAP_SETTINGS,
  TILE_LAYERS,
  type TileLayerType,
} from "@/lib/map/types";
import type { MessagePriority } from "@/lib/types";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { UnsavedChangesBar } from "@/components/misc-components/unsaved-changes-bar";
import { Info } from "lucide-react";

// Supported message types for GPS
const SUPPORTED_GPS_TYPES = [
  "sensor_msgs/NavSatFix",
  "sensor_msgs/msg/NavSatFix",
];

export function MapSettings() {
  const settings = useMapStore((s) => s.settings);
  const setSettings = useMapStore((s) => s.setSettings);

  // Connection state
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  // Available GPS topics
  const [availableTopics, setAvailableTopics] = useState<string[]>([]);
  const [isLoadingTopics, setIsLoadingTopics] = useState(false);

  // Local form state
  const [localSettings, setLocalSettings] = useState(settings);
  const [savedSettings, setSavedSettings] = useState(settings);

  // Check if settings have changed (compare against saved, not initial)
  const hasChanges = useMemo(() => {
    return JSON.stringify(localSettings) !== JSON.stringify(savedSettings);
  }, [localSettings, savedSettings]);

  // Fetch available GPS topics
  useEffect(() => {
    if (!isConnected) {
      setAvailableTopics([]);
      return;
    }

    const fetchTopics = async () => {
      setIsLoadingTopics(true);
      try {
        const result = await connectionManager.getTopics("primary");
        // Filter for GPS-compatible types
        const gpsTopics = result.topics.filter((_, i) => {
          const type = result.types[i];
          return SUPPORTED_GPS_TYPES.some(
            (supported) => type === supported || type.includes("NavSatFix")
          );
        });
        setAvailableTopics(gpsTopics);
      } catch (error) {
        console.error("Failed to fetch topics:", error);
        setAvailableTopics([]);
      }
      setIsLoadingTopics(false);
    };

    fetchTopics();
  }, [isConnected]);

  // Auto-select if there's only one available topic
  useEffect(() => {
    if (
      availableTopics.length === 1 &&
      localSettings.gpsTopic !== availableTopics[0]
    ) {
      setLocalSettings((prev) => ({ ...prev, gpsTopic: availableTopics[0] }));
    }
  }, [availableTopics, localSettings.gpsTopic]);

  // Handle reset
  const handleReset = () => {
    setLocalSettings(DEFAULT_MAP_SETTINGS);
  };

  // Handle save
  const handleSave = () => {
    setSettings(localSettings);
    setSavedSettings(localSettings); // Update saved state so hasChanges becomes false
  };

  return (
    <div className="flex flex-col items-center w-full px-4 py-6">
      <div className="w-full max-w-4xl space-y-4">
        {/* Topic Configuration */}
        <SettingsSection
          title="Topic Configuration"
          description="Configure the GPS topic to subscribe to for map data."
        >
          <SettingsField
            label="GPS Topic"
            description="The ROS topic publishing sensor_msgs/NavSatFix messages."
            alignment="start"
          >
            <div className="space-y-2">
              {/* Topic dropdown if available */}
              {availableTopics.length > 0 ? (
                <Select
                  value={localSettings.gpsTopic}
                  onValueChange={(value) =>
                    setLocalSettings({ ...localSettings, gpsTopic: value })
                  }
                >
                  <SelectTrigger className="h-8 text-sm font-mono">
                    <SelectValue placeholder="Select topic..." />
                  </SelectTrigger>
                  <SelectContent>
                    {availableTopics.map((topic) => (
                      <SelectItem
                        key={topic}
                        value={topic}
                        className="font-mono text-sm"
                      >
                        {topic}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : (
                <Input
                  value={localSettings.gpsTopic}
                  onChange={(e) =>
                    setLocalSettings({
                      ...localSettings,
                      gpsTopic: e.target.value,
                    })
                  }
                  placeholder="/gps/fix"
                  className="h-8 text-sm font-mono"
                />
              )}

              {/* Info about supported types */}
              {availableTopics.length === 0 &&
                isConnected &&
                !isLoadingTopics && (
                  <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/50 rounded-md p-2">
                    <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                    <span>
                      No NavSatFix topics found. Supported types:{" "}
                      <code className="text-[10px]">sensor_msgs/NavSatFix</code>
                    </span>
                  </div>
                )}

              {!isConnected && (
                <div className="flex items-start gap-2 text-xs text-muted-foreground bg-muted/50 rounded-md p-2">
                  <Info className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                  <span>Connect to ROS to discover available GPS topics.</span>
                </div>
              )}
            </div>
          </SettingsField>

          <SettingsField
            label="Throttle Rate"
            description="Maximum messages per second to process (1-30 Hz)."
          >
            <div className="flex items-center gap-3">
              <Slider
                value={[localSettings.throttleRate]}
                onValueChange={([value]) =>
                  setLocalSettings({ ...localSettings, throttleRate: value })
                }
                min={1}
                max={30}
                step={1}
                className="w-[180px]"
              />
              <span className="text-sm text-muted-foreground w-12">
                {localSettings.throttleRate} Hz
              </span>
            </div>
          </SettingsField>

          <SettingsField
            label="Processing Priority"
            description="Priority level for GPS message processing."
          >
            <Select
              value={localSettings.priority}
              onValueChange={(value: MessagePriority) =>
                setLocalSettings({ ...localSettings, priority: value })
              }
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>
        </SettingsSection>

        {/* Display Settings */}
        <SettingsSection
          title="Display Settings"
          description="Customize how the map and GPS trail are displayed."
        >
          <SettingsField
            label="Tile Layer"
            description="Map tile source for the background."
          >
            <Select
              value={localSettings.tileLayer}
              onValueChange={(value: TileLayerType) =>
                setLocalSettings({ ...localSettings, tileLayer: value })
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
            label="Path Color"
            description="Color of the GPS trail path."
          >
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={localSettings.pathColor}
                onChange={(e) =>
                  setLocalSettings({
                    ...localSettings,
                    pathColor: e.target.value,
                  })
                }
                className="h-8 w-12 rounded border cursor-pointer"
              />
              <Input
                value={localSettings.pathColor}
                onChange={(e) =>
                  setLocalSettings({
                    ...localSettings,
                    pathColor: e.target.value,
                  })
                }
                className="h-8 text-sm font-mono w-28"
              />
            </div>
          </SettingsField>

          <SettingsField
            label="Path Width"
            description="Width of the GPS trail path in pixels (1-10)."
          >
            <div className="flex items-center gap-3">
              <Slider
                value={[localSettings.pathWidth]}
                onValueChange={([value]) =>
                  setLocalSettings({ ...localSettings, pathWidth: value })
                }
                min={1}
                max={10}
                step={1}
                className="w-[180px]"
              />
              <span className="text-sm text-muted-foreground w-10">
                {localSettings.pathWidth}px
              </span>
            </div>
          </SettingsField>

          <SettingsField
            label="Marker Color"
            description="Color of the current position marker."
          >
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={localSettings.markerColor}
                onChange={(e) =>
                  setLocalSettings({
                    ...localSettings,
                    markerColor: e.target.value,
                  })
                }
                className="h-8 w-12 rounded border cursor-pointer"
              />
              <Input
                value={localSettings.markerColor}
                onChange={(e) =>
                  setLocalSettings({
                    ...localSettings,
                    markerColor: e.target.value,
                  })
                }
                className="h-8 text-sm font-mono w-28"
              />
            </div>
          </SettingsField>

          <SettingsField
            label="Max Trail Length"
            description="Maximum number of GPS points to keep in the trail history."
          >
            <Input
              type="number"
              value={localSettings.maxTrailLength}
              onChange={(e) =>
                setLocalSettings({
                  ...localSettings,
                  maxTrailLength: Math.max(
                    50,
                    Math.min(5000, parseInt(e.target.value) || 500)
                  ),
                })
              }
              min={50}
              max={5000}
              className="h-8 text-sm w-24"
            />
          </SettingsField>
        </SettingsSection>

        {/* Behavior Settings */}
        <SettingsSection
          title="Behavior Settings"
          description="Configure default map behavior."
        >
          <SettingsField
            label="Default Follow Mode"
            description="Automatically center the map on the current GPS position."
          >
            <Switch
              checked={localSettings.followMode}
              onCheckedChange={(checked) =>
                setLocalSettings({ ...localSettings, followMode: checked })
              }
            />
          </SettingsField>

          <SettingsField
            label="Default Zoom Level"
            description="Initial zoom level when opening the map (1-20)."
          >
            <div className="flex items-center gap-3">
              <Slider
                value={[localSettings.zoomLevel]}
                onValueChange={([value]) =>
                  setLocalSettings({ ...localSettings, zoomLevel: value })
                }
                min={1}
                max={20}
                step={1}
                className="w-[180px]"
              />
              <span className="text-sm text-muted-foreground w-8">
                {localSettings.zoomLevel}
              </span>
            </div>
          </SettingsField>
        </SettingsSection>

        {/* Unsaved changes bar */}
        <UnsavedChangesBar
          show={hasChanges}
          onReset={handleReset}
          onSave={handleSave}
        />
      </div>
    </div>
  );
}
