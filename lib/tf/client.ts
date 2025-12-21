// TF Client
// Main-thread client for TF subscriptions and worker communication

"use client";

import * as Comlink from "comlink";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { useTfStore } from "@/lib/stores/tfStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import type {
  TfTransform,
  TfMessage,
  TfGraphSnapshot,
  TfQueryResult,
  TfSettings,
} from "./types";

// Type for the wrapped TF processor worker
interface TfProcessorAPI {
  updateSettings(settings: Partial<TfSettings>): void;
  processTransforms(transforms: TfTransform[]): void;
  buildSnapshot(): TfGraphSnapshot;
  queryTransform(source: string, target: string): TfQueryResult;
  clear(): void;
  getFrameCount(): number;
}

// Use Comlink.Remote for the wrapped worker type
type RemoteTfProcessor = Comlink.Remote<TfProcessorAPI>;

// Singleton state
let tfWorker: Worker | null = null;
let tfProcessor: RemoteTfProcessor | null = null;
let unsubscribeFns: Array<() => void> = [];
let snapshotIntervalId: ReturnType<typeof setInterval> | null = null;
let isInitialized = false;

/**
 * Initialize the TF worker
 */
async function initializeWorker(): Promise<RemoteTfProcessor | null> {
  if (tfProcessor) return tfProcessor;

  if (typeof window === "undefined") return null;

  try {
    tfWorker = new Worker(
      new URL("../workers/tfProcessor.worker.ts", import.meta.url),
      { type: "module" }
    );
    tfProcessor = Comlink.wrap<TfProcessorAPI>(tfWorker);
    return tfProcessor;
  } catch (error) {
    console.error("Failed to initialize TF worker:", error);
    return null;
  }
}

/**
 * Parse ROS TF message to internal format
 */
function parseTfMessage(msg: TfMessage, isStatic: boolean): TfTransform[] {
  const transforms: TfTransform[] = [];

  if (!msg?.transforms || !Array.isArray(msg.transforms)) {
    return transforms;
  }

  for (const tf of msg.transforms) {
    try {
      const stamp = tf.header?.stamp;
      const stampMs = stamp
        ? stamp.sec * 1000 + (stamp.nanosec ?? stamp.nsec ?? 0) / 1e6
        : Date.now();

      transforms.push({
        parentFrame: tf.header?.frame_id ?? "",
        childFrame: tf.child_frame_id ?? "",
        translation: tf.transform?.translation ?? { x: 0, y: 0, z: 0 },
        rotation: tf.transform?.rotation ?? { x: 0, y: 0, z: 0, w: 1 },
        stampMs,
        isStatic,
      });
    } catch {
      // Skip malformed transforms
    }
  }

  return transforms;
}

/**
 * Start TF subscriptions based on current settings
 */
export async function startTfSubscriptions(): Promise<void> {
  if (isInitialized) return;

  const processor = await initializeWorker();
  if (!processor) {
    console.warn("TF processor not available, skipping subscriptions");
    return;
  }

  const settings = useTfStore.getState().settings;
  const connectionState = useConnectionStore.getState().connectionState;

  if (!connectionState.isConnected) {
    console.warn("Not connected, skipping TF subscriptions");
    return;
  }

  // Update worker settings
  processor.updateSettings(settings);

  // Subscribe to TF topics
  for (const topic of settings.tfTopics) {
    const isStatic = topic.includes("static");
    const throttleRate = isStatic ? settings.tfStaticUiHz : settings.tfUiHz;
    const priority = isStatic ? settings.tfStaticPriority : settings.tfPriority;

    try {
      const unsub = connectionManager.subscribeToTopic(
        "primary",
        topic,
        "tf2_msgs/TFMessage",
        async (msg) => {
          const transforms = parseTfMessage(msg as TfMessage, isStatic);
          if (transforms.length > 0 && processor) {
            processor.processTransforms(transforms);
          }
        },
        { throttleRate, priority }
      );
      unsubscribeFns.push(unsub);
    } catch (error) {
      console.error(`Failed to subscribe to ${topic}:`, error);
    }
  }

  // Start periodic snapshot updates
  snapshotIntervalId = setInterval(async () => {
    if (!processor) return;
    try {
      const snapshot = await processor.buildSnapshot();
      useTfStore.getState().setSnapshot(snapshot);
    } catch (error) {
      console.error("Failed to build TF snapshot:", error);
    }
  }, 100); // 10 Hz snapshot updates

  isInitialized = true;
  useTfStore.getState().setSubscribed(true);
}

/**
 * Stop TF subscriptions
 */
export function stopTfSubscriptions(): void {
  // Clear interval
  if (snapshotIntervalId) {
    clearInterval(snapshotIntervalId);
    snapshotIntervalId = null;
  }

  // Unsubscribe from all topics
  for (const unsub of unsubscribeFns) {
    try {
      unsub();
    } catch {
      // Ignore unsubscribe errors
    }
  }
  unsubscribeFns = [];

  // Clear worker state
  if (tfProcessor) {
    tfProcessor.clear();
  }

  isInitialized = false;
  useTfStore.getState().setSubscribed(false);
  useTfStore.getState().setSnapshot(null);
}

/**
 * Push updated settings to the worker and restart subscriptions
 */
export async function pushTfConfigFromStore(): Promise<void> {
  const processor = await initializeWorker();
  if (processor) {
    const settings = useTfStore.getState().settings;
    processor.updateSettings(settings);
  }

  // Restart subscriptions with new settings
  stopTfSubscriptions();
  await startTfSubscriptions();
}

/**
 * Query transform between two frames
 */
export async function queryTfTransform(
  source: string,
  target: string
): Promise<TfQueryResult> {
  const processor = await initializeWorker();
  if (!processor) {
    return {
      ok: false,
      error: "TF processor not initialized",
      chain: [],
    };
  }

  return processor.queryTransform(source, target);
}

/**
 * Get current frame count
 */
export async function getTfFrameCount(): Promise<number> {
  const processor = await initializeWorker();
  if (!processor) return 0;
  return processor.getFrameCount();
}
