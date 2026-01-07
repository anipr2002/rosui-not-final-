// lib/stores/createDiagnosticsStore.ts
// Factory function for creating isolated Diagnostics store instances

import { create, StoreApi, UseBoundStore } from "zustand";
import type {
  DiagnosticStatus,
  DiagnosticsSettings,
  ResourceMetrics,
  TimeSeriesPoint,
  ComponentSummary,
} from "@/components/pages/monitoring/diagnostics/types";
import {
  DiagnosticLevel,
  matchMetricType,
} from "@/components/pages/monitoring/diagnostics/types";

// State interface
export interface DiagnosticsState {
  settings: DiagnosticsSettings;
  components: Map<string, ComponentSummary>;
  rawStatuses: DiagnosticStatus[];
  resourceMetrics: ResourceMetrics;
  isSubscribed: boolean;
  lastUpdate: number | null;
}

// Actions interface
export interface DiagnosticsActions {
  updateSettings: (settings: Partial<DiagnosticsSettings>) => void;
  addDiagnosticMessage: (statuses: DiagnosticStatus[]) => void;
  setSubscribed: (subscribed: boolean) => void;
  clearData: () => void;
  getComponentsByLevel: (level: DiagnosticLevel) => ComponentSummary[];
  getLevelCounts: () => Record<DiagnosticLevel, number>;
  reset: () => void;
}

// Combined store type
export type DiagnosticsStore = DiagnosticsState & DiagnosticsActions;

// Store type for context
export type DiagnosticsStoreType = UseBoundStore<StoreApi<DiagnosticsStore>>;

const DEFAULT_SETTINGS: DiagnosticsSettings = {
  topic: "/diagnostics",
  timeWindow: 60, // 60 seconds (1 minute) default
  refreshRate: 2, // 2 Hz
  showStale: true,
};

const INITIAL_METRICS: ResourceMetrics = {
  cpu: [],
  memory: [],
  storage: [],
  temperature: [],
  network_rx: [],
  network_tx: [],
};

// Max data points to keep based on time window
const MAX_DATA_POINTS = 300; // 5 min at 1Hz

/**
 * Factory function to create isolated Diagnostics store instances.
 * Each panel gets its own store instance with independent state.
 */
export function createDiagnosticsStore(): DiagnosticsStoreType {
  return create<DiagnosticsStore>((set, get) => ({
    // Initial state
    settings: DEFAULT_SETTINGS,
    components: new Map(),
    rawStatuses: [],
    resourceMetrics: INITIAL_METRICS,
    isSubscribed: false,
    lastUpdate: null,

    // Actions
    updateSettings: (newSettings) =>
      set((state) => ({
        settings: { ...state.settings, ...newSettings },
      })),

    addDiagnosticMessage: (statuses) => {
      const now = Date.now();
      const { settings, resourceMetrics } = get();
      const cutoffTime = now - settings.timeWindow * 1000;

      // Update components map
      const newComponents = new Map(get().components);
      const newMetrics = { ...resourceMetrics };

      for (const status of statuses) {
        // Update component summary
        const key = `${status.hardware_id}:${status.name}`;
        newComponents.set(key, {
          name: status.name,
          hardware_id: status.hardware_id,
          level: status.level,
          message: status.message,
          lastUpdated: now,
        });

        // Parse key-value pairs for metrics
        for (const kv of status.values) {
          const metricType = matchMetricType(kv.key);
          if (metricType) {
            const value = parseFloat(kv.value);
            if (!isNaN(value)) {
              const point: TimeSeriesPoint = { timestamp: now, value };

              // Add point and trim old data
              newMetrics[metricType] = [
                ...newMetrics[metricType].filter((p) => p.timestamp > cutoffTime),
                point,
              ].slice(-MAX_DATA_POINTS);
            }
          }
        }
      }

      // Mark stale components (not updated in 5 seconds)
      const staleThreshold = now - 5000;
      for (const [key, component] of newComponents) {
        if (
          component.lastUpdated < staleThreshold &&
          component.level !== DiagnosticLevel.STALE
        ) {
          newComponents.set(key, {
            ...component,
            level: DiagnosticLevel.STALE,
          });
        }
      }

      set({
        components: newComponents,
        rawStatuses: statuses,
        resourceMetrics: newMetrics,
        lastUpdate: now,
      });
    },

    setSubscribed: (subscribed) => set({ isSubscribed: subscribed }),

    clearData: () =>
      set({
        components: new Map(),
        rawStatuses: [],
        resourceMetrics: INITIAL_METRICS,
        lastUpdate: null,
      }),

    getComponentsByLevel: (level) => {
      const components = get().components;
      return Array.from(components.values()).filter((c) => c.level === level);
    },

    getLevelCounts: () => {
      const components = get().components;
      const counts: Record<DiagnosticLevel, number> = {
        [DiagnosticLevel.OK]: 0,
        [DiagnosticLevel.WARN]: 0,
        [DiagnosticLevel.ERROR]: 0,
        [DiagnosticLevel.STALE]: 0,
      };

      for (const component of components.values()) {
        counts[component.level]++;
      }

      return counts;
    },

    reset: () =>
      set({
        settings: DEFAULT_SETTINGS,
        components: new Map(),
        rawStatuses: [],
        resourceMetrics: INITIAL_METRICS,
        isSubscribed: false,
        lastUpdate: null,
      }),
  }));
}







