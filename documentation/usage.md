# ROSUI Usage Guide

This guide explains how to efficiently use the ROS connection system for building visualizations like plots, rqt tools, TF tree graphs, and other real-time data displays.

---

## Quick Start

### 1. Basic Topic Subscription

The simplest way to subscribe to a ROS topic is using the `useRosSubscription` hook:

```typescript
import { useRosSubscription } from "@/hooks/useRosSubscription";

function OdometryDisplay() {
  const { data, isLoading, error, messageCount } =
    useRosSubscription<OdometryMessage>("/odom", "nav_msgs/Odometry", {
      connectionName: "primary",
    });

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <div>
      <p>Position X: {data?.pose?.pose?.position?.x}</p>
      <p>Messages received: {messageCount}</p>
    </div>
  );
}
```

---

## Non-Blocking Subscription Patterns

### Pattern 1: High-Frequency Topics with Throttling

For topics that publish at high rates (e.g., `/tf` at 100Hz), use throttling to prevent UI overload:

```typescript
const { data } = useRosSubscription("/tf", "tf2_msgs/TFMessage", {
  connectionName: "primary",
  throttleRate: 30, // Max 30 updates per second
  priority: "high", // Ensure priority processing
  enableDeduplication: true,
  dedupTolerance: 0.001, // Skip if changes < 0.001
});
```

### Pattern 2: Plot Data with Caching

For plotting historical data, leverage caching to avoid redundant processing:

```typescript
const { data, lastUpdated } = useRosSubscription(
  "/robot/battery_voltage",
  "std_msgs/Float32",
  {
    connectionName: "primary",
    cacheTTL: 100, // Cache for 100ms
    priority: "medium",
    enableDeduplication: true,
  }
);

// Store in plot buffer
useEffect(() => {
  if (data !== null && lastUpdated) {
    addToPlotBuffer({ timestamp: lastUpdated, value: data.data });
  }
}, [data, lastUpdated]);
```

### Pattern 3: Background Topics (Non-Critical)

For diagnostic or logging topics that don't need immediate display:

```typescript
const { data } = useRosSubscription("/rosout", "rcl_interfaces/Log", {
  connectionName: "primary",
  priority: "low", // Process after high/medium
  throttleRate: 5, // Only 5 updates/second
  enableDeduplication: true,
});
```

---

## Multiple Subscriptions (Efficient Patterns)

### ❌ Bad: Many Independent Hooks

```typescript
// DON'T DO THIS - Creates many separate subscriptions
function BadExample() {
  const odom = useRosSubscription("/odom", "nav_msgs/Odometry", opts);
  const tf = useRosSubscription("/tf", "tf2_msgs/TFMessage", opts);
  const scan = useRosSubscription("/scan", "sensor_msgs/LaserScan", opts);
  const camera = useRosSubscription("/camera/image", "sensor_msgs/Image", opts);
  const imu = useRosSubscription("/imu", "sensor_msgs/Imu", opts);
  // Each hook manages its own subscription independently
}
```

### ✅ Good: Grouped Subscription Manager

```typescript
// Use a custom hook that manages multiple related subscriptions
function useRobotVisualization(connectionName: string) {
  // Group related high-frequency topics
  const odom = useRosSubscription("/odom", "nav_msgs/Odometry", {
    connectionName,
    priority: "high",
    throttleRate: 30,
    enableDeduplication: true,
  });

  const tf = useRosSubscription("/tf", "tf2_msgs/TFMessage", {
    connectionName,
    priority: "high",
    throttleRate: 50, // TF can be slightly faster
    enableDeduplication: true,
    dedupTolerance: 0.0001,
  });

  // Lower priority for less critical data
  const diagnostics = useRosSubscription(
    "/diagnostics",
    "diagnostic_msgs/DiagnosticArray",
    {
      connectionName,
      priority: "low",
      throttleRate: 2, // Only 2 updates/second
    }
  );

  return { odom, tf, diagnostics };
}
```

---

## Direct Connection Manager Usage

For advanced use cases (e.g., building custom visualization tools), use the Connection Manager directly:

### Subscribing Outside React

```typescript
import { connectionManager } from "@/lib/connections/ConnectionManager";

// Subscribe with callback
const unsubscribe = connectionManager.subscribeToTopic(
  "primary",
  "/scan",
  "sensor_msgs/LaserScan",
  (message) => {
    // Process message - this runs on main thread
    processLaserScan(message);
  },
  {
    throttleRate: 20,
    priority: "high",
  }
);

// Later, unsubscribe
unsubscribe();
```

### Fetching Available Topics

```typescript
import { connectionManager } from "@/lib/connections/ConnectionManager";

async function refreshTopicList() {
  const { topics, types } = await connectionManager.getTopics("primary");

  // topics: ['/odom', '/tf', '/camera/image']
  // types: ['nav_msgs/Odometry', 'tf2_msgs/TFMessage', 'sensor_msgs/Image']
}
```

---

## Worker-Based Processing

For compute-intensive message parsing, use the orchestrator directly:

```typescript
import { orchestrator } from "@/lib/workers/orchestrator";

// Initialize workers (call once at app startup)
await orchestrator.initialize(2); // 2 worker threads

// Process a message through workers
const processed = await orchestrator.processMessage({
  id: "msg-123",
  topic: "/pointcloud",
  data: largePointCloudData,
  timestamp: Date.now(),
});

console.log(processed.processingTime); // Time spent in worker
console.log(processed.priority); // 'high' | 'medium' | 'low'
```

---

## Deduplication Strategies

### Per-Topic Configuration

```typescript
import { deduplicator } from "@/lib/deduplication/MessageDeduplicator";

// Register topic with specific tolerance
deduplicator.registerTopic({
  topicName: "/odom",
  tolerance: 0.001, // Ignore changes < 0.001
  keyFields: ["pose.pose.position.x", "pose.pose.position.y"], // Only compare these
});

// Check duplicate rate
const stats = deduplicator.getStats();
console.log(`Duplicate rate: ${(stats.duplicateRate * 100).toFixed(1)}%`);
```

### Key Fields for Complex Messages

For messages with many fields, specify which fields matter for deduplication:

```typescript
// Only check position changes, ignore header timestamps
deduplicator.registerTopic({
  topicName: "/robot_pose",
  tolerance: 0.01,
  keyFields: ["pose.position.x", "pose.position.y", "pose.orientation.z"],
});
```

---

## Building Visualization Components

### Example: Real-Time Plot

```typescript
import { useState, useEffect, useCallback } from "react";
import { useRosSubscription } from "@/hooks/useRosSubscription";

interface PlotDataPoint {
  timestamp: number;
  value: number;
}

function RealtimePlot({
  topic,
  messageType,
}: {
  topic: string;
  messageType: string;
}) {
  const [plotData, setPlotData] = useState<PlotDataPoint[]>([]);
  const MAX_POINTS = 200;

  const { data, lastUpdated } = useRosSubscription<{ data: number }>(
    topic,
    messageType,
    {
      connectionName: "primary",
      priority: "medium",
      throttleRate: 30, // 30 fps max
      enableDeduplication: true,
      dedupTolerance: 0.001,
    }
  );

  // Efficient data accumulation
  useEffect(() => {
    if (data !== null && lastUpdated !== null) {
      setPlotData((prev) => {
        const newData = [...prev, { timestamp: lastUpdated, value: data.data }];
        // Keep only last MAX_POINTS
        return newData.slice(-MAX_POINTS);
      });
    }
  }, [data, lastUpdated]);

  return <LineChart data={plotData} />;
}
```

### Example: TF Tree Visualization

```typescript
import { useRosSubscription } from "@/hooks/useRosSubscription";
import { useMemo } from "react";

interface TFFrame {
  parent: string;
  child: string;
  translation: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; w: number };
}

function TFTreeVisualizer() {
  const { data } = useRosSubscription<{ transforms: TFFrame[] }>(
    "/tf",
    "tf2_msgs/TFMessage",
    {
      connectionName: "primary",
      priority: "high",
      throttleRate: 10, // TF tree doesn't need 100Hz updates
      enableDeduplication: false, // TF often has identical values
    }
  );

  // Build tree structure (memoized for performance)
  const tree = useMemo(() => {
    if (!data?.transforms) return null;
    return buildTFTree(data.transforms);
  }, [data]);

  return <TreeGraph data={tree} />;
}
```

### Example: Multi-Topic Dashboard

```typescript
function RobotDashboard() {
  // Group subscriptions by update frequency needs

  // Fast updates (30 Hz)
  const { data: odom } = useRosSubscription("/odom", "nav_msgs/Odometry", {
    connectionName: "primary",
    priority: "high",
    throttleRate: 30,
  });

  // Medium updates (10 Hz)
  const { data: battery } = useRosSubscription(
    "/battery",
    "sensor_msgs/BatteryState",
    {
      connectionName: "primary",
      priority: "medium",
      throttleRate: 10,
    }
  );

  // Slow updates (1 Hz)
  const { data: diagnostics } = useRosSubscription(
    "/diagnostics",
    "diagnostic_msgs/DiagnosticArray",
    {
      connectionName: "primary",
      priority: "low",
      throttleRate: 1,
    }
  );

  return (
    <div className="grid grid-cols-3 gap-4">
      <VelocityDisplay velocity={odom?.twist?.twist?.linear} />
      <BatteryGauge percentage={battery?.percentage} />
      <DiagnosticsPanel diagnostics={diagnostics?.status} />
    </div>
  );
}
```

---

## Performance Best Practices

### 1. Use Appropriate Throttle Rates

| Visualization Type | Recommended Throttle Rate |
| ------------------ | ------------------------- |
| 3D Visualization   | 30-60 Hz                  |
| Real-time Plots    | 20-30 Hz                  |
| Status Displays    | 5-10 Hz                   |
| Diagnostics Panels | 1-2 Hz                    |
| Log Viewers        | 5 Hz                      |

### 2. Enable Deduplication for Stationary Robots

Robots that don't move constantly will send duplicate position data. Enable deduplication:

```typescript
{
  enableDeduplication: true,
  dedupTolerance: 0.001  // Adjust based on expected precision
}
```

### 3. Use Priority Levels Correctly

- **High:** Data that affects visualization quality (TF, odometry, images)
- **Medium:** Status and monitoring data
- **Low:** Logs, diagnostics, non-critical updates

### 4. Batch Store Updates

When updating Zustand stores from multiple topics, batch updates to avoid excessive re-renders:

```typescript
import { useMessageStore } from "@/lib/stores/messageStore";

// ❌ Bad: Multiple store updates
store.updateTopic1(data1);
store.updateTopic2(data2);
store.updateTopic3(data3);

// ✅ Good: Single batched update
store.batchUpdate({ topic1: data1, topic2: data2, topic3: data3 });
```

### 5. Clean Up Subscriptions

Always unsubscribe when components unmount:

```typescript
useEffect(() => {
  const unsubscribe = connectionManager.subscribeToTopic(...);

  return () => {
    unsubscribe();  // Critical for cleanup
  };
}, []);
```

The `useRosSubscription` hook handles this automatically.

---

## Monitoring and Debugging

### Check Queue Statistics

```typescript
import { orchestrator } from "@/lib/workers/orchestrator";

const stats = orchestrator.getQueueStats();
console.log(
  `Queue: ${stats.high} high, ${stats.medium} medium, ${stats.low} low`
);
```

### Check Deduplication Rate

```typescript
import { deduplicator } from "@/lib/deduplication/MessageDeduplicator";

const stats = deduplicator.getStats();
console.log(
  `Filtered ${stats.duplicateCount} duplicates (${(
    stats.duplicateRate * 100
  ).toFixed(1)}%)`
);
```

### Check Cache Performance

```typescript
import { cacheManager } from "@/lib/cache/CacheManager";

const stats = cacheManager.getStats();
console.log(
  `Cache: ${stats.size} entries, ${(stats.memoryUsage / 1024 / 1024).toFixed(
    1
  )}MB used`
);
```

---

## Troubleshooting

### Messages Not Appearing

1. **Check connection status:** Ensure rosbridge is running and connected
2. **Check message type:** Must match exactly (e.g., `std_msgs/String`, not `std_msgs/string`)
3. **Check throttle rate:** Very low rates may skip messages

### High CPU Usage

1. **Lower throttle rates** for non-critical topics
2. **Enable deduplication** for high-frequency topics
3. **Check for runaway subscriptions** (forgotten unsubscribe calls)

### Memory Growing

1. **Check message history limits** (default: 100 per topic)
2. **Clear cache periodically:** `cacheManager.clear()`
3. **Check for memory leaks** in custom message handlers

---

## API Reference

### `useRosSubscription<T>(topic, messageType, options)`

| Option                | Type                          | Default   | Description                   |
| --------------------- | ----------------------------- | --------- | ----------------------------- |
| `connectionName`      | `string`                      | required  | Name of the connection to use |
| `throttleRate`        | `number`                      | undefined | Max messages per second       |
| `queueSize`           | `number`                      | undefined | Rosbridge queue size          |
| `priority`            | `'high' \| 'medium' \| 'low'` | undefined | Processing priority           |
| `cacheTTL`            | `number`                      | undefined | Cache time in ms              |
| `enableDeduplication` | `boolean`                     | `true`    | Skip duplicate messages       |
| `dedupTolerance`      | `number`                      | `0.0001`  | Numeric comparison tolerance  |

### Returns

| Property       | Type             | Description              |
| -------------- | ---------------- | ------------------------ |
| `data`         | `T \| null`      | Latest message data      |
| `isLoading`    | `boolean`        | True until first message |
| `error`        | `Error \| null`  | Last error, if any       |
| `messageCount` | `number`         | Total messages received  |
| `lastUpdated`  | `number \| null` | Timestamp of last update |
