"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { useLifecycleStore } from "@/lib/stores/lifecycleStore";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Trash2,
  Eye,
  EyeOff,
} from "lucide-react";
import type { LifecycleSeries } from "./types";
import { TopicPathSelector } from "./topic-path-selector";

export function SeriesPanel() {
  const series = useLifecycleStore((s) => s.series);
  const addSeries = useLifecycleStore((s) => s.addSeries);
  const removeSeries = useLifecycleStore((s) => s.removeSeries);
  const toggleSeries = useLifecycleStore((s) => s.toggleSeries);

  const [expandedSeries, setExpandedSeries] = useState<Set<string>>(new Set());
  const [showAddForm, setShowAddForm] = useState(false);
  const [newSeries, setNewSeries] = useState<{
    messagePath: string;
    label: string;
    timestampField: "receive_time" | "header_stamp";
    stateField: "start_state" | "goal_state";
  }>({
    messagePath: "",
    label: "",
    timestampField: "receive_time",
    stateField: "goal_state",
  });

  const toggleExpanded = (id: string) => {
    setExpandedSeries((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleAddSeries = () => {
    if (!newSeries.messagePath) return;

    const newSeriesItem: LifecycleSeries = {
      id: `series-${Date.now()}`,
      messagePath: newSeries.messagePath,
      label:
        newSeries.label || newSeries.messagePath.split("/").pop() || "Series",
      timestampField: newSeries.timestampField,
      stateField: newSeries.stateField,
      enabled: true,
    };

    addSeries(newSeriesItem);
    setNewSeries({
      messagePath: "",
      label: "",
      timestampField: "receive_time",
      stateField: "goal_state",
    });
    setShowAddForm(false);
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-border flex items-center justify-between">
        <span className="text-sm font-medium text-foreground">Series</span>
        <Button
          variant="ghost"
          size="icon"
          className="h-7 w-7"
          onClick={() => setShowAddForm(!showAddForm)}
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>

      {/* Add Series Form */}
      {showAddForm && (
        <div className="p-4 border-b border-border bg-muted/30 space-y-3">
          <TopicPathSelector
            value={newSeries.messagePath}
            onChange={(path) =>
              setNewSeries({ ...newSeries, messagePath: path })
            }
            placeholder="Select topic..."
          />
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Label
            </label>
            <Input
              value={newSeries.label}
              onChange={(e) =>
                setNewSeries({ ...newSeries, label: e.target.value })
              }
              placeholder="E.g., Start State"
              className="h-8 text-sm"
            />
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              State Field
            </label>
            <Select
              value={newSeries.stateField}
              onValueChange={(v) =>
                setNewSeries({
                  ...newSeries,
                  stateField: v as "start_state" | "goal_state",
                })
              }
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="start_state">Start State</SelectItem>
                <SelectItem value="goal_state">Goal State</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-xs text-muted-foreground mb-1 block">
              Timestamp
            </label>
            <Select
              value={newSeries.timestampField}
              onValueChange={(v) =>
                setNewSeries({
                  ...newSeries,
                  timestampField: v as "receive_time" | "header_stamp",
                })
              }
            >
              <SelectTrigger className="h-8 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="receive_time">Receive Time</SelectItem>
                <SelectItem value="header_stamp">Header Stamp</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => setShowAddForm(false)}
            >
              Cancel
            </Button>
            <Button
              size="sm"
              className="flex-1"
              onClick={handleAddSeries}
              disabled={!newSeries.messagePath}
            >
              Add
            </Button>
          </div>
        </div>
      )}

      {/* Series List */}
      <div className="flex-1 overflow-y-auto">
        {series.length === 0 ? (
          <div className="p-4 text-center text-sm text-muted-foreground">
            No series configured.
            <br />
            Click + to add a series.
          </div>
        ) : (
          series.map((s) => {
            const isExpanded = expandedSeries.has(s.id);

            return (
              <Collapsible
                key={s.id}
                open={isExpanded}
                onOpenChange={() => toggleExpanded(s.id)}
              >
                <div className="border-b border-border">
                  <CollapsibleTrigger asChild>
                    <div
                      className={cn(
                        "flex items-center gap-2 px-4 py-2 cursor-pointer hover:bg-muted/50 transition-colors",
                        !s.enabled && "opacity-50"
                      )}
                    >
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      )}
                      <span className="flex-1 text-sm font-medium truncate">
                        {s.label}
                      </span>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSeries(s.id);
                        }}
                      >
                        {s.enabled ? (
                          <Eye className="h-3.5 w-3.5" />
                        ) : (
                          <EyeOff className="h-3.5 w-3.5" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-destructive hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeSeries(s.id);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </CollapsibleTrigger>

                  <CollapsibleContent>
                    <div className="px-4 py-2 bg-muted/20 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          Message path
                        </span>
                        <span className="font-mono truncate max-w-[160px]">
                          {s.messagePath}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">
                          State Field
                        </span>
                        <span>
                          {s.stateField === "start_state"
                            ? "Start State"
                            : "Goal State"}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Timestamp</span>
                        <span>
                          {s.timestampField === "receive_time"
                            ? "Receive Time"
                            : "Header Stamp"}
                        </span>
                      </div>
                    </div>
                  </CollapsibleContent>
                </div>
              </Collapsible>
            );
          })
        )}
      </div>
    </div>
  );
}
