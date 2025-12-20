// Message Buffer for high-frequency topics
// Batches messages and flushes based on size or interval

import type { BufferConfig, ProcessedMessage } from "../types";

type FlushCallback = (topicName: string, messages: unknown[]) => void;

export class MessageBuffer {
  private buffers = new Map<string, unknown[]>();
  private flushTimers = new Map<string, ReturnType<typeof setTimeout>>();
  private configs = new Map<string, BufferConfig>();
  private flushCallbacks = new Set<FlushCallback>();

  registerBuffer(config: BufferConfig): void {
    this.buffers.set(config.topicName, []);
    this.configs.set(config.topicName, config);
  }

  unregisterBuffer(topicName: string): void {
    const timer = this.flushTimers.get(topicName);
    if (timer) {
      clearTimeout(timer);
      this.flushTimers.delete(topicName);
    }
    this.buffers.delete(topicName);
    this.configs.delete(topicName);
  }

  add(topicName: string, message: unknown): void {
    const buffer = this.buffers.get(topicName);
    const config = this.configs.get(topicName);

    if (!buffer || !config) return;

    buffer.push(message);

    // Flush on max size
    if (buffer.length >= config.maxSize) {
      this.flush(topicName);
      return;
    }

    // Set or reset flush timer
    const existingTimer = this.flushTimers.get(topicName);
    if (existingTimer) {
      clearTimeout(existingTimer);
    }

    const timer = setTimeout(() => {
      this.flush(topicName);
    }, config.flushInterval);

    this.flushTimers.set(topicName, timer);
  }

  flush(topicName: string): void {
    const buffer = this.buffers.get(topicName);
    if (!buffer || buffer.length === 0) return;

    // Get all messages and clear buffer
    const messages = buffer.splice(0);

    // Clear timer
    const timer = this.flushTimers.get(topicName);
    if (timer) {
      clearTimeout(timer);
      this.flushTimers.delete(topicName);
    }

    // Notify callbacks
    this.flushCallbacks.forEach((callback) => {
      callback(topicName, messages);
    });
  }

  flushAll(): void {
    this.buffers.forEach((_, topicName) => {
      this.flush(topicName);
    });
  }

  onFlush(callback: FlushCallback): () => void {
    this.flushCallbacks.add(callback);
    return () => this.flushCallbacks.delete(callback);
  }

  getBufferSize(topicName: string): number {
    return this.buffers.get(topicName)?.length || 0;
  }

  getStats(): Map<string, { size: number; config: BufferConfig }> {
    const stats = new Map<string, { size: number; config: BufferConfig }>();
    this.buffers.forEach((buffer, topicName) => {
      const config = this.configs.get(topicName);
      if (config) {
        stats.set(topicName, { size: buffer.length, config });
      }
    });
    return stats;
  }

  clear(): void {
    this.flushTimers.forEach((timer) => clearTimeout(timer));
    this.flushTimers.clear();
    this.buffers.clear();
    this.configs.clear();
  }
}

// Singleton instance
export const messageBuffer = new MessageBuffer();
