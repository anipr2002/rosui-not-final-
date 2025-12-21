// Diagnostics types for ROS2 diagnostic_msgs/msg/DiagnosticArray

// Diagnostic level enum matching ROS2 diagnostic_msgs
export enum DiagnosticLevel {
  OK = 0,
  WARN = 1,
  ERROR = 2,
  STALE = 3,
}

// Single diagnostic status from a component
export interface DiagnosticStatus {
  level: DiagnosticLevel;
  name: string;
  message: string;
  hardware_id: string;
  values: KeyValue[];
}

// Key-value pair for diagnostic data
export interface KeyValue {
  key: string;
  value: string;
}

// Full diagnostic array message (ROS2: diagnostic_msgs/msg/DiagnosticArray)
export interface DiagnosticArrayMessage {
  header: {
    stamp: { sec: number; nanosec: number };
    frame_id: string;
  };
  status: DiagnosticStatus[];
}

// Time-series data point for charts
export interface TimeSeriesPoint {
  timestamp: number; // Unix timestamp in ms
  value: number;
}

// Parsed resource metrics
export interface ResourceMetrics {
  cpu: TimeSeriesPoint[];
  memory: TimeSeriesPoint[];
  storage: TimeSeriesPoint[];
  temperature: TimeSeriesPoint[];
  network_rx: TimeSeriesPoint[];
  network_tx: TimeSeriesPoint[];
}

// Settings for diagnostics display
export interface DiagnosticsSettings {
  topic: string;
  timeWindow: number; // in seconds
  refreshRate: number; // in Hz
  showStale: boolean;
}

// Component summary for overview
export interface ComponentSummary {
  name: string;
  hardware_id: string;
  level: DiagnosticLevel;
  message: string;
  lastUpdated: number;
}

// Helper to get level name
export function getLevelName(level: DiagnosticLevel): string {
  switch (level) {
    case DiagnosticLevel.OK:
      return "OK";
    case DiagnosticLevel.WARN:
      return "WARN";
    case DiagnosticLevel.ERROR:
      return "ERROR";
    case DiagnosticLevel.STALE:
      return "STALE";
    default:
      return "UNKNOWN";
  }
}

// Helper to get level color classes
export function getLevelColorClasses(level: DiagnosticLevel): {
  bg: string;
  text: string;
  border: string;
} {
  switch (level) {
    case DiagnosticLevel.OK:
      return {
        bg: "bg-emerald-100 dark:bg-emerald-900/30",
        text: "text-emerald-700 dark:text-emerald-400",
        border: "border-emerald-200 dark:border-emerald-800",
      };
    case DiagnosticLevel.WARN:
      return {
        bg: "bg-amber-100 dark:bg-amber-900/30",
        text: "text-amber-700 dark:text-amber-400",
        border: "border-amber-200 dark:border-amber-800",
      };
    case DiagnosticLevel.ERROR:
      return {
        bg: "bg-red-100 dark:bg-red-900/30",
        text: "text-red-700 dark:text-red-400",
        border: "border-red-200 dark:border-red-800",
      };
    case DiagnosticLevel.STALE:
      return {
        bg: "bg-gray-100 dark:bg-gray-800/50",
        text: "text-gray-600 dark:text-gray-400",
        border: "border-gray-200 dark:border-gray-700",
      };
    default:
      return {
        bg: "bg-gray-100 dark:bg-gray-800/50",
        text: "text-gray-600 dark:text-gray-400",
        border: "border-gray-200 dark:border-gray-700",
      };
  }
}

// Common metric key patterns for smart parsing
export const METRIC_KEY_PATTERNS = {
  cpu: [
    "cpu_percent",
    "cpu_usage",
    "cpu",
    "cpu_load",
    "processor",
    "cpu_utilization",
  ],
  memory: [
    "memory_percent",
    "mem_percent",
    "memory_usage",
    "ram_percent",
    "mem_used_percent",
    "memory",
  ],
  storage: [
    "disk_percent",
    "disk_usage",
    "storage_percent",
    "hdd_percent",
    "disk",
    "storage",
  ],
  temperature: [
    "temperature",
    "temp",
    "cpu_temp",
    "thermal",
    "core_temp",
    "board_temp",
  ],
  network_rx: ["rx_bytes", "network_rx", "bytes_received", "rx_rate", "rx"],
  network_tx: ["tx_bytes", "network_tx", "bytes_sent", "tx_rate", "tx"],
};

// Helper to match a key to a metric type
export function matchMetricType(
  key: string
): keyof typeof METRIC_KEY_PATTERNS | null {
  const lowerKey = key.toLowerCase();
  for (const [metricType, patterns] of Object.entries(METRIC_KEY_PATTERNS)) {
    if (patterns.some((pattern) => lowerKey.includes(pattern))) {
      return metricType as keyof typeof METRIC_KEY_PATTERNS;
    }
  }
  return null;
}
