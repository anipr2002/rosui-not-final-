# ROSUI Core Architecture

This document provides a comprehensive overview of the ROSUI application's architecture, designed for high-performance robotics dashboard visualization.

## High-Level Overview

```
┌────────────────────────────────────────────────────────┐
│              React Dashboard (page.tsx)                 │
└───────────────────┬────────────────────────────────────┘
                    │
    ┌───────────────┼───────────────┬────────────────┐
    ▼               ▼               ▼                ▼
┌────────┐   ┌──────────┐   ┌──────────┐   ┌────────────┐
│ Zustand│   │ Worker   │   │  Cache   │   │   Dedup    │
│ Stores │   │Orchestr. │   │  Manager │   │   Filter   │
└────────┘   └────┬─────┘   └──────────┘   └────────────┘
                  │
    ┌─────────────┴─────────────┐
    ▼                           ▼
┌───────────────┐   ┌──────────────────────┐
│  Web Worker   │   │   Priority Queue     │
│   (Comlink)   │   │   (High/Med/Low)     │
└───────────────┘   └──────────────────────┘
                  │
                  ▼
┌────────────────────────────────────────────────────────┐
│               Connection Manager                        │
│  ┌─────────────────────┐  ┌─────────────────────┐      │
│  │  Foxglove Bridge    │  │  Rosbridge          │      │
│  │  (Placeholder)      │  │  (Implemented)      │      │
│  └─────────────────────┘  └─────────────────────┘      │
└────────────────────────────────────────────────────────┘
```

---

## Core Components

### 1. Connection Manager

**Location:** [ConnectionManager.ts](file:///home/anipr2002/CODE/Main_Proj/rosui-repos/rosui-test/lib/connections/ConnectionManager.ts)

The Connection Manager handles all WebSocket communication with ROS using a dual-bridge strategy:

- **Rosbridge (Primary):** Fully implemented using `roslib` library
- **Foxglove Bridge (Planned):** Placeholder ready for `@tier4/roslibjs-foxglove`

**Key Features:**

- Automatic reconnection with configurable attempts
- Health monitoring via periodic pings
- Topic subscription with throttle rate control
- Event emitter pattern for connection state changes

```typescript
interface ConnectionConfig {
  name: string;
  type: "foxglove" | "rosbridge";
  url: string;
  priority: number;
  reconnectInterval: number;
  maxReconnectAttempts: number;
}
```

---

### 2. Web Workers with Comlink

**Location:**

- [orchestrator.ts](file:///home/anipr2002/CODE/Main_Proj/rosui-repos/rosui-test/lib/workers/orchestrator.ts)
- [messageProcessor.worker.ts](file:///home/anipr2002/CODE/Main_Proj/rosui-repos/rosui-test/lib/workers/messageProcessor.worker.ts)

The worker architecture offloads message processing off the main thread for better UI responsiveness.

#### Orchestrator

- Initializes and manages a pool of worker instances
- Round-robin load balancing across workers
- Falls back to main thread processing if workers fail
- Maintains a priority queue for processed messages

#### Message Processor Worker

- Schema inference and caching
- Priority calculation based on topic type
- Message frequency tracking
- Batch processing support

**Priority Classification:**
| Priority | Topics |
|----------|--------|
| High | `/odom`, `/tf`, `/camera`, `/image`, `/scan`, `/pointcloud` |
| Medium | `/diagnostics`, `/status`, `/battery` |
| Low | All other topics |

---

### 3. Priority Queue

**Location:** [priorityQueue.ts](file:///home/anipr2002/CODE/Main_Proj/rosui-repos/rosui-test/lib/priorityQueue.ts)

A binary-search-based priority queue that ensures high-priority messages (like TF transforms and odometry) are processed before lower-priority ones.

**Features:**

- O(log n) insertion using binary search
- Configurable max queue size (default: 10,000)
- Automatic eviction when capacity is reached
- Statistics tracking for queue composition

---

### 4. LRU Cache Manager

**Location:** [CacheManager.ts](file:///home/anipr2002/CODE/Main_Proj/rosui-repos/rosui-test/lib/cache/CacheManager.ts)

Provides intelligent caching with memory management:

**Configuration:**

- Max memory: 256MB default
- TTL: 5 minutes default
- Eviction strategy: LRU (Least Recently Used)

**Features:**

- Memory size estimation for cache entries
- Automatic 20% eviction on overflow
- TTL-based expiration
- Support for LRU, LFU, and FIFO strategies

---

### 5. Message Deduplicator

**Location:** [MessageDeduplicator.ts](file:///home/anipr2002/CODE/Main_Proj/rosui-repos/rosui-test/lib/deduplication/MessageDeduplicator.ts)

Filters out duplicate messages to reduce unnecessary processing and UI updates.

**Features:**

- Tolerance-based comparison for floating-point values (default: 0.0001)
- Deep object comparison
- Per-topic configuration with key field selection
- Statistics tracking (duplicate rate, counts)

---

### 6. Zustand Stores

#### Connection Store

**Location:** [connectionStore.ts](file:///home/anipr2002/CODE/Main_Proj/rosui-repos/rosui-test/lib/stores/connectionStore.ts)

Manages global connection state:

- Connection status and active bridge type
- Message rate and latency metrics
- Available topics list
- Reconnection attempt tracking

#### Message Store

**Location:** [messageStore.ts](file:///home/anipr2002/CODE/Main_Proj/rosui-repos/rosui-test/lib/stores/messageStore.ts)

Manages message subscriptions and history:

- Subscribed topics with metadata
- Message history (100 messages per topic)
- Total message count tracking

---

### 7. React Hook: `useRosSubscription`

**Location:** [useRosSubscription.ts](file:///home/anipr2002/CODE/Main_Proj/rosui-repos/rosui-test/hooks/useRosSubscription.ts)

A comprehensive React hook that integrates all architectural components:

```typescript
function useRosSubscription<T>(
  topic: string,
  messageType: string,
  options: UseRosSubscriptionOptions
): UseRosSubscriptionResult<T>;
```

**Integration Points:**

1. Registers topic with deduplicator
2. Subscribes via Connection Manager
3. Processes messages through Worker Orchestrator
4. Caches results via Cache Manager
5. Updates Zustand stores
6. Returns reactive data to component

---

## Data Flow

```mermaid
sequenceDiagram
    participant R as ROS/Rosbridge
    participant CM as Connection Manager
    participant D as Deduplicator
    participant W as Worker (Comlink)
    participant C as Cache
    participant S as Zustand Store
    participant UI as React Component

    R->>CM: WebSocket Message
    CM->>D: Check Duplicate
    alt Is Duplicate
        D-->>CM: Skip
    else Not Duplicate
        D->>W: Process Message
        W->>W: Infer Schema & Priority
        W->>C: Cache Result
        W->>S: Update Store
        S->>UI: Trigger Re-render
    end
```

---

## Type System

**Location:** [types.ts](file:///home/anipr2002/CODE/Main_Proj/rosui-repos/rosui-test/lib/types.ts)

Core interfaces that define the system's data structures:

| Type                  | Purpose                                 |
| --------------------- | --------------------------------------- |
| `ConnectionConfig`    | Bridge connection settings              |
| `ConnectionState`     | Runtime connection status               |
| `RosMessage`          | Raw incoming message                    |
| `WorkerMessage`       | Worker-bound message                    |
| `ProcessedMessage`    | Worker-processed message with priority  |
| `TopicInfo`           | Per-topic subscription metadata         |
| `CacheEntry`          | Cache item with TTL and access tracking |
| `DedupConfig`         | Deduplication configuration             |
| `SubscriptionOptions` | Hook subscription options               |

---

## Performance Targets

| Metric            | Target    | Implementation                                 |
| ----------------- | --------- | ---------------------------------------------- |
| Message Latency   | <50ms     | Web Workers, batching, deduplication           |
| CPU Usage         | <40% idle | Worker load balancing, selective subscriptions |
| Memory Usage      | <500MB    | LRU cache eviction                             |
| Message Rate      | >5000/sec | Buffering, priority queue                      |
| Reconnection Time | <3sec     | Health monitoring, exponential backoff         |

---

## File Structure

```
lib/
├── types.ts                          # Core TypeScript interfaces
├── priorityQueue.ts                  # Priority queue implementation
├── connections/
│   └── ConnectionManager.ts          # Dual bridge connection handling
├── workers/
│   ├── orchestrator.ts               # Worker pool management
│   └── messageProcessor.worker.ts    # Off-thread message processing
├── cache/
│   └── CacheManager.ts               # LRU cache with TTL
├── deduplication/
│   └── MessageDeduplicator.ts        # Duplicate message filtering
├── stores/
│   ├── connectionStore.ts            # Connection state (Zustand)
│   └── messageStore.ts               # Message/subscription state (Zustand)
└── buffer/
    └── MessageBuffer.ts              # Batch message buffering

hooks/
└── useRosSubscription.ts             # React hook for subscriptions
```

---

## Future Enhancements

1. **Foxglove Bridge Integration** - Replace placeholder with `@tier4/roslibjs-foxglove`
2. **IndexedDB Persistence** - For large message history storage
3. **3D Visualization** - Three.js/React Three Fiber integration
4. **Selective Subscription Manager** - CPU-based subscription throttling
5. **Performance Monitoring** - Real-time metrics dashboard
