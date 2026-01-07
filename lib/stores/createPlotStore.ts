// lib/stores/createPlotStore.ts
// Factory function for creating isolated Plot store instances

import { create, StoreApi, UseBoundStore } from "zustand";
import type { MessagePriority } from "../types";

// Data point for plotting
export interface PlotDataPoint {
  timestamp: number; // Unix timestamp in ms
  value: number;
}

// Single plot series configuration
export interface PlotSeries {
  id: string;
  topic: string;
  messageType: string;
  fieldPath: string; // Dot notation path to field, e.g., "linear.x"
  label: string;
  color: string;
  enabled: boolean;
  lineWidth: number;
}

// Plot settings
export interface PlotSettings {
  // Time window
  timeWindow: number; // Seconds to display
  maxDataPoints: number; // Max points per series

  // Display options
  showGrid: boolean;
  showLegend: boolean;
  showCursor: boolean;
  animationEnabled: boolean;

  // Y-axis
  yAxisAuto: boolean;
  yAxisMin: number;
  yAxisMax: number;

  // Performance
  throttleRate: number; // Hz
  priority: MessagePriority;
}

// State interface
export interface PlotState {
  settings: PlotSettings;
  series: PlotSeries[];
  data: Map<string, PlotDataPoint[]>; // seriesId -> data points
  isSubscribed: boolean;
  isPaused: boolean;
}

// Actions interface
export interface PlotActions {
  setSettings: (settings: Partial<PlotSettings>) => void;

  // Series management
  addSeries: (series: PlotSeries) => void;
  updateSeries: (id: string, updates: Partial<PlotSeries>) => void;
  removeSeries: (id: string) => void;
  toggleSeries: (id: string) => void;

  // Data management
  addDataPoint: (seriesId: string, point: PlotDataPoint) => void;
  addDataPoints: (seriesId: string, points: PlotDataPoint[]) => void;
  clearData: (seriesId?: string) => void;

  // State
  setSubscribed: (subscribed: boolean) => void;
  setPaused: (paused: boolean) => void;
  reset: () => void;
}

// Combined store type
export type PlotStore = PlotState & PlotActions;

// Store type for context
export type PlotStoreType = UseBoundStore<StoreApi<PlotStore>>;

// Default settings
export const DEFAULT_PLOT_SETTINGS: PlotSettings = {
  timeWindow: 30, // 30 seconds
  maxDataPoints: 1000,

  showGrid: true,
  showLegend: true,
  showCursor: true,
  animationEnabled: false,

  yAxisAuto: true,
  yAxisMin: 0,
  yAxisMax: 100,

  throttleRate: 30, // 30 Hz
  priority: "medium",
};

// Default series colors
export const PLOT_COLORS = [
  "#3b82f6", // Blue
  "#ef4444", // Red
  "#22c55e", // Green
  "#f59e0b", // Amber
  "#8b5cf6", // Violet
  "#ec4899", // Pink
  "#06b6d4", // Cyan
  "#f97316", // Orange
];

/**
 * Factory function to create isolated Plot store instances.
 * Each panel gets its own store instance with independent state.
 */
export function createPlotStore(): PlotStoreType {
  return create<PlotStore>((set, get) => ({
    // Initial state
    settings: DEFAULT_PLOT_SETTINGS,
    series: [],
    data: new Map(),
    isSubscribed: false,
    isPaused: false,

    // Actions
    setSettings: (newSettings) =>
      set((state) => ({
        settings: { ...state.settings, ...newSettings },
      })),

    addSeries: (series) => {
      set((state) => {
        const newData = new Map(state.data);
        newData.set(series.id, []);
        return {
          series: [...state.series, series],
          data: newData,
        };
      });
    },

    updateSeries: (id, updates) => {
      set((state) => ({
        series: state.series.map((s) =>
          s.id === id ? { ...s, ...updates } : s
        ),
      }));
    },

    removeSeries: (id) => {
      set((state) => {
        const newData = new Map(state.data);
        newData.delete(id);
        return {
          series: state.series.filter((s) => s.id !== id),
          data: newData,
        };
      });
    },

    toggleSeries: (id) => {
      set((state) => ({
        series: state.series.map((s) =>
          s.id === id ? { ...s, enabled: !s.enabled } : s
        ),
      }));
    },

    addDataPoint: (seriesId, point) => {
      if (get().isPaused) return;

      set((state) => {
        const existingData = state.data.get(seriesId) || [];
        const newData = [...existingData, point];

        // Trim to max data points
        const trimmed =
          newData.length > state.settings.maxDataPoints
            ? newData.slice(-state.settings.maxDataPoints)
            : newData;

        // Also trim by time window
        const cutoff = Date.now() - state.settings.timeWindow * 1000;
        const filtered = trimmed.filter((p) => p.timestamp >= cutoff);

        const dataMap = new Map(state.data);
        dataMap.set(seriesId, filtered);

        return { data: dataMap };
      });
    },

    addDataPoints: (seriesId, points) => {
      if (get().isPaused) return;

      set((state) => {
        const existingData = state.data.get(seriesId) || [];
        const newData = [...existingData, ...points];

        // Trim to max data points
        const trimmed =
          newData.length > state.settings.maxDataPoints
            ? newData.slice(-state.settings.maxDataPoints)
            : newData;

        // Also trim by time window
        const cutoff = Date.now() - state.settings.timeWindow * 1000;
        const filtered = trimmed.filter((p) => p.timestamp >= cutoff);

        const dataMap = new Map(state.data);
        dataMap.set(seriesId, filtered);

        return { data: dataMap };
      });
    },

    clearData: (seriesId) => {
      set((state) => {
        if (seriesId) {
          const newData = new Map(state.data);
          newData.set(seriesId, []);
          return { data: newData };
        }
        // Clear all
        const newData = new Map<string, PlotDataPoint[]>();
        state.series.forEach((s) => newData.set(s.id, []));
        return { data: newData };
      });
    },

    setSubscribed: (subscribed) => set({ isSubscribed: subscribed }),

    setPaused: (paused) => set({ isPaused: paused }),

    reset: () =>
      set({
        settings: DEFAULT_PLOT_SETTINGS,
        series: [],
        data: new Map(),
        isSubscribed: false,
        isPaused: false,
      }),
  }));
}

// Helper: Get value from nested object using dot notation path
export function getValueByPath(obj: unknown, path: string): number | null {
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

// Helper: Generate a unique series ID
export function generateSeriesId(): string {
  return `series-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

// Helper: Get next available color
export function getNextColor(existingSeries: PlotSeries[]): string {
  const usedColors = new Set(existingSeries.map((s) => s.color));
  for (const color of PLOT_COLORS) {
    if (!usedColors.has(color)) return color;
  }
  return PLOT_COLORS[existingSeries.length % PLOT_COLORS.length];
}







