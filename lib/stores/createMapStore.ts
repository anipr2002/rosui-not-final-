// lib/stores/createMapStore.ts
// Factory function for creating isolated Map store instances

import { create, StoreApi, UseBoundStore } from "zustand";
import type { GpsPoint, MapSettings } from "../map/types";
import { DEFAULT_MAP_SETTINGS } from "../map/types";

// State interface
export interface MapState {
  settings: MapSettings;
  gpsTrail: GpsPoint[];
  currentPosition: GpsPoint | null;
  isSubscribed: boolean;
}

// Actions interface
export interface MapActions {
  setSettings: (settings: Partial<MapSettings>) => void;
  addGpsPoint: (point: GpsPoint) => void;
  setCurrentPosition: (point: GpsPoint | null) => void;
  clearTrail: () => void;
  setSubscribed: (subscribed: boolean) => void;
  reset: () => void;
}

// Combined store type
export type MapStore = MapState & MapActions;

// Store type for context
export type MapStoreType = UseBoundStore<StoreApi<MapStore>>;

/**
 * Factory function to create isolated Map store instances.
 * Each panel gets its own store instance with independent state.
 */
export function createMapStore(): MapStoreType {
  return create<MapStore>((set, get) => ({
    // Initial state
    settings: DEFAULT_MAP_SETTINGS,
    gpsTrail: [],
    currentPosition: null,
    isSubscribed: false,

    // Actions
    setSettings: (newSettings) =>
      set((state) => ({
        settings: { ...state.settings, ...newSettings },
      })),

    addGpsPoint: (point) =>
      set((state) => {
        const maxLength = state.settings.maxTrailLength;
        const newTrail = [...state.gpsTrail, point];

        // Trim trail if it exceeds max length
        if (newTrail.length > maxLength) {
          newTrail.splice(0, newTrail.length - maxLength);
        }

        return {
          gpsTrail: newTrail,
          currentPosition: point,
        };
      }),

    setCurrentPosition: (point) => set({ currentPosition: point }),

    clearTrail: () => set({ gpsTrail: [], currentPosition: null }),

    setSubscribed: (subscribed) => set({ isSubscribed: subscribed }),

    reset: () =>
      set({
        settings: DEFAULT_MAP_SETTINGS,
        gpsTrail: [],
        currentPosition: null,
        isSubscribed: false,
      }),
  }));
}
