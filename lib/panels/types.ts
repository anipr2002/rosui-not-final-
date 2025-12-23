// lib/panels/types.ts
// Core interfaces for the panel system

import type { ComponentType } from "react";

/**
 * Size of the panel settings dialog.
 * - "default": Standard width (480px)
 * - "large": Larger width for complex settings (640px)
 * - "xl": Extra large for very complex panels (800px)
 */
export type PanelSettingsDialogSize = "default" | "large" | "xl";

/**
 * Definition for a panel type that can be registered in the system.
 * Each panel type has metadata, components, and default settings.
 */
export interface PanelDefinition<TSettings = unknown> {
  /** Unique identifier: "3d", "map", "plot", etc. */
  type: string;

  /** Display name: "3D Scene", "Map View" */
  title: string;

  /** Icon component for the panel */
  icon: ComponentType<{ className?: string }>;

  /** Main panel component */
  component: ComponentType<PanelProps<TSettings>>;

  /** Settings component rendered in popover */
  settingsComponent: ComponentType<PanelSettingsProps<TSettings>>;

  /** Default settings for new panel instances */
  defaultSettings: TSettings;

  /** Minimum width in pixels */
  minWidth?: number;

  /** Minimum height in pixels */
  minHeight?: number;

  /** Which data sources this panel supports. Default: both */
  supportedSources?: ("live" | "playback")[];

  /** Size of the settings dialog. Default: "default" */
  settingsDialogSize?: PanelSettingsDialogSize;
}

/**
 * Props passed to the main panel component
 */
export interface PanelProps<TSettings = unknown> {
  /** Unique ID for this panel instance */
  panelId: string;

  /** Current settings for this panel */
  settings: TSettings;

  /** Data source: live ROS connection or MCAP playback */
  source: "live" | "playback";

  /** Connection name for live source */
  connectionName?: string;
}

/**
 * Props passed to the panel settings component
 */
export interface PanelSettingsProps<TSettings = unknown> {
  /** Unique ID for this panel instance */
  panelId: string;

  /** Current settings for this panel */
  settings: TSettings;

  /** Callback to update settings */
  onSettingsChange: (settings: Partial<TSettings>) => void;

  /** Data source: live ROS connection or MCAP playback */
  source: "live" | "playback";
}

/**
 * Runtime instance of a panel with its settings
 */
export interface PanelInstance {
  /** UUID for this panel instance */
  id: string;

  /** Panel type from registry (e.g., "3d", "map") */
  type: string;

  /** Panel-specific settings */
  settings: Record<string, unknown>;
}
