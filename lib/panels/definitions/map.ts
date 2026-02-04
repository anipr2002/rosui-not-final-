// lib/panels/definitions/map.ts
// Map panel definition

import { MapPin } from "lucide-react";
import type { PanelDefinition } from "../types";
import { MapPanelWrapper } from "@/components/panels/MapPanelWrapper";
import {
  MapPanelSettings,
  DEFAULT_MAP_PANEL_SETTINGS,
  type MapPanelSettings as MapPanelSettingsType,
} from "@/components/panels/MapPanelSettings";

export const mapPanelDefinition: PanelDefinition<MapPanelSettingsType> = {
  type: "map",
  title: "Map View",
  icon: MapPin,
  component: MapPanelWrapper,
  settingsComponent: MapPanelSettings,
  defaultSettings: DEFAULT_MAP_PANEL_SETTINGS,
  minWidth: 300,
  minHeight: 200,
  supportedSources: ["live", "playback"],
};
