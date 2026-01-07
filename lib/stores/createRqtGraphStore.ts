// lib/stores/createRqtGraphStore.ts
// Factory function for creating isolated RQT Graph store instances

import { create, StoreApi, UseBoundStore } from "zustand";
import type { RqtGraphSnapshot, RqtSettings } from "../rqt-graph/types";
import { DEFAULT_RQT_SETTINGS } from "../rqt-graph/types";

// State interface
export interface RqtGraphState {
  settings: RqtSettings;
  snapshot: RqtGraphSnapshot | null;
  isLoading: boolean;
  error: string | null;
  selectedNode: string | null;
  selectedTopic: string | null;
  viewMode: "list" | "graph";
}

// Actions interface
export interface RqtGraphActions {
  setSettings: (settings: Partial<RqtSettings>) => void;
  setSnapshot: (snapshot: RqtGraphSnapshot | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setSelectedNode: (node: string | null) => void;
  setSelectedTopic: (topic: string | null) => void;
  setViewMode: (mode: "list" | "graph") => void;
  reset: () => void;
}

// Combined store type
export type RqtGraphStore = RqtGraphState & RqtGraphActions;

// Store type for context
export type RqtGraphStoreType = UseBoundStore<StoreApi<RqtGraphStore>>;

/**
 * Factory function to create isolated RQT Graph store instances.
 * Each panel gets its own store instance with independent state.
 */
export function createRqtGraphStore(): RqtGraphStoreType {
  return create<RqtGraphStore>((set) => ({
    // Initial state
    settings: DEFAULT_RQT_SETTINGS,
    snapshot: null,
    isLoading: false,
    error: null,
    selectedNode: null,
    selectedTopic: null,
    viewMode: "list",

    // Actions
    setSettings: (newSettings) =>
      set((state) => ({
        settings: { ...state.settings, ...newSettings },
      })),

    setSnapshot: (snapshot) => set({ snapshot, error: null }),

    setLoading: (isLoading) => set({ isLoading }),

    setError: (error) => set({ error, isLoading: false }),

    setSelectedNode: (selectedNode) => set({ selectedNode, selectedTopic: null }),

    setSelectedTopic: (selectedTopic) =>
      set({ selectedTopic, selectedNode: null }),

    setViewMode: (viewMode) => set({ viewMode }),

    reset: () =>
      set({
        settings: DEFAULT_RQT_SETTINGS,
        snapshot: null,
        isLoading: false,
        error: null,
        selectedNode: null,
        selectedTopic: null,
        viewMode: "list",
      }),
  }));
}







