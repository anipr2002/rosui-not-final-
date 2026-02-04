// lib/mcap/PlaybackEngine.ts
// Manages MCAP playback with virtual clock and message scheduling

import * as Comlink from "comlink";
import type { McapProcessorAPI } from "../workers/mcapProcessor.worker";

// ==================== Types ====================

export interface PlaybackState {
  isPlaying: boolean;
  currentTime: number; // seconds
  duration: number; // seconds
  playbackRate: number;
  isLooping: boolean;
}

export interface TopicInfo {
  topic: string;
  messageType: string;
  messageCount: number;
}

type MessageCallback = (message: unknown) => void;
type StateCallback = (state: PlaybackState) => void;

// ==================== Playback Engine ====================

export class PlaybackEngine {
  readonly type = "playback" as const;

  private worker: Worker | null = null;
  private processor: Comlink.Remote<McapProcessorAPI> | null = null;
  private state: PlaybackState;
  private subscriptions: Map<string, Set<MessageCallback>> = new Map();
  private stateListeners: Set<StateCallback> = new Set();
  private animationFrameId: number | null = null;
  private lastFrameTime: number = 0;
  private topics: TopicInfo[] = [];

  // Frame rate limiting for performance
  private lastEmitTime: number = 0;
  private targetFrameRate: number = 30; // fps
  private minFrameInterval: number = 1000 / 30; // ~33ms

  // Time boundaries in nanoseconds
  private startTimeNs: bigint = BigInt(0);
  private endTimeNs: bigint = BigInt(0);

  constructor() {
    this.state = {
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      playbackRate: 1,
      isLooping: false,
    };
  }

  // ==================== Getters ====================

  get isReady(): boolean {
    return this.state.duration > 0;
  }

  get duration(): number {
    return this.state.duration;
  }

  get currentTime(): number {
    return this.state.currentTime;
  }

  get isPlaying(): boolean {
    return this.state.isPlaying;
  }

  get playbackRate(): number {
    return this.state.playbackRate;
  }

  get isLooping(): boolean {
    return this.state.isLooping;
  }

  // ==================== Loading ====================

  async loadFile(file: File): Promise<void> {
    await this.initWorker();

    const buffer = await file.arrayBuffer();
    const result = await this.processor!.loadFromArrayBuffer(
      Comlink.transfer(buffer, [buffer])
    );

    this.processLoadResult(result);
  }

  async loadUrl(
    url: string,
    onProgress?: (progress: number, phase: string) => void
  ): Promise<void> {
    await this.initWorker();

    // Report phases (worker callbacks can't be cloned for postMessage)
    onProgress?.(0, "Connecting...");

    onProgress?.(10, "Downloading file...");
    const result = await this.processor!.loadFromUrl(url);

    onProgress?.(90, "Processing...");
    this.processLoadResult(result);
    onProgress?.(100, "Complete");
  }

  private async initWorker(): Promise<void> {
    if (this.worker) {
      this.worker.terminate();
    }

    this.worker = new Worker(
      new URL("../workers/mcapProcessor.worker.ts", import.meta.url),
      { type: "module" }
    );
    this.processor = Comlink.wrap<McapProcessorAPI>(this.worker);
  }

  private processLoadResult(result: {
    topics: TopicInfo[];
    startTime: string; // bigint serialized as string from Comlink
    endTime: string; // bigint serialized as string from Comlink
  }): void {
    // Debug: Log raw values from worker
    console.log("[PlaybackEngine] Raw result from worker:", {
      startTime: result.startTime,
      endTime: result.endTime,
      topicsCount: result.topics?.length,
    });

    // Log detailed topic info including message counts
    console.log("[PlaybackEngine] Topics with message counts:");
    result.topics?.forEach((t) => {
      console.log(
        `  - ${t.topic}: ${t.messageCount} messages (${t.messageType})`
      );
    });

    // Convert string back to bigint
    this.startTimeNs = BigInt(result.startTime);
    this.endTimeNs = BigInt(result.endTime);
    this.topics = result.topics;

    // Duration in seconds (relative, not absolute time)
    const durationNs = this.endTimeNs - this.startTimeNs;
    this.state.duration = Number(durationNs) / 1_000_000_000;
    this.state.currentTime = 0;

    // Debug: Log calculated values
    console.log("[PlaybackEngine] Calculated values:", {
      startTimeNs: this.startTimeNs.toString(),
      endTimeNs: this.endTimeNs.toString(),
      durationNs: durationNs.toString(),
      durationSeconds: this.state.duration,
    });

    this.notifyStateChange();
  }

  // ==================== Topic Subscription ====================

  subscribe(
    topic: string,
    _messageType: string,
    callback: MessageCallback
  ): () => void {
    if (!this.subscriptions.has(topic)) {
      this.subscriptions.set(topic, new Set());
    }
    this.subscriptions.get(topic)!.add(callback);

    // Immediately emit current message for this topic
    this.emitCurrentMessage(topic);

    return () => {
      this.subscriptions.get(topic)?.delete(callback);
      if (this.subscriptions.get(topic)?.size === 0) {
        this.subscriptions.delete(topic);
      }
    };
  }

  async getTopics(): Promise<{ topics: string[]; types: string[] }> {
    return {
      topics: this.topics.map((t) => t.topic),
      types: this.topics.map((t) => t.messageType),
    };
  }

  getTopicInfo(): TopicInfo[] {
    return this.topics;
  }

  /**
   * Get a message at a specific time for a topic (public API for field discovery)
   * @param topic Topic name
   * @param timeNs Time in nanoseconds (bigint or string)
   * @returns Message data or null
   */
  async getMessageAtTime(
    topic: string,
    timeNs: bigint | string
  ): Promise<{ timestamp: string; data: unknown } | null> {
    if (!this.processor) return null;

    try {
      // Convert bigint to string for Comlink transfer
      const timeStr = typeof timeNs === "bigint" ? timeNs.toString() : timeNs;

      // If timeNs is 0, use startTimeNs to get the first message
      const actualTime =
        timeStr === "0" ? this.startTimeNs.toString() : timeStr;

      const message = await this.processor.getMessageAtTime(topic, actualTime);
      return message;
    } catch (error) {
      console.error(`Error getting message for ${topic}:`, error);
      return null;
    }
  }

  // ==================== Playback Controls ====================

  play(): void {
    if (this.state.isPlaying || !this.isReady) return;

    this.state.isPlaying = true;
    this.lastFrameTime = performance.now();
    this.tick();
    this.notifyStateChange();
  }

  pause(): void {
    if (!this.state.isPlaying) return;

    this.state.isPlaying = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    this.notifyStateChange();
  }

  seek(timeSeconds: number): void {
    this.state.currentTime = Math.max(
      0,
      Math.min(timeSeconds, this.state.duration)
    );
    this.emitAllCurrentMessages();
    this.notifyStateChange();
  }

  setPlaybackRate(rate: number): void {
    this.state.playbackRate = Math.max(0.1, Math.min(rate, 16));
    this.notifyStateChange();
  }

  stepForward(): void {
    // Step ~33ms forward (one frame at 30fps)
    const stepSize = 0.033;
    this.seek(this.state.currentTime + stepSize);
  }

  stepBackward(): void {
    const stepSize = 0.033;
    this.seek(this.state.currentTime - stepSize);
  }

  setLooping(enabled: boolean): void {
    this.state.isLooping = enabled;
    this.notifyStateChange();
  }

  // ==================== Playback Loop ====================

  private tick = (): void => {
    if (!this.state.isPlaying) return;

    const now = performance.now();
    const deltaMs = now - this.lastFrameTime;
    this.lastFrameTime = now;

    // Advance time based on playback rate
    const deltaSeconds = (deltaMs / 1000) * this.state.playbackRate;
    this.state.currentTime += deltaSeconds;

    // Handle end of playback
    if (this.state.currentTime >= this.state.duration) {
      if (this.state.isLooping) {
        this.state.currentTime = 0;
      } else {
        this.state.currentTime = this.state.duration;
        this.pause();
        return;
      }
    }

    // Frame rate limiting: only emit messages at target frame rate
    // This reduces worker calls and main thread work
    const timeSinceLastEmit = now - this.lastEmitTime;
    if (timeSinceLastEmit >= this.minFrameInterval) {
      this.lastEmitTime = now;
      this.emitAllCurrentMessages();
    }

    // Always notify state changes for timeline UI responsiveness
    this.notifyStateChange();

    this.animationFrameId = requestAnimationFrame(this.tick);
  };

  // ==================== Message Emission ====================

  // Keep single message emission for initial subscription loads
  private async emitCurrentMessage(topic: string): Promise<void> {
    if (!this.processor) return;

    const timeNs =
      this.startTimeNs +
      BigInt(Math.floor(this.state.currentTime * 1_000_000_000));

    try {
      // Convert bigint to string for Comlink transfer
      const message = await this.processor.getMessageAtTime(
        topic,
        timeNs.toString()
      );

      if (message) {
        const callbacks = this.subscriptions.get(topic);
        callbacks?.forEach((cb) => cb(message.data));
      }
    } catch (error) {
      console.error(`Error emitting message for ${topic}:`, error);
    }
  }

  // Batch fetch all subscribed topic messages in a single worker call
  private async emitAllCurrentMessages(): Promise<void> {
    if (!this.processor) return;

    const topics = Array.from(this.subscriptions.keys());
    if (topics.length === 0) return;

    const timeNs =
      this.startTimeNs +
      BigInt(Math.floor(this.state.currentTime * 1_000_000_000));

    try {
      // Single batch call to worker - reduces N round-trips to 1
      const messages = await this.processor.getMessagesAtTimeBatch(
        topics,
        timeNs.toString()
      );

      // Distribute messages to subscribers
      for (const [topic, message] of Object.entries(messages)) {
        if (message) {
          const callbacks = this.subscriptions.get(topic);
          callbacks?.forEach((cb) => cb(message.data));
        }
      }
    } catch (error) {
      console.error("Error in batch message emission:", error);
      // Fallback to individual fetches if batch fails
      await Promise.all(topics.map((topic) => this.emitCurrentMessage(topic)));
    }
  }

  // ==================== State Management ====================

  onStateChange(listener: StateCallback): () => void {
    this.stateListeners.add(listener);
    // Immediately emit current state
    listener({ ...this.state });
    return () => this.stateListeners.delete(listener);
  }

  private notifyStateChange(): void {
    const stateCopy = { ...this.state };
    this.stateListeners.forEach((listener) => listener(stateCopy));
  }

  getState(): PlaybackState {
    return { ...this.state };
  }

  // ==================== Cleanup ====================

  dispose(): void {
    this.pause();

    if (this.processor) {
      this.processor.dispose();
    }

    if (this.worker) {
      this.worker.terminate();
      this.worker = null;
    }

    this.processor = null;
    this.subscriptions.clear();
    this.stateListeners.clear();
    this.topics = [];

    this.state = {
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      playbackRate: 1,
      isLooping: false,
    };
  }
}
