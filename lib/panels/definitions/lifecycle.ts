// lib/panels/definitions/lifecycle.ts
// Lifecycle panel definition

import { Layers } from "lucide-react";
import type { PanelDefinition } from "../types";
import { LifecyclePanel } from "@/components/panels/LifecyclePanel";
import {
  LifecyclePanelSettings,
  DEFAULT_LIFECYCLE_PANEL_SETTINGS,
  type LifecyclePanelSettings as LifecyclePanelSettingsType,
} from "@/components/panels/LifecyclePanelSettings";

export const lifecyclePanelDefinition: PanelDefinition<LifecyclePanelSettingsType> = {
  type: "lifecycle",
  title: "Lifecycle",
  icon: Layers,
  component: LifecyclePanel,
  settingsComponent: LifecyclePanelSettings,
  defaultSettings: DEFAULT_LIFECYCLE_PANEL_SETTINGS,
  minWidth: 300,
  minHeight: 150,
  supportedSources: ["live", "playback"],
};







