// lib/panels/definitions/tfTree.ts
// TF Tree panel definition

import { GitBranch } from "lucide-react";
import type { PanelDefinition } from "../types";
import { TfTreePanel } from "@/components/panels/TfTreePanel";
import {
  TfTreePanelSettings,
  DEFAULT_TF_TREE_PANEL_SETTINGS,
  type TfTreePanelSettings as TfTreePanelSettingsType,
} from "@/components/panels/TfTreePanelSettings";

export const tfTreePanelDefinition: PanelDefinition<TfTreePanelSettingsType> = {
  type: "tf-tree",
  title: "TF Tree",
  icon: GitBranch,
  component: TfTreePanel,
  settingsComponent: TfTreePanelSettings,
  defaultSettings: DEFAULT_TF_TREE_PANEL_SETTINGS,
  minWidth: 250,
  minHeight: 200,
  supportedSources: ["live", "playback"],
};







