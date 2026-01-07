// lib/stores/createLogsStore.ts
// Factory function for creating isolated Logs store instances

import { create, StoreApi, UseBoundStore } from "zustand";
import {
  type LogEntry,
  type LogsSettings,
  type LogsFilters,
  type LogLevel,
  DEFAULT_LOGS_SETTINGS,
  DEFAULT_LOGS_FILTERS,
} from "../logs/types";

// State interface
export interface LogsState {
  logs: LogEntry[];
  settings: LogsSettings;
  filters: LogsFilters;
  isPaused: boolean;
  isSubscribed: boolean;
  selectedLog: LogEntry | null;
}

// Actions interface
export interface LogsActions {
  addLog: (log: LogEntry) => void;
  addLogs: (logs: LogEntry[]) => void;
  clearLogs: () => void;
  setSettings: (settings: Partial<LogsSettings>) => void;
  setFilters: (filters: Partial<LogsFilters>) => void;
  toggleLevel: (level: LogLevel) => void;
  setPaused: (paused: boolean) => void;
  setSubscribed: (subscribed: boolean) => void;
  setSelectedLog: (log: LogEntry | null) => void;
  reset: () => void;
}

// Combined store type
export type LogsStore = LogsState & LogsActions;

// Store type for context
export type LogsStoreType = UseBoundStore<StoreApi<LogsStore>>;

/**
 * Factory function to create isolated Logs store instances.
 * Each panel gets its own store instance with independent state.
 */
export function createLogsStore(): LogsStoreType {
  return create<LogsStore>((set, get) => ({
    // Initial state
    logs: [],
    settings: DEFAULT_LOGS_SETTINGS,
    filters: {
      ...DEFAULT_LOGS_FILTERS,
      levels: new Set(DEFAULT_LOGS_FILTERS.levels),
    },
    isPaused: false,
    isSubscribed: false,
    selectedLog: null,

    // Actions
    addLog: (log) => {
      if (get().isPaused) return;

      set((state) => {
        const newLogs = [...state.logs, log];
        // Trim to max entries
        if (newLogs.length > state.settings.maxEntries) {
          return { logs: newLogs.slice(-state.settings.maxEntries) };
        }
        return { logs: newLogs };
      });
    },

    addLogs: (logs) => {
      if (get().isPaused) return;

      set((state) => {
        const newLogs = [...state.logs, ...logs];
        if (newLogs.length > state.settings.maxEntries) {
          return { logs: newLogs.slice(-state.settings.maxEntries) };
        }
        return { logs: newLogs };
      });
    },

    clearLogs: () => set({ logs: [], selectedLog: null }),

    setSettings: (newSettings) =>
      set((state) => ({
        settings: { ...state.settings, ...newSettings },
      })),

    setFilters: (newFilters) =>
      set((state) => ({
        filters: {
          ...state.filters,
          ...newFilters,
          // Preserve Set if levels not being updated
          levels: newFilters.levels ?? state.filters.levels,
        },
      })),

    toggleLevel: (level) =>
      set((state) => {
        const newLevels = new Set(state.filters.levels);
        if (newLevels.has(level)) {
          newLevels.delete(level);
        } else {
          newLevels.add(level);
        }
        return {
          filters: { ...state.filters, levels: newLevels },
        };
      }),

    setPaused: (isPaused) => set({ isPaused }),

    setSubscribed: (isSubscribed) => set({ isSubscribed }),

    setSelectedLog: (selectedLog) => set({ selectedLog }),

    reset: () =>
      set({
        logs: [],
        settings: DEFAULT_LOGS_SETTINGS,
        filters: {
          ...DEFAULT_LOGS_FILTERS,
          levels: new Set(DEFAULT_LOGS_FILTERS.levels),
        },
        isPaused: false,
        isSubscribed: false,
        selectedLog: null,
      }),
  }));
}

// Helper: Filter logs based on current filters (for use with the factory store)
export function filterLogs(logs: LogEntry[], filters: LogsFilters): LogEntry[] {
  return logs.filter((log) => {
    // Filter by level
    if (!filters.levels.has(log.level)) return false;

    // Filter by node name
    if (
      filters.nodeFilter &&
      !log.nodeName.toLowerCase().includes(filters.nodeFilter.toLowerCase())
    ) {
      return false;
    }

    // Filter by text search
    if (
      filters.textSearch &&
      !log.message.toLowerCase().includes(filters.textSearch.toLowerCase())
    ) {
      return false;
    }

    // Filter by time range
    if (filters.startTime && log.timestamp < filters.startTime) return false;
    if (filters.endTime && log.timestamp > filters.endTime) return false;

    return true;
  });
}







