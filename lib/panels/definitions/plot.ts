// lib/panels/definitions/plot.ts
// Plot panel definition

import { TrendingUp } from "lucide-react";
import type { PanelDefinition } from "../types";
import { PlotPanel } from "@/components/panels/PlotPanel";
import {
  PlotPanelSettings,
  DEFAULT_PLOT_PANEL_SETTINGS,
  type PlotPanelSettings as PlotPanelSettingsType,
} from "@/components/panels/PlotPanelSettings";

export const plotPanelDefinition: PanelDefinition<PlotPanelSettingsType> = {
  type: "plot",
  title: "Plot",
  icon: TrendingUp,
  component: PlotPanel,
  settingsComponent: PlotPanelSettings,
  defaultSettings: DEFAULT_PLOT_PANEL_SETTINGS,
  minWidth: 300,
  minHeight: 200,
  supportedSources: ["live", "playback"],
};







