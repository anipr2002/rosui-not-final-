// lib/stores/playbackStore.ts
// Zustand store for MCAP playback state management

import { create } from "zustand";
import {
  PlaybackEngine,
  PlaybackState,
  TopicInfo,
} from "../mcap/PlaybackEngine";

// ==================== Store Interface ====================

interface PlaybackStoreState {
  /** Playback engine instance */
  engine: PlaybackEngine | null;

  /** Current playback state */
  state: PlaybackState | null;

  /** Loading state */
  isLoading: boolean;

  /** Loading progress (0-100) - null if indeterminate */
  loadingProgress: number | null;

  /** Loading phase description */
  loadingPhase: string;

  /** Error message if any */
  error: string | null;

  /** Loaded file name */
  fileName: string | null;

  /** Available topics in the MCAP */
  topics: TopicInfo[];
}

interface PlaybackStoreActions {
  /** Load an MCAP file */
  loadFile: (file: File) => Promise<void>;

  /** Load an MCAP from URL */
  loadUrl: (url: string, fileName?: string) => Promise<void>;

  /** Start playback */
  play: () => void;

  /** Pause playback */
  pause: () => void;

  /** Seek to specific time in seconds */
  seek: (timeSeconds: number) => void;

  /** Set playback speed multiplier */
  setPlaybackRate: (rate: number) => void;

  /** Step forward one frame */
  stepForward: () => void;

  /** Step backward one frame */
  stepBackward: () => void;

  /** Enable/disable looping */
  setLooping: (enabled: boolean) => void;

  /** Clean up and reset */
  dispose: () => void;
}

type PlaybackStore = PlaybackStoreState & PlaybackStoreActions;

// ==================== Initial State ====================

const initialState: PlaybackStoreState = {
  engine: null,
  state: null,
  isLoading: false,
  loadingProgress: null,
  loadingPhase: "",
  error: null,
  fileName: null,
  topics: [],
};

// ==================== Store Implementation ====================

export const usePlaybackStore = create<PlaybackStore>((set, get) => ({
  ...initialState,

  loadFile: async (file) => {
    // Dispose previous engine
    get().engine?.dispose();

    set({
      isLoading: true,
      error: null,
      fileName: file.name,
      topics: [],
    });

    try {
      const engine = new PlaybackEngine();

      // Subscribe to state changes
      engine.onStateChange((state) => {
        set({ state });
      });

      await engine.loadFile(file);

      set({
        engine,
        isLoading: false,
        topics: engine.getTopicInfo(),
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Failed to load file",
        isLoading: false,
        engine: null,
      });
    }
  },

  loadUrl: async (url, fileName) => {
    // Dispose previous engine
    get().engine?.dispose();

    // Use provided name, or extract from URL (remove query params)
    let displayName = fileName;
    if (!displayName) {
      try {
        const urlObj = new URL(url);
        const pathPart = urlObj.pathname.split("/").pop() || "remote.mcap";
        // If it looks like a UUID, just use "Loading..." instead
        if (/^[0-9a-f-]{36}$/i.test(pathPart)) {
          displayName = "remote file";
        } else {
          displayName = pathPart;
        }
      } catch {
        displayName = "remote file";
      }
    }

    set({
      isLoading: true,
      loadingProgress: null,
      loadingPhase: "Connecting...",
      error: null,
      fileName: displayName,
      topics: [],
    });

    try {
      const engine = new PlaybackEngine();

      engine.onStateChange((state) => {
        set({ state });
      });

      // Update phase before loading
      set({ loadingPhase: "Downloading...", loadingProgress: 0 });

      await engine.loadUrl(url, (progress, phase) => {
        set({
          loadingProgress: progress,
          loadingPhase: phase,
        });
      });

      set({ loadingPhase: "Processing..." });

      set({
        engine,
        isLoading: false,
        loadingProgress: null,
        loadingPhase: "",
        topics: engine.getTopicInfo(),
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Failed to load URL",
        isLoading: false,
        loadingProgress: null,
        loadingPhase: "",
        engine: null,
      });
    }
  },

  play: () => {
    get().engine?.play();
  },

  pause: () => {
    get().engine?.pause();
  },

  seek: (timeSeconds) => {
    get().engine?.seek(timeSeconds);
  },

  setPlaybackRate: (rate) => {
    get().engine?.setPlaybackRate(rate);
  },

  stepForward: () => {
    get().engine?.stepForward();
  },

  stepBackward: () => {
    get().engine?.stepBackward();
  },

  setLooping: (enabled) => {
    get().engine?.setLooping(enabled);
  },

  dispose: () => {
    get().engine?.dispose();
    set(initialState);
  },
}));

// ==================== Selectors ====================

export const selectIsPlaying = (state: PlaybackStore) =>
  state.state?.isPlaying ?? false;

export const selectCurrentTime = (state: PlaybackStore) =>
  state.state?.currentTime ?? 0;

export const selectDuration = (state: PlaybackStore) =>
  state.state?.duration ?? 0;

export const selectPlaybackRate = (state: PlaybackStore) =>
  state.state?.playbackRate ?? 1;

export const selectProgress = (state: PlaybackStore) => {
  const current = state.state?.currentTime ?? 0;
  const duration = state.state?.duration ?? 0;
  return duration > 0 ? (current / duration) * 100 : 0;
};
