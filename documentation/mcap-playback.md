# MCAP Playback Implementation Guide

This document details how to implement MCAP (ROS2 bag) playback with full API parity to live topic subscriptions.

---

## Overview

```mermaid
flowchart TB
    subgraph Sources["Data Sources"]
        Local["Local File<br/>(File API)"]
        URL["Remote URL<br/>(fetch)"]
        S3["AWS S3<br/>(future)"]
    end

    subgraph MCAPWorker["MCAP Worker Thread"]
        Reader["McapIndexedReader"]
        Index["Message Index<br/>(topic → timestamps)"]
        Decoder["Message Decoder<br/>(CDR/JSON)"]
    end

    subgraph Playback["Playback Engine"]
        Timeline["Timeline Controller"]
        Clock["Virtual Clock"]
        Scheduler["Message Scheduler"]
    end

    subgraph API["Unified API Layer"]
        Provider["McapMessageProvider"]
        Hook["useRosSubscription<br/>(source-agnostic)"]
    end

    Local --> Reader
    URL --> Reader
    S3 --> Reader
    Reader --> Index
    Index --> Decoder
    Clock --> Scheduler
    Scheduler --> Decoder
    Decoder --> Provider
    Provider --> Hook
    Timeline --> Clock
```

---

## 1. Core Architecture

### 1.1 Message Provider Interface

Create a unified interface that both live and playback sources implement:

```typescript
// lib/providers/types.ts

export interface MessageProvider {
  readonly type: "live" | "playback";
  readonly isReady: boolean;

  // Subscribe to topic messages
  subscribe(
    topic: string,
    messageType: string,
    callback: (message: unknown) => void,
    options?: SubscriptionOptions
  ): () => void;

  // Get available topics
  getTopics(): Promise<{ topics: string[]; types: string[] }>;

  // Cleanup
  dispose(): void;
}

export interface PlaybackProvider extends MessageProvider {
  readonly type: "playback";
  readonly duration: number; // Total duration in seconds
  readonly currentTime: number;

  // Playback controls
  play(): void;
  pause(): void;
  seek(timeSeconds: number): void;
  setPlaybackRate(rate: number): void; // 0.25, 0.5, 1, 2, 4, etc.
  stepForward(): void;
  stepBackward(): void;
  setLooping(enabled: boolean): void;

  // State
  readonly isPlaying: boolean;
  readonly playbackRate: number;
  readonly isLooping: boolean;
}
```

---

### 1.2 MCAP Worker Implementation

Process MCAP files in a dedicated Web Worker for non-blocking UI:

```typescript
// lib/workers/mcapProcessor.worker.ts

import { McapIndexedReader } from "@mcap/core";
import * as Comlink from "comlink";

interface MessageIndex {
  topic: string;
  timestamp: bigint; // nanoseconds
  offset: number;
  length: number;
}

interface TopicInfo {
  topic: string;
  messageType: string;
  messageCount: number;
}

class McapProcessor {
  private reader: McapIndexedReader | null = null;
  private messageIndex: Map<string, MessageIndex[]> = new Map();
  private topicInfo: TopicInfo[] = [];
  private fileData: Uint8Array | null = null;

  async loadFromArrayBuffer(buffer: ArrayBuffer): Promise<{
    topics: TopicInfo[];
    startTime: bigint;
    endTime: bigint;
  }> {
    this.fileData = new Uint8Array(buffer);

    // Create readable from buffer
    const readable = {
      size: async () => BigInt(buffer.byteLength),
      read: async (offset: bigint, size: bigint) => {
        return new Uint8Array(buffer, Number(offset), Number(size));
      },
    };

    this.reader = await McapIndexedReader.Initialize({ readable });

    // Build topic index
    return this.buildIndex();
  }

  async loadFromUrl(url: string): Promise<{
    topics: TopicInfo[];
    startTime: bigint;
    endTime: bigint;
  }> {
    const response = await fetch(url);
    const buffer = await response.arrayBuffer();
    return this.loadFromArrayBuffer(buffer);
  }

  private async buildIndex(): Promise<{
    topics: TopicInfo[];
    startTime: bigint;
    endTime: bigint;
  }> {
    if (!this.reader) throw new Error("Reader not initialized");

    let startTime = BigInt(Number.MAX_SAFE_INTEGER);
    let endTime = BigInt(0);

    // Index all channels (topics)
    for (const channel of this.reader.channelsById.values()) {
      const schema = this.reader.schemasById.get(channel.schemaId);
      this.topicInfo.push({
        topic: channel.topic,
        messageType: schema?.name ?? "unknown",
        messageCount: 0,
      });
      this.messageIndex.set(channel.topic, []);
    }

    // Index all messages
    for await (const { message, channel } of this.reader.readMessages()) {
      const index: MessageIndex = {
        topic: channel.topic,
        timestamp: message.logTime,
        offset: Number(message.offset),
        length: message.data.length,
      };

      this.messageIndex.get(channel.topic)?.push(index);

      if (message.logTime < startTime) startTime = message.logTime;
      if (message.logTime > endTime) endTime = message.logTime;

      // Update message count
      const info = this.topicInfo.find((t) => t.topic === channel.topic);
      if (info) info.messageCount++;
    }

    return { topics: this.topicInfo, startTime, endTime };
  }

  async getMessagesInRange(
    topic: string,
    startNs: bigint,
    endNs: bigint
  ): Promise<Array<{ timestamp: bigint; data: unknown }>> {
    if (!this.reader) throw new Error("Reader not initialized");

    const messages: Array<{ timestamp: bigint; data: unknown }> = [];

    for await (const { message, channel } of this.reader.readMessages({
      topics: [topic],
      startTime: startNs,
      endTime: endNs,
    })) {
      // Decode message based on encoding
      const decoded = this.decodeMessage(message.data, channel);
      messages.push({
        timestamp: message.logTime,
        data: decoded,
      });
    }

    return messages;
  }

  async getMessageAtTime(
    topic: string,
    timeNs: bigint
  ): Promise<{ timestamp: bigint; data: unknown } | null> {
    const index = this.messageIndex.get(topic);
    if (!index || index.length === 0) return null;

    // Binary search for closest message <= timeNs
    let left = 0;
    let right = index.length - 1;
    let result = -1;

    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      if (index[mid].timestamp <= timeNs) {
        result = mid;
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }

    if (result === -1) return null;

    const messages = await this.getMessagesInRange(
      topic,
      index[result].timestamp,
      index[result].timestamp
    );

    return messages[0] ?? null;
  }

  private decodeMessage(data: Uint8Array, channel: unknown): unknown {
    // Implement CDR/JSON decoding based on channel encoding
    // For ROS2, typically CDR encoding
    // Use @foxglove/cdr or similar library
    return this.decodeCDR(data);
  }

  private decodeCDR(data: Uint8Array): unknown {
    // CDR decoding implementation
    // Consider using @foxglove/cdr package
    return data; // Placeholder
  }

  dispose(): void {
    this.reader = null;
    this.messageIndex.clear();
    this.topicInfo = [];
    this.fileData = null;
  }
}

Comlink.expose(new McapProcessor());
```

---

### 1.3 Playback Engine

Manages virtual time and message scheduling:

```typescript
// lib/mcap/PlaybackEngine.ts

import * as Comlink from "comlink";

export interface PlaybackState {
  isPlaying: boolean;
  currentTime: number; // seconds
  duration: number; // seconds
  playbackRate: number;
  isLooping: boolean;
}

export class PlaybackEngine implements PlaybackProvider {
  readonly type = "playback" as const;

  private worker: Worker;
  private processor: McapProcessorAPI;
  private state: PlaybackState;
  private subscriptions: Map<string, Set<(msg: unknown) => void>> = new Map();
  private animationFrameId: number | null = null;
  private lastFrameTime: number = 0;
  private topics: { topic: string; type: string }[] = [];

  // Calculated properties
  private startTimeNs: bigint = BigInt(0);
  private endTimeNs: bigint = BigInt(0);

  constructor() {
    this.worker = new Worker(
      new URL("../workers/mcapProcessor.worker.ts", import.meta.url),
      { type: "module" }
    );
    this.processor = Comlink.wrap(this.worker);
    this.state = {
      isPlaying: false,
      currentTime: 0,
      duration: 0,
      playbackRate: 1,
      isLooping: false,
    };
  }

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

  async loadFile(file: File): Promise<void> {
    const buffer = await file.arrayBuffer();
    const result = await this.processor.loadFromArrayBuffer(
      Comlink.transfer(buffer, [buffer])
    );

    this.startTimeNs = result.startTime;
    this.endTimeNs = result.endTime;
    this.topics = result.topics.map((t) => ({
      topic: t.topic,
      type: t.messageType,
    }));

    // Duration in seconds
    this.state.duration =
      Number(this.endTimeNs - this.startTimeNs) / 1_000_000_000;

    this.notifyStateChange();
  }

  async loadUrl(url: string): Promise<void> {
    const result = await this.processor.loadFromUrl(url);

    this.startTimeNs = result.startTime;
    this.endTimeNs = result.endTime;
    this.topics = result.topics.map((t) => ({
      topic: t.topic,
      type: t.messageType,
    }));

    this.state.duration =
      Number(this.endTimeNs - this.startTimeNs) / 1_000_000_000;

    this.notifyStateChange();
  }

  subscribe(
    topic: string,
    _messageType: string,
    callback: (message: unknown) => void
  ): () => void {
    if (!this.subscriptions.has(topic)) {
      this.subscriptions.set(topic, new Set());
    }
    this.subscriptions.get(topic)!.add(callback);

    // Immediately emit current message for this topic
    this.emitCurrentMessage(topic);

    return () => {
      this.subscriptions.get(topic)?.delete(callback);
    };
  }

  async getTopics(): Promise<{ topics: string[]; types: string[] }> {
    return {
      topics: this.topics.map((t) => t.topic),
      types: this.topics.map((t) => t.type),
    };
  }

  play(): void {
    if (this.state.isPlaying) return;

    this.state.isPlaying = true;
    this.lastFrameTime = performance.now();
    this.tick();
    this.notifyStateChange();
  }

  pause(): void {
    this.state.isPlaying = false;
    if (this.animationFrameId) {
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
    this.state.playbackRate = rate;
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

    // Emit messages for current time
    this.emitAllCurrentMessages();

    this.animationFrameId = requestAnimationFrame(this.tick);
  };

  private async emitCurrentMessage(topic: string): Promise<void> {
    const timeNs =
      this.startTimeNs +
      BigInt(Math.floor(this.state.currentTime * 1_000_000_000));

    const message = await this.processor.getMessageAtTime(topic, timeNs);

    if (message) {
      const callbacks = this.subscriptions.get(topic);
      callbacks?.forEach((cb) => cb(message.data));
    }
  }

  private async emitAllCurrentMessages(): Promise<void> {
    const promises = Array.from(this.subscriptions.keys()).map((topic) =>
      this.emitCurrentMessage(topic)
    );
    await Promise.all(promises);
  }

  private stateListeners: Set<(state: PlaybackState) => void> = new Set();

  onStateChange(listener: (state: PlaybackState) => void): () => void {
    this.stateListeners.add(listener);
    return () => this.stateListeners.delete(listener);
  }

  private notifyStateChange(): void {
    this.stateListeners.forEach((listener) => listener({ ...this.state }));
  }

  dispose(): void {
    this.pause();
    this.processor.dispose();
    this.worker.terminate();
    this.subscriptions.clear();
    this.stateListeners.clear();
  }
}
```

---

## 2. Zustand Store for Playback

```typescript
// lib/stores/playbackStore.ts

import { create } from "zustand";
import { PlaybackEngine, PlaybackState } from "../mcap/PlaybackEngine";

interface PlaybackStore {
  // State
  engine: PlaybackEngine | null;
  state: PlaybackState | null;
  isLoading: boolean;
  error: string | null;
  fileName: string | null;

  // Actions
  loadFile: (file: File) => Promise<void>;
  loadUrl: (url: string) => Promise<void>;
  play: () => void;
  pause: () => void;
  seek: (timeSeconds: number) => void;
  setPlaybackRate: (rate: number) => void;
  stepForward: () => void;
  stepBackward: () => void;
  setLooping: (enabled: boolean) => void;
  dispose: () => void;
}

export const usePlaybackStore = create<PlaybackStore>((set, get) => ({
  engine: null,
  state: null,
  isLoading: false,
  error: null,
  fileName: null,

  loadFile: async (file) => {
    set({ isLoading: true, error: null, fileName: file.name });

    try {
      const engine = new PlaybackEngine();

      // Subscribe to state changes
      engine.onStateChange((state) => set({ state }));

      await engine.loadFile(file);
      set({ engine, isLoading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Failed to load file",
        isLoading: false,
      });
    }
  },

  loadUrl: async (url) => {
    set({ isLoading: true, error: null, fileName: url.split("/").pop() });

    try {
      const engine = new PlaybackEngine();
      engine.onStateChange((state) => set({ state }));

      await engine.loadUrl(url);
      set({ engine, isLoading: false });
    } catch (error) {
      set({
        error: error instanceof Error ? error.message : "Failed to load URL",
        isLoading: false,
      });
    }
  },

  play: () => get().engine?.play(),
  pause: () => get().engine?.pause(),
  seek: (time) => get().engine?.seek(time),
  setPlaybackRate: (rate) => get().engine?.setPlaybackRate(rate),
  stepForward: () => get().engine?.stepForward(),
  stepBackward: () => get().engine?.stepBackward(),
  setLooping: (enabled) => get().engine?.setLooping(enabled),

  dispose: () => {
    get().engine?.dispose();
    set({
      engine: null,
      state: null,
      fileName: null,
      error: null,
    });
  },
}));
```

---

## 3. Source-Agnostic Subscription Hook

Modify `useRosSubscription` to work with both live and playback:

```typescript
// hooks/useMessageSubscription.ts

import { useEffect, useState, useRef } from "react";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { usePlaybackStore } from "@/lib/stores/playbackStore";

interface UseMessageSubscriptionOptions {
  source: "live" | "playback";
  connectionName?: string; // Required for live
  throttleRate?: number;
  priority?: "high" | "medium" | "low";
}

export function useMessageSubscription<T>(
  topic: string,
  messageType: string,
  options: UseMessageSubscriptionOptions
) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [messageCount, setMessageCount] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const playbackEngine = usePlaybackStore((s) => s.engine);
  const callbackRef = useRef<((msg: unknown) => void) | null>(null);

  useEffect(() => {
    let unsubscribe: (() => void) | undefined;

    const callback = (message: unknown) => {
      setData(message as T);
      setMessageCount((c) => c + 1);
      setLastUpdated(Date.now());
      setIsLoading(false);
    };

    callbackRef.current = callback;

    if (options.source === "live") {
      if (!options.connectionName) {
        setError(new Error("connectionName required for live source"));
        return;
      }

      unsubscribe = connectionManager.subscribeToTopic(
        options.connectionName,
        topic,
        messageType,
        callback,
        { throttleRate: options.throttleRate, priority: options.priority }
      );
    } else if (options.source === "playback" && playbackEngine) {
      unsubscribe = playbackEngine.subscribe(topic, messageType, callback);
    }

    return () => {
      unsubscribe?.();
    };
  }, [
    topic,
    messageType,
    options.source,
    options.connectionName,
    options.throttleRate,
    options.priority,
    playbackEngine,
  ]);

  return { data, isLoading, error, messageCount, lastUpdated };
}
```

---

## 4. Timeline UI Component

```typescript
// components/playback/PlaybackTimeline.tsx

"use client";

import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Repeat,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const PLAYBACK_RATES = [0.25, 0.5, 1, 1.5, 2, 4];

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 100);
  return `${mins.toString().padStart(2, "0")}:${secs
    .toString()
    .padStart(2, "0")}.${ms.toString().padStart(2, "0")}`;
}

export function PlaybackTimeline() {
  const {
    state,
    play,
    pause,
    seek,
    setPlaybackRate,
    stepForward,
    stepBackward,
    setLooping,
    fileName,
  } = usePlaybackStore();

  if (!state) return null;

  const progress = state.duration > 0
    ? (state.currentTime / state.duration) * 100
    : 0;

  return (
    <div className="flex flex-col gap-2 p-4 bg-background border-t">
      {/* File name */}
      <div className="text-sm text-muted-foreground truncate">
        {fileName}
      </div>

      {/* Timeline slider */}
      <Slider
        value={[progress]}
        max={100}
        step={0.1}
        onValueChange={([value]) => seek((value / 100) * state.duration)}
        className="cursor-pointer"
      />

      {/* Time display */}
      <div className="flex justify-between text-xs text-muted-foreground">
        <span>{formatTime(state.currentTime)}</span>
        <span>{formatTime(state.duration)}</span>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-2">
        {/* Jump to start */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => seek(0)}
          title="Jump to start"
        >
          <SkipBack className="size-4" />
        </Button>

        {/* Step backward */}
        <Button
          variant="ghost"
          size="icon"
          onClick={stepBackward}
          title="Step backward"
        >
          <ChevronLeft className="size-4" />
        </Button>

        {/* Play/Pause */}
        <Button
          variant="default"
          size="icon"
          onClick={() => (state.isPlaying ? pause() : play())}
          className="size-10"
        >
          {state.isPlaying ? (
            <Pause className="size-5" />
          ) : (
            <Play className="size-5 ml-0.5" />
          )}
        </Button>

        {/* Step forward */}
        <Button
          variant="ghost"
          size="icon"
          onClick={stepForward}
          title="Step forward"
        >
          <ChevronRight className="size-4" />
        </Button>

        {/* Jump to end */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => seek(state.duration)}
          title="Jump to end"
        >
          <SkipForward className="size-4" />
        </Button>

        {/* Loop toggle */}
        <Button
          variant={state.isLooping ? "secondary" : "ghost"}
          size="icon"
          onClick={() => setLooping(!state.isLooping)}
          title="Toggle loop"
        >
          <Repeat className="size-4" />
        </Button>

        {/* Playback rate */}
        <Select
          value={state.playbackRate.toString()}
          onValueChange={(v) => setPlaybackRate(parseFloat(v))}
        >
          <SelectTrigger className="w-20">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PLAYBACK_RATES.map((rate) => (
              <SelectItem key={rate} value={rate.toString()}>
                {rate}x
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}
```

---

## 5. File Structure

```
lib/
├── mcap/
│   ├── PlaybackEngine.ts          # Main playback controller
│   ├── types.ts                   # MCAP-related types
│   └── decoders/
│       ├── cdr.ts                 # ROS2 CDR decoder
│       └── json.ts                # JSON message decoder
├── providers/
│   ├── types.ts                   # MessageProvider interface
│   ├── LiveProvider.ts            # Wraps ConnectionManager
│   └── PlaybackProvider.ts        # Wraps PlaybackEngine
├── workers/
│   └── mcapProcessor.worker.ts    # MCAP parsing worker
└── stores/
    └── playbackStore.ts           # Playback state

components/
└── playback/
    ├── PlaybackTimeline.tsx       # Timeline controls
    ├── FileLoader.tsx             # File/URL input
    └── TopicBrowser.tsx           # Browse MCAP topics

hooks/
└── useMessageSubscription.ts      # Unified subscription hook
```

---

## 6. Dependencies

```bash
npm install @mcap/core @foxglove/cdr comlink
```

| Package         | Purpose                             |
| --------------- | ----------------------------------- |
| `@mcap/core`    | MCAP file parsing                   |
| `@foxglove/cdr` | ROS2 CDR message decoding           |
| `comlink`       | Web Worker communication (existing) |

---

## 7. Usage Examples

### Loading a Local File

```typescript
import { usePlaybackStore } from "@/lib/stores/playbackStore";

function McapFileLoader() {
  const { loadFile, isLoading, error } = usePlaybackStore();

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await loadFile(file);
    }
  };

  return (
    <input
      type="file"
      accept=".mcap"
      onChange={handleFileChange}
      disabled={isLoading}
    />
  );
}
```

### Subscribe to Playback Topic

```typescript
import { useMessageSubscription } from "@/hooks/useMessageSubscription";

function OdometryPlayback() {
  const { data, isLoading } = useMessageSubscription<OdometryMessage>(
    "/odom",
    "nav_msgs/Odometry",
    { source: "playback" }
  );

  if (isLoading) return <div>Loading...</div>;

  return <div>Position: {data?.pose?.pose?.position?.x}</div>;
}
```

---

## 8. Performance Considerations

| Optimization        | Implementation                             |
| ------------------- | ------------------------------------------ |
| **Indexed Reading** | Use `McapIndexedReader` for O(log n) seeks |
| **Message Caching** | Cache decoded messages around current time |
| **Lazy Decoding**   | Only decode messages for subscribed topics |
| **Worker Thread**   | All MCAP I/O in dedicated worker           |
| **Batch Emission**  | Group messages within same frame window    |
| **Memory Mapping**  | For large files, consider chunked loading  |

---

## 9. Future Enhancements

- [ ] AWS S3 integration with range requests
- [ ] Multiple MCAP file playback (merge timelines)
- [ ] Bookmark/annotation support
- [ ] Export time ranges
- [ ] Message search/filter
- [ ] Thumbnail previews on timeline
