// components/panels/shared/TopicSelector.tsx
// Reusable dropdown component for selecting ROS topics

"use client";

import { useState, useEffect, useMemo } from "react";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// ==================== Types ====================

export interface TopicOption {
  name: string;
  messageType: string;
}

export interface TopicSelectorProps {
  /** Currently selected topic */
  value: string;
  /** Callback when topic is selected */
  onChange: (topic: string, messageType?: string) => void;
  /** Data source mode */
  source: "live" | "playback";
  /** Filter topics by message type (string or array of strings) */
  filter?: string | string[];
  /** Placeholder text */
  placeholder?: string;
  /** Disable the selector */
  disabled?: boolean;
  /** Additional class names */
  className?: string;
}

// ==================== Component ====================

export function TopicSelector({
  value,
  onChange,
  source,
  filter,
  placeholder = "Select topic...",
  disabled = false,
  className,
}: TopicSelectorProps) {
  const [topics, setTopics] = useState<TopicOption[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Get connection state for live mode
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  // Get playback topics for playback mode
  const playbackTopics = usePlaybackStore((s) => s.topics);

  // Fetch topics based on source
  useEffect(() => {
    if (source === "live") {
      if (!isConnected) {
        setTopics([]);
        return;
      }

      const fetchTopics = async () => {
        setIsLoading(true);
        try {
          const result = await connectionManager.getTopics("primary");
          const topicOptions: TopicOption[] = result.topics.map((name, i) => ({
            name,
            messageType: result.types[i] || "",
          }));
          setTopics(topicOptions);
        } catch (error) {
          console.error("Failed to fetch topics:", error);
          setTopics([]);
        }
        setIsLoading(false);
      };

      fetchTopics();
    } else {
      // Playback mode - use topics from playback store
      const topicOptions: TopicOption[] = playbackTopics.map((t) => ({
        name: t.topic,
        messageType: t.messageType,
      }));
      setTopics(topicOptions);
    }
  }, [source, isConnected, playbackTopics]);

  // Filter topics by message type if filter is provided
  const filteredTopics = useMemo(() => {
    if (!filter) return topics;

    const filters = Array.isArray(filter) ? filter : [filter];

    return topics.filter((topic) =>
      filters.some((f) => {
        // Support wildcards: sensor_msgs/*Image* matches sensor_msgs/Image, sensor_msgs/CompressedImage
        if (f.includes("*")) {
          const regex = new RegExp(
            "^" + f.replace(/\*/g, ".*").replace(/\//g, "\\/") + "$"
          );
          return regex.test(topic.messageType);
        }
        return topic.messageType === f || topic.messageType.includes(f);
      })
    );
  }, [topics, filter]);

  // Handle selection
  const handleValueChange = (selectedTopic: string) => {
    const topic = filteredTopics.find((t) => t.name === selectedTopic);
    onChange(selectedTopic, topic?.messageType);
  };

  // Determine if selector should be disabled
  const isDisabled =
    disabled || (source === "live" && !isConnected) || isLoading;

  return (
    <Select
      value={value}
      onValueChange={handleValueChange}
      disabled={isDisabled}
    >
      <SelectTrigger className={cn("h-8 text-sm font-mono", className)}>
        {isLoading ? (
          <div className="flex items-center gap-2">
            <Loader2 className="h-3 w-3 animate-spin" />
            <span className="text-muted-foreground">Loading...</span>
          </div>
        ) : (
          <SelectValue placeholder={placeholder} />
        )}
      </SelectTrigger>
      <SelectContent>
        {filteredTopics.length === 0 ? (
          <div className="px-2 py-4 text-sm text-center text-muted-foreground">
            {source === "live" && !isConnected
              ? "Not connected to ROS"
              : "No matching topics found"}
          </div>
        ) : (
          filteredTopics.map((topic) => (
            <SelectItem key={topic.name} value={topic.name}>
              <div className="flex flex-col">
                <span className="font-mono text-sm">{topic.name}</span>
                <span className="text-xs text-muted-foreground">
                  {topic.messageType}
                </span>
              </div>
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  );
}
