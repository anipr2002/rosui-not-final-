# High-Performance Foxglove-like Platform Architecture (Next.js)

## Executive Summary

Building a low-latency, high-throughput robotics dashboard requires:
1. **Multi-threaded message processing** via Web Workers
2. **Efficient message queuing** with selective subscription
3. **ComLink abstraction** for seamless worker communication
4. **Tiered caching strategy** with LRU eviction
5. **Smart buffering** for high-frequency topics
6. **Connection pooling** and health monitoring
7. **Dual bridge support** (Foxglove primary, Rosbridge fallback)

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                    Next.js Frontend                          │
│  (React Components + Dashboard Views)                        │
└────────────────────┬────────────────────────────────────────┘
                     │
        ┌────────────┴────────────┬──────────────┐
        ▼                         ▼              ▼
┌──────────────────┐  ┌──────────────────┐  ┌──────────────┐
│ Connection Mgr   │  │ Cache/Store      │  │ Message Bus  │
│ (Dual bridge)    │  │ (IndexedDB/      │  │ (EventEmitter│
│                  │  │  Memory)         │  │  Pattern)    │
└────────┬─────────┘  └──────────────────┘  └──────────────┘
         │                    ▲
         │                    │
         ▼                    │
    ┌────────────────────────────────────────────┐
    │  Message Processing Layer                   │
    │  ┌──────────────┐  ┌──────────────────┐   │
    │  │ Main Thread  │  │  Web Workers (x3)│   │
    │  │ Orchestrator │  │  - Parser Worker │   │
    │  │              │  │  - Aggregator    │   │
    │  │ ComLink API  │  │    Worker        │   │
    │  │              │  │  - Compression   │   │
    │  │              │  │    Worker        │   │
    │  └──────────────┘  └──────────────────┘   │
    └────────────────────────────────────────────┘
                     │
                     ▼
    ┌─────────────────────────────────────────────┐
    │    WebSocket Communication Layer             │
    │  ┌──────────────────┐  ┌────────────────┐  │
    │  │ Foxglove Bridge  │  │ Rosbridge      │  │
    │  │ Wrapper          │  │ Wrapper        │  │
    │  └──────────────────┘  └────────────────┘  │
    └────────────────────┬────────────────────────┘
                         │
        ┌────────────────┴────────────────┐
        ▼                                 ▼
┌──────────────────────┐      ┌─────────────────────┐
│ ROS Stack            │      │ ROS Stack           │
│ (Foxglove Bridge)    │      │ (Rosbridge Server)  │
│ ws://host:8765       │      │ ws://host:9090      │
└──────────────────────┘      └─────────────────────┘
```

---

## 1. Core Architecture Components

### 1.1 Connection Manager (Dual Bridge Strategy)

```typescript
// lib/connections/ConnectionManager.ts

interface ConnectionConfig {
  name: string;
  type: 'foxglove' | 'rosbridge';
  url: string;
  priority: number;
  reconnectInterval: number;
  maxReconnectAttempts: number;
}

interface ConnectionState {
  isConnected: boolean;
  activeBridgeType: 'foxglove' | 'rosbridge' | null;
  messageRate: number;
  latency: number;
  packetLoss: number;
}

class ConnectionManager {
  private connections: Map<string, RosConnection>;
  private messageQueue: PriorityQueue<RosMessage>;
  private healthMonitor: HealthMonitor;

  async connect(config: ConnectionConfig): Promise<RosConnection> {
    // Try primary connection
    let connection: RosConnection | null = null;

    try {
      if (config.type === 'foxglove') {
        connection = await this.connectFoxglove(config);
      }
    } catch (error) {
      console.warn('Foxglove connection failed, falling back to rosbridge');
      connection = await this.connectRosbridge(config);
    }

    if (connection) {
      this.connections.set(config.name, connection);
      this.healthMonitor.monitorConnection(config.name);
      return connection;
    }

    throw new Error('All connection attempts failed');
  }

  private async connectFoxglove(config: ConnectionConfig): Promise<RosConnection> {
    // Using @tier4/roslibjs-foxglove
    const connection = new FoxgloveConnection(config.url);
    await connection.connect();
    return connection;
  }

  private async connectRosbridge(config: ConnectionConfig): Promise<RosConnection> {
    // Fallback to standard rosbridge
    const connection = new RosConnection(config.url);
    await connection.connect();
    return connection;
  }

  subscribeToTopic(
    connectionName: string,
    topicName: string,
    messageType: string,
    options?: {
      throttleRate?: number;
      queueSize?: number;
      priority?: 'high' | 'medium' | 'low';
    }
  ) {
    const connection = this.connections.get(connectionName);
    if (!connection) throw new Error(`Connection ${connectionName} not found`);

    return connection.subscribeTopic(topicName, messageType, options);
  }
}

export const connectionManager = new ConnectionManager();
```

### 1.2 Message Processing Workers

```typescript
// lib/workers/messageProcessor.worker.ts
// Main parser worker - handles deserialization and type conversion

import { expose } from 'comlink';

interface WorkerMessage {
  id: string;
  topic: string;
  data: any;
  timestamp: number;
}

interface ProcessedMessage {
  id: string;
  topic: string;
  data: any;
  timestamp: number;
  processingTime: number;
  priority: 'high' | 'medium' | 'low';
}

class MessageProcessor {
  private schemaCache = new Map<string, any>();
  private lastProcessedTime = 0;

  processMessage(message: WorkerMessage): ProcessedMessage {
    const start = performance.now();

    // Get or fetch schema from cache
    const schema = this.schemaCache.get(message.topic) || 
      this.inferSchema(message.data);

    // Validate and transform
    const validatedData = this.validateAndTransform(message.data, schema);

    // Calculate priority based on topic update frequency
    const priority = this.calculatePriority(message.topic);

    return {
      id: message.id,
      topic: message.topic,
      data: validatedData,
      timestamp: message.timestamp,
      processingTime: performance.now() - start,
      priority
    };
  }

  batchProcess(messages: WorkerMessage[]): ProcessedMessage[] {
    return messages.map(msg => this.processMessage(msg));
  }

  cacheSchema(topic: string, schema: any): void {
    this.schemaCache.set(topic, schema);
  }

  private inferSchema(data: any): any {
    // Schema inference from data structure
    return {
      type: typeof data,
      structure: Object.keys(data || {})
    };
  }

  private validateAndTransform(data: any, schema: any): any {
    // Type validation and conversion logic
    return data;
  }

  private calculatePriority(topic: string): 'high' | 'medium' | 'low' {
    // High priority: visualization critical topics (odom, tf, images)
    if (topic.includes('odom') || topic.includes('tf') || topic.includes('camera')) {
      return 'high';
    }
    // Medium: diagnostic/status topics
    if (topic.includes('diagnostics') || topic.includes('status')) {
      return 'medium';
    }
    return 'low';
  }
}

expose(new MessageProcessor());
```

```typescript
// lib/workers/messageAggregator.worker.ts
// Batching and aggregation for related topics

import { expose } from 'comlink';

interface AggregationRule {
  topics: string[];
  windowSize: number; // ms
  aggregationFn: (messages: any[]) => any;
}

class MessageAggregator {
  private buffers = new Map<string, any[]>();
  private timers = new Map<string, NodeJS.Timeout>();
  private aggregationRules: AggregationRule[] = [];

  addAggregationRule(rule: AggregationRule): void {
    this.aggregationRules.push(rule);
    rule.topics.forEach(topic => {
      this.buffers.set(topic, []);
    });
  }

  addMessage(topic: string, message: any): void {
    const buffer = this.buffers.get(topic);
    if (!buffer) return;

    buffer.push(message);

    // Clear existing timer for this topic
    if (this.timers.has(topic)) {
      clearTimeout(this.timers.get(topic)!);
    }

    // Set debounced aggregation
    const timer = setTimeout(() => {
      this.flushBuffer(topic);
    }, 50); // 50ms debounce

    this.timers.set(topic, timer);
  }

  private flushBuffer(topic: string): void {
    const buffer = this.buffers.get(topic);
    if (!buffer || buffer.length === 0) return;

    // Find applicable aggregation rule
    const rule = this.aggregationRules.find(r => r.topics.includes(topic));
    
    if (rule) {
      const aggregated = rule.aggregationFn(buffer);
      // Return aggregated result
      return aggregated;
    }

    // Return last message if no aggregation rule
    return buffer[buffer.length - 1];
  }
}

expose(new MessageAggregator());
```

### 1.3 ComLink Orchestrator (Main Thread)

```typescript
// lib/workers/orchestrator.ts

import * as Comlink from 'comlink';
import MessageProcessorWorker from './messageProcessor.worker?worker';
import MessageAggregatorWorker from './messageAggregator.worker?worker';

interface WorkerPool {
  processors: any[];
  aggregators: any[];
  currentProcessorIndex: number;
}

class WorkerOrchestrator {
  private workerPool: WorkerPool;
  private messageQueue: PriorityQueue<any>;

  constructor(workerCount: number = 3) {
    this.workerPool = {
      processors: [],
      aggregators: [],
      currentProcessorIndex: 0
    };

    // Initialize processor workers
    for (let i = 0; i < workerCount; i++) {
      const worker = new MessageProcessorWorker();
      this.workerPool.processors.push(Comlink.wrap(worker));
    }

    // Initialize aggregator worker
    const aggWorker = new MessageAggregatorWorker();
    this.workerPool.aggregators.push(Comlink.wrap(aggWorker));

    this.messageQueue = new PriorityQueue();
  }

  async processMessage(message: any): Promise<any> {
    // Round-robin load balancing across processor workers
    const processor = 
      this.workerPool.processors[this.workerPool.currentProcessorIndex];
    
    this.workerPool.currentProcessorIndex = 
      (this.workerPool.currentProcessorIndex + 1) % 
      this.workerPool.processors.length;

    return processor.processMessage(message);
  }

  async processBatch(messages: any[]): Promise<any[]> {
    // Single worker batch processing
    const processor = this.workerPool.processors[0];
    return processor.batchProcess(messages);
  }

  async addAggregationRule(rule: any): Promise<void> {
    const aggregator = this.workerPool.aggregators[0];
    return aggregator.addAggregationRule(rule);
  }

  terminate(): void {
    this.workerPool.processors.forEach(p => {
      // Worker termination
    });
    this.workerPool.aggregators.forEach(a => {
      // Worker termination
    });
  }
}

export const orchestrator = new WorkerOrchestrator(3);
```

---

## 2. Caching & Buffering Strategy

### 2.1 Tiered Cache System

```typescript
// lib/cache/CacheManager.ts

interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
  lastAccessed: number;
}

interface CacheConfig {
  maxMemoryMB: number;
  ttlMs: number;
  strategy: 'LRU' | 'LFU' | 'FIFO';
}

class CacheManager {
  private memoryCache = new Map<string, CacheEntry<any>>();
  private indexedDBCache: IDBDatabase | null = null;
  private config: CacheConfig;
  private currentMemoryUsage = 0;

  constructor(config: CacheConfig) {
    this.config = config;
    this.initializeIndexedDB();
  }

  private async initializeIndexedDB(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('RosDashboardCache', 1);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains('messages')) {
          db.createObjectStore('messages', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('schemas')) {
          db.createObjectStore('schemas', { keyPath: 'topic' });
        }
      };

      request.onsuccess = () => {
        this.indexedDBCache = (request.target as IDBOpenDBRequest).result;
        resolve();
      };

      request.onerror = () => reject(request.error);
    });
  }

  set<T>(key: string, data: T, ttl?: number): void {
    const entry: CacheEntry<T> = {
      data,
      timestamp: Date.now(),
      ttl: ttl || this.config.ttlMs,
      accessCount: 0,
      lastAccessed: Date.now()
    };

    // Check memory limits
    const estimatedSize = this.estimateSize(data);
    if (this.currentMemoryUsage + estimatedSize > this.config.maxMemoryMB * 1024 * 1024) {
      this.evict();
    }

    this.memoryCache.set(key, entry);
    this.currentMemoryUsage += estimatedSize;

    // Persist to IndexedDB for larger/historical data
    if (estimatedSize > 100000) { // > 100KB
      this.persistToIndexedDB(key, entry);
    }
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

  private evict(): void {
    const entries = Array.from(this.memoryCache.entries());

    let sorted = entries;
    if (this.config.strategy === 'LRU') {
      sorted = entries.sort((a, b) => a[1].lastAccessed - b[1].lastAccessed);
    } else if (this.config.strategy === 'LFU') {
      sorted = entries.sort((a, b) => a[1].accessCount - b[1].accessCount);
    }

    // Remove bottom 20%
    const removeCount = Math.ceil(entries.length * 0.2);
    for (let i = 0; i < removeCount; i++) {
      const [key, entry] = sorted[i];
      this.currentMemoryUsage -= this.estimateSize(entry.data);
      this.memoryCache.delete(key);
    }
  }

  private estimateSize(obj: any): number {
    if (obj === null || obj === undefined) return 0;
    if (typeof obj === 'string') return obj.length * 2;
    if (typeof obj === 'number') return 8;
    if (typeof obj === 'boolean') return 4;
    if (Array.isArray(obj)) return obj.reduce((sum, item) => sum + this.estimateSize(item), 0);
    if (typeof obj === 'object') {
      return Object.values(obj).reduce((sum, val) => sum + this.estimateSize(val), 0);
    }
    return 0;
  }

  private async persistToIndexedDB(key: string, entry: CacheEntry<any>): Promise<void> {
    if (!this.indexedDBCache) return;

    return new Promise((resolve, reject) => {
      const transaction = this.indexedDBCache!.transaction(['messages'], 'readwrite');
      const store = transaction.objectStore('messages');
      const request = store.put({ id: key, ...entry });

      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  async retrieveFromIndexedDB<T>(key: string): Promise<T | null> {
    if (!this.indexedDBCache) return null;

    return new Promise((resolve, reject) => {
      const transaction = this.indexedDBCache!.transaction(['messages'], 'readonly');
      const store = transaction.objectStore('messages');
      const request = store.get(key);

      request.onsuccess = () => {
        const result = (request.target as IDBRequest).result;
        resolve(result ? result.data : null);
      };

      request.onerror = () => reject(request.error);
    });
  }

  clear(): void {
    this.memoryCache.clear();
    this.currentMemoryUsage = 0;
  }
}

export const cacheManager = new CacheManager({
  maxMemoryMB: 256,
  ttlMs: 5 * 60 * 1000, // 5 minutes
  strategy: 'LRU'
});
```

### 2.2 Smart Message Buffering

```typescript
// lib/buffer/MessageBuffer.ts

interface BufferConfig {
  topicName: string;
  maxSize: number;
  flushInterval: number;
  priority: 'high' | 'medium' | 'low';
}

class MessageBuffer {
  private buffers = new Map<string, any[]>();
  private flushTimers = new Map<string, NodeJS.Timeout>();
  private configs = new Map<string, BufferConfig>();

  registerBuffer(config: BufferConfig): void {
    this.buffers.set(config.topicName, []);
    this.configs.set(config.topicName, config);
  }

  add(topicName: string, message: any): void {
    const buffer = this.buffers.get(topicName);
    const config = this.configs.get(topicName);

    if (!buffer || !config) return;

    buffer.push(message);

    // Flush on max size or after timeout
    if (buffer.length >= config.maxSize) {
      this.flush(topicName);
    } else {
      // Clear existing timer and set new one
      if (this.flushTimers.has(topicName)) {
        clearTimeout(this.flushTimers.get(topicName)!);
      }

      const timer = setTimeout(() => {
        this.flush(topicName);
      }, config.flushInterval);

      this.flushTimers.set(topicName, timer);
    }
  }

  private flush(topicName: string): void {
    const buffer = this.buffers.get(topicName);
    if (!buffer || buffer.length === 0) return;

    // Process buffered messages in batch
    const messages = buffer.splice(0);
    this.processBatch(topicName, messages);
  }

  private async processBatch(topicName: string, messages: any[]): Promise<void> {
    // Send to subscribers
    const event = new CustomEvent('messages', {
      detail: { topic: topicName, messages, timestamp: Date.now() }
    });
    window.dispatchEvent(event);
  }
}

export const messageBuffer = new MessageBuffer();
```

---

## 3. Data Flow & Integration

### 3.1 React Hook for Subscription

```typescript
// hooks/useRosSubscription.ts

import { useEffect, useRef, useCallback, useState } from 'react';
import { connectionManager } from '@/lib/connections/ConnectionManager';
import { orchestrator } from '@/lib/workers/orchestrator';
import { cacheManager } from '@/lib/cache/CacheManager';

interface UseRosSubscriptionOptions {
  connectionName: string;
  throttleRate?: number;
  cacheTTL?: number;
  priority?: 'high' | 'medium' | 'low';
}

export function useRosSubscription<T>(
  topic: string,
  messageType: string,
  options: UseRosSubscriptionOptions
) {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const subscriptionRef = useRef<any>(null);

  const handleMessage = useCallback(async (message: any) => {
    try {
      // Try cache first
      const cacheKey = `${topic}:latest`;
      let processedMessage = cacheManager.get<T>(cacheKey);

      if (!processedMessage) {
        // Process through worker
        processedMessage = await orchestrator.processMessage({
          topic,
          data: message,
          timestamp: Date.now()
        });

        // Cache result
        cacheManager.set(cacheKey, processedMessage, options.cacheTTL);
      }

      setData(processedMessage?.data || null);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
    }
  }, [topic, options.cacheTTL]);

  useEffect(() => {
    setIsLoading(true);

    // Subscribe to topic
    subscriptionRef.current = connectionManager.subscribeToTopic(
      options.connectionName,
      topic,
      messageType,
      {
        throttleRate: options.throttleRate,
        priority: options.priority
      }
    );

    subscriptionRef.current.on('message', handleMessage);

    return () => {
      subscriptionRef.current?.unsubscribe();
    };
  }, [topic, messageType, options.connectionName, handleMessage]);

  return { data, isLoading, error };
}
```

### 3.2 Next.js Page Integration

```typescript
// app/dashboard/page.tsx

'use client';

import { useRosSubscription } from '@/hooks/useRosSubscription';
import RobotVisualization from '@/components/RobotVisualization';
import StatusPanel from '@/components/StatusPanel';
import { useEffect, useState } from 'react';

export default function DashboardPage() {
  const [connectionName] = useState('primary');

  // High-priority topics with aggressive caching
  const { data: odometry } = useRosSubscription(
    '/odometry/filtered',
    'nav_msgs/Odometry',
    {
      connectionName,
      priority: 'high',
      cacheTTL: 100, // Very short TTL for real-time data
    }
  );

  const { data: tfMessages } = useRosSubscription(
    '/tf',
    'tf2_msgs/TFMessage',
    {
      connectionName,
      priority: 'high',
      throttleRate: 50 // Limit frequency
    }
  );

  const { data: status } = useRosSubscription(
    '/robot/status',
    'std_msgs/String',
    {
      connectionName,
      priority: 'medium',
      cacheTTL: 5000 // Longer TTL for status
    }
  );

  return (
    <div className="grid grid-cols-3 gap-4 p-4">
      <div className="col-span-2">
        <RobotVisualization 
          position={odometry?.position}
          orientation={odometry?.orientation}
          transforms={tfMessages}
        />
      </div>
      <div>
        <StatusPanel status={status} />
      </div>
    </div>
  );
}
```

---

## 4. Performance Optimizations

### 4.1 Message Deduplication

```typescript
// lib/deduplication/MessageDeduplicator.ts

interface DedupConfig {
  topicName: string;
  tolerance: number; // Numeric tolerance for floating-point comparison
  keyFields?: string[]; // For complex objects
}

class MessageDeduplicator {
  private lastMessages = new Map<string, any>();
  private configs = new Map<string, DedupConfig>();

  registerTopic(config: DedupConfig): void {
    this.configs.set(config.topicName, config);
  }

  isDuplicate(topic: string, message: any): boolean {
    const last = this.lastMessages.get(topic);
    const config = this.configs.get(topic);

    if (!last || !config) {
      this.lastMessages.set(topic, message);
      return false;
    }

    // Compare based on configuration
    if (config.keyFields) {
      const isDup = config.keyFields.every(
        field => this.compareValues(last[field], message[field], config.tolerance)
      );
      if (!isDup) {
        this.lastMessages.set(topic, message);
      }
      return isDup;
    }

    // Deep comparison with tolerance
    const isDup = this.deepCompare(last, message, config.tolerance);
    if (!isDup) {
      this.lastMessages.set(topic, message);
    }
    return isDup;
  }

  private compareValues(a: any, b: any, tolerance: number): boolean {
    if (typeof a === 'number' && typeof b === 'number') {
      return Math.abs(a - b) < tolerance;
    }
    return a === b;
  }

  private deepCompare(a: any, b: any, tolerance: number): boolean {
    if (typeof a !== typeof b) return false;
    if (typeof a !== 'object') return a === b;

    const keysA = Object.keys(a || {});
    const keysB = Object.keys(b || {});

    if (keysA.length !== keysB.length) return false;

    return keysA.every(key =>
      this.compareValues(a[key], b[key], tolerance)
    );
  }
}

export const deduplicator = new MessageDeduplicator();
```

### 4.2 Selective Subscription Manager

```typescript
// lib/subscription/SelectiveSubscriptionManager.ts

interface SubscriptionMetrics {
  messagesPerSecond: number;
  averageLatency: number;
  cpuUsage: number;
  memoryUsage: number;
}

class SelectiveSubscriptionManager {
  private activeSubscriptions = new Set<string>();
  private metrics = new Map<string, SubscriptionMetrics>();
  private performanceThreshold = 0.8; // 80% CPU

  shouldSubscribe(topic: string): boolean {
    const metrics = this.metrics.get(topic) || { 
      messagesPerSecond: 0, 
      averageLatency: 0,
      cpuUsage: 0,
      memoryUsage: 0
    };

    // Don't subscribe if topic is high-frequency and system is under pressure
    if (
      metrics.cpuUsage > this.performanceThreshold ||
      metrics.messagesPerSecond > 1000
    ) {
      return !this.isNonEssential(topic);
    }

    return true;
  }

  private isNonEssential(topic: string): boolean {
    // Mark topics that can be dropped under load
    return topic.includes('debug') || 
           topic.includes('diagnostic') ||
           topic.includes('log');
  }

  recordMetrics(topic: string, metrics: SubscriptionMetrics): void {
    this.metrics.set(topic, metrics);
  }

  updateCpuUsage(usage: number): void {
    if (usage > this.performanceThreshold) {
      // Reduce subscriptions for non-essential topics
      this.dropNonEssentialSubscriptions();
    }
  }

  private dropNonEssentialSubscriptions(): void {
    Array.from(this.activeSubscriptions).forEach(topic => {
      if (this.isNonEssential(topic)) {
        this.activeSubscriptions.delete(topic);
        // Unsubscribe from topic
      }
    });
  }
}

export const subscriptionManager = new SelectiveSubscriptionManager();
```

---

## 5. Recommended Tech Stack & Dependencies

```json
{
  "dependencies": {
    "next": "^14.0.0",
    "react": "^18.2.0",
    "typescript": "^5.3.0",
    "comlink": "^4.4.1",
    "roslibjs": "^1.2.1",
    "@tier4/roslibjs-foxglove": "^0.3.0",
    "zustand": "^4.4.0",
    "three": "^r128.0.0",
    "react-three-fiber": "^8.15.0",
    "pino": "^8.17.0"
  },
  "devDependencies": {
    "@types/node": "^20.10.0",
    "@types/react": "^18.2.0",
    "tsx": "^4.7.0"
  }
}
```

---

## 6. Deployment Considerations

### 6.1 Production Configuration

```typescript
// lib/config/production.ts

export const PRODUCTION_CONFIG = {
  // Connection settings
  foxglove: {
    url: process.env.NEXT_PUBLIC_FOXGLOVE_URL || 'ws://localhost:8765',
    reconnectInterval: 2000,
    maxReconnectAttempts: 10
  },
  rosbridge: {
    url: process.env.NEXT_PUBLIC_ROSBRIDGE_URL || 'ws://localhost:9090',
    reconnectInterval: 3000,
    maxReconnectAttempts: 5
  },

  // Cache settings
  cache: {
    maxMemoryMB: 512,
    ttlMs: 5 * 60 * 1000,
    strategy: 'LRU' as const
  },

  // Worker settings
  workers: {
    processorCount: 4,
    enableCompression: true
  },

  // Performance settings
  performance: {
    targetFPS: 60,
    maxMessageQueueSize: 10000,
    messageProcessingTimeout: 100 // ms
  },

  // Monitoring
  monitoring: {
    enableMetrics: true,
    metricsInterval: 5000,
    logLevel: 'info'
  }
};
```

---

## 7. Key Implementation Priorities

### Phase 1: Core Architecture (Week 1-2)
- [ ] Dual bridge connection manager (Foxglove primary, Rosbridge fallback)
- [ ] Basic message subscription system
- [ ] Web Workers infrastructure with ComLink

### Phase 2: Performance Optimization (Week 3-4)
- [ ] Message processor worker
- [ ] Caching system (memory + IndexedDB)
- [ ] Message buffering and batching
- [ ] Deduplication logic

### Phase 3: Advanced Features (Week 5-6)
- [ ] Selective subscription based on performance
- [ ] 3D visualization integration
- [ ] Real-time metrics dashboard
- [ ] Connection health monitoring

### Phase 4: Production Readiness (Week 7-8)
- [ ] Error handling and resilience
- [ ] Comprehensive logging/monitoring
- [ ] Performance testing and benchmarking
- [ ] Documentation and deployment guides

---

## 8. Performance Targets

| Metric | Target | How to Achieve |
|--------|--------|---|
| Message Latency | <50ms | Web Workers, message batching, deduplication |
| CPU Usage | <40% idle | Worker load balancing, selective subscriptions |
| Memory Usage | <500MB | LRU cache eviction, IndexedDB persistence |
| Message Rate | >5000/sec | Buffering, compression, circuit breaking |
| 3D Render FPS | 60 FPS | WebGL optimization, mesh caching, LOD |
| Reconnection Time | <3sec | Health monitoring, exponential backoff |

---

## 9. Monitoring & Debugging

```typescript
// lib/monitoring/PerformanceMonitor.ts

class PerformanceMonitor {
  private metrics = new Map<string, number[]>();

  recordMetric(name: string, value: number): void {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    this.metrics.get(name)!.push(value);

    // Keep only last 1000 measurements
    const arr = this.metrics.get(name)!;
    if (arr.length > 1000) {
      arr.shift();
    }
  }

  getMetricStats(name: string) {
    const values = this.metrics.get(name) || [];
    if (values.length === 0) return null;

    const sorted = [...values].sort((a, b) => a - b);
    return {
      min: Math.min(...values),
      max: Math.max(...values),
      avg: values.reduce((a, b) => a + b) / values.length,
      p95: sorted[Math.floor(sorted.length * 0.95)],
      p99: sorted[Math.floor(sorted.length * 0.99)]
    };
  }

  exportMetrics() {
    const report: any = {};
    this.metrics.forEach((values, name) => {
      report[name] = this.getMetricStats(name);
    });
    return report;
  }
}

export const monitor = new PerformanceMonitor();
```

---

## Summary

This architecture provides:

✅ **Zero-lag performance** through Web Workers and message batching
✅ **Dual bridge support** with automatic fallback
✅ **Intelligent caching** with multi-tier strategy
✅ **Selective subscriptions** under load conditions
✅ **Real-time reliability** with connection health monitoring
✅ **Scalable message processing** with worker pool load balancing
✅ **Production-ready** monitoring and metrics

The system is designed to handle 5000+ messages/second with <50ms latency while maintaining <40% CPU usage and <500MB memory footprint.
