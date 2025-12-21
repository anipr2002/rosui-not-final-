// Types for ROS Logs

// ROS2 rcl_interfaces/msg/Log structure (raw from rosbridge)
export interface RosLogMessage {
  stamp: {
    sec: number;
    nanosec: number;
  };
  level: number; // 10=DEBUG, 20=INFO, 30=WARN, 40=ERROR, 50=FATAL
  name: string; // Logger name (usually node name)
  msg: string; // Log message
  file: string; // Source file
  function: string; // Function name
  line: number; // Line number
}

// Log level constants matching ROS2 rcl_interfaces/msg/Log
export const LOG_LEVEL = {
  DEBUG: 10,
  INFO: 20,
  WARN: 30,
  ERROR: 40,
  FATAL: 50,
} as const;

export type LogLevel = "DEBUG" | "INFO" | "WARN" | "ERROR" | "FATAL";

// UI log entry with processed metadata
export interface LogEntry {
  id: string;
  timestamp: Date;
  level: LogLevel;
  levelNum: number;
  nodeName: string;
  message: string;
  file: string;
  function: string;
  line: number;
  raw: RosLogMessage;
}

// Logs settings
export interface LogsSettings {
  maxEntries: number; // Maximum log entries to keep (default 500)
  throttleRate: number; // Throttle rate in Hz (default 30)
  autoScroll: boolean; // Auto-scroll to latest log
  showTimestamp: boolean; // Display timestamp column
  showNodeName: boolean; // Display node name column
  showSourceLocation: boolean; // Display file:function:line
  topic: string; // Topic to subscribe to (default /rosout)
}

// Default settings
export const DEFAULT_LOGS_SETTINGS: LogsSettings = {
  maxEntries: 500,
  throttleRate: 30,
  autoScroll: true,
  showTimestamp: true,
  showNodeName: true,
  showSourceLocation: false,
  topic: "/rosout",
};

// Filter state
export interface LogsFilters {
  levels: Set<LogLevel>; // Selected log levels to show
  nodeFilter: string; // Node name filter (supports partial match)
  textSearch: string; // Text search in message
  startTime: Date | null; // Time range start
  endTime: Date | null; // Time range end
}

// Default filters (show all levels)
export const DEFAULT_LOGS_FILTERS: LogsFilters = {
  levels: new Set(["DEBUG", "INFO", "WARN", "ERROR", "FATAL"]),
  nodeFilter: "",
  textSearch: "",
  startTime: null,
  endTime: null,
};

// Export format options
export type ExportFormat = "json" | "text";
