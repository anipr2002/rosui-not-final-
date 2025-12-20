// LRU Cache Manager with memory limits and TTL

import type { CacheEntry, CacheConfig } from "../types";

export class CacheManager {
  private memoryCache = new Map<string, CacheEntry<unknown>>();
  private config: CacheConfig;
  private currentMemoryUsage = 0;

  constructor(config: CacheConfig) {
    this.config = config;
  }

  set<T>(key: string, data: T, ttl?: number): void {
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.config.ttlMs,
      accessCount: 0,
      lastAccessed: Date.now(),
    };

    // Check memory limits
    const estimatedSize = this.estimateSize(data);
    const maxBytes = this.config.maxMemoryMB * 1024 * 1024;

    if (this.currentMemoryUsage + estimatedSize > maxBytes) {
      this.evict();
    }

    this.memoryCache.set(key, entry as CacheEntry<unknown>);
    this.currentMemoryUsage += estimatedSize;
  }

  get<T>(key: string): T | null {
    const entry = this.memoryCache.get(key);
    if (!entry) return null;

    // Check TTL
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.memoryCache.delete(key);
      return null;
    }

    // Update access info
    entry.accessCount++;
    entry.lastAccessed = Date.now();

    return entry.data as T;
  }

  has(key: string): boolean {
    const entry = this.memoryCache.get(key);
    if (!entry) return false;

    // Check TTL
    if (Date.now() - entry.timestamp > entry.ttl) {
      this.memoryCache.delete(key);
      return false;
    }

    return true;
  }

  delete(key: string): boolean {
    const entry = this.memoryCache.get(key);
    if (entry) {
      this.currentMemoryUsage -= this.estimateSize(entry.data);
      return this.memoryCache.delete(key);
    }
    return false;
  }

  private evict(): void {
    const entries = Array.from(this.memoryCache.entries());

    let sorted = entries;
    if (this.config.strategy === "LRU") {
      sorted = entries.sort((a, b) => a[1].lastAccessed - b[1].lastAccessed);
    } else if (this.config.strategy === "LFU") {
      sorted = entries.sort((a, b) => a[1].accessCount - b[1].accessCount);
    }
    // FIFO uses natural order

    // Remove bottom 20%
    const removeCount = Math.ceil(entries.length * 0.2);
    for (let i = 0; i < removeCount && i < sorted.length; i++) {
      const [key, entry] = sorted[i];
      this.currentMemoryUsage -= this.estimateSize(entry.data);
      this.memoryCache.delete(key);
    }
  }

  private estimateSize(obj: unknown): number {
    if (obj === null || obj === undefined) return 0;
    if (typeof obj === "string") return obj.length * 2;
    if (typeof obj === "number") return 8;
    if (typeof obj === "boolean") return 4;
    if (Array.isArray(obj)) {
      return obj.reduce((sum, item) => sum + this.estimateSize(item), 0);
    }
    if (typeof obj === "object") {
      return Object.values(obj as object).reduce(
        (sum, val) => sum + this.estimateSize(val),
        0
      );
    }
    return 0;
  }

  clear(): void {
    this.memoryCache.clear();
    this.currentMemoryUsage = 0;
  }

  getStats(): { size: number; memoryUsage: number; maxMemory: number } {
    return {
      size: this.memoryCache.size,
      memoryUsage: this.currentMemoryUsage,
      maxMemory: this.config.maxMemoryMB * 1024 * 1024,
    };
  }
}

// Singleton instance with default config
export const cacheManager = new CacheManager({
  maxMemoryMB: 256,
  ttlMs: 5 * 60 * 1000, // 5 minutes
  strategy: "LRU",
});
