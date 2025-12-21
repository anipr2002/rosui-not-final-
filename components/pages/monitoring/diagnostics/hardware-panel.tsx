"use client";

import React from "react";
import { useDiagnosticsStore } from "@/lib/stores/diagnosticsStore";
import { MetricChart, EmptyChart } from "./metric-chart";
import {
  Cpu,
  HardDrive,
  MemoryStick,
  Thermometer,
  type LucideIcon,
} from "lucide-react";

interface MetricCardProps {
  icon: LucideIcon;
  label: string;
  value: number | null;
  unit: string;
  hasData: boolean;
  data: { timestamp: number; value: number }[];
  color: string;
  timeWindow: number;
  emptyMessage: string;
}

function MetricCard({
  icon: Icon,
  label,
  value,
  unit,
  hasData,
  data,
  color,
  timeWindow,
  emptyMessage,
}: MetricCardProps) {
  return (
    // Outer container with double-border effect
    <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
      {/* Inner card container */}
      <div className="bg-white dark:bg-background rounded-lg overflow-hidden flex flex-col">
        {/* Chart/Content Area */}
        <div className="bg-background flex-1 min-h-[180px]">
          {hasData ? (
            <MetricChart
              data={data}
              title=""
              unit={unit}
              color={color}
              minValue={0}
              maxValue={unit === "°C" ? 100 : 100}
              timeWindow={timeWindow}
              height={180}
            />
          ) : (
            <div className="flex items-center justify-center h-full min-h-[180px] text-muted-foreground text-sm">
              {emptyMessage}
            </div>
          )}
        </div>
      </div>
      {/* Footer with title and live value */}
      <div className="px-4 py-3 flex justify-between items-center">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Icon className="h-4 w-4" />
          <span>{label}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-lg font-semibold text-foreground tabular-nums">
            {value !== null ? value.toFixed(1) : "--"}
          </span>
          <span className="text-xs text-muted-foreground">{unit}</span>
        </div>
      </div>
    </div>
  );
}

export function HardwarePanel() {
  const resourceMetrics = useDiagnosticsStore((s) => s.resourceMetrics);
  const settings = useDiagnosticsStore((s) => s.settings);

  const hasCpuData = resourceMetrics.cpu.length > 0;
  const hasMemoryData = resourceMetrics.memory.length > 0;
  const hasStorageData = resourceMetrics.storage.length > 0;
  const hasTemperatureData = resourceMetrics.temperature.length > 0;

  // Get the latest value for each metric
  const getLatestValue = (data: { timestamp: number; value: number }[]) =>
    data.length > 0 ? data[data.length - 1].value : null;

  const cpuValue = getLatestValue(resourceMetrics.cpu);
  const memoryValue = getLatestValue(resourceMetrics.memory);
  const storageValue = getLatestValue(resourceMetrics.storage);
  const temperatureValue = getLatestValue(resourceMetrics.temperature);

  return (
    <div className="p-6 space-y-6">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Hardware Metrics
          </h2>
          <p className="text-sm text-muted-foreground">
            Real-time resource utilization from diagnostics
          </p>
        </div>
        <div className="text-xs text-muted-foreground">
          Time window: {settings.timeWindow}s
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CPU Usage */}
        <MetricCard
          icon={Cpu}
          label="CPU Usage"
          value={cpuValue}
          unit="%"
          hasData={hasCpuData}
          data={resourceMetrics.cpu}
          color="#8b5cf6"
          timeWindow={settings.timeWindow}
          emptyMessage="No CPU data. Ensure diagnostics publishes cpu_percent."
        />

        {/* Memory Usage */}
        <MetricCard
          icon={MemoryStick}
          label="Memory Usage"
          value={memoryValue}
          unit="%"
          hasData={hasMemoryData}
          data={resourceMetrics.memory}
          color="#06b6d4"
          timeWindow={settings.timeWindow}
          emptyMessage="No memory data. Ensure diagnostics publishes memory_percent."
        />

        {/* Storage Usage */}
        <MetricCard
          icon={HardDrive}
          label="Storage Usage"
          value={storageValue}
          unit="%"
          hasData={hasStorageData}
          data={resourceMetrics.storage}
          color="#f59e0b"
          timeWindow={settings.timeWindow}
          emptyMessage="No storage data. Ensure diagnostics publishes disk_percent."
        />

        {/* Temperature */}
        <MetricCard
          icon={Thermometer}
          label="Temperature"
          value={temperatureValue}
          unit="°C"
          hasData={hasTemperatureData}
          data={resourceMetrics.temperature}
          color="#ef4444"
          timeWindow={settings.timeWindow}
          emptyMessage="No temperature data. Ensure diagnostics publishes temperature."
        />
      </div>

      {/* Info text */}
      <div className="text-xs text-muted-foreground p-4 bg-muted/30 rounded-lg">
        <strong>Note:</strong> Hardware metrics are extracted from diagnostic
        messages using common key patterns (cpu_percent, memory_percent,
        disk_percent, temperature, etc.). If your diagnostics publisher uses
        different keys, the charts may not display data.
      </div>
    </div>
  );
}
