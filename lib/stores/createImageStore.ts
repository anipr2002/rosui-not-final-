// lib/stores/createImageStore.ts
// Factory function for creating isolated Image store instances

import { create, StoreApi, UseBoundStore } from "zustand";
import type { MessagePriority } from "../types";

// Supported image encodings for ROS2
export const SUPPORTED_RAW_ENCODINGS = [
  "rgb8",
  "rgba8",
  "bgr8",
  "bgra8",
  "mono8",
  "mono16",
  "8UC1",
  "8UC3",
  "16UC1",
  "32FC1",
  "bayer_bggr8",
  "bayer_gbrg8",
  "bayer_grbg8",
  "bayer_rggb8",
] as const;

export const SUPPORTED_COMPRESSED_FORMATS = [
  "jpeg",
  "jpg",
  "png",
  "webp",
] as const;

export type RawEncoding = (typeof SUPPORTED_RAW_ENCODINGS)[number];
export type CompressedFormat = (typeof SUPPORTED_COMPRESSED_FORMATS)[number];

export type ColorMapType = "turbo" | "rainbow";
export type ColorModeType = "normal" | "colorMap" | "gradient";
export type RotationType = 0 | 90 | 180 | 270;

export interface ImageSettings {
  // Topic configuration
  imageTopic: string;
  messageType: "sensor_msgs/msg/Image" | "sensor_msgs/msg/CompressedImage" | "";

  // Display settings
  flipHorizontal: boolean;
  flipVertical: boolean;
  rotation: RotationType;

  // Color mapping (for mono16/16UC1)
  colorMode: ColorModeType;
  colorMap: ColorMapType;
  minValue: number;
  maxValue: number;
  gradientColors: [string, string]; // For gradient mode

  // Performance
  throttleRate: number; // Hz
  priority: MessagePriority;

  // UI settings
  showInspector: boolean;
  showControls: boolean;
  fitToView: boolean;
}

export interface ImageMetadata {
  width: number;
  height: number;
  encoding: string;
  frameId: string;
  timestamp: number;
  frameRate: number; // Calculated from message frequency
  dataSize: number; // Bytes
}

export interface CameraInfo {
  width: number;
  height: number;
  distortionModel: string;
  D: number[]; // Distortion coefficients
  K: number[]; // Intrinsic camera matrix 3x3
  R: number[]; // Rectification matrix 3x3
  P: number[]; // Projection matrix 3x4
  frameId: string;
}

export const DEFAULT_IMAGE_SETTINGS: ImageSettings = {
  imageTopic: "",
  messageType: "",

  flipHorizontal: false,
  flipVertical: false,
  rotation: 0,

  colorMode: "normal",
  colorMap: "turbo",
  minValue: 0,
  maxValue: 65535,
  gradientColors: ["#000000", "#ffffff"],

  throttleRate: 30,
  priority: "high",

  showInspector: true,
  showControls: true,
  fitToView: true,
};

// State interface
export interface ImageState {
  settings: ImageSettings;
  metadata: ImageMetadata | null;
  cameraInfo: CameraInfo | null;
  imageDataUrl: string | null; // Data URL for display
  isSubscribed: boolean;
  availableTopics: Array<{ topic: string; type: string }>;

  // Zoom/Pan state
  zoom: number;
  panX: number;
  panY: number;

  // Frame rate calculation
  lastFrameTime: number;
  frameCount: number;
}

// Actions interface
export interface ImageActions {
  setSettings: (settings: Partial<ImageSettings>) => void;
  setMetadata: (metadata: ImageMetadata | null) => void;
  setCameraInfo: (cameraInfo: CameraInfo | null) => void;
  setImageDataUrl: (url: string | null) => void;
  setSubscribed: (subscribed: boolean) => void;
  setAvailableTopics: (topics: Array<{ topic: string; type: string }>) => void;

  // Zoom/Pan actions
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  resetView: () => void;

  // Frame rate tracking
  recordFrame: () => void;

  reset: () => void;
}

// Combined store type
export type ImageStore = ImageState & ImageActions;

// Store type for context
export type ImageStoreType = UseBoundStore<StoreApi<ImageStore>>;

/**
 * Factory function to create isolated Image store instances.
 * Each panel gets its own store instance with independent state.
 */
export function createImageStore(): ImageStoreType {
  // Internal counters to avoid per-frame Zustand updates (hot path)
  let fpsWindowStart = 0;
  let fpsFrameCount = 0;

  return create<ImageStore>((set, get) => ({
    // Initial state
    settings: DEFAULT_IMAGE_SETTINGS,
    metadata: null,
    cameraInfo: null,
    imageDataUrl: null,
    isSubscribed: false,
    availableTopics: [],

    zoom: 1,
    panX: 0,
    panY: 0,

    lastFrameTime: 0,
    frameCount: 0,

    // Actions
    setSettings: (newSettings) =>
      set((state) => ({
        settings: { ...state.settings, ...newSettings },
      })),

    setMetadata: (metadata) => set({ metadata }),

    setCameraInfo: (cameraInfo) => set({ cameraInfo }),

    setImageDataUrl: (url) => set({ imageDataUrl: url }),

    setSubscribed: (subscribed) => set({ isSubscribed: subscribed }),

    setAvailableTopics: (topics) => set({ availableTopics: topics }),

    setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(10, zoom)) }),

    setPan: (x, y) => set({ panX: x, panY: y }),

    resetView: () => set({ zoom: 1, panX: 0, panY: 0 }),

    recordFrame: () => {
      const now = Date.now();
      if (fpsWindowStart === 0) {
        fpsWindowStart = now;
        fpsFrameCount = 0;
      }

      fpsFrameCount += 1;
      const elapsed = now - fpsWindowStart;

      // Only update store ~1Hz to avoid per-frame re-renders
      if (elapsed >= 1000) {
        const frameRate = fpsFrameCount / (elapsed / 1000);
        fpsWindowStart = now;
        fpsFrameCount = 0;

        set((s) => ({
          metadata: s.metadata ? { ...s.metadata, frameRate } : null,
          lastFrameTime: now,
          frameCount: 0,
        }));
      }
    },

    reset: () => {
      fpsWindowStart = 0;
      fpsFrameCount = 0;
      set({
        settings: DEFAULT_IMAGE_SETTINGS,
        metadata: null,
        cameraInfo: null,
        imageDataUrl: null,
        isSubscribed: false,
        zoom: 1,
        panX: 0,
        panY: 0,
        lastFrameTime: 0,
        frameCount: 0,
      });
    },
  }));
}







