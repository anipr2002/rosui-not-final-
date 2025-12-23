// components/panels/Scene3DPanel.tsx
// 3D Scene panel adapter for the dashboard system

"use client";

import { useEffect } from "react";
import {
  Scene3DStoreProvider,
  useScene3DPanelStore,
} from "@/lib/panels/PanelStoreContext";
import { Scene3DCanvas } from "@/components/pages/visualization/3d/scene3d-canvas";
import type { PanelProps } from "@/lib/panels/types";
import type { Scene3DPanelSettings } from "./Scene3DPanelSettings";

// ==================== Inner Content Component ====================

interface Scene3DPanelContentProps {
  settings: Scene3DPanelSettings;
  source: "live" | "playback";
  connectionName?: string;
}

function Scene3DPanelContent({
  settings,
  source,
  connectionName,
}: Scene3DPanelContentProps) {
  const store = useScene3DPanelStore();

  // Sync source mode to store so renderers can access it
  useEffect(() => {
    store.getState().setSource(source, connectionName);
  }, [store, source, connectionName]);

  // Sync frame settings
  useEffect(() => {
    store.getState().setFrameSettings({
      displayFrame: settings.displayFrame,
      followMode: settings.followMode,
      showLabels: settings.showLabels,
      axisScale: settings.axisScale,
    });
  }, [
    store,
    settings.displayFrame,
    settings.followMode,
    settings.showLabels,
    settings.axisScale,
  ]);

  // Sync scene settings
  useEffect(() => {
    store.getState().setSceneSettings({
      backgroundColor: settings.backgroundColor,
      showGrid: settings.showGrid,
      showAxes: settings.showAxes,
      showStats: settings.showStats,
      enableShadows: settings.enableShadows,
    });
  }, [
    store,
    settings.backgroundColor,
    settings.showGrid,
    settings.showAxes,
    settings.showStats,
    settings.enableShadows,
  ]);

  // Sync view settings
  useEffect(() => {
    store.getState().setViewSettings({
      cameraFov: settings.cameraFov,
      nearClip: settings.nearClip,
      farClip: settings.farClip,
      useLogDepth: settings.useLogDepth,
    });
  }, [
    store,
    settings.cameraFov,
    settings.nearClip,
    settings.farClip,
    settings.useLogDepth,
  ]);

  // Sync full topic configs from panel settings to store
  // This includes all renderer settings (point size, color mode, etc.)
  useEffect(() => {
    const storeState = store.getState();
    const topicConfigs = settings.topicConfigs || [];

    // Clear existing configs and replace with panel settings
    // This ensures the store always reflects the panel settings
    const newConfigsMap = new Map(
      topicConfigs.map((config) => [config.topic, config])
    );

    // Update store with new configs
    topicConfigs.forEach((config) => {
      const existing = storeState.topicConfigs.get(config.topic);
      if (existing) {
        // Update existing config with all settings from panel
        storeState.updateTopicConfig(config.topic, config);
      } else {
        // Add new config
        storeState.addTopicConfig(config);
      }
    });

    // Remove configs that are no longer in settings
    storeState.topicConfigs.forEach((_, topic) => {
      if (!newConfigsMap.has(topic)) {
        storeState.removeTopicConfig(topic);
      }
    });
  }, [store, settings.topicConfigs]);

  // Sync URDF layers from panel settings to store
  // We directly set the entire urdfLayers array to avoid stale state issues
  useEffect(() => {
    const urdfLayers = settings.urdfLayers || [];

    // Debug logging
    console.log(
      "[Scene3DPanel] Syncing URDF layers:",
      urdfLayers.length,
      urdfLayers
    );

    // Directly set the entire array - this is the simplest and most reliable approach
    store.getState().setUrdfLayers(urdfLayers);
  }, [store, settings.urdfLayers]);

  return (
    <div className="h-full w-full">
      <Scene3DCanvas />
    </div>
  );
}

// ==================== Main Panel Component ====================

export function Scene3DPanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<Scene3DPanelSettings>) {
  return (
    <Scene3DStoreProvider key={panelId}>
      <Scene3DPanelContent
        settings={settings}
        source={source}
        connectionName={connectionName}
      />
    </Scene3DStoreProvider>
  );
}
