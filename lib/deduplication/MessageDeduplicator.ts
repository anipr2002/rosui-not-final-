// Message Deduplicator
// Skips duplicate messages based on deep comparison with tolerance

import type { DedupConfig } from "../types";

export class MessageDeduplicator {
  private lastMessages = new Map<string, unknown>();
  private configs = new Map<string, DedupConfig>();
  private duplicateCount = 0;
  private totalCount = 0;

  registerTopic(config: DedupConfig): void {
    this.configs.set(config.topicName, config);
  }

  unregisterTopic(topicName: string): void {
    this.configs.delete(topicName);
    this.lastMessages.delete(topicName);
  }

  isDuplicate(topic: string, message: unknown): boolean {
    this.totalCount++;

    const last = this.lastMessages.get(topic);
    const config = this.configs.get(topic);

    if (!last) {
      this.lastMessages.set(topic, message);
      return false;
    }

    const tolerance = config?.tolerance || 0.0001;
    const keyFields = config?.keyFields;

    let isDup: boolean;

    if (keyFields && keyFields.length > 0) {
      // Compare only specific fields
      isDup = keyFields.every((field) =>
        this.compareValues(
          this.getNestedValue(last, field),
          this.getNestedValue(message, field),
          tolerance
        )
      );
    } else {
      // Deep comparison
      isDup = this.deepCompare(last, message, tolerance);
    }

    if (!isDup) {
      this.lastMessages.set(topic, message);
    } else {
      this.duplicateCount++;
    }

    return isDup;
  }

  private getNestedValue(obj: unknown, path: string): unknown {
    const parts = path.split(".");
    let current: unknown = obj;

    for (const part of parts) {
      if (current === null || current === undefined) return undefined;
      current = (current as Record<string, unknown>)[part];
    }

    return current;
  }

  private compareValues(a: unknown, b: unknown, tolerance: number): boolean {
    if (a === b) return true;
    if (a === null || a === undefined || b === null || b === undefined) {
      return a === b;
    }

    if (typeof a === "number" && typeof b === "number") {
      return Math.abs(a - b) < tolerance;
    }

    return a === b;
  }

  private deepCompare(a: unknown, b: unknown, tolerance: number): boolean {
    if (typeof a !== typeof b) return false;
    if (a === null || b === null) return a === b;
    if (typeof a !== "object") return this.compareValues(a, b, tolerance);

    const objA = a as Record<string, unknown>;
    const objB = b as Record<string, unknown>;

    const keysA = Object.keys(objA);
    const keysB = Object.keys(objB);

    if (keysA.length !== keysB.length) return false;

    return keysA.every((key) =>
      this.deepCompare(objA[key], objB[key], tolerance)
    );
  }

  getStats(): {
    duplicateRate: number;
    duplicateCount: number;
    totalCount: number;
  } {
    return {
      duplicateRate:
        this.totalCount > 0 ? this.duplicateCount / this.totalCount : 0,
      duplicateCount: this.duplicateCount,
      totalCount: this.totalCount,
    };
  }

  reset(): void {
    this.lastMessages.clear();
    this.duplicateCount = 0;
    this.totalCount = 0;
  }
}

// Singleton instance
export const deduplicator = new MessageDeduplicator();
