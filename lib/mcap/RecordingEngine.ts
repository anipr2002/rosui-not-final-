// lib/mcap/RecordingEngine.ts
// Manages MCAP recording with client-side message capture

import { McapWriter } from "@mcap/core";
import { connectionManager } from "@/lib/connections/ConnectionManager";

// ==================== Types ====================

export type RecordingStatus = "idle" | "recording" | "paused" | "stopped";

export interface TopicFieldInfo {
  name: string;
  type: string; // 'number', 'string', 'object', 'array', 'boolean', 'null'
  path: string; // dot-notation path like "pose.position.x"
}

export interface RecordingStats {
  messageCount: number;
  duration: number; // seconds
  estimatedSize: number; // bytes
  topicMessageCounts: Map<string, number>;
  topicFields: Map<string, TopicFieldInfo[]>; // fields discovered from first message
}

export interface TopicToRecord {
  topic: string;
  messageType: string;
}

type StatsCallback = (stats: RecordingStats) => void;
type StatusCallback = (status: RecordingStatus) => void;

// ==================== Recording Engine ====================

export class RecordingEngine {
  private writer: McapWriter | null = null;
  private buffer: Uint8Array[] = [];
  private status: RecordingStatus = "idle";
  private stats: RecordingStats = {
    messageCount: 0,
    duration: 0,
    estimatedSize: 0,
    topicMessageCounts: new Map(),
    topicFields: new Map(),
  };
  
  private topics: TopicToRecord[] = [];
  private channelIds: Map<string, number> = new Map();
  private schemaIds: Map<string, number> = new Map();
  private unsubscribeFns: Array<() => void> = [];
  
  private startTime: number = 0;
  private durationTimer: ReturnType<typeof setInterval> | null = null;
  
  private statsListeners: Set<StatsCallback> = new Set();
  private statusListeners: Set<StatusCallback> = new Set();
  
  private connectionName: string = "primary";
  private recordingFilename: string = "";

  // ==================== Getters ====================

  get currentStatus(): RecordingStatus {
    return this.status;
  }

  get currentStats(): RecordingStats {
    return { 
      ...this.stats, 
      topicMessageCounts: new Map(this.stats.topicMessageCounts),
      topicFields: new Map(this.stats.topicFields),
    };
  }

  get filename(): string {
    return this.recordingFilename;
  }

  // ==================== Configuration ====================

  setConnectionName(name: string): void {
    this.connectionName = name;
  }

  // ==================== Recording Lifecycle ====================

  async startRecording(topics: TopicToRecord[]): Promise<void> {
    if (this.status === "recording") {
      throw new Error("Already recording");
    }

    if (topics.length === 0) {
      throw new Error("No topics selected for recording");
    }

    // Reset state
    this.buffer = [];
    this.channelIds.clear();
    this.schemaIds.clear();
    this.topics = topics;
    this.stats = {
      messageCount: 0,
      duration: 0,
      estimatedSize: 0,
      topicMessageCounts: new Map(),
      topicFields: new Map(),
    };

    // Initialize topics message counts
    topics.forEach(t => this.stats.topicMessageCounts.set(t.topic, 0));

    // Generate filename with timestamp
    const now = new Date();
    const timestamp = now.toISOString().replace(/[:.]/g, "-").slice(0, 19);
    this.recordingFilename = `recording_${timestamp}.mcap`;

    // Create MCAP writer with memory buffer
    this.writer = new McapWriter({
      writable: {
        position: () => {
          return BigInt(this.buffer.reduce((acc, chunk) => acc + chunk.length, 0));
        },
        write: async (data: Uint8Array) => {
          this.buffer.push(new Uint8Array(data));
          this.stats.estimatedSize += data.length;
        },
      },
    });

    // Write MCAP header
    await this.writer.start({
      library: "rosui-recorder",
      profile: "ros2",
    });

    // Register schemas and channels for each topic
    let schemaId = 1;
    let channelId = 1;

    for (const topic of topics) {
      // Register schema with JSON schema encoding
      // We use "jsonschema" encoding so the playback processor knows to parse as JSON
      // and doesn't try to use ROS binary message readers
      const jsonSchema = JSON.stringify({
        type: "object",
        title: topic.messageType,
        description: `JSON-encoded ${topic.messageType} message`,
      });

      // Register schema (McapWriter assigns IDs automatically)
      const registeredSchema = await this.writer.registerSchema({
        name: topic.messageType,
        encoding: "jsonschema",
        data: new TextEncoder().encode(jsonSchema),
      });
      this.schemaIds.set(topic.messageType, registeredSchema);

      // Register channel (McapWriter assigns IDs automatically)
      const registeredChannel = await this.writer.registerChannel({
        schemaId: registeredSchema,
        topic: topic.topic,
        messageEncoding: "json",
        metadata: new Map(),
      });
      this.channelIds.set(topic.topic, registeredChannel);
    }

    // Subscribe to all topics
    this.subscribeToTopics();

    // Start duration timer
    this.startTime = Date.now();
    this.durationTimer = setInterval(() => {
      this.stats.duration = (Date.now() - this.startTime) / 1000;
      this.notifyStatsChange();
    }, 100);

    // Update status
    this.status = "recording";
    this.notifyStatusChange();
  }

  pauseRecording(): void {
    if (this.status !== "recording") {
      return;
    }

    // Stop duration timer but keep subscriptions
    if (this.durationTimer) {
      clearInterval(this.durationTimer);
      this.durationTimer = null;
    }

    this.status = "paused";
    this.notifyStatusChange();
  }

  resumeRecording(): void {
    if (this.status !== "paused") {
      return;
    }

    // Resume duration timer
    const pausedDuration = this.stats.duration;
    this.startTime = Date.now() - pausedDuration * 1000;
    this.durationTimer = setInterval(() => {
      this.stats.duration = (Date.now() - this.startTime) / 1000;
      this.notifyStatsChange();
    }, 100);

    this.status = "recording";
    this.notifyStatusChange();
  }

  async stopRecording(): Promise<Blob | null> {
    if (this.status === "idle") {
      return null;
    }

    // Stop duration timer
    if (this.durationTimer) {
      clearInterval(this.durationTimer);
      this.durationTimer = null;
    }

    // Unsubscribe from all topics
    this.unsubscribeFns.forEach((fn) => fn());
    this.unsubscribeFns = [];

    // Finalize MCAP file
    if (this.writer) {
      await this.writer.end();
      this.writer = null;
    }

    // Create blob from buffer - Uint8Array is a valid BlobPart
    const blob = new Blob(this.buffer as BlobPart[], { type: "application/octet-stream" });

    // Update final stats
    this.stats.estimatedSize = blob.size;
    this.notifyStatsChange();

    // Update status
    this.status = "stopped";
    this.notifyStatusChange();

    return blob;
  }

  reset(): void {
    // Clean up any active recording
    if (this.durationTimer) {
      clearInterval(this.durationTimer);
      this.durationTimer = null;
    }
    this.unsubscribeFns.forEach((fn) => fn());
    this.unsubscribeFns = [];

    // Reset state
    this.writer = null;
    this.buffer = [];
    this.channelIds.clear();
    this.schemaIds.clear();
    this.topics = [];
    this.stats = {
      messageCount: 0,
      duration: 0,
      estimatedSize: 0,
      topicMessageCounts: new Map(),
      topicFields: new Map(),
    };
    this.recordingFilename = "";
    
    this.status = "idle";
    this.notifyStatusChange();
    this.notifyStatsChange();
  }

  // ==================== Topic Subscription ====================

  private subscribeToTopics(): void {
    for (const topic of this.topics) {
      try {
        const unsubscribe = connectionManager.subscribeToTopic(
          this.connectionName,
          topic.topic,
          topic.messageType,
          (message: unknown) => this.handleMessage(topic.topic, message),
          { throttleRate: 0, queueSize: 100 }
        );
        this.unsubscribeFns.push(unsubscribe);
      } catch (error) {
        console.error(`Failed to subscribe to ${topic.topic}:`, error);
      }
    }
  }

  private async handleMessage(topic: string, message: unknown): Promise<void> {
    if (this.status !== "recording" || !this.writer) {
      return;
    }

    const channelId = this.channelIds.get(topic);
    if (channelId === undefined) {
      return;
    }

    try {
      // Extract fields from the first message of each topic
      if (!this.stats.topicFields.has(topic)) {
        const fields = this.extractFields(message);
        this.stats.topicFields.set(topic, fields);
        this.notifyStatsChange(); // Notify immediately when fields are discovered
      }

      // Serialize message as JSON
      const messageData = new TextEncoder().encode(JSON.stringify(message));

      // Get current time in nanoseconds
      const timestampNs = BigInt(Date.now()) * BigInt(1_000_000);

      // Write message to MCAP
      await this.writer.addMessage({
        channelId,
        sequence: this.stats.messageCount,
        logTime: timestampNs,
        publishTime: timestampNs,
        data: messageData,
      });

      // Update stats
      this.stats.messageCount++;
      const topicCount = this.stats.topicMessageCounts.get(topic) ?? 0;
      this.stats.topicMessageCounts.set(topic, topicCount + 1);
      this.stats.estimatedSize += messageData.length + 24; // Approximate overhead

      // Notify on every 10th message to reduce update frequency
      if (this.stats.messageCount % 10 === 0) {
        this.notifyStatsChange();
      }
    } catch (error) {
      console.error(`Error writing message for ${topic}:`, error);
    }
  }

  // ==================== Field Extraction ====================

  /**
   * Extract field information from a message object
   * Recursively traverses the object to discover all fields
   */
  private extractFields(obj: unknown, prefix: string = "", maxDepth: number = 4): TopicFieldInfo[] {
    const fields: TopicFieldInfo[] = [];
    
    if (maxDepth <= 0 || obj === null || obj === undefined) {
      return fields;
    }

    if (typeof obj !== "object") {
      return fields;
    }

    // Handle arrays - extract fields from first element if it's an object
    if (Array.isArray(obj)) {
      if (obj.length > 0 && typeof obj[0] === "object" && obj[0] !== null) {
        const arrayFields = this.extractFields(obj[0], prefix ? `${prefix}[0]` : "[0]", maxDepth - 1);
        fields.push(...arrayFields);
      }
      return fields;
    }

    // Handle objects
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      const path = prefix ? `${prefix}.${key}` : key;
      const valueType = this.getFieldType(value);

      fields.push({
        name: key,
        type: valueType,
        path,
      });

      // Recursively extract nested object fields
      if (valueType === "object" && value !== null) {
        const nestedFields = this.extractFields(value, path, maxDepth - 1);
        fields.push(...nestedFields);
      } else if (valueType === "array" && Array.isArray(value) && value.length > 0) {
        // For arrays of objects, extract fields from first element
        if (typeof value[0] === "object" && value[0] !== null) {
          const arrayFields = this.extractFields(value[0], `${path}[0]`, maxDepth - 1);
          fields.push(...arrayFields);
        }
      }
    }

    return fields;
  }

  private getFieldType(value: unknown): string {
    if (value === null) return "null";
    if (Array.isArray(value)) return "array";
    return typeof value;
  }

  // ==================== Event Listeners ====================

  onStatsChange(callback: StatsCallback): () => void {
    this.statsListeners.add(callback);
    // Immediately emit current stats
    callback(this.currentStats);
    return () => this.statsListeners.delete(callback);
  }

  onStatusChange(callback: StatusCallback): () => void {
    this.statusListeners.add(callback);
    // Immediately emit current status
    callback(this.status);
    return () => this.statusListeners.delete(callback);
  }

  private notifyStatsChange(): void {
    const statsCopy = this.currentStats;
    this.statsListeners.forEach((listener) => listener(statsCopy));
  }

  private notifyStatusChange(): void {
    this.statusListeners.forEach((listener) => listener(this.status));
  }

  // ==================== Cleanup ====================

  dispose(): void {
    this.reset();
    this.statsListeners.clear();
    this.statusListeners.clear();
  }
}

// Singleton instance
export const recordingEngine = new RecordingEngine();
