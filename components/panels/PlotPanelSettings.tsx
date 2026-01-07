// components/panels/PlotPanelSettings.tsx
// Settings dialog content for the Plot panel

"use client";

import { useState } from "react";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Trash2, Plus } from "lucide-react";
import {
  TopicSelector,
  FieldPathSelector,
  SettingsSection,
  SettingsField,
} from "@/components/panels/shared";
import type { PanelSettingsProps } from "@/lib/panels/types";
import type { PlotSeries } from "@/lib/stores/createPlotStore";
import { generateSeriesId, getNextColor } from "@/lib/stores/createPlotStore";

// ==================== Settings Interface ====================

export interface PlotPanelSettings {
  timeWindow: number;
  showGrid: boolean;
  showLegend: boolean;
  yAxisAuto: boolean;
  yAxisMin: number;
  yAxisMax: number;
  series: PlotSeries[];
}

// ==================== Default Settings ====================

export const DEFAULT_PLOT_PANEL_SETTINGS: PlotPanelSettings = {
  timeWindow: 30,
  showGrid: true,
  showLegend: true,
  yAxisAuto: true,
  yAxisMin: 0,
  yAxisMax: 100,
  series: [],
};

// ==================== Component ====================

export function PlotPanelSettings({
  settings,
  onSettingsChange,
  source,
}: PanelSettingsProps<PlotPanelSettings>) {
  const [newTopic, setNewTopic] = useState("");
  const [newMessageType, setNewMessageType] = useState("");
  const [newFieldPath, setNewFieldPath] = useState("");

  const handleAddSeries = () => {
    if (!newTopic || !newFieldPath) return;

    const newSeries: PlotSeries = {
      id: generateSeriesId(),
      topic: newTopic,
      messageType: newMessageType || "std_msgs/Float64",
      fieldPath: newFieldPath,
      label: `${newTopic}/${newFieldPath}`.slice(-30),
      color: getNextColor(settings.series),
      enabled: true,
      lineWidth: 2,
    };

    onSettingsChange({
      series: [...settings.series, newSeries],
    });

    setNewTopic("");
    setNewMessageType("");
    setNewFieldPath("");
  };

  const handleRemoveSeries = (id: string) => {
    onSettingsChange({
      series: settings.series.filter((s) => s.id !== id),
    });
  };

  const handleUpdateSeries = (id: string, updates: Partial<PlotSeries>) => {
    onSettingsChange({
      series: settings.series.map((s) =>
        s.id === id ? { ...s, ...updates } : s
      ),
    });
  };

  return (
    <>
      <SettingsSection title="Time">
        <SettingsField
          label="Time Window"
          description={`${settings.timeWindow}s`}
        >
          <Slider
            value={[settings.timeWindow]}
            onValueChange={([value]) => onSettingsChange({ timeWindow: value })}
            min={5}
            max={300}
            step={5}
          />
        </SettingsField>
      </SettingsSection>

      <SettingsSection title="Display">
        <SettingsField label="Show Grid">
          <div className="flex justify-end">
            <Switch
              checked={settings.showGrid}
              onCheckedChange={(checked) =>
                onSettingsChange({ showGrid: checked })
              }
            />
          </div>
        </SettingsField>

        <SettingsField label="Show Legend">
          <div className="flex justify-end">
            <Switch
              checked={settings.showLegend}
              onCheckedChange={(checked) =>
                onSettingsChange({ showLegend: checked })
              }
            />
          </div>
        </SettingsField>

        <SettingsField label="Auto Y-Axis">
          <div className="flex justify-end">
            <Switch
              checked={settings.yAxisAuto}
              onCheckedChange={(checked) =>
                onSettingsChange({ yAxisAuto: checked })
              }
            />
          </div>
        </SettingsField>

        {!settings.yAxisAuto && (
          <SettingsField label="Y-Axis Range">
            <div className="flex items-center gap-2">
              <Input
                type="number"
                value={settings.yAxisMin}
                onChange={(e) =>
                  onSettingsChange({
                    yAxisMin: parseFloat(e.target.value) || 0,
                  })
                }
                placeholder="Min"
                className="h-8 text-sm w-20"
              />
              <span className="text-muted-foreground">-</span>
              <Input
                type="number"
                value={settings.yAxisMax}
                onChange={(e) =>
                  onSettingsChange({
                    yAxisMax: parseFloat(e.target.value) || 100,
                  })
                }
                placeholder="Max"
                className="h-8 text-sm w-20"
              />
            </div>
          </SettingsField>
        )}
      </SettingsSection>

      <SettingsSection title="Data Series">
        {/* Existing series list */}
        {settings.series.length > 0 && (
          <div className="p-3 space-y-2">
            {settings.series.map((s) => (
              <div
                key={s.id}
                className="flex items-center gap-2 p-2 border rounded-md bg-muted/30"
              >
                <div
                  className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: s.color }}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-medium truncate">{s.label}</div>
                  <div className="text-[10px] text-muted-foreground font-mono truncate">
                    {s.topic} → {s.fieldPath}
                  </div>
                </div>
                <Switch
                  checked={s.enabled}
                  onCheckedChange={(checked) =>
                    handleUpdateSeries(s.id, { enabled: checked })
                  }
                  className="scale-75"
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => handleRemoveSeries(s.id)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </div>
            ))}
          </div>
        )}

        {settings.series.length === 0 && (
          <div className="p-4 text-center text-xs text-muted-foreground">
            No series added. Select a topic and field below to start plotting.
          </div>
        )}

        {/* Add new series */}
        <div className="p-3 pt-0 border-t mt-2 space-y-3">
          <div className="text-xs font-medium text-muted-foreground pt-3">
            Add Series
          </div>
          <TopicSelector
            value={newTopic}
            onChange={(topic, messageType) => {
              setNewTopic(topic);
              setNewMessageType(messageType || "");
              setNewFieldPath(""); // Reset field path when topic changes
            }}
            source={source}
            placeholder="Select topic..."
          />
          <FieldPathSelector
            topic={newTopic}
            messageType={newMessageType}
            value={newFieldPath}
            onChange={setNewFieldPath}
            source={source}
            placeholder="Select field..."
            disabled={!newTopic}
          />
          <Button
            variant="outline"
            size="sm"
            className="w-full"
            onClick={handleAddSeries}
            disabled={!newTopic || !newFieldPath}
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Series
          </Button>
        </div>
      </SettingsSection>
    </>
  );
}






