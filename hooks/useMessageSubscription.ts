// hooks/useMessageSubscription.ts
// Source-agnostic message subscription hook for both live and playback modes

"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { orchestrator } from "@/lib/workers/orchestrator";
import { cacheManager } from "@/lib/cache/CacheManager";
import { deduplicator } from "@/lib/deduplication/MessageDeduplicator";
import { useMessageStore } from "@/lib/stores/messageStore";
import type { ProcessedMessage } from "@/lib/types";

// ==================== Types ====================

interface UseMessageSubscriptionOptions {
  /** Message source: 'live' for rosbridge, 'playback' for MCAP */
  source: "live" | "playback";
  /** Connection name (required for live mode) */
  connectionName?: string;
  /** Max messages per second for live mode */
  throttleRate?: number;
  /** Processing priority for live mode */
  priority?: "high" | "medium" | "low";
  /** Enable duplicate filtering (live mode only) */
  enableDeduplication?: boolean;
  /** Tolerance for float comparison in deduplication */
  dedupTolerance?: number;
  /** Cache TTL in ms (live mode only) */
  cacheTTL?: number;
}

interface UseMessageSubscriptionResult<T> {
  /** Latest message data */
  data: T | null;
  /** True until first message received */
  isLoading: boolean;
  /** Last error, if any */
  error: Error | null;
  /** Total messages received */
  messageCount: number;
  /** Timestamp of last message */
  lastUpdated: number | null;
}

// ==================== Message ID Counter ====================

let messageIdCounter = 0;

// ==================== Hook Implementation ====================

export function useMessageSubscription<T = unknown>(
  topic: string,
  messageType: string,
  options: UseMessageSubscriptionOptions
): UseMessageSubscriptionResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [messageCount, setMessageCount] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const unsubscribeRef = useRef<(() => void) | null>(null);

  // Store integration (for live mode)
  const addMessage = useMessageStore((state) => state.addMessage);
  const subscribe = useMessageStore((state) => state.subscribe);
  const unsubscribe = useMessageStore((state) => state.unsubscribe);

  // Playback engine from store
  const playbackEngine = usePlaybackStore((s) => s.engine);

  // Message handler for live mode (with worker processing, caching, deduplication)
  const handleLiveMessage = useCallback(
    async (rawMessage: unknown) => {
      try {
        // Check for duplicates
        if (options.enableDeduplication !== false) {
          if (deduplicator.isDuplicate(topic, rawMessage)) {
            return; // Skip duplicate
          }
        }

        // Try cache first
        const cacheKey = `${topic}:latest`;
        let processedMessage = cacheManager.get<ProcessedMessage>(cacheKey);

        if (!processedMessage) {
          // Process through worker
          processedMessage = await orchestrator.processMessage({
            id: `msg-${++messageIdCounter}`,
            topic,
            data: rawMessage,
            timestamp: Date.now(),
          });

          // Cache result
          if (options.cacheTTL) {
            cacheManager.set(cacheKey, processedMessage, options.cacheTTL);
          }
        }

        // Update stores
        addMessage(processedMessage);

        // Update local state
        setData(processedMessage.data as T);
        setMessageCount((prev) => prev + 1);
        setLastUpdated(Date.now());
        setError(null);
        setIsLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err : new Error(String(err)));
      }
    },
    [topic, options.enableDeduplication, options.cacheTTL, addMessage]
  );

  // Simple message handler for playback mode (no worker processing needed)
  const handlePlaybackMessage = useCallback((message: unknown) => {
    setData(message as T);
    setMessageCount((prev) => prev + 1);
    setLastUpdated(Date.now());
    setIsLoading(false);
    setError(null);
  }, []);

  useEffect(() => {
    setIsLoading(true);
    setError(null);

    // Cleanup previous subscription
    unsubscribeRef.current?.();
    unsubscribeRef.current = null;

    try {
      if (options.source === "live") {
        // ==================== Live Mode ====================
        if (!options.connectionName) {
          throw new Error("connectionName is required for live source");
        }

        // Register for deduplication
        if (options.enableDeduplication !== false) {
          deduplicator.registerTopic({
            topicName: topic,
            tolerance: options.dedupTolerance || 0.0001,
          });
        }

        // Subscribe in store
        subscribe(topic, messageType);

        // Subscribe to topic via ConnectionManager
        unsubscribeRef.current = connectionManager.subscribeToTopic(
          options.connectionName,
          topic,
          messageType,
          handleLiveMessage,
          {
            throttleRate: options.throttleRate,
            priority: options.priority,
          }
        );
      } else if (options.source === "playback") {
        // ==================== Playback Mode ====================
        if (!playbackEngine) {
          throw new Error(
            "PlaybackEngine not initialized. Load an MCAP file first."
          );
        }

        // Subscribe to topic via PlaybackEngine
        unsubscribeRef.current = playbackEngine.subscribe(
          topic,
          messageType,
          handlePlaybackMessage
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      setIsLoading(false);
    }

    // Cleanup
    return () => {
      unsubscribeRef.current?.();

      if (options.source === "live") {
        unsubscribe(topic);
        if (options.enableDeduplication !== false) {
          deduplicator.unregisterTopic(topic);
        }
      }
    };
  }, [
    topic,
    messageType,
    options.source,
    options.connectionName,
    options.throttleRate,
    options.priority,
    options.enableDeduplication,
    options.dedupTolerance,
    playbackEngine,
    handleLiveMessage,
    handlePlaybackMessage,
    subscribe,
    unsubscribe,
  ]);

  return { data, isLoading, error, messageCount, lastUpdated };
}
