// lib/panels/definitions/diagnostics.ts
// Diagnostics panel definition

import { Activity } from "lucide-react";
import type { PanelDefinition } from "../types";
import { DiagnosticsPanel } from "@/components/panels/DiagnosticsPanel";
import {
  DiagnosticsPanelSettings,
  DEFAULT_DIAGNOSTICS_PANEL_SETTINGS,
  type DiagnosticsPanelSettings as DiagnosticsPanelSettingsType,
} from "@/components/panels/DiagnosticsPanelSettings";

export const diagnosticsPanelDefinition: PanelDefinition<DiagnosticsPanelSettingsType> = {
  type: "diagnostics",
  title: "Diagnostics",
  icon: Activity,
  component: DiagnosticsPanel,
  settingsComponent: DiagnosticsPanelSettings,
  defaultSettings: DEFAULT_DIAGNOSTICS_PANEL_SETTINGS,
  minWidth: 250,
  minHeight: 150,
  supportedSources: ["live", "playback"],
};







