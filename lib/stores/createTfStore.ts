// lib/stores/createTfStore.ts
// Factory function for creating isolated TF store instances

import { create, StoreApi, UseBoundStore } from "zustand";
import type { TfGraphSnapshot, TfSettings } from "../tf/types";
import { DEFAULT_TF_SETTINGS } from "../tf/types";

// State interface
export interface TfState {
  settings: TfSettings;
  snapshot: TfGraphSnapshot | null;
  isSubscribed: boolean;
}

// Actions interface
export interface TfActions {
  setSettings: (settings: Partial<TfSettings>) => void;
  setSnapshot: (snapshot: TfGraphSnapshot | null) => void;
  setSubscribed: (subscribed: boolean) => void;
  reset: () => void;
}

// Combined store type
export type TfStore = TfState & TfActions;

// Store type for context
export type TfStoreType = UseBoundStore<StoreApi<TfStore>>;

/**
 * Factory function to create isolated TF store instances.
 * Each panel gets its own store instance with independent state.
 */
export function createTfStore(): TfStoreType {
  return create<TfStore>((set) => ({
    // Initial state
    settings: DEFAULT_TF_SETTINGS,
    snapshot: null,
    isSubscribed: false,

    // Actions
    setSettings: (newSettings) =>
      set((state) => ({
        settings: { ...state.settings, ...newSettings },
      })),

    setSnapshot: (snapshot) => set({ snapshot }),

    setSubscribed: (subscribed) => set({ isSubscribed: subscribed }),

    reset: () =>
      set({
        settings: DEFAULT_TF_SETTINGS,
        snapshot: null,
        isSubscribed: false,
      }),
  }));
}







