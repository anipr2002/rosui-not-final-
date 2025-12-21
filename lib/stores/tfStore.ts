// Zustand store for TF tree state

import { create } from "zustand";
import type { TfGraphSnapshot, TfSettings } from "../tf/types";
import { DEFAULT_TF_SETTINGS } from "../tf/types";

interface TfStore {
  // State
  settings: TfSettings;
  snapshot: TfGraphSnapshot | null;
  isSubscribed: boolean;

  // Actions
  setSettings: (settings: Partial<TfSettings>) => void;
  setSnapshot: (snapshot: TfGraphSnapshot | null) => void;
  setSubscribed: (subscribed: boolean) => void;
  reset: () => void;
}

export const useTfStore = create<TfStore>((set) => ({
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
