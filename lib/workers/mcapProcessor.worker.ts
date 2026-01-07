// lib/workers/mcapProcessor.worker.ts
// Web Worker for processing MCAP files off the main thread

import { McapIndexedReader, McapTypes } from "@mcap/core";
import * as Comlink from "comlink";
import { loadDecompressHandlers } from "../mcap/decompressHandlers";
import { parse as parseRosMsgDef } from "@foxglove/rosmsg";
import { MessageReader } from "@foxglove/rosmsg-serialization";

// ==================== Types ====================

interface MessageIndexEntry {
  topic: string;
  timestamp: bigint; // nanoseconds
}

interface TopicInfo {
  topic: string;
  messageType: string;
  messageCount: number;
  encoding: string;
}

interface LoadResult {
  topics: TopicInfo[];
  startTime: string; // bigint serialized as string for Comlink transfer
  endTime: string; // bigint serialized as string for Comlink transfer
}

// ==================== MCAP Processor ====================

class McapProcessor {
  private reader: McapIndexedReader | null = null;
  private messageIndex: Map<string, MessageIndexEntry[]> = new Map();
  private topicInfo: TopicInfo[] = [];
  private channelsById: Map<number, McapTypes.Channel> = new Map();
  private schemasById: Map<number, McapTypes.Schema> = new Map();
  // Message readers by schema ID for ROS1 message deserialization
  private messageReadersBySchemaId: Map<number, MessageReader> = new Map();

  async loadFromArrayBuffer(buffer: ArrayBuffer): Promise<LoadResult> {
    console.log(
      `[McapProcessor] Loading MCAP file, size: ${buffer.byteLength} bytes`
    );

    // Create readable interface for McapIndexedReader
    const readable = {
      size: async () => BigInt(buffer.byteLength),
      read: async (offset: bigint, size: bigint) => {
        const start = Number(offset);
        const length = Number(size);
        return new Uint8Array(buffer, start, length);
      },
    };

    // Load decompression handlers for LZ4, ZSTD, BZ2 (async WASM initialization)
    console.log("[McapProcessor] Loading decompression handlers...");
    const decompressHandlers = await loadDecompressHandlers();
    console.log("[McapProcessor] Decompression handlers loaded");

    console.log("[McapProcessor] Initializing McapIndexedReader...");
    this.reader = await McapIndexedReader.Initialize({
      readable,
      decompressHandlers,
    });
    console.log("[McapProcessor] McapIndexedReader initialized");

    // Log chunk info to see compression types
    if (this.reader.chunkIndexes) {
      const compressionTypes = new Set<string>();
      for (const chunk of this.reader.chunkIndexes) {
        compressionTypes.add(chunk.compression || "none");
      }
      console.log(
        `[McapProcessor] Chunk compression types found: ${[...compressionTypes].join(", ") || "none"}`
      );
    }

    // Store channel and schema maps for later use
    this.channelsById = new Map(this.reader.channelsById);
    this.schemasById = new Map(this.reader.schemasById);

    console.log(
      `[McapProcessor] Found ${this.channelsById.size} channels, ${this.schemasById.size} schemas`
    );

    // Initialize message readers for ROS schemas
    this.initializeMessageReaders();

    // Build topic index
    return this.buildIndex();
  }

  /**
   * Initialize MessageReaders for each schema to enable proper deserialization
   */
  private initializeMessageReaders(): void {
    for (const [schemaId, schema] of this.schemasById.entries()) {
      try {
        // Only process ROS message definitions
        if (
          schema.encoding === "ros1msg" ||
          schema.encoding === "ros1" ||
          schema.encoding === "ros2msg" ||
          schema.encoding === "ros2idl"
        ) {
          const schemaText = new TextDecoder().decode(schema.data);
          const isRos2 =
            schema.encoding === "ros2msg" || schema.encoding === "ros2idl";
          const parsedDef = parseRosMsgDef(schemaText, { ros2: isRos2 });
          const reader = new MessageReader(parsedDef);
          this.messageReadersBySchemaId.set(schemaId, reader);
          console.log(
            `[McapProcessor] Created message reader for schema: ${schema.name} (${schema.encoding})`
          );
        }
      } catch (error) {
        console.warn(
          `[McapProcessor] Failed to create message reader for schema ${schema.name}:`,
          error
        );
      }
    }
    console.log(
      `[McapProcessor] Initialized ${this.messageReadersBySchemaId.size} message readers`
    );
  }

  async loadFromUrl(url: string): Promise<LoadResult> {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch MCAP: ${response.statusText}`);
    }
    const buffer = await response.arrayBuffer();
    return this.loadFromArrayBuffer(buffer);
  }

  private async buildIndex(): Promise<LoadResult> {
    if (!this.reader) throw new Error("Reader not initialized");

    // Use max signed 64-bit integer as initial value (larger than any ROS timestamp)
    let startTime = BigInt("9223372036854775807"); // 2^63 - 1
    let endTime = BigInt(0);

    // Clear previous data
    this.messageIndex.clear();
    this.topicInfo = [];

    // Build channel to topic mapping
    const channelIdToTopic = new Map<number, string>();

    // Index all channels (topics)
    for (const channel of this.channelsById.values()) {
      const schema = this.schemasById.get(channel.schemaId);

      channelIdToTopic.set(channel.id, channel.topic);

      this.topicInfo.push({
        topic: channel.topic,
        messageType: schema?.name ?? "unknown",
        messageCount: 0,
        encoding: channel.messageEncoding ?? schema?.encoding ?? "unknown",
      });
      this.messageIndex.set(channel.topic, []);
    }

    // Index all messages with error handling for compressed chunks
    let messageCount = 0;
    let errorCount = 0;
    try {
      for await (const message of this.reader.readMessages()) {
        const topic = channelIdToTopic.get(message.channelId);
        if (!topic) continue;

        const entry: MessageIndexEntry = {
          topic,
          timestamp: message.logTime,
        };

        this.messageIndex.get(topic)?.push(entry);

        if (message.logTime < startTime) startTime = message.logTime;
        if (message.logTime > endTime) endTime = message.logTime;

        // Update message count
        const info = this.topicInfo.find((t) => t.topic === topic);
        if (info) info.messageCount++;
        messageCount++;
      }
    } catch (error) {
      errorCount++;
      console.error(
        "[McapProcessor] Error reading messages (possibly decompression failure):",
        error
      );
      // If we got no messages at all, rethrow to signal the failure
      if (messageCount === 0) {
        throw new Error(
          `Failed to read MCAP messages: ${error instanceof Error ? error.message : String(error)}. ` +
            "If this is a compressed file, ensure LZ4 WASM loaded correctly."
        );
      }
      // Otherwise, continue with partial data
      console.warn(
        `[McapProcessor] Continuing with ${messageCount} messages indexed despite error`
      );
    }

    console.log(
      `[McapProcessor] Indexed ${messageCount} messages across ${this.topicInfo.length} topics` +
        (errorCount > 0 ? ` (${errorCount} errors)` : "")
    );

    // Handle empty bags (startTime was never updated from initial value)
    if (startTime === BigInt("9223372036854775807")) {
      startTime = BigInt(0);
    }

    // Convert bigint to string for Comlink serialization
    return {
      topics: this.topicInfo,
      startTime: startTime.toString(),
      endTime: endTime.toString(),
    };
  }

  async getMessagesInRange(
    topic: string,
    startNs: string | bigint,
    endNs: string | bigint
  ): Promise<Array<{ timestamp: string; data: unknown }>> {
    // Convert string to bigint if needed (for Comlink transfer)
    const startNsBigint =
      typeof startNs === "string" ? BigInt(startNs) : startNs;
    const endNsBigint = typeof endNs === "string" ? BigInt(endNs) : endNs;

    if (!this.reader) throw new Error("Reader not initialized");

    const messages: Array<{ timestamp: string; data: unknown }> = [];

    // Find channel for this topic
    let channelId: number | null = null;
    let schemaId: number | undefined;
    let encoding: string = "unknown";

    for (const channel of this.channelsById.values()) {
      if (channel.topic === topic) {
        channelId = channel.id;
        schemaId = channel.schemaId;
        const schema = this.schemasById.get(channel.schemaId);
        encoding = channel.messageEncoding ?? schema?.encoding ?? "unknown";
        break;
      }
    }

    if (channelId === null) return messages;

    try {
      for await (const message of this.reader.readMessages({
        topics: [topic],
        startTime: startNsBigint,
        endTime: endNsBigint,
      })) {
        // Decode message based on encoding and schema
        const decoded = this.decodeMessage(message.data, encoding, schemaId);
        messages.push({
          timestamp: message.logTime.toString(), // Convert bigint to string
          data: decoded,
        });
      }
    } catch (error) {
      console.error(
        `[McapProcessor] Error reading messages for topic ${topic}:`,
        error
      );
      // Re-throw with more context for debugging
      throw new Error(
        `Failed to read messages for ${topic}: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    return messages;
  }

  async getMessageAtTime(
    topic: string,
    timeNs: string | bigint
  ): Promise<{ timestamp: string; data: unknown } | null> {
    // Convert string to bigint if needed (for Comlink transfer)
    const timeNsBigint = typeof timeNs === "string" ? BigInt(timeNs) : timeNs;
    const index = this.messageIndex.get(topic);

    if (!index || index.length === 0) {
      return null;
    }

    // Binary search for closest message <= timeNs
    let left = 0;
    let right = index.length - 1;
    let result = -1;

    while (left <= right) {
      const mid = Math.floor((left + right) / 2);
      if (index[mid].timestamp <= timeNsBigint) {
        result = mid;
        left = mid + 1;
      } else {
        right = mid - 1;
      }
    }

    // If result is -1, the requested time is before the first message for this topic
    // In this case, return the first message instead of null (better UX for field discovery)
    if (result === -1) {
      result = 0;
    }

    try {
      const messages = await this.getMessagesInRange(
        topic,
        index[result].timestamp,
        index[result].timestamp
      );

      return messages[0] ?? null;
    } catch (error) {
      console.error(`[McapProcessor] Error in getMessagesInRange:`, error);
      return null;
    }
  }

  /**
   * Batch fetch messages for multiple topics at a given time.
   * This is a performance optimization to reduce worker round-trips from N to 1.
   * @param topics Array of topic names to fetch
   * @param timeNs Time in nanoseconds (string for Comlink transfer)
   * @returns Object mapping topic names to their messages (or null if no message)
   */
  async getMessagesAtTimeBatch(
    topics: string[],
    timeNs: string | bigint
  ): Promise<Record<string, { timestamp: string; data: unknown } | null>> {
    const timeNsBigint = typeof timeNs === "string" ? BigInt(timeNs) : timeNs;
    const results: Record<string, { timestamp: string; data: unknown } | null> =
      {};

    // Process all topics in parallel
    await Promise.all(
      topics.map(async (topic) => {
        const index = this.messageIndex.get(topic);

        if (!index || index.length === 0) {
          results[topic] = null;
          return;
        }

        // Binary search for closest message <= timeNs
        let left = 0;
        let right = index.length - 1;
        let resultIdx = -1;

        while (left <= right) {
          const mid = Math.floor((left + right) / 2);
          if (index[mid].timestamp <= timeNsBigint) {
            resultIdx = mid;
            left = mid + 1;
          } else {
            right = mid - 1;
          }
        }

        // If result is -1, use first message
        if (resultIdx === -1) {
          resultIdx = 0;
        }

        try {
          const messages = await this.getMessagesInRange(
            topic,
            index[resultIdx].timestamp,
            index[resultIdx].timestamp
          );
          results[topic] = messages[0] ?? null;
        } catch (error) {
          console.error(
            `[McapProcessor] Error fetching batch message for ${topic}:`,
            error
          );
          results[topic] = null;
        }
      })
    );

    return results;
  }

  getTopics(): TopicInfo[] {
    return this.topicInfo;
  }

  private decodeMessage(
    data: Uint8Array,
    encoding: string,
    schemaId?: number
  ): unknown {
    // First, try to use the schema-based message reader if available
    if (schemaId !== undefined) {
      const reader = this.messageReadersBySchemaId.get(schemaId);
      if (reader) {
        try {
          const decoded = reader.readMessage(data);
          return decoded;
        } catch (error) {
          console.warn(
            `[McapProcessor] Failed to decode with message reader, falling back:`,
            error
          );
          // Fall through to encoding-based decoding
        }
      }
    }

    // Handle different encodings as fallback
    switch (encoding.toLowerCase()) {
      case "ros1msg":
      case "ros1":
        // ROS1 messages should be decoded by the message reader above
        // If we get here, the schema-based decoding failed
        return {
          _encoding: encoding,
          _length: data.length,
          _error: "No message reader available for ROS1 message",
        };

      case "ros2msg":
      case "cdr":
        // CDR decoding - for now return raw data
        // TODO: Implement proper CDR decoding with schema
        return this.decodeCDR(data);

      case "json":
      case "jsonschema":
        try {
          const text = new TextDecoder().decode(data);
          return JSON.parse(text);
        } catch {
          return { _error: "Failed to parse JSON", _length: data.length };
        }

      case "protobuf":
        // Protobuf would require schema-based decoding
        return { _protobuf: true, _length: data.length };

      default:
        // Try JSON first, fallback to raw info
        try {
          const text = new TextDecoder().decode(data);
          return JSON.parse(text);
        } catch {
          return {
            _encoding: encoding,
            _length: data.length,
          };
        }
    }
  }

  private decodeCDR(data: Uint8Array): unknown {
    // Basic CDR header parsing
    // CDR has a 4-byte header: [encapsulation_kind (2), options (2)]
    if (data.length < 4) {
      return { _cdr: true, _length: data.length };
    }

    // For now, return metadata about the message
    // Full CDR decoding requires message schema parsing
    return {
      _cdr: true,
      _length: data.length,
    };
  }

  dispose(): void {
    this.reader = null;
    this.messageIndex.clear();
    this.topicInfo = [];
    this.channelsById.clear();
    this.schemasById.clear();
    this.messageReadersBySchemaId.clear();
  }
}

// Expose the processor via Comlink
Comlink.expose(new McapProcessor());

// Export type for main thread
export type McapProcessorAPI = McapProcessor;
