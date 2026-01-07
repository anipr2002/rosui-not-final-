// Zustand store for recording state management

import { create } from "zustand";
import {
  recordingEngine,
  type RecordingStatus,
  type RecordingStats,
  type TopicToRecord,
} from "@/lib/mcap/RecordingEngine";

interface RecordingStore {
  // State
  status: RecordingStatus;
  stats: RecordingStats;
  selectedTopics: TopicToRecord[];
  recordedBlob: Blob | null;
  filename: string;
  error: string | null;
  _initialized: boolean;

  // Actions
  setSelectedTopics: (topics: TopicToRecord[]) => void;
  addTopic: (topic: TopicToRecord) => void;
  removeTopic: (topicName: string) => void;
  clearTopics: () => void;
  setFilename: (filename: string) => void;
  
  startRecording: () => Promise<void>;
  pauseRecording: () => void;
  resumeRecording: () => void;
  stopRecording: () => Promise<void>;
  reset: () => void;
  
  // Internal actions
  _initListeners: () => void;
}

const initialStats: RecordingStats = {
  messageCount: 0,
  duration: 0,
  estimatedSize: 0,
  topicMessageCounts: new Map(),
  topicFields: new Map(),
};

export const useRecordingStore = create<RecordingStore>((set, get) => ({
  // Initial state
  status: "idle",
  stats: initialStats,
  selectedTopics: [],
  recordedBlob: null,
  filename: "",
  error: null,
  _initialized: false,

  // Topic management
  setSelectedTopics: (topics) => set({ selectedTopics: topics }),
  
  addTopic: (topic) =>
    set((state) => {
      // Avoid duplicates
      if (state.selectedTopics.some((t) => t.topic === topic.topic)) {
        return state;
      }
      return { selectedTopics: [...state.selectedTopics, topic] };
    }),
  
  removeTopic: (topicName) =>
    set((state) => ({
      selectedTopics: state.selectedTopics.filter((t) => t.topic !== topicName),
    })),
  
  clearTopics: () => set({ selectedTopics: [] }),
  
  setFilename: (filename) => set({ filename }),

  // Recording actions
  startRecording: async () => {
    // Ensure listeners are initialized
    get()._initListeners();
    
    const { selectedTopics } = get();
    
    if (selectedTopics.length === 0) {
      set({ error: "No topics selected for recording" });
      return;
    }

    try {
      set({ error: null, recordedBlob: null });
      await recordingEngine.startRecording(selectedTopics);
      set({ filename: recordingEngine.filename });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Failed to start recording" });
    }
  },

  pauseRecording: () => {
    recordingEngine.pauseRecording();
  },

  resumeRecording: () => {
    recordingEngine.resumeRecording();
  },

  stopRecording: async () => {
    try {
      const blob = await recordingEngine.stopRecording();
      set({ recordedBlob: blob });
    } catch (error) {
      set({ error: error instanceof Error ? error.message : "Failed to stop recording" });
    }
  },

  reset: () => {
    recordingEngine.reset();
    set({
      status: "idle",
      stats: initialStats,
      recordedBlob: null,
      filename: "",
      error: null,
    });
  },

  // Initialize engine listeners (called lazily)
  _initListeners: () => {
    if (get()._initialized) return;
    
    recordingEngine.onStatusChange((status) => {
      set({ status });
    });

    recordingEngine.onStatsChange((stats) => {
      set({ stats });
    });
    
    set({ _initialized: true });
  },
}));
