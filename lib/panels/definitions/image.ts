// lib/panels/definitions/image.ts
// Image panel definition

import { Image } from "lucide-react";
import type { PanelDefinition } from "../types";
import { ImagePanel } from "@/components/panels/ImagePanel";
import {
  ImagePanelSettings,
  DEFAULT_IMAGE_PANEL_SETTINGS,
  type ImagePanelSettings as ImagePanelSettingsType,
} from "@/components/panels/ImagePanelSettings";

export const imagePanelDefinition: PanelDefinition<ImagePanelSettingsType> = {
  type: "image",
  title: "Image View",
  icon: Image,
  component: ImagePanel,
  settingsComponent: ImagePanelSettings,
  defaultSettings: DEFAULT_IMAGE_PANEL_SETTINGS,
  minWidth: 200,
  minHeight: 150,
  supportedSources: ["live", "playback"],
};







