// lib/panels/definitions/logs.ts
// Logs panel definition

import { ScrollText } from "lucide-react";
import type { PanelDefinition } from "../types";
import { LogsPanel } from "@/components/panels/LogsPanel";
import {
  LogsPanelSettings,
  DEFAULT_LOGS_PANEL_SETTINGS,
  type LogsPanelSettings as LogsPanelSettingsType,
} from "@/components/panels/LogsPanelSettings";

export const logsPanelDefinition: PanelDefinition<LogsPanelSettingsType> = {
  type: "logs",
  title: "Logs",
  icon: ScrollText,
  component: LogsPanel,
  settingsComponent: LogsPanelSettings,
  defaultSettings: DEFAULT_LOGS_PANEL_SETTINGS,
  minWidth: 300,
  minHeight: 150,
  supportedSources: ["live", "playback"],
};







