"use client";

import React from "react";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { useLogsStore } from "@/lib/stores/logsStore";
import { DEFAULT_LOGS_SETTINGS } from "@/lib/logs/types";
import { RotateCcw } from "lucide-react";

export function LogsSettings() {
  const settings = useLogsStore((s) => s.settings);
  const setSettings = useLogsStore((s) => s.setSettings);

  const handleReset = () => {
    setSettings(DEFAULT_LOGS_SETTINGS);
  };

  return (
    <div className="flex flex-col items-center w-full px-4 py-6">
      <div className="w-full max-w-4xl space-y-6">
        {/* General Settings */}
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="px-6 py-4">
            <div className="text-foreground font-medium">General</div>
            <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
              Configure how logs are collected and displayed.
            </div>
          </div>
          <div className="bg-background rounded-lg shadow-sm divide-y divide-border">
            {/* Topic */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Log Topic
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  ROS topic to subscribe to for log messages.
                </div>
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px]">
                  <Input
                    value={settings.topic}
                    onChange={(e) => setSettings({ topic: e.target.value })}
                    placeholder="/rosout"
                    className="h-8 text-sm bg-background font-mono"
                    spellCheck={false}
                  />
                </div>
              </div>
            </div>

            {/* Max Entries */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Maximum Entries
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Maximum number of log entries to keep in memory. Older entries
                  will be removed when this limit is reached.
                </div>
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px] space-y-2">
                  <Slider
                    value={[settings.maxEntries]}
                    onValueChange={([v]) => setSettings({ maxEntries: v })}
                    min={100}
                    max={2000}
                    step={100}
                    className="w-full"
                  />
                  <div className="text-sm text-muted-foreground text-right tabular-nums">
                    {settings.maxEntries} entries
                  </div>
                </div>
              </div>
            </div>

            {/* Throttle Rate */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Throttle Rate
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Maximum messages per second to receive. Lower values reduce
                  CPU usage but may miss logs.
                </div>
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px] space-y-2">
                  <Slider
                    value={[settings.throttleRate]}
                    onValueChange={([v]) => setSettings({ throttleRate: v })}
                    min={1}
                    max={100}
                    step={1}
                    className="w-full"
                  />
                  <div className="text-sm text-muted-foreground text-right tabular-nums">
                    {settings.throttleRate} Hz
                  </div>
                </div>
              </div>
            </div>

            {/* Auto-scroll */}
            <div className="flex w-full justify-between items-center gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Auto-scroll
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Automatically scroll to the latest log entry when new logs
                  arrive.
                </div>
              </div>
              <div className="flex grow justify-end">
                <Switch
                  checked={settings.autoScroll}
                  onCheckedChange={(checked) =>
                    setSettings({ autoScroll: checked })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Display Settings */}
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="px-6 py-4">
            <div className="text-foreground font-medium">Display</div>
            <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
              Control which information is shown for each log entry.
            </div>
          </div>
          <div className="bg-background rounded-lg shadow-sm divide-y divide-border">
            {/* Show Timestamp */}
            <div className="flex w-full justify-between items-center gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Show Timestamp
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Display the timestamp when the log message was generated.
                </div>
              </div>
              <div className="flex grow justify-end">
                <Switch
                  checked={settings.showTimestamp}
                  onCheckedChange={(checked) =>
                    setSettings({ showTimestamp: checked })
                  }
                />
              </div>
            </div>

            {/* Show Node Name */}
            <div className="flex w-full justify-between items-center gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Show Node Name
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Display the name of the node that generated the log.
                </div>
              </div>
              <div className="flex grow justify-end">
                <Switch
                  checked={settings.showNodeName}
                  onCheckedChange={(checked) =>
                    setSettings({ showNodeName: checked })
                  }
                />
              </div>
            </div>

            {/* Show Source Location */}
            <div className="flex w-full justify-between items-center gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Show Source Location
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Display the source file, function, and line number where the
                  log was generated.
                </div>
              </div>
              <div className="flex grow justify-end">
                <Switch
                  checked={settings.showSourceLocation}
                  onCheckedChange={(checked) =>
                    setSettings({ showSourceLocation: checked })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Reset Button */}
        <div className="flex justify-end">
          <Button variant="outline" onClick={handleReset} className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Reset to Defaults
          </Button>
        </div>
      </div>
    </div>
  );
}
