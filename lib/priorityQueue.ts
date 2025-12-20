// Priority Queue implementation for message processing
// High priority messages are processed before medium and low

import { MessagePriority, ProcessedMessage } from "./types";

interface QueueItem<T> {
  data: T;
  priority: number; // 0 = high, 1 = medium, 2 = low
  timestamp: number;
}

const PRIORITY_MAP: Record<MessagePriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export class PriorityQueue<T> {
  private items: QueueItem<T>[] = [];
  private maxSize: number;

  constructor(maxSize: number = 10000) {
    this.maxSize = maxSize;
  }

  enqueue(data: T, priority: MessagePriority = "medium"): void {
    const item: QueueItem<T> = {
      data,
      priority: PRIORITY_MAP[priority],
      timestamp: Date.now(),
    };

    // If at max size, remove lowest priority oldest item
    if (this.items.length >= this.maxSize) {
      this.dequeue(); // Remove from front (will be processed)
    }

    // Binary search to find insertion point (maintain sorted order)
    let left = 0;
    let right = this.items.length;

    while (left < right) {
      const mid = Math.floor((left + right) / 2);
      if (this.items[mid].priority <= item.priority) {
        left = mid + 1;
      } else {
        right = mid;
      }
    }

    this.items.splice(left, 0, item);
  }

  dequeue(): T | undefined {
    const item = this.items.shift();
    return item?.data;
  }

  peek(): T | undefined {
    return this.items[0]?.data;
  }

  isEmpty(): boolean {
    return this.items.length === 0;
  }

  size(): number {
    return this.items.length;
  }

  clear(): void {
    this.items = [];
  }

  // Get all items of a specific priority
  getByPriority(priority: MessagePriority): T[] {
    const numericPriority = PRIORITY_MAP[priority];
    return this.items
      .filter((item) => item.priority === numericPriority)
      .map((item) => item.data);
  }

  // Get stats about queue composition
  getStats(): { high: number; medium: number; low: number; total: number } {
    let high = 0;
    let medium = 0;
    let low = 0;

    for (const item of this.items) {
      if (item.priority === 0) high++;
      else if (item.priority === 1) medium++;
      else low++;
    }

    return { high, medium, low, total: this.items.length };
  }
}

// Singleton instance for message processing
export const messageQueue = new PriorityQueue<ProcessedMessage>(10000);
