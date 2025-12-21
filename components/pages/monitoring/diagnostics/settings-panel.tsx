"use client";

import React from "react";
import { useDiagnosticsStore } from "@/lib/stores/diagnosticsStore";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RotateCcw, Settings } from "lucide-react";

export function SettingsPanel() {
  const settings = useDiagnosticsStore((s) => s.settings);
  const updateSettings = useDiagnosticsStore((s) => s.updateSettings);
  const clearData = useDiagnosticsStore((s) => s.clearData);

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      {/* Page Header */}
      <div>
        <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Diagnostics Settings
        </h2>
        <p className="text-sm text-muted-foreground">
          Configure how diagnostics data is collected and displayed
        </p>
      </div>

      {/* Settings Card */}
      <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
        <div className="bg-background rounded-lg shadow-sm divide-y divide-border">
          {/* Topic Selection */}
          <div className="flex w-full justify-between items-start gap-x-20 p-6">
            <div className="shrink">
              <div className="text-sm font-medium text-foreground">
                Diagnostics Topic
              </div>
              <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                Select which diagnostics topic to subscribe to. Use
                /diagnostics_agg for aggregated diagnostics from the
                diagnostic_aggregator node.
              </div>
            </div>
            <div className="flex grow justify-end">
              <div className="w-[260px]">
                <Select
                  value={settings.topic}
                  onValueChange={(value) => updateSettings({ topic: value })}
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="/diagnostics">/diagnostics</SelectItem>
                    <SelectItem value="/diagnostics_agg">
                      /diagnostics_agg
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Time Window */}
          <div className="flex w-full justify-between items-start gap-x-20 p-6">
            <div className="shrink">
              <div className="text-sm font-medium text-foreground">
                Chart Time Window
              </div>
              <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                How much historical data to display in the hardware and network
                charts.
              </div>
            </div>
            <div className="flex grow justify-end">
              <div className="w-[260px]">
                <Select
                  value={settings.timeWindow.toString()}
                  onValueChange={(value) =>
                    updateSettings({ timeWindow: parseInt(value) })
                  }
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 seconds</SelectItem>
                    <SelectItem value="60">1 minute</SelectItem>
                    <SelectItem value="300">5 minutes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Refresh Rate */}
          <div className="flex w-full justify-between items-start gap-x-20 p-6">
            <div className="shrink">
              <div className="text-sm font-medium text-foreground">
                Refresh Rate
              </div>
              <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                How often to process incoming diagnostics messages. Lower values
                reduce CPU usage but may miss fast updates.
              </div>
            </div>
            <div className="flex grow justify-end">
              <div className="w-[260px]">
                <Select
                  value={settings.refreshRate.toString()}
                  onValueChange={(value) =>
                    updateSettings({ refreshRate: parseInt(value) })
                  }
                >
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">1 Hz (Low CPU)</SelectItem>
                    <SelectItem value="2">2 Hz (Balanced)</SelectItem>
                    <SelectItem value="5">5 Hz (Responsive)</SelectItem>
                    <SelectItem value="10">10 Hz (Real-time)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Show Stale Components */}
          <div className="flex w-full justify-between items-start gap-x-20 p-6">
            <div className="shrink">
              <div className="text-sm font-medium text-foreground">
                Show Stale Components
              </div>
              <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                Display components that have stopped reporting. Stale components
                may indicate crashed nodes or network issues.
              </div>
            </div>
            <div className="flex grow justify-end">
              <div className="w-[260px] flex justify-end">
                <Switch
                  checked={settings.showStale}
                  onCheckedChange={(checked) =>
                    updateSettings({ showStale: checked })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Data Management */}
      <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
        <div className="px-6 py-4">
          <div className="text-foreground font-medium">Data Management</div>
          <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
            Clear collected diagnostics data and chart history
          </div>
        </div>
        <div className="bg-background rounded-lg shadow-sm">
          <div className="flex w-full justify-between items-center gap-x-20 p-6">
            <div className="shrink">
              <div className="text-sm font-medium text-foreground">
                Clear All Data
              </div>
              <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                Remove all stored component data and reset chart history. New
                data will be collected from the next incoming message.
              </div>
            </div>
            <div className="flex grow justify-end">
              <Button variant="outline" onClick={clearData} className="gap-2">
                <RotateCcw className="h-4 w-4" />
                Clear Data
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
