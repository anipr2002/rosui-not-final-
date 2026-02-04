// lib/mcap/HttpRangeReadable.ts
// Implements MCAP's IReadable interface using HTTP range requests
// for efficient streaming of large remote MCAP files without loading into memory

import type { McapTypes } from "@mcap/core";

type IReadable = McapTypes.IReadable;

/**
 * Configuration options for HttpRangeReadable
 */
export interface HttpRangeReadableOptions {
  /** Optional cache for frequently accessed byte ranges */
  enableCache?: boolean;
  /** Maximum cache size in bytes (default: 50MB) */
  maxCacheSize?: number;
  /** Callback for progress updates during initialization */
  onProgress?: (phase: string, progress?: number) => void;
}

/**
 * A cached byte range entry
 */
interface CacheEntry {
  offset: bigint;
  data: Uint8Array;
  lastAccess: number;
}

/**
 * Implements MCAP's IReadable interface using HTTP range requests.
 *
 * Instead of downloading the entire file upfront, this class fetches
 * only the specific byte ranges needed on-demand. For a 3GB file, this
 * typically means:
 * - ~1KB for the header
 * - ~1-10MB for the footer/index
 * - Only the specific message chunks being played back
 *
 * This keeps browser memory usage low regardless of total file size.
 */
export class HttpRangeReadable implements IReadable {
  private url: string;
  private fileSize: bigint | null = null;
  private cache: Map<string, CacheEntry> = new Map();
  private totalCacheSize: number = 0;
  private options: Required<HttpRangeReadableOptions>;

  // Statistics for debugging
  private stats = {
    requests: 0,
    bytesDownloaded: 0,
    cacheHits: 0,
    cacheMisses: 0,
  };

  constructor(url: string, options: HttpRangeReadableOptions = {}) {
    this.url = url;
    this.options = {
      enableCache: options.enableCache ?? true,
      maxCacheSize: options.maxCacheSize ?? 50 * 1024 * 1024, // 50MB
      onProgress: options.onProgress ?? (() => {}),
    };
  }

  /**
   * Initialize the readable by fetching the file size.
   * Call this before using the reader.
   */
  async initialize(): Promise<void> {
    this.options.onProgress("Connecting to file...");

    try {
      // Use a range request for first byte to get total size
      // This is more reliable than HEAD for some CDNs
      const response = await fetch(this.url, {
        method: "GET",
        headers: {
          Range: "bytes=0-0",
        },
      });

      console.log(`[HttpRangeReadable] Response status: ${response.status}`);
      console.log(`[HttpRangeReadable] Response headers:`, {
        "content-range": response.headers.get("content-range"),
        "content-length": response.headers.get("content-length"),
        "accept-ranges": response.headers.get("accept-ranges"),
      });

      if (response.status === 206) {
        // Parse Content-Range: bytes 0-0/TOTAL_SIZE
        const contentRange = response.headers.get("content-range");
        console.log(
          `[HttpRangeReadable] Content-Range header: "${contentRange}"`
        );

        if (contentRange) {
          // Try multiple regex patterns
          // Format: "bytes 0-0/12345" or "bytes 0-0/12345" (with optional spaces)
          const match =
            contentRange.match(/bytes\s+\d+-\d+\/(\d+)/i) ||
            contentRange.match(/\/(\d+)$/);

          if (match && match[1]) {
            this.fileSize = BigInt(match[1]);
            console.log(
              `[HttpRangeReadable] File size: ${this.fileSize} bytes (${this.formatBytes(Number(this.fileSize))})`
            );
            this.options.onProgress(
              `File size: ${this.formatBytes(Number(this.fileSize))}`
            );
            return;
          } else {
            console.error(
              `[HttpRangeReadable] Failed to parse Content-Range: "${contentRange}"`
            );
          }
        } else {
          console.error(
            `[HttpRangeReadable] 206 response but no Content-Range header`
          );
        }
      } else if (response.ok) {
        // Server doesn't support range requests - fallback to content-length
        const contentLength = response.headers.get("content-length");
        if (contentLength) {
          this.fileSize = BigInt(contentLength);
          console.warn(
            "[HttpRangeReadable] Server may not support range requests. Large files may cause issues."
          );
          return;
        }
      }

      // If we get here, try a HEAD request as fallback
      console.log("[HttpRangeReadable] Trying HEAD request as fallback...");
      const headResponse = await fetch(this.url, { method: "HEAD" });
      const headContentLength = headResponse.headers.get("content-length");

      if (headContentLength) {
        this.fileSize = BigInt(headContentLength);
        console.log(
          `[HttpRangeReadable] Got file size from HEAD: ${this.fileSize} bytes`
        );
        this.options.onProgress(
          `File size: ${this.formatBytes(Number(this.fileSize))}`
        );
        return;
      }

      throw new Error(
        `Failed to determine file size. ` +
          `Range request status: ${response.status}, ` +
          `Content-Range: ${response.headers.get("content-range") || "none"}, ` +
          `Content-Length: ${response.headers.get("content-length") || "none"}`
      );
    } catch (error) {
      console.error("[HttpRangeReadable] Initialization failed:", error);
      throw error;
    }
  }

  /**
   * Get the total file size in bytes
   */
  async size(): Promise<bigint> {
    if (this.fileSize === null) {
      await this.initialize();
    }
    return this.fileSize!;
  }

  /**
   * Read bytes from the remote file at the specified offset.
   * Uses HTTP Range requests to fetch only the requested bytes.
   */
  async read(offset: bigint, size: bigint): Promise<Uint8Array> {
    if (this.fileSize === null) {
      await this.initialize();
    }

    const offsetNum = Number(offset);
    const sizeNum = Number(size);
    const endByte = offsetNum + sizeNum - 1;

    // Check cache first
    const cacheKey = `${offset}:${size}`;
    if (this.options.enableCache) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        cached.lastAccess = Date.now();
        this.stats.cacheHits++;
        return cached.data;
      }
      this.stats.cacheMisses++;
    }

    // Fetch the byte range
    const rangeHeader = `bytes=${offsetNum}-${endByte}`;

    try {
      const response = await fetch(this.url, {
        headers: {
          Range: rangeHeader,
        },
      });

      if (!response.ok && response.status !== 206) {
        throw new Error(
          `Range request failed: ${response.status} ${response.statusText}. ` +
            `Requested: ${rangeHeader}`
        );
      }

      const buffer = await response.arrayBuffer();
      const data = new Uint8Array(buffer);

      this.stats.requests++;
      this.stats.bytesDownloaded += data.length;

      // Log progress periodically (every 10 requests or every 1MB)
      if (
        this.stats.requests % 10 === 0 ||
        this.stats.bytesDownloaded % (1024 * 1024) < sizeNum
      ) {
        console.log(
          `[HttpRangeReadable] Stats - Requests: ${this.stats.requests}, ` +
            `Downloaded: ${this.formatBytes(this.stats.bytesDownloaded)}, ` +
            `Cache: ${this.stats.cacheHits}/${this.stats.cacheHits + this.stats.cacheMisses} hits`
        );
      }

      // Cache the result
      if (this.options.enableCache && sizeNum <= this.options.maxCacheSize) {
        this.addToCache(cacheKey, offset, data);
      }

      return data;
    } catch (error) {
      console.error(
        `[HttpRangeReadable] Read failed at offset ${offset}:`,
        error
      );
      throw error;
    }
  }

  /**
   * Add data to the cache, evicting old entries if necessary
   */
  private addToCache(key: string, offset: bigint, data: Uint8Array): void {
    // Evict old entries if cache is full
    while (
      this.totalCacheSize + data.length > this.options.maxCacheSize &&
      this.cache.size > 0
    ) {
      // Find and remove least recently used entry
      let oldestKey: string | null = null;
      let oldestTime = Infinity;

      for (const [k, entry] of this.cache.entries()) {
        if (entry.lastAccess < oldestTime) {
          oldestTime = entry.lastAccess;
          oldestKey = k;
        }
      }

      if (oldestKey) {
        const entry = this.cache.get(oldestKey);
        if (entry) {
          this.totalCacheSize -= entry.data.length;
          this.cache.delete(oldestKey);
        }
      }
    }

    // Add new entry
    const entry: CacheEntry = {
      offset,
      data,
      lastAccess: Date.now(),
    };
    this.cache.set(key, entry);
    this.totalCacheSize += data.length;
  }

  /**
   * Clear the cache
   */
  clearCache(): void {
    this.cache.clear();
    this.totalCacheSize = 0;
  }

  /**
   * Get statistics about the reader
   */
  getStats(): typeof this.stats & { cacheSize: number; cacheEntries: number } {
    return {
      ...this.stats,
      cacheSize: this.totalCacheSize,
      cacheEntries: this.cache.size,
    };
  }

  /**
   * Format bytes for display
   */
  private formatBytes(bytes: number): string {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  }
}
