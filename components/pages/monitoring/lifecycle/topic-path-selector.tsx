"use client";

import React, { useState, useEffect, useCallback } from "react";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Input } from "@/components/ui/input";
import {
  ChevronRight,
  ChevronDown,
  ChevronsUpDown,
  Loader2,
  Search,
  Check,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface TopicPathSelectorProps {
  value: string;
  onChange: (path: string) => void;
  placeholder?: string;
}

interface TreeNode {
  name: string;
  fullPath: string;
  type: string;
  children: TreeNode[];
  isLoading?: boolean;
  isExpanded?: boolean;
  isLeaf: boolean;
}

// Known message type schemas (hardcoded for reliability)
// This avoids issues with dynamic message introspection
const KNOWN_SCHEMAS: Record<
  string,
  { fieldnames: string[]; fieldtypes: string[] }
> = {
  "lifecycle_msgs/msg/TransitionEvent": {
    fieldnames: ["timestamp", "transition", "start_state", "goal_state"],
    fieldtypes: [
      "builtin_interfaces/msg/Time",
      "lifecycle_msgs/msg/Transition",
      "lifecycle_msgs/msg/State",
      "lifecycle_msgs/msg/State",
    ],
  },
  "lifecycle_msgs/msg/State": {
    fieldnames: ["id", "label"],
    fieldtypes: ["uint8", "string"],
  },
  "lifecycle_msgs/msg/Transition": {
    fieldnames: ["id", "label"],
    fieldtypes: ["uint8", "string"],
  },
  "builtin_interfaces/msg/Time": {
    fieldnames: ["sec", "nanosec"],
    fieldtypes: ["int32", "uint32"],
  },
  // Add more known types as needed
};

// Primitive types that can't be expanded further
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
];

function isPrimitive(type: string): boolean {
  const baseType = type.replace("[]", "").trim();
  return PRIMITIVE_TYPES.includes(baseType);
}

function getSchema(
  type: string
): { fieldnames: string[]; fieldtypes: string[] } | null {
  const baseType = type.replace("[]", "").trim();
  return KNOWN_SCHEMAS[baseType] || null;
}

// Tree node component
function TreeNodeItem({
  node,
  depth,
  selectedPath,
  onSelect,
  onExpand,
}: {
  node: TreeNode;
  depth: number;
  selectedPath: string;
  onSelect: (path: string) => void;
  onExpand: (node: TreeNode) => void;
}) {
  const isSelected = selectedPath === node.fullPath;
  const hasChildren = !node.isLeaf;

  return (
    <div>
      <div
        className={cn(
          "flex items-center gap-1 px-2 py-1.5 cursor-pointer hover:bg-muted/50 rounded-sm transition-colors",
          isSelected && "bg-primary/10 text-primary"
        )}
        style={{ paddingLeft: `${depth * 16 + 8}px` }}
        onClick={() => {
          onSelect(node.fullPath);
        }}
      >
        {/* Expand/collapse icon */}
        {hasChildren ? (
          <button
            className="p-0.5 hover:bg-muted rounded"
            onClick={(e) => {
              e.stopPropagation();
              onExpand(node);
            }}
          >
            {node.isLoading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />
            ) : node.isExpanded ? (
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
          {node.type.split("/").pop()}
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
              onExpand={onExpand}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function TopicPathSelector({
  value,
  onChange,
  placeholder = "Select topic path...",
}: TopicPathSelectorProps) {
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [topics, setTopics] = useState<TreeNode[]>([]);
  const [isLoadingTopics, setIsLoadingTopics] = useState(false);

  // Fetch topics when connected
  useEffect(() => {
    if (!isConnected) {
      setTopics([]);
      return;
    }

    const fetchTopics = async () => {
      setIsLoadingTopics(true);
      try {
        const result = await connectionManager.getTopics("primary");
        const topicNodes: TreeNode[] = result.topics.map((topic, i) => {
          const type = result.types[i] || "";
          const schema = getSchema(type);
          // A topic can be expanded if we have a schema for it
          const canExpand = schema !== null;

          return {
            name: topic,
            fullPath: topic,
            type: type,
            children: [],
            isExpanded: false,
            isLeaf: !canExpand,
          };
        });
        setTopics(topicNodes);
      } catch (error) {
        console.error("Failed to fetch topics:", error);
        setTopics([]);
      }
      setIsLoadingTopics(false);
    };

    fetchTopics();
  }, [isConnected]);

  // Expand a node using hardcoded schema
  const handleExpand = useCallback((node: TreeNode) => {
    // If already expanded, collapse it
    if (node.isExpanded) {
      setTopics((prev) =>
        updateTreeNode(prev, node.fullPath, { isExpanded: false })
      );
      return;
    }

    // If children already loaded, just expand
    if (node.children.length > 0) {
      setTopics((prev) =>
        updateTreeNode(prev, node.fullPath, { isExpanded: true })
      );
      return;
    }

    // Get schema from hardcoded list
    const schema = getSchema(node.type);

    if (schema && schema.fieldnames.length > 0) {
      const children: TreeNode[] = schema.fieldnames.map((name, i) => {
        const fieldType = schema.fieldtypes[i];
        const fieldSchema = getSchema(fieldType);
        const canExpand = fieldSchema !== null;

        return {
          name,
          fullPath: `${node.fullPath}.${name}`,
          type: fieldType,
          children: [],
          isExpanded: false,
          isLeaf: !canExpand && isPrimitive(fieldType),
        };
      });

      setTopics((prev) =>
        updateTreeNode(prev, node.fullPath, {
          children,
          isExpanded: true,
        })
      );
    } else {
      // No schema available - mark as leaf
      setTopics((prev) =>
        updateTreeNode(prev, node.fullPath, {
          isLeaf: true,
        })
      );
    }
  }, []);

  // Handle selection
  const handleSelect = (path: string) => {
    onChange(path);
  };

  // Filter topics by search query
  const filteredTopics = searchQuery
    ? topics.filter(
        (t) =>
          t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          t.type.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : topics;

  if (!isConnected) {
    return (
      <div className="text-sm text-muted-foreground p-2 border border-dashed rounded-md">
        Connect to ROS to select topics
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between h-auto min-h-8 text-sm font-normal py-2"
          >
            <span
              className={cn(
                "truncate font-mono",
                !value && "text-muted-foreground font-normal"
              )}
            >
              {value || placeholder}
            </span>
            {isLoadingTopics ? (
              <Loader2 className="ml-2 h-4 w-4 shrink-0 animate-spin" />
            ) : (
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            )}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[450px] p-0" align="start">
          {/* Search input */}
          <div className="flex items-center border-b px-3 py-2">
            <Search className="h-4 w-4 text-muted-foreground mr-2" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search topics..."
              className="h-8 border-0 focus-visible:ring-0 p-0"
            />
          </div>

          {/* Tree view */}
          <ScrollArea className="h-[300px]">
            <div className="p-2">
              {filteredTopics.length === 0 ? (
                <div className="text-sm text-muted-foreground text-center py-4">
                  {isLoadingTopics ? "Loading topics..." : "No topics found."}
                </div>
              ) : (
                filteredTopics.map((topic) => (
                  <TreeNodeItem
                    key={topic.fullPath}
                    node={topic}
                    depth={0}
                    selectedPath={value}
                    onSelect={handleSelect}
                    onExpand={handleExpand}
                  />
                ))
              )}
            </div>
          </ScrollArea>

          {/* Footer with help text */}
          <div className="border-t px-3 py-2 bg-muted/30">
            <div className="text-xs text-muted-foreground">
              {value ? (
                <span className="font-mono">{value}</span>
              ) : (
                "Click ▸ to expand and drill into fields"
              )}
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

// Helper to update a node in the tree
function updateTreeNode(
  nodes: TreeNode[],
  path: string,
  updates: Partial<TreeNode>
): TreeNode[] {
  return nodes.map((node) => {
    if (node.fullPath === path) {
      return { ...node, ...updates };
    }
    if (path.startsWith(node.fullPath + ".") && node.children.length > 0) {
      return {
        ...node,
        children: updateTreeNode(node.children, path, updates),
      };
    }
    return node;
  });
}
