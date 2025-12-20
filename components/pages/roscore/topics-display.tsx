"use client";

import React, { useState, useCallback, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { useMessageStore } from "@/lib/stores/messageStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import {
  ChevronRight,
  ChevronDown,
  RefreshCw,
  Check,
  Search,
  Send,
  Radio,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

const CONNECTION_NAME = "primary";

// Type for extracted field info
interface FieldInfo {
  name: string;
  type: string;
  value: unknown;
  isArray: boolean;
  children?: FieldInfo[];
}

// Extract field type from value
function getFieldType(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "boolean") return "bool";
  if (typeof value === "number") {
    return Number.isInteger(value) ? "int32" : "float64";
  }
  if (typeof value === "string") return "string";
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const innerType = getFieldType(value[0]);
    return `${innerType}[]`;
  }
  if (typeof value === "object") {
    if ("sec" in value && "nanosec" in value) return "time";
    if ("secs" in value && "nsecs" in value) return "time";
    return "object";
  }
  return typeof value;
}

// Extract fields from a message object
function extractFields(obj: unknown, prefix = ""): FieldInfo[] {
  if (obj === null || obj === undefined || typeof obj !== "object") {
    return [];
  }

  const fields: FieldInfo[] = [];

  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const fieldName = prefix ? `${prefix}.${key}` : `.${key}`;
    const isArray = Array.isArray(value);
    const type = getFieldType(value);

    const field: FieldInfo = {
      name: fieldName,
      type,
      value,
      isArray,
    };

    if (typeof value === "object" && value !== null && !isArray) {
      if (
        !("sec" in value && "nanosec" in value) &&
        !("secs" in value && "nsecs" in value)
      ) {
        field.children = extractFields(value, fieldName);
      }
    } else if (isArray && value.length > 0 && typeof value[0] === "object") {
      field.children = extractFields(value[0], `${fieldName}[:]`);
    }

    fields.push(field);
  }

  return fields;
}

// Generate default value for a field type
function getDefaultValue(type: string): unknown {
  switch (type) {
    case "bool":
      return false;
    case "int32":
    case "int64":
    case "uint32":
    case "uint64":
    case "float32":
    case "float64":
      return 0;
    case "string":
      return "";
    case "time":
      return { sec: 0, nanosec: 0 };
    default:
      if (type.endsWith("[]")) return [];
      return {};
  }
}

// Build message object from fields
function buildMessageFromFields(
  fields: FieldInfo[],
  values: Record<string, unknown>
): Record<string, unknown> {
  const result: Record<string, unknown> = {};

  for (const field of fields) {
    const key = field.name.split(".").pop()!;
    if (field.children && field.children.length > 0) {
      result[key] = buildMessageFromFields(field.children, values);
    } else {
      const valueKey = field.name.replace(/^\./g, "");
      result[key] =
        values[valueKey] ?? field.value ?? getDefaultValue(field.type);
    }
  }

  return result;
}

// Field row component for viewing
function FieldRow({
  field,
  level = 0,
  expanded,
  onToggle,
}: {
  field: FieldInfo;
  level?: number;
  expanded: Set<string>;
  onToggle: (fieldName: string) => void;
}) {
  const hasChildren = field.children && field.children.length > 0;
  const isExpanded = expanded.has(field.name);

  const formatValue = (val: unknown): string => {
    if (val === null || val === undefined) return "null";
    if (typeof val === "object") {
      if ("sec" in val && "nanosec" in val) {
        return `${(val as { sec: number }).sec}.${(val as { nanosec: number }).nanosec}`;
      }
      return JSON.stringify(val).slice(0, 50);
    }
    return String(val);
  };

  return (
    <>
      <div
        className={cn(
          "flex items-center py-1.5 px-2 border-b border-border/30 transition-colors",
          hasChildren && "cursor-pointer hover:bg-muted/50",
          level === 0 && "bg-muted/20"
        )}
        style={{ paddingLeft: `${8 + level * 16}px` }}
        onClick={() => hasChildren && onToggle(field.name)}
      >
        <span className="w-4 text-muted-foreground mr-1 flex-shrink-0">
          {hasChildren ? (
            isExpanded ? (
              <ChevronDown className="size-3" />
            ) : (
              <ChevronRight className="size-3" />
            )
          ) : null}
        </span>

        <span className="font-medium text-xs text-foreground mr-2 flex-shrink-0">
          {field.name.split(".").pop()}
        </span>

        <span className="font-mono text-[11px] text-[#767684] mr-3 flex-shrink-0">
          {field.type}
        </span>

        {!hasChildren && (
          <span className="font-mono text-[11px] text-muted-foreground truncate">
            {formatValue(field.value)}
          </span>
        )}
      </div>

      {hasChildren &&
        isExpanded &&
        field.children!.map((child) => (
          <FieldRow
            key={child.name}
            field={child}
            level={level + 1}
            expanded={expanded}
            onToggle={onToggle}
          />
        ))}
    </>
  );
}

// Publish field editor
function PublishFieldRow({
  field,
  level = 0,
  values,
  onChange,
}: {
  field: FieldInfo;
  level?: number;
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
}) {
  const hasChildren = field.children && field.children.length > 0;
  const valueKey = field.name.replace(/^\./g, "");

  return (
    <>
      <div
        className={cn(
          "flex items-center py-1.5 px-2 border-b border-border/30",
          level === 0 && "bg-muted/20"
        )}
        style={{ paddingLeft: `${8 + level * 16}px` }}
      >
        <span className="font-medium text-xs text-foreground mr-2 flex-shrink-0 min-w-[100px]">
          {field.name.split(".").pop()}
        </span>

        <span className="font-mono text-[11px] text-[#767684] mr-3 flex-shrink-0 min-w-[60px]">
          {field.type}
        </span>

        {!hasChildren && (
          <Input
            className="h-6 text-xs font-mono flex-1 max-w-[200px]"
            value={String(values[valueKey] ?? getDefaultValue(field.type))}
            onChange={(e) => {
              let val: unknown = e.target.value;
              // Parse based on type
              if (field.type.includes("int") || field.type.includes("float")) {
                val = parseFloat(e.target.value) || 0;
              } else if (field.type === "bool") {
                val = e.target.value.toLowerCase() === "true";
              }
              onChange(valueKey, val);
            }}
          />
        )}
      </div>

      {hasChildren &&
        field.children!.map((child) => (
          <PublishFieldRow
            key={child.name}
            field={child}
            level={level + 1}
            values={values}
            onChange={onChange}
          />
        ))}
    </>
  );
}

// Topic sidebar item
function TopicSidebarItem({
  topic,
  isSelected,
  isSubscribed,
  onClick,
}: {
  topic: { name: string; type: string };
  isSelected: boolean;
  isSubscribed: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full text-left px-3 py-2 transition-colors",
        "hover:bg-muted/50 dark:hover:bg-muted/20",
        isSelected && "bg-muted dark:bg-muted/30"
      )}
    >
      <div className="flex items-center gap-2">
        {isSubscribed && (
          <Check className="size-3 text-green-500 flex-shrink-0" />
        )}
        <span
          className={cn(
            "font-mono text-sm truncate",
            isSelected ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {topic.name}
        </span>
      </div>
    </button>
  );
}

export function TopicsDisplay() {
  const { connectionState, availableTopics, setTopics } = useConnectionStore();
  const { subscribedTopics, subscribe, unsubscribe, addMessage } =
    useMessageStore();

  const [selectedTopic, setSelectedTopic] = useState<{
    name: string;
    type: string;
  } | null>(null);
  const [expandedFields, setExpandedFields] = useState<Set<string>>(new Set());
  const [activeSubscriptions, setActiveSubscriptions] = useState<
    Map<string, () => void>
  >(new Map());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [publishValues, setPublishValues] = useState<Record<string, unknown>>(
    {}
  );
  const [activeTab, setActiveTab] = useState("subscribe");

  // Refresh topics list
  const refreshTopics = useCallback(async () => {
    if (!connectionState.isConnected) return;

    setIsRefreshing(true);
    try {
      const result = await connectionManager.getTopics(CONNECTION_NAME);
      const topics = result.topics.map((name, i) => ({
        name,
        type: result.types[i],
      }));
      setTopics(topics);
    } catch (error) {
      console.error("Failed to refresh topics:", error);
    } finally {
      setIsRefreshing(false);
    }
  }, [connectionState.isConnected, setTopics]);

  // Auto-refresh topics when connected
  useEffect(() => {
    if (!connectionState.isConnected) return;
    refreshTopics();
    const interval = setInterval(refreshTopics, 5000);
    return () => clearInterval(interval);
  }, [connectionState.isConnected, refreshTopics]);

  // Subscribe to a topic
  const handleSubscribe = useCallback(
    async (topicName: string, topicType: string) => {
      if (activeSubscriptions.has(topicName)) return;

      subscribe(topicName, topicType);

      const unsub = connectionManager.subscribeToTopic(
        CONNECTION_NAME,
        topicName,
        topicType,
        async (rawMessage) => {
          addMessage({
            id: `msg-${Date.now()}-${Math.random()}`,
            topic: topicName,
            data: rawMessage,
            timestamp: Date.now(),
            priority: "medium",
            processingTime: 0,
          });
        },
        { throttleRate: 100 }
      );

      setActiveSubscriptions((prev) => new Map(prev).set(topicName, unsub));
    },
    [activeSubscriptions, subscribe, addMessage]
  );

  // Unsubscribe from a topic
  const handleUnsubscribe = useCallback(
    (topicName: string) => {
      const unsub = activeSubscriptions.get(topicName);
      if (unsub) {
        unsub();
        setActiveSubscriptions((prev) => {
          const next = new Map(prev);
          next.delete(topicName);
          return next;
        });
      }
      unsubscribe(topicName);
    },
    [activeSubscriptions, unsubscribe]
  );

  // Publish message
  const handlePublish = useCallback(() => {
    if (!selectedTopic) return;

    const topicInfo = subscribedTopics.get(selectedTopic.name);
    const lastMessage = topicInfo?.lastMessage?.data;
    const fields = lastMessage ? extractFields(lastMessage) : [];
    const message = buildMessageFromFields(fields, publishValues);

    try {
      connectionManager.publishToTopic(
        CONNECTION_NAME,
        selectedTopic.name,
        selectedTopic.type,
        message
      );
    } catch (error) {
      console.error("Failed to publish:", error);
    }
  }, [selectedTopic, subscribedTopics, publishValues]);

  // Toggle field expansion
  const toggleField = (fieldName: string) => {
    setExpandedFields((prev) => {
      const next = new Set(prev);
      if (next.has(fieldName)) {
        next.delete(fieldName);
      } else {
        next.add(fieldName);
      }
      return next;
    });
  };

  // Filter topics by search query
  const filteredTopics = useMemo(() => {
    return availableTopics.filter(
      (topic) =>
        topic.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        topic.type.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [availableTopics, searchQuery]);

  // Group topics by namespace
  const groupedTopics = useMemo(() => {
    return filteredTopics.reduce(
      (acc, topic) => {
        const parts = topic.name.split("/").filter(Boolean);
        const namespace = parts.length > 1 ? `/${parts[0]}` : "/";
        if (!acc[namespace]) acc[namespace] = [];
        acc[namespace].push(topic);
        return acc;
      },
      {} as Record<string, typeof filteredTopics>
    );
  }, [filteredTopics]);

  // Get selected topic info
  const selectedTopicInfo = selectedTopic
    ? subscribedTopics.get(selectedTopic.name)
    : null;
  const lastMessage = selectedTopicInfo?.lastMessage?.data;
  const messageFields = lastMessage ? extractFields(lastMessage) : [];
  const isSubscribed = selectedTopic
    ? activeSubscriptions.has(selectedTopic.name)
    : false;

  if (!connectionState.isConnected) {
    return (
      <div className="flex items-center justify-center h-[400px]">
        <div className="text-center space-y-2">
          <p className="text-foreground font-medium">Not Connected</p>
          <p className="text-sm text-muted-foreground">
            Connect to a ROS bridge to view topics
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full p-6">
      <div className="bg-[#fafafa] dark:bg-sidebar rounded-3xl p-1 h-full">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <h2 className="text-foreground font-medium">Topics</h2>
            <p className="text-[13px] text-muted-foreground">
              {availableTopics.length} topics • {activeSubscriptions.size}{" "}
              subscribed
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={refreshTopics}
            disabled={isRefreshing}
            className="h-8"
          >
            <RefreshCw
              className={cn("size-4", isRefreshing && "animate-spin")}
            />
          </Button>
        </div>

        {/* Main Content */}
        <div className="rounded-xl bg-white dark:bg-background shadow-[0_0_0_1px_rgba(25,28,33,0.04),0_1px_2px_rgba(25,28,33,0.06),0px_0px_2px_rgba(0,0,0,0.08)] overflow-hidden flex h-[calc(100vh-220px)]">
          <ResizablePanelGroup direction="horizontal">
            {/* Sidebar */}
            <ResizablePanel
              defaultSize={220}
              minSize={200}
              maxSize={400}
              className="flex flex-col border-r border-border"
            >
              {/* Search */}
              <div className="p-3 border-b border-border">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Search topics..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 h-8 text-sm"
                  />
                </div>
              </div>

              {/* Topic List */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden">
                {Object.entries(groupedTopics).map(([namespace, topics]) => (
                  <div key={namespace}>
                    <div className="px-3 py-2 bg-muted/30 dark:bg-muted/10 border-b border-border">
                      <span className="text-[11px] font-medium text-[#767684] uppercase tracking-wide">
                        {namespace}
                      </span>
                    </div>
                    {topics.map((topic) => (
                      <TopicSidebarItem
                        key={topic.name}
                        topic={topic}
                        isSelected={selectedTopic?.name === topic.name}
                        isSubscribed={activeSubscriptions.has(topic.name)}
                        onClick={() => setSelectedTopic(topic)}
                      />
                    ))}
                  </div>
                ))}
                {filteredTopics.length === 0 && (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    {searchQuery ? "No topics match" : "No topics found"}
                  </div>
                )}
              </div>
            </ResizablePanel>

            <ResizableHandle />

            {/* Main Panel */}
            <ResizablePanel
              defaultSize={75}
              className="flex flex-col min-h-0 overflow-hidden"
            >
              {selectedTopic ? (
                <>
                  {/* Topic Header */}
                  <div className="p-4 border-b border-border overflow-hidden">
                    <div className="flex items-start justify-between gap-3 min-w-0">
                      <div className="min-w-0 flex-1">
                        <h3 className="font-mono text-foreground font-medium truncate">
                          {selectedTopic.name}
                        </h3>
                        <p className="font-mono text-xs text-[#767684] mt-1 truncate">
                          {selectedTopic.type}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant={isSubscribed ? "destructive" : "default"}
                        className="flex-shrink-0"
                        onClick={() =>
                          isSubscribed
                            ? handleUnsubscribe(selectedTopic.name)
                            : handleSubscribe(
                                selectedTopic.name,
                                selectedTopic.type
                              )
                        }
                      >
                        {isSubscribed ? "Unsubscribe" : "Subscribe"}
                      </Button>
                    </div>
                  </div>

                  {/* Tabs */}
                  <Tabs
                    value={activeTab}
                    onValueChange={setActiveTab}
                    className="flex-1 flex flex-col min-h-0"
                  >
                    <TabsList className="mx-4 mt-3 w-fit">
                      <TabsTrigger value="subscribe" className="gap-2">
                        <Radio className="size-3" />
                        Subscribe
                      </TabsTrigger>
                      <TabsTrigger value="publish" className="gap-2">
                        <Send className="size-3" />
                        Publish
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent
                      value="subscribe"
                      className="flex-1 overflow-hidden m-0 p-4 min-h-0"
                    >
                      {isSubscribed ? (
                        messageFields.length > 0 ? (
                          <div className="h-full overflow-y-auto overflow-x-hidden rounded-lg border border-border">
                            {messageFields.map((field) => (
                              <FieldRow
                                key={field.name}
                                field={field}
                                expanded={expandedFields}
                                onToggle={toggleField}
                              />
                            ))}
                          </div>
                        ) : (
                          <div className="flex items-center justify-center h-full text-muted-foreground">
                            Waiting for message...
                          </div>
                        )
                      ) : (
                        <div className="flex items-center justify-center h-full text-muted-foreground">
                          Subscribe to see message fields
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent
                      value="publish"
                      className="flex-1 overflow-hidden m-0 p-4 min-h-0"
                    >
                      {isSubscribed && messageFields.length > 0 ? (
                        <div className="h-full flex flex-col">
                          <div className="flex-1 overflow-y-auto overflow-x-hidden rounded-lg border border-border mb-4">
                            {messageFields.map((field) => (
                              <PublishFieldRow
                                key={field.name}
                                field={field}
                                values={publishValues}
                                onChange={(key, val) =>
                                  setPublishValues((prev) => ({
                                    ...prev,
                                    [key]: val,
                                  }))
                                }
                              />
                            ))}
                          </div>
                          <Button onClick={handlePublish} className="w-full">
                            <Send className="size-4 mr-2" />
                            Publish Message
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center h-full text-muted-foreground">
                          {isSubscribed
                            ? "Waiting for message structure..."
                            : "Subscribe first to get message structure"}
                        </div>
                      )}
                    </TabsContent>
                  </Tabs>
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  Select a topic from the sidebar
                </div>
              )}
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </div>
    </div>
  );
}
