// Zustand store for message management with subscriptions

import { create } from "zustand";
import type { ProcessedMessage, TopicInfo } from "../types";

interface MessageStore {
  // State
  subscribedTopics: Map<string, TopicInfo>;
  messageHistory: Map<string, ProcessedMessage[]>;
  totalMessageCount: number;

  // Actions
  subscribe: (topicName: string, messageType: string) => void;
  unsubscribe: (topicName: string) => void;
  addMessage: (message: ProcessedMessage) => void;
  getLatestMessage: (topicName: string) => ProcessedMessage | null;
  getTopicInfo: (topicName: string) => TopicInfo | undefined;
  clearHistory: (topicName?: string) => void;
  reset: () => void;
}

const MAX_HISTORY_PER_TOPIC = 100;

export const useMessageStore = create<MessageStore>((set, get) => ({
  // Initial state
  subscribedTopics: new Map(),
  messageHistory: new Map(),
  totalMessageCount: 0,

  // Actions
  subscribe: (topicName, messageType) =>
    set((state) => {
      const newTopics = new Map(state.subscribedTopics);
      if (!newTopics.has(topicName)) {
        newTopics.set(topicName, {
          name: topicName,
          messageType,
          subscribed: true,
          messageCount: 0,
          lastMessage: null,
          messagesPerSecond: 0,
        });
      } else {
        const topic = newTopics.get(topicName)!;
        newTopics.set(topicName, { ...topic, subscribed: true });
      }
      return { subscribedTopics: newTopics };
    }),

  unsubscribe: (topicName) =>
    set((state) => {
      const newTopics = new Map(state.subscribedTopics);
      const topic = newTopics.get(topicName);
      if (topic) {
        newTopics.set(topicName, { ...topic, subscribed: false });
      }
      return { subscribedTopics: newTopics };
    }),

  addMessage: (message) =>
    set((state) => {
      // Update topic info
      const newTopics = new Map(state.subscribedTopics);
      const topic = newTopics.get(message.topic);
      if (topic) {
        const newCount = topic.messageCount + 1;
        newTopics.set(message.topic, {
          ...topic,
          messageCount: newCount,
          lastMessage: message,
        });
      }

      // Update message history (keep last N messages per topic)
      const newHistory = new Map(state.messageHistory);
      const topicHistory = newHistory.get(message.topic) || [];
      const updatedHistory = [...topicHistory, message];
      if (updatedHistory.length > MAX_HISTORY_PER_TOPIC) {
        updatedHistory.shift();
      }
      newHistory.set(message.topic, updatedHistory);

      return {
        subscribedTopics: newTopics,
        messageHistory: newHistory,
        totalMessageCount: state.totalMessageCount + 1,
      };
    }),

  getLatestMessage: (topicName) => {
    const topic = get().subscribedTopics.get(topicName);
    return topic?.lastMessage || null;
  },

  getTopicInfo: (topicName) => {
    return get().subscribedTopics.get(topicName);
  },

  clearHistory: (topicName) =>
    set((state) => {
      if (topicName) {
        const newHistory = new Map(state.messageHistory);
        newHistory.delete(topicName);
        return { messageHistory: newHistory };
      }
      return { messageHistory: new Map() };
    }),

  reset: () =>
    set({
      subscribedTopics: new Map(),
      messageHistory: new Map(),
      totalMessageCount: 0,
    }),
}));
