// lib/panels/definitions/gauge.ts
// Gauge panel definition

import { Gauge } from "lucide-react";
import type { PanelDefinition } from "../types";
import { GaugePanel } from "@/components/panels/GaugePanel";
import {
  GaugePanelSettings,
  DEFAULT_GAUGE_PANEL_SETTINGS,
  type GaugePanelSettings as GaugePanelSettingsType,
} from "@/components/panels/GaugePanelSettings";

export const gaugePanelDefinition: PanelDefinition<GaugePanelSettingsType> = {
  type: "gauge",
  title: "Gauge",
  icon: Gauge,
  component: GaugePanel,
  settingsComponent: GaugePanelSettings,
  defaultSettings: DEFAULT_GAUGE_PANEL_SETTINGS,
  minWidth: 200,
  minHeight: 200,
  supportedSources: ["live", "playback"],
};
