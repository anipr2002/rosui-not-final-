"use client";

import React, { useState, useEffect } from "react";
import { useLifecycleStore } from "@/lib/stores/lifecycleStore";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { UnsavedChangesBar } from "@/components/misc-components/unsaved-changes-bar";
import { Trash2, Plus } from "lucide-react";
import type { LifecycleSeries, LifecycleSettings } from "./types";
import { TopicPathSelector } from "./topic-path-selector";

export function SettingsPanel() {
  const settings = useLifecycleStore((s) => s.settings);
  const series = useLifecycleStore((s) => s.series);
  const updateSettings = useLifecycleStore((s) => s.updateSettings);
  const updateXAxisSettings = useLifecycleStore((s) => s.updateXAxisSettings);
  const addSeries = useLifecycleStore((s) => s.addSeries);
  const removeSeries = useLifecycleStore((s) => s.removeSeries);

  // Local state for form
  const [localSettings, setLocalSettings] =
    useState<LifecycleSettings>(settings);
  const [localSeries, setLocalSeries] = useState<LifecycleSeries[]>(series);
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // New series form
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

  // Sync local state with store
  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  useEffect(() => {
    setLocalSeries(series);
  }, [series]);

  // Check for changes
  useEffect(() => {
    const settingsChanged =
      JSON.stringify(localSettings) !== JSON.stringify(settings);
    const seriesChanged =
      JSON.stringify(localSeries) !== JSON.stringify(series);
    setIsDirty(settingsChanged || seriesChanged);
  }, [localSettings, localSeries, settings, series]);

  const handleSave = () => {
    setIsSaving(true);
    updateSettings(localSettings);
    updateXAxisSettings(localSettings.xAxis);

    // Handle series changes
    const currentIds = series.map((s) => s.id);
    const localIds = localSeries.map((s) => s.id);

    // Remove deleted series
    currentIds.forEach((id) => {
      if (!localIds.includes(id)) {
        removeSeries(id);
      }
    });

    // Add new series
    localSeries.forEach((s) => {
      if (!currentIds.includes(s.id)) {
        addSeries(s);
      }
    });

    setIsSaving(false);
    setIsDirty(false);
  };

  const handleReset = () => {
    setLocalSettings(settings);
    setLocalSeries(series);
    setIsDirty(false);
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

    setLocalSeries([...localSeries, newSeriesItem]);
    setNewSeries({
      messagePath: "",
      label: "",
      timestampField: "receive_time",
      stateField: "goal_state",
    });
    setShowAddForm(false);
  };

  const handleRemoveSeries = (id: string) => {
    setLocalSeries(localSeries.filter((s) => s.id !== id));
  };

  return (
    <div className="flex flex-col items-center w-full px-4 py-6">
      <div className="w-full max-w-4xl space-y-6">
        {/* General Settings */}
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="px-6 py-4">
            <div className="text-foreground font-medium">General</div>
            <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
              Configure the panel title and behavior.
            </div>
          </div>
          <div className="bg-background rounded-lg shadow-sm divide-y divide-border">
            {/* Title */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">Title</div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Display title for the panel.
                </div>
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px]">
                  <Input
                    value={localSettings.title}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        title: e.target.value,
                      })
                    }
                    className="h-8 text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Sync with other plots */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Sync with other plots
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Synchronize time axis with other visualization panels.
                </div>
              </div>
              <div className="flex grow justify-end">
                <Switch
                  checked={localSettings.syncWithOtherPlots}
                  onCheckedChange={(checked) =>
                    setLocalSettings({
                      ...localSettings,
                      syncWithOtherPlots: checked,
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* X Axis Settings */}
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="px-6 py-4">
            <div className="text-foreground font-medium">X Axis</div>
            <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
              Configure the time axis range and behavior.
            </div>
          </div>
          <div className="bg-background rounded-lg shadow-sm divide-y divide-border">
            {/* Min */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">Min</div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Minimum value for the time axis.
                </div>
              </div>
              <div className="flex grow justify-end gap-3">
                <Select
                  value={localSettings.xAxis.minMode}
                  onValueChange={(v) =>
                    setLocalSettings({
                      ...localSettings,
                      xAxis: {
                        ...localSettings.xAxis,
                        minMode: v as "auto" | "manual",
                      },
                    })
                  }
                >
                  <SelectTrigger className="w-[100px] h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto</SelectItem>
                    <SelectItem value="manual">Manual</SelectItem>
                  </SelectContent>
                </Select>
                {localSettings.xAxis.minMode === "manual" && (
                  <Input
                    type="number"
                    value={localSettings.xAxis.minValue}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        xAxis: {
                          ...localSettings.xAxis,
                          minValue: parseFloat(e.target.value) || 0,
                        },
                      })
                    }
                    className="w-[140px] h-8 text-sm"
                  />
                )}
              </div>
            </div>

            {/* Max */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">Max</div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Maximum value for the time axis.
                </div>
              </div>
              <div className="flex grow justify-end gap-3">
                <Select
                  value={localSettings.xAxis.maxMode}
                  onValueChange={(v) =>
                    setLocalSettings({
                      ...localSettings,
                      xAxis: {
                        ...localSettings.xAxis,
                        maxMode: v as "auto" | "manual",
                      },
                    })
                  }
                >
                  <SelectTrigger className="w-[100px] h-8 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="auto">Auto</SelectItem>
                    <SelectItem value="manual">Manual</SelectItem>
                  </SelectContent>
                </Select>
                {localSettings.xAxis.maxMode === "manual" && (
                  <Input
                    type="number"
                    value={localSettings.xAxis.maxValue}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        xAxis: {
                          ...localSettings.xAxis,
                          maxValue: parseFloat(e.target.value) || 60,
                        },
                      })
                    }
                    className="w-[140px] h-8 text-sm"
                  />
                )}
              </div>
            </div>

            {/* Range */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Range (seconds)
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Time window to display on the chart.
                </div>
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px]">
                  <Input
                    type="number"
                    value={localSettings.xAxis.rangeSeconds}
                    onChange={(e) =>
                      setLocalSettings({
                        ...localSettings,
                        xAxis: {
                          ...localSettings.xAxis,
                          rangeSeconds: parseInt(e.target.value) || 30,
                        },
                      })
                    }
                    className="h-8 text-sm"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Series Settings */}
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="px-6 py-4 flex justify-between items-start">
            <div>
              <div className="text-foreground font-medium">Series</div>
              <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
                Configure which lifecycle nodes to monitor.
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAddForm(!showAddForm)}
            >
              <Plus className="h-4 w-4 mr-1" />
              Add Series
            </Button>
          </div>
          <div className="bg-background rounded-lg shadow-sm divide-y divide-border">
            {/* Add Series Form */}
            {showAddForm && (
              <div className="p-6 bg-muted/20 space-y-4">
                <div className="space-y-4">
                  <TopicPathSelector
                    value={newSeries.messagePath}
                    onChange={(path) =>
                      setNewSeries({ ...newSeries, messagePath: path })
                    }
                    placeholder="Select topic..."
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">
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
                      <label className="text-sm font-medium text-foreground mb-1.5 block">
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
                          <SelectItem value="start_state">
                            Start State
                          </SelectItem>
                          <SelectItem value="goal_state">Goal State</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-foreground mb-1.5 block">
                        Timestamp
                      </label>
                      <Select
                        value={newSeries.timestampField}
                        onValueChange={(v) =>
                          setNewSeries({
                            ...newSeries,
                            timestampField: v as
                              | "receive_time"
                              | "header_stamp",
                          })
                        }
                      >
                        <SelectTrigger className="h-8 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="receive_time">
                            Receive Time
                          </SelectItem>
                          <SelectItem value="header_stamp">
                            Header Stamp
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAddForm(false)}
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleAddSeries}
                    disabled={!newSeries.messagePath}
                  >
                    Add
                  </Button>
                </div>
              </div>
            )}

            {/* Series List */}
            {localSeries.length === 0 ? (
              <div className="p-6 text-center text-sm text-muted-foreground">
                No series configured. Click "Add Series" to add one.
              </div>
            ) : (
              localSeries.map((s) => (
                <div
                  key={s.id}
                  className="flex w-full justify-between items-center gap-x-6 p-6"
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-foreground truncate">
                      {s.label}
                    </div>
                    <div className="text-xs text-muted-foreground font-mono truncate">
                      {s.messagePath}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>
                      {s.stateField === "start_state" ? "Start" : "Goal"} State
                    </span>
                    <span>•</span>
                    <span>
                      {s.timestampField === "receive_time"
                        ? "Receive"
                        : "Header"}{" "}
                      Time
                    </span>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => handleRemoveSeries(s.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <UnsavedChangesBar
        show={isDirty}
        onReset={handleReset}
        onSave={handleSave}
        isSaving={isSaving}
      />
    </div>
  );
}
