// Utility functions for ROS Logs

import {
  type LogEntry,
  type LogLevel,
  type RosLogMessage,
  type ExportFormat,
  LOG_LEVEL,
} from "./types";

/**
 * Convert ROS log level number to LogLevel string
 */
export function getLogLevelFromNumber(level: number): LogLevel {
  if (level <= LOG_LEVEL.DEBUG) return "DEBUG";
  if (level <= LOG_LEVEL.INFO) return "INFO";
  if (level <= LOG_LEVEL.WARN) return "WARN";
  if (level <= LOG_LEVEL.ERROR) return "ERROR";
  return "FATAL";
}

/**
 * Get color class for log level badge
 */
export function getLogLevelColor(level: LogLevel): {
  bg: string;
  text: string;
  border: string;
} {
  switch (level) {
    case "DEBUG":
      return {
        bg: "bg-slate-100 dark:bg-slate-800",
        text: "text-slate-600 dark:text-slate-400",
        border: "border-slate-200 dark:border-slate-700",
      };
    case "INFO":
      return {
        bg: "bg-blue-100 dark:bg-blue-900/30",
        text: "text-blue-600 dark:text-blue-400",
        border: "border-blue-200 dark:border-blue-800",
      };
    case "WARN":
      return {
        bg: "bg-amber-100 dark:bg-amber-900/30",
        text: "text-amber-600 dark:text-amber-400",
        border: "border-amber-200 dark:border-amber-800",
      };
    case "ERROR":
      return {
        bg: "bg-red-100 dark:bg-red-900/30",
        text: "text-red-600 dark:text-red-400",
        border: "border-red-200 dark:border-red-800",
      };
    case "FATAL":
      return {
        bg: "bg-purple-100 dark:bg-purple-900/30",
        text: "text-purple-600 dark:text-purple-400",
        border: "border-purple-200 dark:border-purple-800",
      };
    default:
      return {
        bg: "bg-muted",
        text: "text-muted-foreground",
        border: "border-border",
      };
  }
}

/**
 * Format ROS timestamp to readable string
 */
export function formatRosTimestamp(stamp: {
  sec: number;
  nanosec: number;
}): string {
  const ms = stamp.sec * 1000 + Math.floor(stamp.nanosec / 1000000);
  const date = new Date(ms);
  return date.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
  });
}

/**
 * Format Date to readable timestamp
 */
export function formatTimestamp(date: Date): string {
  return date.toLocaleTimeString("en-US", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    fractionalSecondDigits: 3,
  });
}

/**
 * Generate unique ID for log entry
 */
let logIdCounter = 0;
export function generateLogId(): string {
  return `log-${Date.now()}-${logIdCounter++}`;
}

/**
 * Convert RosLogMessage to LogEntry
 */
export function rosMessageToLogEntry(msg: RosLogMessage): LogEntry {
  const timestamp = new Date(
    msg.stamp.sec * 1000 + Math.floor(msg.stamp.nanosec / 1000000)
  );

  return {
    id: generateLogId(),
    timestamp,
    level: getLogLevelFromNumber(msg.level),
    levelNum: msg.level,
    nodeName: msg.name,
    message: msg.msg,
    file: msg.file,
    function: msg.function,
    line: msg.line,
    raw: msg,
  };
}

/**
 * Format source location string
 */
export function formatSourceLocation(entry: LogEntry): string {
  if (!entry.file && !entry.function) return "";
  const parts: string[] = [];
  if (entry.file) {
    // Extract just the filename from path
    const fileName = entry.file.split("/").pop() || entry.file;
    parts.push(fileName);
  }
  if (entry.function) {
    parts.push(entry.function);
  }
  if (entry.line > 0) {
    parts.push(`L${entry.line}`);
  }
  return parts.join(":");
}

/**
 * Export logs to JSON format
 */
export function exportLogsToJson(logs: LogEntry[]): string {
  const exportData = logs.map((log) => ({
    timestamp: log.timestamp.toISOString(),
    level: log.level,
    node: log.nodeName,
    message: log.message,
    file: log.file,
    function: log.function,
    line: log.line,
  }));
  return JSON.stringify(exportData, null, 2);
}

/**
 * Export logs to plain text format
 */
export function exportLogsToText(logs: LogEntry[]): string {
  return logs
    .map((log) => {
      const time = formatTimestamp(log.timestamp);
      const level = log.level.padEnd(5);
      const node = log.nodeName || "unknown";
      return `[${time}] [${level}] [${node}] ${log.message}`;
    })
    .join("\n");
}

/**
 * Export logs based on format
 */
export function exportLogs(logs: LogEntry[], format: ExportFormat): string {
  switch (format) {
    case "json":
      return exportLogsToJson(logs);
    case "text":
      return exportLogsToText(logs);
    default:
      return exportLogsToText(logs);
  }
}

/**
 * Download exported logs as file
 */
export function downloadLogs(
  logs: LogEntry[],
  format: ExportFormat,
  filename?: string
): void {
  const content = exportLogs(logs, format);
  const mimeType = format === "json" ? "application/json" : "text/plain";
  const extension = format === "json" ? "json" : "txt";
  const defaultFilename = `ros_logs_${new Date().toISOString().slice(0, 19).replace(/[:-]/g, "")}.${extension}`;

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || defaultFilename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
