// Message Processor Worker
// Handles deserialization, schema caching, and priority calculation

import { expose } from "comlink";
import type {
  WorkerMessage,
  ProcessedMessage,
  MessagePriority,
} from "../types";

class MessageProcessor {
  private schemaCache = new Map<string, unknown>();
  private messageCountByTopic = new Map<string, number>();
  private lastTimestampByTopic = new Map<string, number>();

  processMessage(message: WorkerMessage): ProcessedMessage {
    const start = performance.now();

    // Get or infer schema
    const schema =
      this.schemaCache.get(message.topic) || this.inferSchema(message.data);

    // Validate and transform
    const validatedData = this.validateAndTransform(message.data, schema);

    // Calculate priority based on topic
    const priority = this.calculatePriority(message.topic);

    // Track message frequency
    this.trackMessageFrequency(message.topic);

    return {
      id: message.id,
      topic: message.topic,
      data: validatedData,
      timestamp: message.timestamp,
      processingTime: performance.now() - start,
      priority,
    };
  }

  batchProcess(messages: WorkerMessage[]): ProcessedMessage[] {
    return messages.map((msg) => this.processMessage(msg));
  }

  cacheSchema(topic: string, schema: unknown): void {
    this.schemaCache.set(topic, schema);
  }

  getMessageRate(topic: string): number {
    return this.messageCountByTopic.get(topic) || 0;
  }

  private inferSchema(data: unknown): unknown {
    if (data === null || data === undefined) {
      return { type: "null" };
    }

    if (typeof data !== "object") {
      return { type: typeof data };
    }

    return {
      type: "object",
      structure: Object.keys(data as object),
    };
  }

  private validateAndTransform(data: unknown, schema: unknown): unknown {
    // Basic validation - in production, this would do more thorough type checking
    return data;
  }

  private calculatePriority(topic: string): MessagePriority {
    const lowerTopic = topic.toLowerCase();

    // High priority: visualization critical topics
    if (
      lowerTopic.includes("odom") ||
      lowerTopic.includes("/tf") ||
      lowerTopic.includes("camera") ||
      lowerTopic.includes("image") ||
      lowerTopic.includes("scan") ||
      lowerTopic.includes("pointcloud")
    ) {
      return "high";
    }

    // Medium priority: diagnostic/status topics
    if (
      lowerTopic.includes("diagnostics") ||
      lowerTopic.includes("status") ||
      lowerTopic.includes("battery")
    ) {
      return "medium";
    }

    return "low";
  }

  private trackMessageFrequency(topic: string): void {
    const count = this.messageCountByTopic.get(topic) || 0;
    this.messageCountByTopic.set(topic, count + 1);
    this.lastTimestampByTopic.set(topic, Date.now());
  }

  resetStats(): void {
    this.messageCountByTopic.clear();
    this.lastTimestampByTopic.clear();
  }
}

const processor = new MessageProcessor();
expose(processor);
