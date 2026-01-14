// Zustand store for connection state

import { create } from "zustand";
import type { ConnectionState, BridgeType, ConnectionConfig } from "../types";

interface ConnectionStore {
  // State
  connectionState: ConnectionState;
  config: ConnectionConfig | null;
  availableTopics: Array<{ name: string; type: string }>;
  isConnecting: boolean;

  // Actions
  setConnecting: (connecting: boolean) => void;
  setConnected: (bridgeType: BridgeType) => void;
  setDisconnected: () => void;
  setConfig: (config: ConnectionConfig) => void;
  updateLatency: (latency: number) => void;
  updateMessageRate: (rate: number) => void;
  setTopics: (topics: Array<{ name: string; type: string }>) => void;
  incrementReconnectAttempts: () => void;
  reset: () => void;
}

const initialState: ConnectionState = {
  isConnected: false,
  activeBridgeType: null,
  messageRate: 0,
  latency: 0,
  packetLoss: 0,
  lastConnectedAt: null,
  reconnectAttempts: 0,
};

export const useConnectionStore = create<ConnectionStore>((set) => ({
  // Initial state
  connectionState: initialState,
  config: null,
  availableTopics: [],
  isConnecting: false,

  // Actions
  setConnecting: (connecting) => set({ isConnecting: connecting }),

  setConnected: (bridgeType) =>
    set((state) => ({
      isConnecting: false,
      connectionState: {
        ...state.connectionState,
        isConnected: true,
        activeBridgeType: bridgeType,
        lastConnectedAt: Date.now(),
        reconnectAttempts: 0,
      },
    })),

  setDisconnected: () =>
    set((state) => ({
      isConnecting: false,
      connectionState: {
        ...state.connectionState,
        isConnected: false,
        reconnectAttempts: 0,
      },
    })),

  setConfig: (config) => set({ config }),

  updateLatency: (latency) =>
    set((state) => ({
      connectionState: {
        ...state.connectionState,
        latency,
      },
    })),

  updateMessageRate: (rate) =>
    set((state) => ({
      connectionState: {
        ...state.connectionState,
        messageRate: rate,
      },
    })),

  setTopics: (topics) =>
    set((state) => {
      // Compare topics to avoid unnecessary re-renders
      const currentTopics = state.availableTopics;

      // Quick length check
      if (currentTopics.length === topics.length) {
        // Deep compare - check if all topics match
        const topicsMatch = topics.every(
          (topic, idx) =>
            currentTopics[idx]?.name === topic.name &&
            currentTopics[idx]?.type === topic.type
        );

        // No change, don't update state
        if (topicsMatch) {
          return state;
        }
      }

      // Topics changed, update state
      return { availableTopics: topics };
    }),

  incrementReconnectAttempts: () =>
    set((state) => ({
      connectionState: {
        ...state.connectionState,
        reconnectAttempts: state.connectionState.reconnectAttempts + 1,
      },
    })),

  reset: () =>
    set({
      connectionState: initialState,
      config: null,
      availableTopics: [],
      isConnecting: false,
    }),
}));
