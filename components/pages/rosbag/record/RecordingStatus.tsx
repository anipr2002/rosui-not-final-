"use client";

import React, { useMemo, useState } from "react";
import { useRecordingStore } from "@/lib/stores/recordingStore";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import {
  Clock,
  FileText,
  HardDrive,
  Hash,
  Circle,
  ChevronDown,
  ChevronRight,
  Braces,
  Type,
  List,
  ToggleLeft,
  CircleDot,
} from "lucide-react";

function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 10);

  if (hrs > 0) {
    return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }
  return `${mins}:${secs.toString().padStart(2, "0")}.${ms}`;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024)
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} GB`;
}

function formatNumber(num: number): string {
  return num.toLocaleString();
}

function getTypeIcon(type: string) {
  switch (type) {
    case "number":
      return <Hash className="h-3 w-3" />;
    case "string":
      return <Type className="h-3 w-3" />;
    case "object":
      return <Braces className="h-3 w-3" />;
    case "array":
      return <List className="h-3 w-3" />;
    case "boolean":
      return <ToggleLeft className="h-3 w-3" />;
    default:
      return <CircleDot className="h-3 w-3" />;
  }
}

function getTypeColor(type: string) {
  switch (type) {
    case "number":
      return "text-blue-500";
    case "string":
      return "text-green-500";
    case "object":
      return "text-purple-500";
    case "array":
      return "text-orange-500";
    case "boolean":
      return "text-pink-500";
    default:
      return "text-muted-foreground";
  }
}

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: string;
  sublabel?: string;
}

function StatCard({ icon, label, value, sublabel }: StatCardProps) {
  return (
    <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
      <div className="bg-white dark:bg-background rounded-lg overflow-hidden flex flex-col">
        <div className="bg-background flex-1 min-h-[100px] flex items-center justify-center">
          <div className="text-center">
            <div className="text-3xl font-semibold text-foreground tabular-nums">
              {value}
            </div>
            {sublabel && (
              <div className="text-xs text-muted-foreground mt-1">
                {sublabel}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="px-4 py-3 flex items-center gap-2">
        <div className="h-4 w-4 text-muted-foreground">{icon}</div>
        <span className="text-sm font-medium text-foreground">{label}</span>
      </div>
    </div>
  );
}

export function RecordingStatus() {
  const status = useRecordingStore((s) => s.status);
  const stats = useRecordingStore((s) => s.stats);
  const selectedTopics = useRecordingStore((s) => s.selectedTopics);
  const filename = useRecordingStore((s) => s.filename);

  const isIdle = status === "idle";
  const isActive =
    status === "recording" || status === "paused" || status === "stopped";

  // Calculate messages per second
  const messagesPerSecond = useMemo(() => {
    if (stats.duration <= 0) return 0;
    return stats.messageCount / stats.duration;
  }, [stats.messageCount, stats.duration]);

  // Topic breakdown
  const topicBreakdown = useMemo(() => {
    return Array.from(stats.topicMessageCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);
  }, [stats.topicMessageCounts]);

  if (isIdle) {
    return (
      <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
        <div className="bg-background rounded-lg shadow-sm p-6">
          <div className="text-center text-muted-foreground">
            <Circle className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p className="text-sm font-medium">Ready to Record</p>
            <p className="text-xs mt-1">
              {selectedTopics.length > 0
                ? `${selectedTopics.length} topic${selectedTopics.length !== 1 ? "s" : ""} selected`
                : "Select topics to start recording"}
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Filename display */}
      {filename && (
        <div className="flex items-center gap-2 text-sm">
          <FileText className="h-4 w-4 text-muted-foreground" />
          <span className="font-mono text-muted-foreground">{filename}</span>
        </div>
      )}

      {/* Stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          icon={<Clock className="h-4 w-4" />}
          label="Duration"
          value={formatDuration(stats.duration)}
        />
        <StatCard
          icon={<Hash className="h-4 w-4" />}
          label="Messages"
          value={formatNumber(stats.messageCount)}
          sublabel={`${messagesPerSecond.toFixed(1)} msg/s`}
        />
        <StatCard
          icon={<HardDrive className="h-4 w-4" />}
          label="Size"
          value={formatSize(stats.estimatedSize)}
        />
        <StatCard
          icon={<FileText className="h-4 w-4" />}
          label="Topics"
          value={selectedTopics.length.toString()}
        />
      </div>

      {/* Topic breakdown with fields */}
      {topicBreakdown.length > 0 && (
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="px-4 py-3">
            <h4 className="text-sm font-medium text-foreground">
              Message Breakdown
            </h4>
            <p className="text-xs text-muted-foreground">
              Topics with message counts and available fields
            </p>
          </div>
          <div className="bg-background rounded-lg shadow-sm divide-y divide-border">
            {topicBreakdown.map(([topic, count]) => (
              <TopicFieldsRow
                key={topic}
                topic={topic}
                count={count}
                fields={stats.topicFields.get(topic) || []}
              />
            ))}
            {stats.topicMessageCounts.size > 5 && (
              <div className="px-4 py-2 text-xs text-muted-foreground text-center">
                +{stats.topicMessageCounts.size - 5} more topics
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Expandable topic row with fields
interface TopicFieldsRowProps {
  topic: string;
  count: number;
  fields: Array<{ name: string; type: string; path: string }>;
}

function TopicFieldsRow({ topic, count, fields }: TopicFieldsRowProps) {
  const [expanded, setExpanded] = useState(false);

  // Group fields by depth (top-level vs nested)
  const topLevelFields = fields.filter(
    (f) => !f.path.includes(".") && !f.path.includes("[")
  );
  const hasFields = fields.length > 0;

  return (
    <div>
      <button
        onClick={() => hasFields && setExpanded(!expanded)}
        className={cn(
          "w-full flex items-center justify-between px-4 py-2 text-left",
          "hover:bg-muted/50 transition-colors",
          hasFields && "cursor-pointer"
        )}
        disabled={!hasFields}
      >
        <div className="flex items-center gap-2 min-w-0">
          {hasFields ? (
            expanded ? (
              <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
            ) : (
              <ChevronRight className="h-4 w-4 text-muted-foreground shrink-0" />
            )
          ) : (
            <div className="w-4" />
          )}
          <span className="font-mono text-xs truncate">{topic}</span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {hasFields && (
            <Badge variant="secondary" className="text-xs">
              {fields.length} fields
            </Badge>
          )}
          <span className="text-sm font-medium tabular-nums">
            {formatNumber(count)}
          </span>
        </div>
      </button>

      {expanded && hasFields && (
        <div className="bg-muted/30 border-t border-border">
          <ScrollArea className="max-h-[200px]">
            <div className="px-4 py-2 space-y-1">
              {topLevelFields.map((field) => (
                <FieldItem
                  key={field.path}
                  field={field}
                  fields={fields}
                  depth={0}
                />
              ))}
            </div>
          </ScrollArea>
        </div>
      )}
    </div>
  );
}

// Recursive field item for nested fields
interface FieldItemProps {
  field: { name: string; type: string; path: string };
  fields: Array<{ name: string; type: string; path: string }>;
  depth: number;
}

function FieldItem({ field, fields, depth }: FieldItemProps) {
  const [expanded, setExpanded] = useState(depth < 1); // Auto-expand first level

  // Find nested fields (fields that start with this field's path + ".")
  const nestedFields = fields.filter(
    (f) =>
      f.path.startsWith(field.path + ".") &&
      !f.path.slice(field.path.length + 1).includes(".")
  );

  const hasNested = nestedFields.length > 0;
  const isExpandable = field.type === "object" || field.type === "array";

  return (
    <div>
      <button
        onClick={() => isExpandable && hasNested && setExpanded(!expanded)}
        className={cn(
          "w-full flex items-center gap-2 py-1 text-left min-w-0",
          isExpandable &&
            hasNested &&
            "cursor-pointer hover:bg-muted/50 rounded",
          "transition-colors"
        )}
        style={{ paddingLeft: `${depth * 12}px` }}
        disabled={!isExpandable || !hasNested}
      >
        {isExpandable && hasNested ? (
          expanded ? (
            <ChevronDown className="h-3 w-3 text-muted-foreground shrink-0" />
          ) : (
            <ChevronRight className="h-3 w-3 text-muted-foreground shrink-0" />
          )
        ) : (
          <div className="w-3 shrink-0" />
        )}
        <span className={cn("shrink-0", getTypeColor(field.type))}>
          {getTypeIcon(field.type)}
        </span>
        <span className="font-mono text-xs truncate">{field.name}</span>
        <span className="text-xs text-muted-foreground shrink-0">
          : {field.type}
        </span>
      </button>

      {expanded && hasNested && (
        <div>
          {nestedFields.map((nested) => (
            <FieldItem
              key={nested.path}
              field={nested}
              fields={fields}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  );
}
