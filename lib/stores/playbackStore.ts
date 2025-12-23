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
  loadUrl: (url: string) => Promise<void>;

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

  loadUrl: async (url) => {
    // Dispose previous engine
    get().engine?.dispose();

    const fileName = url.split("/").pop() ?? "remote.mcap";

    set({
      isLoading: true,
      error: null,
      fileName,
      topics: [],
    });

    try {
      const engine = new PlaybackEngine();

      engine.onStateChange((state) => {
        set({ state });
      });

      await engine.loadUrl(url);

      set({
        engine,
        isLoading: false,
        topics: engine.getTopicInfo(),
      });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Failed to load URL",
        isLoading: false,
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
