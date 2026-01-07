import { create } from "zustand";
import { persist } from "zustand/middleware";
import type {
  LifecycleSeries,
  LifecycleSettings,
  StateSpan,
  TransitionEvent,
} from "@/components/pages/monitoring/lifecycle/types";
import {
  DEFAULT_SERIES,
  DEFAULT_SETTINGS,
} from "@/components/pages/monitoring/lifecycle/types";

interface LifecycleState {
  // Series configuration
  series: LifecycleSeries[];

  // Transition history per series (key: seriesId)
  transitions: Map<string, TransitionEvent[]>;

  // Computed state spans for Gantt chart (key: seriesId)
  stateSpans: Map<string, StateSpan[]>;

  // Settings
  settings: LifecycleSettings;

  // Subscription status
  isSubscribed: boolean;

  // Latest ROS timestamp from incoming messages (in ms)
  latestRosTime: number | null;

  // Actions
  addSeries: (series: LifecycleSeries) => void;
  updateSeries: (id: string, updates: Partial<LifecycleSeries>) => void;
  removeSeries: (id: string) => void;
  toggleSeries: (id: string) => void;

  addTransition: (seriesId: string, event: TransitionEvent) => void;
  clearTransitions: (seriesId?: string) => void;

  updateSettings: (updates: Partial<LifecycleSettings>) => void;
  updateXAxisSettings: (updates: Partial<LifecycleSettings["xAxis"]>) => void;

  setSubscribed: (subscribed: boolean) => void;
  reset: () => void;
}

// Max transitions to keep in history per series
const MAX_TRANSITIONS_PER_SERIES = 1000;

export const useLifecycleStore = create<LifecycleState>()(
  persist(
    (set, get) => ({
      series: DEFAULT_SERIES,
      transitions: new Map(),
      stateSpans: new Map(),
      settings: DEFAULT_SETTINGS,
      isSubscribed: false,
      latestRosTime: null,

      addSeries: (series) => {
        set((state) => ({
          series: [...state.series, series],
          transitions: new Map(state.transitions).set(series.id, []),
          stateSpans: new Map(state.stateSpans).set(series.id, []),
        }));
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
          const newTransitions = new Map(state.transitions);
          newTransitions.delete(id);
          const newStateSpans = new Map(state.stateSpans);
          newStateSpans.delete(id);
          return {
            series: state.series.filter((s) => s.id !== id),
            transitions: newTransitions,
            stateSpans: newStateSpans,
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

      addTransition: (seriesId, event) => {
        set((state) => {
          const currentTransitions = state.transitions.get(seriesId) || [];
          const newTransitions = [...currentTransitions, event];

          // Limit history size
          if (newTransitions.length > MAX_TRANSITIONS_PER_SERIES) {
            newTransitions.shift();
          }

          // Compute state spans from transitions
          const spans = computeStateSpans(newTransitions, seriesId);

          const transitionsMap = new Map(state.transitions);
          transitionsMap.set(seriesId, newTransitions);

          const stateSpansMap = new Map(state.stateSpans);
          stateSpansMap.set(seriesId, spans);

          // Update latest ROS time
          const newLatestRosTime = state.latestRosTime === null 
            ? event.timestamp 
            : Math.max(state.latestRosTime, event.timestamp);

          return {
            transitions: transitionsMap,
            stateSpans: stateSpansMap,
            latestRosTime: newLatestRosTime,
          };
        });
      },

      clearTransitions: (seriesId) => {
        set((state) => {
          if (seriesId) {
            const newTransitions = new Map(state.transitions);
            newTransitions.set(seriesId, []);
            const newStateSpans = new Map(state.stateSpans);
            newStateSpans.set(seriesId, []);
            return {
              transitions: newTransitions,
              stateSpans: newStateSpans,
            };
          }
          // Clear all
          return {
            transitions: new Map(),
            stateSpans: new Map(),
          };
        });
      },

      updateSettings: (updates) => {
        set((state) => ({
          settings: { ...state.settings, ...updates },
        }));
      },

      updateXAxisSettings: (updates) => {
        set((state) => ({
          settings: {
            ...state.settings,
            xAxis: { ...state.settings.xAxis, ...updates },
          },
        }));
      },

      setSubscribed: (subscribed) => {
        set({ isSubscribed: subscribed });
      },

      reset: () => {
        set({
          series: DEFAULT_SERIES,
          transitions: new Map(),
          stateSpans: new Map(),
          settings: DEFAULT_SETTINGS,
          isSubscribed: false,
          latestRosTime: null,
        });
      },
    }),
    {
      name: "lifecycle-store",
      partialize: (state) => ({
        series: state.series,
        settings: state.settings,
      }),
    }
  )
);

// Helper: Compute state spans from transition events
function computeStateSpans(
  transitions: TransitionEvent[],
  seriesId: string
): StateSpan[] {
  if (transitions.length === 0) return [];

  const spans: StateSpan[] = [];
  const sorted = [...transitions].sort((a, b) => a.timestamp - b.timestamp);

  for (let i = 0; i < sorted.length; i++) {
    const current = sorted[i];
    const next = sorted[i + 1];

    // Create span for the goal state (state we transitioned to)
    spans.push({
      seriesId,
      state: current.goalState,
      startTime: current.timestamp,
      endTime: next ? next.timestamp : null,
      transitionId: current.transitionId,
    });
  }

  return spans;
}
