// lib/stores/createGaugeStore.ts
// Factory function for creating isolated Gauge store instances

import { create, StoreApi, UseBoundStore } from "zustand";
import type { MessagePriority } from "../types";

// Color gradient stop
export interface ColorStop {
  offset: number; // 0-1
  color: string; // Hex color
}

// Gauge settings
export interface GaugeSettings {
  // Topic configuration
  topic: string;
  messageType: string;
  fieldPath: string; // Dot notation path to field, e.g., "linear.x"

  // Range
  min: number;
  max: number;

  // Color configuration
  colorMode: "preset" | "custom";
  colorMap: "red-to-green" | "rainbow" | "turbo";
  customGradient: ColorStop[];
  reverseColors: boolean;
  reverseDirection: boolean;

  // Performance
  throttleRate: number; // Hz
  priority: MessagePriority;
}

// State interface
export interface GaugeState {
  settings: GaugeSettings;
  currentValue: number | null;
  isSubscribed: boolean;
}

// Actions interface
export interface GaugeActions {
  setSettings: (settings: Partial<GaugeSettings>) => void;
  setValue: (value: number | null) => void;
  setSubscribed: (subscribed: boolean) => void;
  reset: () => void;
}

// Combined store type
export type GaugeStore = GaugeState & GaugeActions;

// Store type for context
export type GaugeStoreType = UseBoundStore<StoreApi<GaugeStore>>;

// Default settings
export const DEFAULT_GAUGE_SETTINGS: GaugeSettings = {
  topic: "",
  messageType: "",
  fieldPath: "",
  min: 0,
  max: 100,
  colorMode: "preset",
  colorMap: "red-to-green",
  customGradient: [
    { offset: 0, color: "#3b82f6" },
    { offset: 1, color: "#8b5cf6" },
  ],
  reverseColors: false,
  reverseDirection: false,
  throttleRate: 10, // 10 Hz
  priority: "medium",
};

/**
 * Factory function to create isolated Gauge store instances.
 * Each panel gets its own store instance with independent state.
 */
export function createGaugeStore(): GaugeStoreType {
  return create<GaugeStore>((set) => ({
    // Initial state
    settings: DEFAULT_GAUGE_SETTINGS,
    currentValue: null,
    isSubscribed: false,

    // Actions
    setSettings: (newSettings) =>
      set((state) => ({
        settings: { ...state.settings, ...newSettings },
      })),

    setValue: (value) => set({ currentValue: value }),

    setSubscribed: (subscribed) => set({ isSubscribed: subscribed }),

    reset: () =>
      set({
        settings: DEFAULT_GAUGE_SETTINGS,
        currentValue: null,
        isSubscribed: false,
      }),
  }));
}

// Helper: Get value from nested object using dot notation path
export function getValueByPath(obj: unknown, path: string): number | null {
  if (!path) return null;
  
  const parts = path.split(".");
  let current: unknown = obj;

  for (const part of parts) {
    if (current === null || current === undefined) return null;
    if (typeof current !== "object") return null;
    current = (current as Record<string, unknown>)[part];
  }

  if (typeof current === "number") return current;
  if (typeof current === "string") {
    const parsed = parseFloat(current);
    return isNaN(parsed) ? null : parsed;
  }

  return null;
}

// Preset color gradients
export const COLOR_PRESETS = {
  "red-to-green": [
    { offset: 0, color: "#ef4444" },
    { offset: 1, color: "#22c55e" },
  ],
  rainbow: [
    { offset: 0, color: "#ef4444" },
    { offset: 0.33, color: "#f59e0b" },
    { offset: 0.66, color: "#3b82f6" },
    { offset: 1, color: "#8b5cf6" },
  ],
  turbo: [
    { offset: 0, color: "#30123b" },
    { offset: 0.13, color: "#4777ef" },
    { offset: 0.25, color: "#1ac8ed" },
    { offset: 0.38, color: "#28ed8a" },
    { offset: 0.5, color: "#7cf81a" },
    { offset: 0.63, color: "#c4f127" },
    { offset: 0.75, color: "#f8b620" },
    { offset: 0.88, color: "#f6511d" },
    { offset: 1, color: "#a4000e" },
  ],
};

// Helper: Get color gradient for current settings
export function getColorGradient(settings: GaugeSettings): ColorStop[] {
  const gradient =
    settings.colorMode === "preset"
      ? COLOR_PRESETS[settings.colorMap]
      : settings.customGradient;

  if (settings.reverseColors) {
    return [...gradient]
      .reverse()
      .map((stop) => ({ ...stop, offset: 1 - stop.offset }));
  }

  return gradient;
}
