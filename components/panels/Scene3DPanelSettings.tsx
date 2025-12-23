// components/panels/Scene3DPanelSettings.tsx
// Comprehensive settings dialog for the 3D panel with tabs matching standalone version

"use client";

import { useState, useCallback, useEffect, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  SettingsSection,
  SettingsField,
} from "@/components/panels/shared/PanelSettingsDialog";
import type { PanelSettingsProps } from "@/lib/panels/types";
import { Info, RefreshCw, Eye, EyeOff } from "lucide-react";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import {
  getRendererType,
  getDefaultTopicConfig,
  DEFAULT_URDF_LAYER,
  type RendererType,
  type TopicConfig,
  type PointCloudTopicConfig,
  type LaserScanTopicConfig,
  type VelodyneScanTopicConfig,
  type MarkerTopicConfig,
  type URDFLayerConfig,
} from "@/lib/3d/types";
import { usePlaybackStore } from "@/lib/stores/playbackStore";

// Import tab navigation
import { TabNav } from "@/components/pages/visualization/3d/settings/tab-nav";

// Import renderer settings panels
import { PointCloudSettingsPanel } from "@/components/pages/visualization/3d/settings/point-cloud-settings-panel";
import { LaserScanSettingsPanel } from "@/components/pages/visualization/3d/settings/laser-scan-settings-panel";
import { VelodyneSettingsPanel } from "@/components/pages/visualization/3d/settings/velodyne-settings-panel";
import { MarkerSettingsPanel } from "@/components/pages/visualization/3d/settings/marker-settings-panel";
import { URDFSettingsPanel } from "@/components/pages/visualization/3d/settings/urdf-settings-panel";

// ==================== Topic Settings Interface ====================

export interface TopicSetting {
  topic: string;
  messageType: string;
  rendererType: RendererType;
  enabled: boolean;
  visible: boolean;
}

// ==================== Settings Interface ====================

export interface Scene3DPanelSettings {
  // Frame settings
  displayFrame: string;
  followMode: "pose" | "position" | "fixed";
  showLabels: boolean;
  axisScale: number;
  // Scene settings
  backgroundColor: string;
  showGrid: boolean;
  showAxes: boolean;
  showStats: boolean;
  enableShadows: boolean;
  // View settings
  cameraFov: number;
  nearClip: number;
  farClip: number;
  useLogDepth: boolean;
  // Topic settings (basic enable/visible)
  topics: TopicSetting[];
  // Full topic configurations for renderer settings
  topicConfigs: TopicConfig[];
  // URDF layers
  urdfLayers: URDFLayerConfig[];
}

// ==================== Default Settings ====================

export const DEFAULT_SCENE3D_PANEL_SETTINGS: Scene3DPanelSettings = {
  // Frame defaults
  displayFrame: "map",
  followMode: "pose",
  showLabels: true,
  axisScale: 1,
  // Scene defaults
  backgroundColor: "#1a1a2e",
  showGrid: true,
  showAxes: true,
  showStats: false,
  enableShadows: false,
  // View defaults
  cameraFov: 50,
  nearClip: 0.01,
  farClip: 5000,
  useLogDepth: true,
  // Topic defaults
  topics: [],
  topicConfigs: [],
  urdfLayers: [],
};

// ==================== Tab Types ====================

type SettingsTab = "general" | "renderers" | "urdf";

const MAIN_TABS: { id: SettingsTab; label: string }[] = [
  { id: "general", label: "General" },
  { id: "renderers", label: "Renderers" },
  { id: "urdf", label: "URDF" },
];

// Common frames for the dropdown
const COMMON_FRAMES = ["map", "odom", "base_link", "world", "base_footprint"];

// ==================== Topic Item Component ====================

function TopicSettingItem({
  topic,
  onToggleEnabled,
  onToggleVisible,
}: {
  topic: TopicSetting;
  onToggleEnabled: () => void;
  onToggleVisible: () => void;
}) {
  return (
    <div className="flex items-center justify-between p-4">
      <div className="flex items-center gap-3">
        <Switch checked={topic.enabled} onCheckedChange={onToggleEnabled} />
        <div>
          <div className="text-sm font-medium text-foreground">
            {topic.topic}
          </div>
          <div className="text-xs text-muted-foreground">
            {topic.messageType}
          </div>
        </div>
      </div>
      <Button
        variant="ghost"
        size="icon"
        onClick={onToggleVisible}
        disabled={!topic.enabled}
      >
        {topic.visible ? (
          <Eye className="h-4 w-4" />
        ) : (
          <EyeOff className="h-4 w-4 text-muted-foreground" />
        )}
      </Button>
    </div>
  );
}

// ==================== Component ====================

export function Scene3DPanelSettings({
  settings,
  onSettingsChange,
  source,
}: PanelSettingsProps<Scene3DPanelSettings>) {
  // Tab state
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Get playback topics for playback mode
  const playbackTopics = usePlaybackStore((s) => s.topics);

  // Convert topicConfigs array to filtered arrays for each renderer type
  const topicConfigs = settings.topicConfigs || [];

  const pointCloudTopics = useMemo(() => {
    return topicConfigs.filter(
      (config): config is PointCloudTopicConfig =>
        config.rendererType === "pointCloud" && config.enabled
    );
  }, [topicConfigs]);

  const laserScanTopics = useMemo(() => {
    return topicConfigs.filter(
      (config): config is LaserScanTopicConfig =>
        config.rendererType === "laserScan" && config.enabled
    );
  }, [topicConfigs]);

  const velodyneTopics = useMemo(() => {
    return topicConfigs.filter(
      (config): config is VelodyneScanTopicConfig =>
        config.rendererType === "velodyneScan" && config.enabled
    );
  }, [topicConfigs]);

  const markerTopics = useMemo(() => {
    return topicConfigs.filter(
      (config): config is MarkerTopicConfig =>
        config.rendererType === "marker" && config.enabled
    );
  }, [topicConfigs]);

  // Handler to update topic config in settings
  const handleUpdateTopicConfig = useCallback(
    (topic: string, updates: Partial<TopicConfig>) => {
      const currentConfigs = settings.topicConfigs || [];
      const updatedConfigs = currentConfigs.map((config) =>
        config.topic === topic ? { ...config, ...updates } : config
      );
      onSettingsChange({ topicConfigs: updatedConfigs as TopicConfig[] });
    },
    [settings.topicConfigs, onSettingsChange]
  );

  // URDF layer handlers
  const urdfLayers = settings.urdfLayers || [];

  const handleAddUrdfLayer = useCallback(() => {
    const newLayer: URDFLayerConfig = {
      ...DEFAULT_URDF_LAYER,
      id: `urdf-${Date.now()}`,
    };
    onSettingsChange({ urdfLayers: [...urdfLayers, newLayer] });
  }, [urdfLayers, onSettingsChange]);

  const handleUpdateUrdfLayer = useCallback(
    (id: string, updates: Partial<Omit<URDFLayerConfig, "id">>) => {
      const updatedLayers = urdfLayers.map((layer) =>
        layer.id === id ? { ...layer, ...updates } : layer
      );
      onSettingsChange({ urdfLayers: updatedLayers });
    },
    [urdfLayers, onSettingsChange]
  );

  const handleRemoveUrdfLayer = useCallback(
    (id: string) => {
      const filteredLayers = urdfLayers.filter((layer) => layer.id !== id);
      onSettingsChange({ urdfLayers: filteredLayers });
    },
    [urdfLayers, onSettingsChange]
  );

  const handleToggleUrdfLayerEnabled = useCallback(
    (id: string) => {
      const updatedLayers = urdfLayers.map((layer) =>
        layer.id === id ? { ...layer, enabled: !layer.enabled } : layer
      );
      onSettingsChange({ urdfLayers: updatedLayers });
    },
    [urdfLayers, onSettingsChange]
  );

  // Fetch available topics from ROS or playback store
  const refreshTopics = useCallback(async () => {
    setIsRefreshing(true);

    try {
      let supportedTopics: { topic: string; type: string }[] = [];

      if (source === "playback") {
        // For playback, get topics from the playback store
        supportedTopics = playbackTopics
          .map((t) => ({
            topic: t.topic,
            type: t.messageType,
          }))
          .filter(({ type }) => getRendererType(type) !== null);
      } else {
        // For live mode, get topics from connection manager
        const result = await connectionManager.getTopics("primary");
        if (result) {
          supportedTopics = result.topics
            .map((topic, i) => ({
              topic,
              type: result.types[i],
            }))
            .filter(({ type }) => getRendererType(type) !== null);
        }
      }

      // Merge with existing settings - keep existing enabled/visible states
      const existingTopicsMap = new Map(
        settings.topics.map((t) => [t.topic, t])
      );
      const existingConfigsMap = new Map(
        (settings.topicConfigs || []).map((c) => [c.topic, c])
      );

      const mergedTopics: TopicSetting[] = supportedTopics.map(
        ({ topic, type }) => {
          const existing = existingTopicsMap.get(topic);
          const rendererType = getRendererType(type)!;

          if (existing && existing.messageType === type) {
            return existing;
          }

          return {
            topic,
            messageType: type,
            rendererType,
            enabled: existing?.enabled ?? false,
            visible: existing?.visible ?? true,
          };
        }
      );

      // Also create/update topic configs
      const mergedConfigs: TopicConfig[] = supportedTopics
        .map(({ topic, type }) => {
          const existing = existingConfigsMap.get(topic);
          if (existing && existing.messageType === type) {
            return existing;
          }
          return getDefaultTopicConfig(topic, type);
        })
        .filter((config): config is TopicConfig => config !== null);

      // Sync enabled/visible from topics to configs
      const finalConfigs = mergedConfigs.map((config) => {
        const topicSetting = mergedTopics.find((t) => t.topic === config.topic);
        if (topicSetting) {
          return {
            ...config,
            enabled: topicSetting.enabled,
            visible: topicSetting.visible,
          };
        }
        return config;
      });

      onSettingsChange({ topics: mergedTopics, topicConfigs: finalConfigs });
    } catch (error) {
      console.error("Failed to fetch topics:", error);
    }
    setIsRefreshing(false);
  }, [
    source,
    settings.topics,
    settings.topicConfigs,
    onSettingsChange,
    playbackTopics,
  ]);

  // Initial refresh - also trigger when playback topics change
  useEffect(() => {
    if (source === "live" && settings.topics.length === 0) {
      refreshTopics();
    }
  }, [source, settings.topics.length, refreshTopics]);

  // Auto-refresh when playback topics become available
  useEffect(() => {
    if (
      source === "playback" &&
      playbackTopics.length > 0 &&
      settings.topics.length === 0
    ) {
      refreshTopics();
    }
  }, [source, playbackTopics.length, settings.topics.length, refreshTopics]);

  // Toggle handlers
  const toggleTopicEnabled = useCallback(
    (topicName: string) => {
      const updatedTopics = settings.topics.map((t) =>
        t.topic === topicName ? { ...t, enabled: !t.enabled } : t
      );
      // Also update topicConfigs
      const updatedConfigs = (settings.topicConfigs || []).map((c) =>
        c.topic === topicName ? { ...c, enabled: !c.enabled } : c
      );
      onSettingsChange({
        topics: updatedTopics,
        topicConfigs: updatedConfigs as TopicConfig[],
      });
    },
    [settings.topics, settings.topicConfigs, onSettingsChange]
  );

  const toggleTopicVisible = useCallback(
    (topicName: string) => {
      const updatedTopics = settings.topics.map((t) =>
        t.topic === topicName ? { ...t, visible: !t.visible } : t
      );
      // Also update topicConfigs
      const updatedConfigs = (settings.topicConfigs || []).map((c) =>
        c.topic === topicName ? { ...c, visible: !c.visible } : c
      );
      onSettingsChange({
        topics: updatedTopics,
        topicConfigs: updatedConfigs as TopicConfig[],
      });
    },
    [settings.topics, settings.topicConfigs, onSettingsChange]
  );

  return (
    <>
      {/* Main Tab Navigation */}
      <div className="pb-4">
        <TabNav
          tabs={MAIN_TABS}
          activeTab={activeTab}
          onTabChange={(tab) => setActiveTab(tab as SettingsTab)}
        />
      </div>

      {/* General Tab */}
      {activeTab === "general" && (
        <>
          {/* Frame Settings */}
          <SettingsSection title="Frame">
            <SettingsField
              label="Display Frame"
              description="The coordinate frame to use as the scene origin."
            >
              <Select
                value={settings.displayFrame}
                onValueChange={(value) =>
                  onSettingsChange({ displayFrame: value })
                }
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue placeholder="Select frame" />
                </SelectTrigger>
                <SelectContent>
                  {COMMON_FRAMES.map((frame) => (
                    <SelectItem key={frame} value={frame}>
                      {frame}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </SettingsField>

            <SettingsField
              label="Follow Mode"
              description="How the camera follows the display frame."
            >
              <Select
                value={settings.followMode}
                onValueChange={(value) =>
                  onSettingsChange({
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

            <SettingsField label="Show Frame Labels">
              <div className="flex justify-end">
                <Switch
                  checked={settings.showLabels}
                  onCheckedChange={(checked) =>
                    onSettingsChange({ showLabels: checked })
                  }
                />
              </div>
            </SettingsField>

            <SettingsField
              label="Axis Scale"
              description="Size of coordinate axis helpers."
            >
              <Input
                type="number"
                min={0.1}
                max={10}
                step={0.1}
                value={settings.axisScale}
                onChange={(e) =>
                  onSettingsChange({
                    axisScale: parseFloat(e.target.value) || 1,
                  })
                }
                className="h-8 text-sm"
              />
            </SettingsField>
          </SettingsSection>

          {/* Scene Settings */}
          <SettingsSection title="Scene">
            <SettingsField
              label="Background Color"
              description="The color of the 3D scene background."
            >
              <div className="flex items-center gap-2">
                <Input
                  type="color"
                  value={settings.backgroundColor}
                  onChange={(e) =>
                    onSettingsChange({ backgroundColor: e.target.value })
                  }
                  className="w-10 h-8 p-1 cursor-pointer"
                />
                <Input
                  type="text"
                  value={settings.backgroundColor}
                  onChange={(e) =>
                    onSettingsChange({ backgroundColor: e.target.value })
                  }
                  className="w-20 h-8 text-xs font-mono"
                />
              </div>
            </SettingsField>

            <SettingsField label="Show Grid">
              <div className="flex justify-end">
                <Switch
                  checked={settings.showGrid}
                  onCheckedChange={(checked) =>
                    onSettingsChange({ showGrid: checked })
                  }
                />
              </div>
            </SettingsField>

            <SettingsField label="Show Axes">
              <div className="flex justify-end">
                <Switch
                  checked={settings.showAxes}
                  onCheckedChange={(checked) =>
                    onSettingsChange({ showAxes: checked })
                  }
                />
              </div>
            </SettingsField>

            <SettingsField label="Show FPS Stats">
              <div className="flex justify-end">
                <Switch
                  checked={settings.showStats}
                  onCheckedChange={(checked) =>
                    onSettingsChange({ showStats: checked })
                  }
                />
              </div>
            </SettingsField>

            <SettingsField label="Enable Shadows">
              <div className="flex justify-end">
                <Switch
                  checked={settings.enableShadows}
                  onCheckedChange={(checked) =>
                    onSettingsChange({ enableShadows: checked })
                  }
                />
              </div>
            </SettingsField>
          </SettingsSection>

          {/* View Settings */}
          <SettingsSection title="View">
            <SettingsField
              label="Camera FOV"
              description="Field of view in degrees."
            >
              <Input
                type="number"
                min={10}
                max={120}
                value={settings.cameraFov}
                onChange={(e) =>
                  onSettingsChange({
                    cameraFov: parseInt(e.target.value) || 50,
                  })
                }
                className="h-8 text-sm"
              />
            </SettingsField>

            <SettingsField
              label="Near Clip"
              description="Minimum render distance."
            >
              <Input
                type="number"
                min={0.001}
                max={100}
                step={0.01}
                value={settings.nearClip}
                onChange={(e) =>
                  onSettingsChange({
                    nearClip: parseFloat(e.target.value) || 0.01,
                  })
                }
                className="h-8 text-sm"
              />
            </SettingsField>

            <SettingsField
              label="Far Clip"
              description="Maximum render distance."
            >
              <Input
                type="number"
                min={100}
                max={100000}
                value={settings.farClip}
                onChange={(e) =>
                  onSettingsChange({
                    farClip: parseInt(e.target.value) || 5000,
                  })
                }
                className="h-8 text-sm"
              />
            </SettingsField>

            <SettingsField
              label="Logarithmic Depth"
              description="Use logarithmic depth buffer to reduce z-fighting."
            >
              <div className="flex justify-end">
                <Switch
                  checked={settings.useLogDepth}
                  onCheckedChange={(checked) =>
                    onSettingsChange({ useLogDepth: checked })
                  }
                />
              </div>
            </SettingsField>
          </SettingsSection>

          {/* Topics Section */}
          <SettingsSection
            title="Topics"
            description="Enable visualization topics to display in the 3D scene."
          >
            <div className="p-4">
              <Button
                variant="outline"
                size="sm"
                onClick={refreshTopics}
                disabled={
                  isRefreshing ||
                  (source === "playback" && playbackTopics.length === 0)
                }
              >
                <RefreshCw
                  className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`}
                />
                Refresh Topics
              </Button>
              {source === "playback" && playbackTopics.length === 0 && (
                <p className="text-xs text-muted-foreground mt-2">
                  Load an MCAP file to discover available topics.
                </p>
              )}
            </div>

            {settings.topics.length > 0 ? (
              <div className="divide-y divide-border">
                {settings.topics.map((topic) => (
                  <TopicSettingItem
                    key={topic.topic}
                    topic={topic}
                    onToggleEnabled={() => toggleTopicEnabled(topic.topic)}
                    onToggleVisible={() => toggleTopicVisible(topic.topic)}
                  />
                ))}
              </div>
            ) : (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No supported topics found. Click &quot;Refresh Topics&quot; to
                scan for 3D-compatible topics.
              </div>
            )}
          </SettingsSection>
        </>
      )}

      {/* Renderers Tab */}
      {activeTab === "renderers" && (
        <div className="space-y-4 px-4">
          {/* Point Cloud Settings */}
          <PointCloudSettingsPanel
            topics={pointCloudTopics}
            onUpdateConfig={handleUpdateTopicConfig}
          />

          {/* Laser Scan Settings */}
          <LaserScanSettingsPanel
            topics={laserScanTopics}
            onUpdateConfig={handleUpdateTopicConfig}
          />

          {/* Velodyne Settings */}
          <VelodyneSettingsPanel
            topics={velodyneTopics}
            onUpdateConfig={handleUpdateTopicConfig}
          />

          {/* Marker Settings */}
          <MarkerSettingsPanel
            topics={markerTopics}
            onUpdateConfig={handleUpdateTopicConfig}
          />

          {/* Show empty state if no topics are enabled */}
          {pointCloudTopics.length === 0 &&
            laserScanTopics.length === 0 &&
            velodyneTopics.length === 0 &&
            markerTopics.length === 0 && (
              <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                  <Info className="size-6 text-muted-foreground" />
                </div>
                <h3 className="text-sm font-medium mb-2">No Topics Enabled</h3>
                <p className="text-sm text-muted-foreground max-w-[300px]">
                  Enable topics from the General tab to configure their renderer
                  settings.
                </p>
              </div>
            )}
        </div>
      )}

      {/* URDF Tab */}
      {activeTab === "urdf" && (
        <div className="px-4">
          <URDFSettingsPanel
            layers={urdfLayers}
            onAddLayer={handleAddUrdfLayer}
            onUpdateLayer={handleUpdateUrdfLayer}
            onRemoveLayer={handleRemoveUrdfLayer}
            onToggleEnabled={handleToggleUrdfLayerEnabled}
          />
        </div>
      )}
    </>
  );
}
