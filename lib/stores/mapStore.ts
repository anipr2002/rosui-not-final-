// Zustand store for Map visualization state

import { create } from "zustand";
import type { GpsPoint, MapSettings, RoutePoint } from "../map/types";
import { DEFAULT_MAP_SETTINGS } from "../map/types";

interface MapStore {
  // State
  settings: MapSettings;
  gpsTrail: GpsPoint[];
  currentPosition: GpsPoint | null;
  isSubscribed: boolean;
  plannedRoute: RoutePoint[]; // Planned route from topic
  isRouteSubscribed: boolean;

  // Actions
  setSettings: (settings: Partial<MapSettings>) => void;
  addGpsPoint: (point: GpsPoint) => void;
  setCurrentPosition: (point: GpsPoint | null) => void;
  clearTrail: () => void;
  setSubscribed: (subscribed: boolean) => void;
  setPlannedRoute: (route: RoutePoint[]) => void;
  setRouteSubscribed: (subscribed: boolean) => void;
  clearPlannedRoute: () => void;
  reset: () => void;
}

export const useMapStore = create<MapStore>((set, get) => ({
  // Initial state
  settings: DEFAULT_MAP_SETTINGS,
  gpsTrail: [],
  currentPosition: null,
  isSubscribed: false,
  plannedRoute: [],
  isRouteSubscribed: false,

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

  setPlannedRoute: (route) => set({ plannedRoute: route }),

  setRouteSubscribed: (subscribed) => set({ isRouteSubscribed: subscribed }),

  clearPlannedRoute: () => set({ plannedRoute: [] }),

  reset: () =>
    set({
      settings: DEFAULT_MAP_SETTINGS,
      gpsTrail: [],
      currentPosition: null,
      isSubscribed: false,
      plannedRoute: [],
      isRouteSubscribed: false,
    }),
}));
