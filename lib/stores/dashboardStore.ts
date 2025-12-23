// lib/stores/dashboardStore.ts
// Zustand store for dashboard state management

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuidv4 } from "uuid";
import type { MosaicNode } from "react-mosaic-component";
import { panelRegistry } from "../panels/registry";
import type { PanelInstance } from "../panels/types";

// ==================== Layout State for each mode ====================

interface ModeLayout {
  panels: Map<string, PanelInstance>;
  layout: MosaicNode<string> | null;
}

// ==================== Store Interface ====================

interface DashboardState {
  /** Current dashboard mode */
  mode: "live" | "playback";

  /** Active connection name for live mode */
  connectionName: string;

  /** Panel instances by ID (current mode) */
  panels: Map<string, PanelInstance>;

  /** Mosaic layout tree (current mode) */
  layout: MosaicNode<string> | null;

  /** Saved layout for live mode */
  liveLayout: ModeLayout;

  /** Saved layout for playback mode */
  playbackLayout: ModeLayout;
}

interface DashboardActions {
  /** Set dashboard mode (switches to that mode's saved layout) */
  setMode: (mode: "live" | "playback") => void;

  /** Set active connection name */
  setConnectionName: (name: string) => void;

  /** Add a new panel, returns panel ID */
  addPanel: (type: string) => string;

  /** Remove a panel by ID */
  removePanel: (id: string) => void;

  /** Get panel settings by ID */
  getPanelSettings: (id: string) => Record<string, unknown> | undefined;

  /** Update panel settings */
  updatePanelSettings: (id: string, settings: Record<string, unknown>) => void;

  /** Get panel instance by ID */
  getPanel: (id: string) => PanelInstance | undefined;

  /** Set mosaic layout (also saves to current mode's layout) */
  setLayout: (layout: MosaicNode<string> | null) => void;

  /** Reset dashboard to initial state */
  reset: () => void;

  /** Reset only the current mode's layout */
  resetCurrentLayout: () => void;
}

type DashboardStore = DashboardState & DashboardActions;

// ==================== Initial State ====================

const emptyModeLayout: ModeLayout = {
  panels: new Map(),
  layout: null,
};

const initialState: DashboardState = {
  mode: "live",
  connectionName: "primary",
  panels: new Map(),
  layout: null,
  liveLayout: { ...emptyModeLayout, panels: new Map() },
  playbackLayout: { ...emptyModeLayout, panels: new Map() },
};

// ==================== Store Implementation ====================

export const useDashboardStore = create<DashboardStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      setMode: (mode) => {
        const state = get();
        const currentMode = state.mode;

        // If switching to the same mode, do nothing
        if (currentMode === mode) return;

        // Save current layout to the current mode
        const currentModeLayout: ModeLayout = {
          panels: new Map(state.panels),
          layout: state.layout,
        };

        // Get the layout for the new mode
        const newModeLayout =
          mode === "live" ? state.liveLayout : state.playbackLayout;

        // Update state: save current mode layout and restore new mode layout
        set({
          mode,
          panels: new Map(newModeLayout.panels),
          layout: newModeLayout.layout,
          ...(currentMode === "live"
            ? { liveLayout: currentModeLayout }
            : { playbackLayout: currentModeLayout }),
        });
      },

      setConnectionName: (name) => set({ connectionName: name }),

      addPanel: (type) => {
        const definition = panelRegistry.get(type);
        if (!definition) {
          throw new Error(`Unknown panel type: ${type}`);
        }

        const id = uuidv4();
        const instance: PanelInstance = {
          id,
          type,
          settings:
            typeof definition.defaultSettings === "object" &&
            definition.defaultSettings !== null
              ? { ...(definition.defaultSettings as Record<string, unknown>) }
              : {},
        };

        set((state) => {
          const panels = new Map(state.panels);
          panels.set(id, instance);

          // Also update the mode-specific layout
          const modeLayout =
            state.mode === "live" ? state.liveLayout : state.playbackLayout;
          const updatedModeLayout: ModeLayout = {
            ...modeLayout,
            panels: new Map(panels),
          };

          return {
            panels,
            ...(state.mode === "live"
              ? { liveLayout: updatedModeLayout }
              : { playbackLayout: updatedModeLayout }),
          };
        });

        return id;
      },

      removePanel: (id) => {
        set((state) => {
          const panels = new Map(state.panels);
          panels.delete(id);

          // Also update the mode-specific layout
          const modeLayout =
            state.mode === "live" ? state.liveLayout : state.playbackLayout;
          const updatedModeLayout: ModeLayout = {
            ...modeLayout,
            panels: new Map(panels),
          };

          return {
            panels,
            ...(state.mode === "live"
              ? { liveLayout: updatedModeLayout }
              : { playbackLayout: updatedModeLayout }),
          };
        });
      },

      getPanelSettings: (id) => {
        return get().panels.get(id)?.settings;
      },

      updatePanelSettings: (id, newSettings) => {
        set((state) => {
          const panels = new Map(state.panels);
          const existing = panels.get(id);
          if (existing) {
            panels.set(id, {
              ...existing,
              settings: { ...existing.settings, ...newSettings },
            });
          }

          // Also update the mode-specific layout
          const modeLayout =
            state.mode === "live" ? state.liveLayout : state.playbackLayout;
          const updatedModeLayout: ModeLayout = {
            ...modeLayout,
            panels: new Map(panels),
          };

          return {
            panels,
            ...(state.mode === "live"
              ? { liveLayout: updatedModeLayout }
              : { playbackLayout: updatedModeLayout }),
          };
        });
      },

      getPanel: (id) => {
        return get().panels.get(id);
      },

      setLayout: (layout) => {
        set((state) => {
          // Also update the mode-specific layout
          const modeLayout =
            state.mode === "live" ? state.liveLayout : state.playbackLayout;
          const updatedModeLayout: ModeLayout = {
            ...modeLayout,
            layout,
          };

          return {
            layout,
            ...(state.mode === "live"
              ? { liveLayout: updatedModeLayout }
              : { playbackLayout: updatedModeLayout }),
          };
        });
      },

      reset: () =>
        set({
          ...initialState,
          liveLayout: { panels: new Map(), layout: null },
          playbackLayout: { panels: new Map(), layout: null },
        }),

      resetCurrentLayout: () => {
        set((state) => {
          const emptyLayout: ModeLayout = { panels: new Map(), layout: null };
          return {
            panels: new Map(),
            layout: null,
            ...(state.mode === "live"
              ? { liveLayout: emptyLayout }
              : { playbackLayout: emptyLayout }),
          };
        });
      },
    }),
    {
      name: "rosui-dashboard",
      // Custom serialization for Map
      partialize: (state) => ({
        mode: state.mode,
        connectionName: state.connectionName,
        panels: Array.from(state.panels.entries()),
        layout: state.layout,
        liveLayout: {
          panels: Array.from(state.liveLayout.panels.entries()),
          layout: state.liveLayout.layout,
        },
        playbackLayout: {
          panels: Array.from(state.playbackLayout.panels.entries()),
          layout: state.playbackLayout.layout,
        },
      }),
      // Custom deserialization for Map
      merge: (persisted, current) => {
        const persistedState = persisted as {
          mode?: "live" | "playback";
          connectionName?: string;
          panels?: [string, PanelInstance][];
          layout?: MosaicNode<string> | null;
          liveLayout?: {
            panels?: [string, PanelInstance][];
            layout?: MosaicNode<string> | null;
          };
          playbackLayout?: {
            panels?: [string, PanelInstance][];
            layout?: MosaicNode<string> | null;
          };
        };

        const liveLayout: ModeLayout = {
          panels: persistedState?.liveLayout?.panels
            ? new Map(persistedState.liveLayout.panels)
            : new Map(),
          layout: persistedState?.liveLayout?.layout ?? null,
        };

        const playbackLayout: ModeLayout = {
          panels: persistedState?.playbackLayout?.panels
            ? new Map(persistedState.playbackLayout.panels)
            : new Map(),
          layout: persistedState?.playbackLayout?.layout ?? null,
        };

        return {
          ...current,
          mode: persistedState?.mode ?? current.mode,
          connectionName:
            persistedState?.connectionName ?? current.connectionName,
          panels: persistedState?.panels
            ? new Map(persistedState.panels)
            : current.panels,
          layout: persistedState?.layout ?? current.layout,
          liveLayout,
          playbackLayout,
        };
      },
    }
  )
);

// ==================== Selectors ====================

export const selectPanelsByType = (state: DashboardStore, type: string) =>
  Array.from(state.panels.values()).filter((p) => p.type === type);

export const selectPanelIds = (state: DashboardStore) =>
  Array.from(state.panels.keys());
