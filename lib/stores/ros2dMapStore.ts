// Zustand store for ROS 2D Map visualization state

import { create } from "zustand";
import type {
  OccupancyGridMessage,
  LaserScanMessage,
  PathMessage,
  Ros2DMapSettings,
  Ros2DViewport,
} from "../map/types";
import { DEFAULT_ROS2D_SETTINGS } from "../map/types";

interface Ros2DMapStore {
  // State
  settings: Ros2DMapSettings;
  viewport: Ros2DViewport;

  // Map data
  occupancyGrid: OccupancyGridMessage | null;
  laserScan: LaserScanMessage | null;
  path: PathMessage | null;

  // Rendered image data (cached for performance)
  mapImageData: ImageData | null;

  // Subscription state
  isMapSubscribed: boolean;
  isScanSubscribed: boolean;
  isPlanSubscribed: boolean;

  // Actions
  setSettings: (settings: Partial<Ros2DMapSettings>) => void;
  setViewport: (viewport: Partial<Ros2DViewport>) => void;
  setOccupancyGrid: (grid: OccupancyGridMessage | null) => void;
  setLaserScan: (scan: LaserScanMessage | null) => void;
  setPath: (path: PathMessage | null) => void;
  setMapImageData: (imageData: ImageData | null) => void;
  setMapSubscribed: (subscribed: boolean) => void;
  setScanSubscribed: (subscribed: boolean) => void;
  setPlanSubscribed: (subscribed: boolean) => void;

  // Viewport actions
  zoomIn: () => void;
  zoomOut: () => void;
  resetViewport: () => void;
  pan: (deltaX: number, deltaY: number) => void;

  // Clear/reset
  clearAll: () => void;
  reset: () => void;
}

const INITIAL_VIEWPORT: Ros2DViewport = {
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
};

export const useRos2DMapStore = create<Ros2DMapStore>((set, get) => ({
  // Initial state
  settings: DEFAULT_ROS2D_SETTINGS,
  viewport: INITIAL_VIEWPORT,
  occupancyGrid: null,
  laserScan: null,
  path: null,
  mapImageData: null,
  isMapSubscribed: false,
  isScanSubscribed: false,
  isPlanSubscribed: false,

  // Actions
  setSettings: (newSettings) =>
    set((state) => ({
      settings: { ...state.settings, ...newSettings },
    })),

  setViewport: (newViewport) =>
    set((state) => ({
      viewport: { ...state.viewport, ...newViewport },
    })),

  setOccupancyGrid: (grid) => set({ occupancyGrid: grid }),

  setLaserScan: (scan) => set({ laserScan: scan }),

  setPath: (path) => set({ path }),

  setMapImageData: (imageData) => set({ mapImageData: imageData }),

  setMapSubscribed: (subscribed) => set({ isMapSubscribed: subscribed }),

  setScanSubscribed: (subscribed) => set({ isScanSubscribed: subscribed }),

  setPlanSubscribed: (subscribed) => set({ isPlanSubscribed: subscribed }),

  // Viewport actions
  zoomIn: () =>
    set((state) => ({
      viewport: {
        ...state.viewport,
        zoom: Math.min(state.viewport.zoom * 1.2, 10),
      },
    })),

  zoomOut: () =>
    set((state) => ({
      viewport: {
        ...state.viewport,
        zoom: Math.max(state.viewport.zoom / 1.2, 0.1),
      },
    })),

  resetViewport: () => set({ viewport: INITIAL_VIEWPORT }),

  pan: (deltaX, deltaY) =>
    set((state) => ({
      viewport: {
        ...state.viewport,
        offsetX: state.viewport.offsetX + deltaX,
        offsetY: state.viewport.offsetY + deltaY,
      },
    })),

  // Clear all data
  clearAll: () =>
    set({
      occupancyGrid: null,
      laserScan: null,
      path: null,
      mapImageData: null,
    }),

  // Full reset
  reset: () =>
    set({
      settings: DEFAULT_ROS2D_SETTINGS,
      viewport: INITIAL_VIEWPORT,
      occupancyGrid: null,
      laserScan: null,
      path: null,
      mapImageData: null,
      isMapSubscribed: false,
      isScanSubscribed: false,
      isPlanSubscribed: false,
    }),
}));
