// Worker Orchestrator
// Main thread coordinator for Web Workers using Comlink

import * as Comlink from "comlink";
import type { WorkerMessage, ProcessedMessage } from "../types";
import { PriorityQueue } from "../priorityQueue";

// Type for the wrapped worker
interface MessageProcessorAPI {
  processMessage(message: WorkerMessage): Promise<ProcessedMessage>;
  batchProcess(messages: WorkerMessage[]): Promise<ProcessedMessage[]>;
  cacheSchema(topic: string, schema: unknown): Promise<void>;
  getMessageRate(topic: string): Promise<number>;
  resetStats(): Promise<void>;
}

interface WorkerPool {
  processors: MessageProcessorAPI[];
  currentProcessorIndex: number;
}

class WorkerOrchestrator {
  private workerPool: WorkerPool | null = null;
  private messageQueue: PriorityQueue<ProcessedMessage>;
  private isInitialized = false;
  private processingCallbacks: Set<(message: ProcessedMessage) => void> =
    new Set();

  constructor() {
    this.messageQueue = new PriorityQueue<ProcessedMessage>(10000);
  }

  async initialize(workerCount: number = 2): Promise<void> {
    if (this.isInitialized || typeof window === "undefined") {
      return;
    }

    this.workerPool = {
      processors: [],
      currentProcessorIndex: 0,
    };

    // Create worker instances
    for (let i = 0; i < workerCount; i++) {
      try {
        const worker = new Worker(
          new URL("./messageProcessor.worker.ts", import.meta.url),
          { type: "module" }
        );
        const wrappedWorker = Comlink.wrap<MessageProcessorAPI>(worker);
        this.workerPool.processors.push(wrappedWorker);
      } catch (error) {
        console.error(`Failed to create worker ${i}:`, error);
      }
    }

    if (this.workerPool.processors.length === 0) {
      console.warn(
        "No workers created, falling back to main thread processing"
      );
    }

    this.isInitialized = true;
  }

  async processMessage(message: WorkerMessage): Promise<ProcessedMessage> {
    if (!this.workerPool || this.workerPool.processors.length === 0) {
      // Fallback to main thread processing
      return this.processMessageMainThread(message);
    }

    // Round-robin load balancing
    const processor =
      this.workerPool.processors[this.workerPool.currentProcessorIndex];
    this.workerPool.currentProcessorIndex =
      (this.workerPool.currentProcessorIndex + 1) %
      this.workerPool.processors.length;

    const processed = await processor.processMessage(message);

    // Add to priority queue
    this.messageQueue.enqueue(processed, processed.priority);

    // Notify callbacks
    this.processingCallbacks.forEach((cb) => cb(processed));

    return processed;
  }

  async processBatch(messages: WorkerMessage[]): Promise<ProcessedMessage[]> {
    if (!this.workerPool || this.workerPool.processors.length === 0) {
      return messages.map((msg) => this.processMessageMainThread(msg));
    }

    const processor = this.workerPool.processors[0];
    const processed = await processor.batchProcess(messages);

    // Add all to priority queue
    processed.forEach((msg) => {
      this.messageQueue.enqueue(msg, msg.priority);
      this.processingCallbacks.forEach((cb) => cb(msg));
    });

    return processed;
  }

  onMessage(callback: (message: ProcessedMessage) => void): () => void {
    this.processingCallbacks.add(callback);
    return () => this.processingCallbacks.delete(callback);
  }

  getQueueStats() {
    return this.messageQueue.getStats();
  }

  private processMessageMainThread(message: WorkerMessage): ProcessedMessage {
    const start = performance.now();
    const priority = this.calculatePriority(message.topic);

    return {
      id: message.id,
      topic: message.topic,
      data: message.data,
      timestamp: message.timestamp,
      processingTime: performance.now() - start,
      priority,
    };
  }

  private calculatePriority(topic: string): "high" | "medium" | "low" {
    const lowerTopic = topic.toLowerCase();
    if (
      lowerTopic.includes("odom") ||
      lowerTopic.includes("/tf") ||
      lowerTopic.includes("camera")
    ) {
      return "high";
    }
    if (lowerTopic.includes("diagnostics") || lowerTopic.includes("status")) {
      return "medium";
    }
    return "low";
  }

  terminate(): void {
    // Workers are automatically terminated when page unloads
    this.workerPool = null;
    this.isInitialized = false;
  }
}

// Singleton instance
export const orchestrator = new WorkerOrchestrator();
