"use client";

import React, { useState, useEffect, useMemo, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { SettingsSection } from "@/components/pages/rosbag/settings/settings-section";
import { SettingsField } from "@/components/pages/rosbag/settings/settings-field";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { useRecordingStore } from "@/lib/stores/recordingStore";
import { cn } from "@/lib/utils";
import {
  Search,
  X,
  RefreshCw,
  CheckSquare,
  Square,
  Filter,
  AlertCircle,
} from "lucide-react";

interface TopicWithType {
  topic: string;
  type: string;
}

export function TopicSelector() {
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  const selectedTopics = useRecordingStore((s) => s.selectedTopics);
  const setSelectedTopics = useRecordingStore((s) => s.setSelectedTopics);
  const status = useRecordingStore((s) => s.status);

  const [availableTopics, setAvailableTopics] = useState<TopicWithType[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [regexError, setRegexError] = useState<string | null>(null);
  const [useRegex, setUseRegex] = useState(false);

  const isRecording = status === "recording" || status === "paused";

  // Fetch available topics
  const fetchTopics = useCallback(async () => {
    if (!isConnected) {
      setAvailableTopics([]);
      return;
    }

    setIsLoading(true);
    try {
      const result = await connectionManager.getTopics("primary");
      const topics: TopicWithType[] = result.topics.map((topic, i) => ({
        topic,
        type: result.types[i],
      }));
      setAvailableTopics(topics);
    } catch (error) {
      console.error("Failed to fetch topics:", error);
      setAvailableTopics([]);
    }
    setIsLoading(false);
  }, [isConnected]);

  useEffect(() => {
    fetchTopics();
  }, [fetchTopics]);

  // Filter topics based on search query
  const filteredTopics = useMemo(() => {
    if (!searchQuery.trim()) {
      return availableTopics;
    }

    if (useRegex) {
      try {
        const regex = new RegExp(searchQuery, "i");
        setRegexError(null);
        return availableTopics.filter(
          (t) => regex.test(t.topic) || regex.test(t.type)
        );
      } catch (error) {
        setRegexError("Invalid regex pattern");
        return availableTopics;
      }
    } else {
      const query = searchQuery.toLowerCase();
      return availableTopics.filter(
        (t) =>
          t.topic.toLowerCase().includes(query) ||
          t.type.toLowerCase().includes(query)
      );
    }
  }, [availableTopics, searchQuery, useRegex]);

  // Check if a topic is selected
  const isSelected = useCallback(
    (topic: string) => selectedTopics.some((t) => t.topic === topic),
    [selectedTopics]
  );

  // Toggle topic selection
  const toggleTopic = useCallback(
    (topicItem: TopicWithType) => {
      if (isRecording) return;

      if (isSelected(topicItem.topic)) {
        setSelectedTopics(
          selectedTopics.filter((t) => t.topic !== topicItem.topic)
        );
      } else {
        setSelectedTopics([
          ...selectedTopics,
          { topic: topicItem.topic, messageType: topicItem.type },
        ]);
      }
    },
    [isRecording, isSelected, selectedTopics, setSelectedTopics]
  );

  // Select all filtered topics
  const selectAll = useCallback(() => {
    if (isRecording) return;

    const newTopics = filteredTopics.map((t) => ({
      topic: t.topic,
      messageType: t.type,
    }));

    // Merge with existing, avoiding duplicates
    const existingTopicNames = new Set(selectedTopics.map((t) => t.topic));
    const toAdd = newTopics.filter((t) => !existingTopicNames.has(t.topic));

    setSelectedTopics([...selectedTopics, ...toAdd]);
  }, [isRecording, filteredTopics, selectedTopics, setSelectedTopics]);

  // Deselect all filtered topics
  const deselectAll = useCallback(() => {
    if (isRecording) return;

    const filteredTopicNames = new Set(filteredTopics.map((t) => t.topic));
    setSelectedTopics(
      selectedTopics.filter((t) => !filteredTopicNames.has(t.topic))
    );
  }, [isRecording, filteredTopics, selectedTopics, setSelectedTopics]);

  // Clear all selections
  const clearAll = useCallback(() => {
    if (isRecording) return;
    setSelectedTopics([]);
  }, [isRecording, setSelectedTopics]);

  return (
    <div className="space-y-4">
      <SettingsSection
        title="Topic Selection"
        description="Select topics to record. Use regex patterns for advanced filtering."
      >
        {/* Search/Filter */}
        <SettingsField
          label="Filter Topics"
          description={
            useRegex
              ? "Enter a regex pattern to filter topics (e.g., /camera.*|/lidar.*)"
              : "Search topics by name or type"
          }
          alignment="center"
        >
          <div className="flex flex-col gap-2 w-full">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={useRegex ? "Regex pattern..." : "Search topics..."}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 pr-9 h-9"
                disabled={isRecording}
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            {regexError && (
              <div className="flex items-center gap-1 text-destructive text-xs">
                <AlertCircle className="h-3 w-3" />
                {regexError}
              </div>
            )}
          </div>
        </SettingsField>

        {/* Regex toggle and actions */}
        <SettingsField
          label="Filter Mode"
          description="Toggle regex mode for pattern matching"
          alignment="center"
        >
          <div className="flex items-center gap-3">
            <Button
              variant={useRegex ? "default" : "outline"}
              size="sm"
              onClick={() => setUseRegex(!useRegex)}
              disabled={isRecording}
              className="h-8"
            >
              <Filter className="h-4 w-4 mr-1.5" />
              Regex
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={fetchTopics}
              disabled={isLoading || !isConnected}
              className="h-8"
            >
              <RefreshCw
                className={cn("h-4 w-4 mr-1.5", isLoading && "animate-spin")}
              />
              Refresh
            </Button>
          </div>
        </SettingsField>
      </SettingsSection>

      {/* Topic List */}
      <SettingsSection
        title={`Available Topics (${filteredTopics.length})`}
        description={
          selectedTopics.length > 0
            ? `${selectedTopics.length} topic${selectedTopics.length !== 1 ? "s" : ""} selected for recording`
            : "No topics selected"
        }
      >
        {/* Bulk actions */}
        <div className="flex items-center justify-between px-4 py-2 border-b border-border">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={selectAll}
              disabled={isRecording || filteredTopics.length === 0}
              className="h-7 text-xs"
            >
              <CheckSquare className="h-3.5 w-3.5 mr-1" />
              Select Visible
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={deselectAll}
              disabled={isRecording || selectedTopics.length === 0}
              className="h-7 text-xs"
            >
              <Square className="h-3.5 w-3.5 mr-1" />
              Deselect Visible
            </Button>
            {selectedTopics.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearAll}
                disabled={isRecording}
                className="h-7 text-xs text-muted-foreground hover:text-destructive"
              >
                <X className="h-3.5 w-3.5 mr-1" />
                Clear All
              </Button>
            )}
          </div>
        </div>

        {/* Topic list */}
        {!isConnected ? (
          <div className="px-4 py-8 text-center text-muted-foreground">
            <p className="text-sm">Not connected to ROS</p>
            <p className="text-xs mt-1">Connect to view available topics</p>
          </div>
        ) : isLoading ? (
          <div className="px-4 py-8 text-center text-muted-foreground">
            <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2" />
            <p className="text-sm">Loading topics...</p>
          </div>
        ) : filteredTopics.length === 0 ? (
          <div className="px-4 py-8 text-center text-muted-foreground">
            <p className="text-sm">
              {searchQuery
                ? "No topics match the filter"
                : "No topics available"}
            </p>
          </div>
        ) : (
          <ScrollArea className="h-[300px]">
            <div className="divide-y divide-border">
              {filteredTopics.map((topicItem) => (
                <label
                  key={topicItem.topic}
                  className={cn(
                    "flex items-start gap-3 px-4 py-3 cursor-pointer transition-colors",
                    "hover:bg-muted/50",
                    isSelected(topicItem.topic) && "bg-muted/30",
                    isRecording && "cursor-not-allowed opacity-60"
                  )}
                >
                  <Checkbox
                    checked={isSelected(topicItem.topic)}
                    onCheckedChange={() => toggleTopic(topicItem)}
                    disabled={isRecording}
                    className="mt-0.5"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="font-mono text-sm truncate">
                      {topicItem.topic}
                    </div>
                    <div className="text-xs text-muted-foreground truncate mt-0.5">
                      {topicItem.type}
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </ScrollArea>
        )}
      </SettingsSection>

      {/* Selected topics summary */}
      {selectedTopics.length > 0 && (
        <SettingsSection
          title="Selected Topics"
          description="Topics that will be recorded"
        >
          <div className="px-4 py-3">
            <div className="flex flex-wrap gap-2">
              {selectedTopics.map((topic) => (
                <Badge
                  key={topic.topic}
                  variant="secondary"
                  className="gap-1 pr-1"
                >
                  <span className="font-mono text-xs truncate max-w-[200px]">
                    {topic.topic}
                  </span>
                  {!isRecording && (
                    <button
                      onClick={() =>
                        setSelectedTopics(
                          selectedTopics.filter((t) => t.topic !== topic.topic)
                        )
                      }
                      className="ml-1 rounded-full p-0.5 hover:bg-muted-foreground/20"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </Badge>
              ))}
            </div>
          </div>
        </SettingsSection>
      )}
    </div>
  );
}
