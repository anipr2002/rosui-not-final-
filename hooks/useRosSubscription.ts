// React hook for ROS topic subscriptions
// Integrates with workers, cache, and deduplication

"use client";

import { useEffect, useRef, useCallback, useState } from "react";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { orchestrator } from "@/lib/workers/orchestrator";
import { cacheManager } from "@/lib/cache/CacheManager";
import { deduplicator } from "@/lib/deduplication/MessageDeduplicator";
import { useMessageStore } from "@/lib/stores/messageStore";
import type { ProcessedMessage, SubscriptionOptions } from "@/lib/types";

interface UseRosSubscriptionResult<T> {
  data: T | null;
  isLoading: boolean;
  error: Error | null;
  messageCount: number;
  lastUpdated: number | null;
}

interface UseRosSubscriptionOptions extends SubscriptionOptions {
  connectionName: string;
  enableDeduplication?: boolean;
  dedupTolerance?: number;
}

let messageIdCounter = 0;

export function useRosSubscription<T = unknown>(
  topic: string,
  messageType: string,
  options: UseRosSubscriptionOptions
): UseRosSubscriptionResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [messageCount, setMessageCount] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const unsubscribeRef = useRef<(() => void) | null>(null);
  const addMessage = useMessageStore((state) => state.addMessage);
  const subscribe = useMessageStore((state) => state.subscribe);
  const unsubscribe = useMessageStore((state) => state.unsubscribe);

  const handleMessage = useCallback(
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
      } catch (err) {
        setError(err instanceof Error ? err : new Error(String(err)));
      }
    },
    [topic, options.enableDeduplication, options.cacheTTL, addMessage]
  );

  useEffect(() => {
    setIsLoading(true);

    // Register for deduplication
    if (options.enableDeduplication !== false) {
      deduplicator.registerTopic({
        topicName: topic,
        tolerance: options.dedupTolerance || 0.0001,
      });
    }

    // Subscribe in store
    subscribe(topic, messageType);

    try {
      // Subscribe to topic
      unsubscribeRef.current = connectionManager.subscribeToTopic(
        options.connectionName,
        topic,
        messageType,
        handleMessage,
        {
          throttleRate: options.throttleRate,
          queueSize: options.queueSize,
          priority: options.priority,
        }
      );
      setIsLoading(false);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      setIsLoading(false);
    }

    return () => {
      unsubscribeRef.current?.();
      unsubscribe(topic);
      deduplicator.unregisterTopic(topic);
    };
  }, [
    topic,
    messageType,
    options.connectionName,
    handleMessage,
    subscribe,
    unsubscribe,
    options.throttleRate,
    options.queueSize,
    options.priority,
    options.enableDeduplication,
    options.dedupTolerance,
  ]);

  return { data, isLoading, error, messageCount, lastUpdated };
}
