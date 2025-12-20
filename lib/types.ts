// Core types for the Foxglove-like prototype

export type MessagePriority = "high" | "medium" | "low";
export type BridgeType = "foxglove" | "rosbridge";

// Connection types
export interface ConnectionConfig {
  name: string;
  type: BridgeType;
  url: string;
  priority: number;
  reconnectInterval: number;
  maxReconnectAttempts: number;
}

export interface ConnectionState {
  isConnected: boolean;
  activeBridgeType: BridgeType | null;
  messageRate: number;
  latency: number;
  packetLoss: number;
  lastConnectedAt: number | null;
  reconnectAttempts: number;
}

// Message types
export interface RosMessage {
  id: string;
  topic: string;
  messageType: string;
  data: unknown;
  timestamp: number;
}

export interface WorkerMessage {
  id: string;
  topic: string;
  data: unknown;
  timestamp: number;
}

export interface ProcessedMessage {
  id: string;
  topic: string;
  data: unknown;
  timestamp: number;
  processingTime: number;
  priority: MessagePriority;
}

// Topic types
export interface TopicInfo {
  name: string;
  messageType: string;
  subscribed: boolean;
  messageCount: number;
  lastMessage: ProcessedMessage | null;
  messagesPerSecond: number;
}

// Cache types
export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
  lastAccessed: number;
}

export interface CacheConfig {
  maxMemoryMB: number;
  ttlMs: number;
  strategy: "LRU" | "LFU" | "FIFO";
}

// Buffer types
export interface BufferConfig {
  topicName: string;
  maxSize: number;
  flushInterval: number;
  priority: MessagePriority;
}

// Deduplication types
export interface DedupConfig {
  topicName: string;
  tolerance: number;
  keyFields?: string[];
}

// Subscription options
export interface SubscriptionOptions {
  throttleRate?: number;
  queueSize?: number;
  priority?: MessagePriority;
  cacheTTL?: number;
}
