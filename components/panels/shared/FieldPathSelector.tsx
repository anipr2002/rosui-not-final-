// components/panels/shared/FieldPathSelector.tsx
// Tree-based field path picker for selecting nested message fields

"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  ChevronRight,
  ChevronDown,
  ChevronsUpDown,
  Check,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

// ==================== Types ====================

interface FieldInfo {
  name: string;
  type: string;
  isArray: boolean;
  children?: FieldInfo[];
}

interface TreeNode {
  name: string;
  fullPath: string;
  type: string;
  children: TreeNode[];
  isExpanded?: boolean;
  isLeaf: boolean;
  isLoading?: boolean;
}

export interface FieldPathSelectorProps {
  /** Selected topic (to determine message structure) */
  topic: string;
  /** Message type of the topic */
  messageType: string;
  /** Currently selected field path */
  value: string;
  /** Callback when field path is selected */
  onChange: (fieldPath: string) => void;
  /** Data source mode */
  source: "live" | "playback";
  /** Placeholder text */
  placeholder?: string;
  /** Disable the selector */
  disabled?: boolean;
}

// ==================== Field Extraction from Message (like topics-display.tsx) ====================

// Extract field type from value
function getFieldType(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "boolean") return "bool";
  if (typeof value === "number") {
    return Number.isInteger(value) ? "int32" : "float64";
  }
  if (typeof value === "string") return "string";
  if (Array.isArray(value)) {
    if (value.length === 0) return "array[]";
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

// Extract fields from a message object (adapted from topics-display.tsx)
function extractFieldsFromMessage(obj: unknown, prefix = ""): FieldInfo[] {
  if (obj === null || obj === undefined || typeof obj !== "object") {
    return [];
  }

  const fields: FieldInfo[] = [];

  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const fieldName = prefix ? `${prefix}.${key}` : key;
    const isArray = Array.isArray(value);
    const type = getFieldType(value);

    const field: FieldInfo = {
      name: key,
      type,
      isArray,
    };

    if (typeof value === "object" && value !== null && !isArray) {
      if (
        !("sec" in value && "nanosec" in value) &&
        !("secs" in value && "nsecs" in value)
      ) {
        field.children = extractFieldsFromMessage(value, fieldName);
      }
    } else if (isArray && value.length > 0 && typeof value[0] === "object") {
      field.children = extractFieldsFromMessage(value[0], `${fieldName}[:]`);
    }

    fields.push(field);
  }

  return fields;
}

// Convert FieldInfo tree to TreeNode tree
function fieldInfoToTreeNodes(
  fields: FieldInfo[],
  parentPath = ""
): TreeNode[] {
  return fields.map((field) => {
    const fullPath = parentPath ? `${parentPath}.${field.name}` : field.name;
    const hasChildren = field.children && field.children.length > 0;

    return {
      name: field.name,
      fullPath,
      type: field.type,
      children: hasChildren
        ? fieldInfoToTreeNodes(field.children!, fullPath)
        : [],
      isExpanded: false,
      isLeaf: !hasChildren,
    };
  });
}

// ==================== Tree Node Component ====================

function TreeNodeItem({
  node,
  depth,
  selectedPath,
  onSelect,
  onToggle,
}: {
  node: TreeNode;
  depth: number;
  selectedPath: string;
  onSelect: (path: string) => void;
  onToggle: (node: TreeNode) => void;
}) {
  const isSelected = selectedPath === node.fullPath;
  const hasChildren = !node.isLeaf && node.children.length > 0;

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 px-2 py-1.5 cursor-pointer hover:bg-muted/50 rounded-sm transition-colors",
          isSelected && "bg-primary/10 text-primary"
        )}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => onSelect(node.fullPath)}
      >
        {/* Expand/collapse icon */}
        {hasChildren ? (
          <button
            className="p-0.5 hover:bg-muted rounded"
            onClick={(e) => {
              e.stopPropagation();
              onToggle(node);
            }}
          >
            {node.isExpanded ? (
              <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
            ) : (
              <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
            )}
          </button>
        ) : (
          <span className="w-5" />
        )}

        {/* Selection indicator */}
        <Check
          className={cn(
            "h-3.5 w-3.5 shrink-0",
            isSelected ? "text-primary opacity-100" : "opacity-0"
          )}
        />

        {/* Node name */}
        <span
          className={cn(
            "font-mono text-sm truncate flex-1",
            depth === 0 && "font-medium"
          )}
        >
          {node.name}
        </span>

        {/* Type indicator */}
        <span className="text-xs text-muted-foreground truncate max-w-[100px]">
          {node.type}
        </span>
      </div>

      {/* Children */}
      {node.isExpanded && node.children.length > 0 && (
        <div>
          {node.children.map((child) => (
            <TreeNodeItem
              key={child.fullPath}
              node={child}
              depth={depth + 1}
              selectedPath={selectedPath}
              onSelect={onSelect}
              onToggle={onToggle}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ==================== Main Component ====================

export function FieldPathSelector({
  topic,
  messageType,
  value,
  onChange,
  source,
  placeholder = "Select field...",
  disabled = false,
}: FieldPathSelectorProps) {
  const [open, setOpen] = useState(false);
  const [nodes, setNodes] = useState<TreeNode[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const lastTopicRef = useRef<string>("");

  // Playback store for getting messages
  const playbackEngine = usePlaybackStore((s) => s.engine);

  // Load fields when topic changes
  useEffect(() => {
    if (!topic || !messageType) {
      setNodes([]);
      setErrorMessage(null);
      return;
    }

    // Skip if same topic
    if (topic === lastTopicRef.current) {
      return;
    }
    lastTopicRef.current = topic;

    const loadFields = async () => {
      setIsLoading(true);
      setNodes([]);
      setErrorMessage(null);

      try {
        if (source === "playback" && playbackEngine) {
          // For playback: Get first message from the topic and extract fields
          // Get message at the very beginning
          const msg = await playbackEngine.getMessageAtTime(topic, BigInt(0));
          if (msg?.data && typeof msg.data === "object") {
            const fields = extractFieldsFromMessage(msg.data);
            const treeNodes = fieldInfoToTreeNodes(fields);
            setNodes(treeNodes);
          } else if (msg?.data) {
            // Got a message but it's not an object (might be CDR encoded)
            setErrorMessage(
              "Message data could not be decoded. Check browser console for details."
            );
          } else {
            // No message at all - could be compression issue
            setErrorMessage(
              "No messages found for this topic. If using compressed MCAP, check browser console for decompression errors."
            );
          }
        } else {
          // For live: Subscribe temporarily to get a sample message
          let gotFields = false;

          // First try getMessageDetails API (fast, no subscription needed)
          try {
            const result = await connectionManager.getMessageDetails(
              "primary",
              messageType
            );

            if (result.typedefs && result.typedefs.length > 0) {
              const mainType = result.typedefs[0];
              const rootNodes: TreeNode[] = mainType.fieldnames.map(
                (name, i) => {
                  const fieldType = mainType.fieldtypes[i];
                  const isPrim = isPrimitive(fieldType);
                  return {
                    name,
                    fullPath: name,
                    type: fieldType,
                    children: [],
                    isExpanded: false,
                    isLeaf: isPrim,
                  };
                }
              );

              // Cache nested types for expansion
              for (const typedef of result.typedefs) {
                schemaCache.set(
                  typedef.type,
                  typedef.fieldnames.map((n, i) => ({
                    name: n,
                    type: typedef.fieldtypes[i],
                  }))
                );
              }

              setNodes(rootNodes);
              gotFields = true;
            }
          } catch (err) {
            console.warn(
              "getMessageDetails not available, trying subscription:",
              err
            );
          }

          // Fallback: Subscribe temporarily and get a sample message
          if (!gotFields) {
            try {
              const sampleMessage = await new Promise<unknown>(
                (resolve, reject) => {
                  const timeout = setTimeout(() => {
                    reject(new Error("Timeout waiting for message"));
                  }, 5000); // 5 second timeout

                  const unsub = connectionManager.subscribeToTopic(
                    "primary",
                    topic,
                    messageType,
                    (message) => {
                      clearTimeout(timeout);
                      unsub(); // Unsubscribe immediately after first message
                      resolve(message);
                    },
                    { throttleRate: 0, queueSize: 1 }
                  );
                }
              );

              if (sampleMessage && typeof sampleMessage === "object") {
                const fields = extractFieldsFromMessage(sampleMessage);
                const treeNodes = fieldInfoToTreeNodes(fields);
                setNodes(treeNodes);
                gotFields = true;
              }
            } catch (err) {
              console.error("Failed to get sample message:", err);
            }
          }

          if (!gotFields) {
            setErrorMessage("No messages received. Is the topic publishing?");
          }
        }
      } catch (error) {
        console.error("Failed to load fields:", error);
        // Show more helpful error message
        const errorMsg =
          error instanceof Error ? error.message : String(error);
        if (
          errorMsg.includes("LZ4") ||
          errorMsg.includes("decompress") ||
          errorMsg.includes("WASM")
        ) {
          setErrorMessage(
            "Decompression failed. Check console for details."
          );
        } else {
          setErrorMessage(`Failed to load fields: ${errorMsg}`);
        }
      }

      setIsLoading(false);
    };

    loadFields();
  }, [topic, messageType, source, playbackEngine]);

  // Toggle expand/collapse
  const handleToggle = useCallback((node: TreeNode) => {
    setNodes((prev) =>
      updateTreeNode(prev, node.fullPath, { isExpanded: !node.isExpanded })
    );
  }, []);

  // Handle selection
  const handleSelect = (path: string) => {
    onChange(path);
    setOpen(false);
  };

  const isDisabled = disabled || !topic || !messageType;

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={isDisabled}
          className="w-full justify-between h-8 text-sm font-normal"
        >
          <span
            className={cn(
              "truncate font-mono",
              !value && "text-muted-foreground"
            )}
          >
            {value || placeholder}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[350px] p-0" align="start">
        <ScrollArea className="h-[280px]">
          <div className="p-2">
            {isLoading ? (
              <div className="flex items-center justify-center gap-2 py-8 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm">Loading fields...</span>
              </div>
            ) : errorMessage ? (
              <div className="text-sm text-muted-foreground text-center py-8 px-4">
                {errorMessage}
              </div>
            ) : nodes.length === 0 ? (
              <div className="text-sm text-muted-foreground text-center py-8">
                {!topic ? "Select a topic first" : "No fields available"}
              </div>
            ) : (
              nodes.map((node) => (
                <TreeNodeItem
                  key={node.fullPath}
                  node={node}
                  depth={0}
                  selectedPath={value}
                  onSelect={handleSelect}
                  onToggle={handleToggle}
                />
              ))
            )}
          </div>
        </ScrollArea>

        {/* Footer with current selection */}
        {value && (
          <div className="border-t px-3 py-2 bg-muted/30">
            <span className="text-xs font-mono text-muted-foreground">
              {value}
            </span>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

// ==================== Helpers ====================

interface SchemaField {
  name: string;
  type: string;
}

const schemaCache = new Map<string, SchemaField[]>();

const PRIMITIVE_TYPES = [
  "bool",
  "int8",
  "uint8",
  "int16",
  "uint16",
  "int32",
  "uint32",
  "int64",
  "uint64",
  "float32",
  "float64",
  "string",
  "time",
  "duration",
  "byte",
  "char",
];

function isPrimitive(type: string): boolean {
  const baseType = type
    .replace(/\[\d*\]$/, "")
    .replace(/\[\]$/, "")
    .trim();
  return PRIMITIVE_TYPES.includes(baseType);
}

function updateTreeNode(
  nodes: TreeNode[],
  path: string,
  updates: Partial<TreeNode>
): TreeNode[] {
  return nodes.map((node) => {
    if (node.fullPath === path) {
      return { ...node, ...updates };
    }
    if (
      path.startsWith(node.fullPath + ".") ||
      path.startsWith(node.fullPath + "[:].")
    ) {
      if (node.children.length > 0) {
        return {
          ...node,
          children: updateTreeNode(node.children, path, updates),
        };
      }
    }
    return node;
  });
}
