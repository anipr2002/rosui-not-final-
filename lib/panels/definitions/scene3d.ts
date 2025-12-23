// lib/panels/definitions/scene3d.ts
// Panel definition for 3D Scene visualization

import { Box } from "lucide-react";
import { Scene3DPanel } from "@/components/panels/Scene3DPanel";
import {
  Scene3DPanelSettings,
  DEFAULT_SCENE3D_PANEL_SETTINGS,
} from "@/components/panels/Scene3DPanelSettings";
import type { PanelDefinition } from "../types";

export const scene3DPanelDefinition: PanelDefinition<Scene3DPanelSettings> = {
  type: "3d",
  title: "3D Scene",
  icon: Box,
  component: Scene3DPanel,
  settingsComponent: Scene3DPanelSettings,
  defaultSettings: DEFAULT_SCENE3D_PANEL_SETTINGS,
  minWidth: 300,
  minHeight: 200,
  supportedSources: ["live", "playback"],
  settingsDialogSize: "xl",
};
