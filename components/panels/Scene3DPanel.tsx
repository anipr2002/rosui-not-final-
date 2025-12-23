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

  // Sync panel settings with store
  useEffect(() => {
    store.getState().setSceneSettings({
      backgroundColor: settings.backgroundColor,
      showGrid: settings.gridEnabled,
      showStats: settings.statsEnabled,
    });
  }, [
    store,
    settings.backgroundColor,
    settings.gridEnabled,
    settings.statsEnabled,
  ]);

  // The existing Scene3DCanvas uses useScene3DStore (global).
  // For panel isolation, we need the canvas to use the panel-scoped store.
  // Since Scene3DCanvas is tightly coupled to the global store, we render it
  // within the provider and the canvas will work as-is for now.
  // TODO: Refactor Scene3DCanvas to accept store as prop or use context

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
