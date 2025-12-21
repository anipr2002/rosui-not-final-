"use client";

import { useEffect, useState, useCallback, useMemo, useRef } from "react";
import { useScene3DStore } from "@/lib/stores/scene3dStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import type {
  TopicConfig,
  Scene3DSettings,
  PointCloudTopicConfig,
  LaserScanTopicConfig,
  VelodyneScanTopicConfig,
  MarkerTopicConfig,
  TransformTopicConfig,
} from "@/lib/3d/types";
import { getRendererType } from "@/lib/3d/types";
import { UnsavedChangesBar } from "@/components/misc-components/unsaved-changes-bar";

// Import new components
import { TabNav } from "./settings/tab-nav";
import { GeneralSettingsPanel } from "./settings/general-settings-panel";
import { PointCloudSettingsPanel } from "./settings/point-cloud-settings-panel";
import { LaserScanSettingsPanel } from "./settings/laser-scan-settings-panel";
import { MarkerSettingsPanel } from "./settings/marker-settings-panel";
import { VelodyneSettingsPanel } from "./settings/velodyne-settings-panel";
import { TransformsSettingsPanel } from "./settings/transforms-settings-panel";
import { URDFSettingsPanel } from "./settings/urdf-settings-panel";

// ==================== Tab Types ====================

type SettingsTab = "general" | "renderers" | "urdf";
type RendererTab =
  | "pointCloud"
  | "laserScan"
  | "marker"
  | "velodyne"
  | "transforms";

const RENDERER_TABS: { id: RendererTab; label: string }[] = [
  { id: "pointCloud", label: "Point Cloud" },
  { id: "laserScan", label: "Laser Scan" },
  { id: "marker", label: "Markers" },
  { id: "velodyne", label: "Velodyne" },
  { id: "transforms", label: "Transforms" },
];

// ==================== Main Settings Form ====================

export function Scene3DSettingsForm() {
  // Store state
  const storeSettings = useScene3DStore((state) => state.settings);
  const topicConfigs = useScene3DStore((state) => state.topicConfigs);
  const availableFrames = useScene3DStore((state) => state.availableFrames);
  const setSettings = useScene3DStore((state) => state.setSettings);
  const setAvailableTopics = useScene3DStore(
    (state) => state.setAvailableTopics
  );
  const toggleTopicEnabled = useScene3DStore(
    (state) => state.toggleTopicEnabled
  );
  const toggleTopicVisible = useScene3DStore(
    (state) => state.toggleTopicVisible
  );
  const updateTopicConfig = useScene3DStore((state) => state.updateTopicConfig);

  // URDF Layer state
  const storeUrdfLayers = useScene3DStore((state) => state.urdfLayers);
  const addUrdfLayer = useScene3DStore((state) => state.addUrdfLayer);
  const updateUrdfLayer = useScene3DStore((state) => state.updateUrdfLayer);
  const removeUrdfLayer = useScene3DStore((state) => state.removeUrdfLayer);
  const toggleUrdfLayerEnabled = useScene3DStore(
    (state) => state.toggleUrdfLayerEnabled
  );

  // Tab state
  const [activeTab, setActiveTab] = useState<SettingsTab>("general");
  const [activeRendererTab, setActiveRendererTab] =
    useState<RendererTab>("pointCloud");

  // Local state for settings (unsaved changes pattern)
  const [localSettings, setLocalSettings] =
    useState<Scene3DSettings>(storeSettings);
  const [localTopicConfigs, setLocalTopicConfigs] = useState<
    Map<string, TopicConfig>
  >(new Map(topicConfigs));

  // Initial state for reset
  const initialRef = useRef({
    settings: storeSettings,
    topicConfigs: new Map(topicConfigs),
  });

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Fetch available topics
  const refreshTopics = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const result = await connectionManager.getTopics("primary");
      if (result) {
        const supportedTopics = result.topics
          .map((topic, i) => ({
            topic,
            type: result.types[i],
          }))
          .filter(({ type }) => getRendererType(type) !== null);
        setAvailableTopics(supportedTopics);
      }
    } catch (error) {
      console.error("Failed to fetch topics:", error);
    }
    setIsRefreshing(false);
  }, [setAvailableTopics]);

  useEffect(() => {
    refreshTopics();
  }, [refreshTopics]);

  // Sync local state when store changes from external sources
  useEffect(() => {
    setLocalTopicConfigs(new Map(topicConfigs));
    initialRef.current.topicConfigs = new Map(topicConfigs);
  }, [topicConfigs]);

  // Check for unsaved changes
  const hasChanges = useMemo(() => {
    const initial = initialRef.current;
    const settingsChanged =
      JSON.stringify(localSettings) !== JSON.stringify(initial.settings);
    const topicsChanged =
      JSON.stringify(Array.from(localTopicConfigs.entries())) !==
      JSON.stringify(Array.from(initial.topicConfigs.entries()));
    return settingsChanged || topicsChanged;
  }, [localSettings, localTopicConfigs]);

  // Reset handler
  const handleReset = useCallback(() => {
    const initial = initialRef.current;
    setLocalSettings(initial.settings);
    setLocalTopicConfigs(new Map(initial.topicConfigs));
  }, []);

  // Save handler
  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      // Save settings
      setSettings(localSettings);

      // Save topic configs
      localTopicConfigs.forEach((config, topic) => {
        const currentConfig = topicConfigs.get(topic);
        if (JSON.stringify(config) !== JSON.stringify(currentConfig)) {
          updateTopicConfig(topic, config);
        }
      });

      // Update initial ref
      initialRef.current = {
        settings: localSettings,
        topicConfigs: new Map(localTopicConfigs),
      };
    } finally {
      setIsSaving(false);
    }
  }, [
    localSettings,
    localTopicConfigs,
    setSettings,
    updateTopicConfig,
    topicConfigs,
  ]);

  // Local settings update helpers
  const updateLocalFrameSettings = useCallback(
    (updates: Partial<Scene3DSettings["frame"]>) => {
      setLocalSettings((prev) => ({
        ...prev,
        frame: { ...prev.frame, ...updates },
      }));
    },
    []
  );

  const updateLocalSceneSettings = useCallback(
    (updates: Partial<Scene3DSettings["scene"]>) => {
      setLocalSettings((prev) => ({
        ...prev,
        scene: { ...prev.scene, ...updates },
      }));
    },
    []
  );

  const updateLocalViewSettings = useCallback(
    (updates: Partial<Scene3DSettings["view"]>) => {
      setLocalSettings((prev) => ({
        ...prev,
        view: { ...prev.view, ...updates },
      }));
    },
    []
  );

  const updateLocalTopicConfig = useCallback(
    (topic: string, updates: Partial<TopicConfig>) => {
      setLocalTopicConfigs((prev) => {
        const newMap = new Map(prev);
        const existing = newMap.get(topic);
        if (existing) {
          newMap.set(topic, { ...existing, ...updates } as TopicConfig);
        }
        return newMap;
      });
    },
    []
  );

  // Get topics by renderer type
  const getTopicsByRenderer = useCallback(
    (rendererType: string) => {
      return Array.from(localTopicConfigs.values()).filter(
        (config) => config.rendererType === rendererType
      );
    },
    [localTopicConfigs]
  );

  const topicList = Array.from(localTopicConfigs.values());

  return (
    <>
      {/* Main Tab Navigation */}
      <TabNav
        tabs={[
          { id: "general", label: "General" },
          { id: "renderers", label: "Renderers" },
          { id: "urdf", label: "URDF" },
        ]}
        activeTab={activeTab}
        onTabChange={(tab) => setActiveTab(tab as SettingsTab)}
      />

      {activeTab === "general" && (
        <GeneralSettingsPanel
          settings={localSettings}
          availableFrames={availableFrames}
          topicList={topicList}
          isRefreshing={isRefreshing}
          onRefreshTopics={refreshTopics}
          onUpdateFrameSettings={updateLocalFrameSettings}
          onUpdateSceneSettings={updateLocalSceneSettings}
          onUpdateViewSettings={updateLocalViewSettings}
          onToggleTopicEnabled={toggleTopicEnabled}
          onToggleTopicVisible={toggleTopicVisible}
        />
      )}

      {activeTab === "renderers" && (
        <div className="space-y-4">
          <TabNav
            tabs={RENDERER_TABS}
            activeTab={activeRendererTab}
            onTabChange={(tab) => setActiveRendererTab(tab as RendererTab)}
          />

          {activeRendererTab === "pointCloud" && (
            <PointCloudSettingsPanel
              topics={
                getTopicsByRenderer("pointCloud") as PointCloudTopicConfig[]
              }
              onUpdateConfig={updateLocalTopicConfig}
            />
          )}

          {activeRendererTab === "laserScan" && (
            <LaserScanSettingsPanel
              topics={
                getTopicsByRenderer("laserScan") as LaserScanTopicConfig[]
              }
              onUpdateConfig={updateLocalTopicConfig}
            />
          )}

          {activeRendererTab === "marker" && (
            <MarkerSettingsPanel
              topics={getTopicsByRenderer("marker") as MarkerTopicConfig[]}
              onUpdateConfig={updateLocalTopicConfig}
            />
          )}

          {activeRendererTab === "velodyne" && (
            <VelodyneSettingsPanel
              topics={
                getTopicsByRenderer("velodyneScan") as VelodyneScanTopicConfig[]
              }
              onUpdateConfig={updateLocalTopicConfig}
            />
          )}

          {activeRendererTab === "transforms" && (
            <TransformsSettingsPanel
              topics={
                getTopicsByRenderer("transforms") as TransformTopicConfig[]
              }
              onUpdateConfig={updateLocalTopicConfig}
            />
          )}
        </div>
      )}

      {activeTab === "urdf" && (
        <URDFSettingsPanel
          layers={storeUrdfLayers}
          onAddLayer={addUrdfLayer}
          onUpdateLayer={updateUrdfLayer}
          onRemoveLayer={removeUrdfLayer}
          onToggleEnabled={toggleUrdfLayerEnabled}
        />
      )}

      <UnsavedChangesBar
        show={hasChanges}
        onReset={handleReset}
        onSave={handleSave}
        isSaving={isSaving}
      />
    </>
  );
}
