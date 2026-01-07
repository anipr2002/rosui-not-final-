// lib/panels/definitions/rqtGraph.ts
// RQT Graph panel definition

import { Network } from "lucide-react";
import type { PanelDefinition } from "../types";
import { RqtGraphPanel } from "@/components/panels/RqtGraphPanel";
import {
  RqtGraphPanelSettings,
  DEFAULT_RQT_GRAPH_PANEL_SETTINGS,
  type RqtGraphPanelSettings as RqtGraphPanelSettingsType,
} from "@/components/panels/RqtGraphPanelSettings";

export const rqtGraphPanelDefinition: PanelDefinition<RqtGraphPanelSettingsType> = {
  type: "rqt-graph",
  title: "RQT Graph",
  icon: Network,
  component: RqtGraphPanel,
  settingsComponent: RqtGraphPanelSettings,
  defaultSettings: DEFAULT_RQT_GRAPH_PANEL_SETTINGS,
  minWidth: 300,
  minHeight: 200,
  supportedSources: ["live"],
};







