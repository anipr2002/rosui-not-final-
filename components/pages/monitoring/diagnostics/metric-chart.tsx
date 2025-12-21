"use client";

import React, { useMemo } from "react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import type { TimeSeriesPoint } from "./types";

// Dynamic import for ECharts to avoid SSR issues
const ReactECharts = dynamic(() => import("echarts-for-react"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full min-h-[200px] text-muted-foreground text-sm">
      Loading chart...
    </div>
  ),
});

interface MetricChartProps {
  data: TimeSeriesPoint[];
  title: string;
  unit?: string;
  color?: string;
  minValue?: number;
  maxValue?: number;
  timeWindow?: number; // in seconds
  height?: number;
  showAreaFill?: boolean;
}

export function MetricChart({
  data,
  title,
  unit = "",
  color = "#8b5cf6", // violet-500
  minValue,
  maxValue,
  timeWindow = 60,
  height = 200,
  showAreaFill = true,
}: MetricChartProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const option = useMemo(() => {
    const now = Date.now();
    const cutoffTime = now - timeWindow * 1000;

    // Filter data to time window
    const filteredData = data.filter((p) => p.timestamp > cutoffTime);

    // Format data for ECharts
    const chartData = filteredData.map((p) => [p.timestamp, p.value]);

    // Calculate axis bounds
    const values = filteredData.map((p) => p.value);
    const dataMin = values.length > 0 ? Math.min(...values) : 0;
    const dataMax = values.length > 0 ? Math.max(...values) : 100;
    const yMin = minValue !== undefined ? minValue : Math.floor(dataMin * 0.9);
    const yMax = maxValue !== undefined ? maxValue : Math.ceil(dataMax * 1.1);

    return {
      backgroundColor: "transparent",
      grid: {
        top: 40,
        right: 20,
        bottom: 30,
        left: 50,
      },
      title: {
        text: title,
        left: 10,
        top: 10,
        textStyle: {
          fontSize: 13,
          fontWeight: 500,
          color: isDark ? "#f6f6f7" : "#2b2b34",
        },
      },
      tooltip: {
        trigger: "axis",
        backgroundColor: isDark ? "#232328" : "#ffffff",
        borderColor: isDark ? "#3f3f46" : "#e4e4e7",
        textStyle: {
          color: isDark ? "#f6f6f7" : "#2b2b34",
          fontSize: 12,
        },
        formatter: (params: { data: [number, number] }[]) => {
          if (!params[0]) return "";
          const [timestamp, value] = params[0].data;
          const time = new Date(timestamp).toLocaleTimeString();
          return `${time}<br/><strong>${value.toFixed(1)}${unit}</strong>`;
        },
      },
      xAxis: {
        type: "time",
        min: cutoffTime,
        max: now,
        axisLine: {
          lineStyle: {
            color: isDark ? "#3f3f46" : "#e4e4e7",
          },
        },
        axisLabel: {
          color: isDark ? "#71717a" : "#71717a",
          fontSize: 10,
          formatter: (value: number) => {
            const date = new Date(value);
            return date.toLocaleTimeString(undefined, {
              minute: "2-digit",
              second: "2-digit",
            });
          },
        },
        splitLine: {
          show: false,
        },
      },
      yAxis: {
        type: "value",
        min: yMin,
        max: yMax,
        axisLine: {
          show: false,
        },
        axisLabel: {
          color: isDark ? "#71717a" : "#71717a",
          fontSize: 10,
          formatter: (value: number) => `${value}${unit}`,
        },
        splitLine: {
          lineStyle: {
            color: isDark ? "#27272a" : "#f4f4f5",
          },
        },
      },
      series: [
        {
          type: "line",
          data: chartData,
          smooth: true,
          symbol: "none",
          lineStyle: {
            color: color,
            width: 2,
          },
          areaStyle: showAreaFill
            ? {
                color: {
                  type: "linear",
                  x: 0,
                  y: 0,
                  x2: 0,
                  y2: 1,
                  colorStops: [
                    { offset: 0, color: `${color}40` },
                    { offset: 1, color: `${color}05` },
                  ],
                },
              }
            : undefined,
        },
      ],
    };
  }, [
    data,
    title,
    unit,
    color,
    minValue,
    maxValue,
    timeWindow,
    isDark,
    showAreaFill,
  ]);

  return (
    <div
      className="w-full rounded-lg bg-background overflow-hidden"
      style={{ height }}
    >
      <ReactECharts
        option={option}
        style={{ height: "100%", width: "100%" }}
        opts={{ renderer: "svg" }}
      />
    </div>
  );
}

// Empty state for when no data
interface EmptyChartProps {
  title: string;
  message?: string;
  height?: number;
}

export function EmptyChart({
  title,
  message = "No data available",
  height = 200,
}: EmptyChartProps) {
  return (
    <div
      className="w-full rounded-lg border border-border bg-white dark:bg-background overflow-hidden flex flex-col"
      style={{ height }}
    >
      <div className="px-4 py-3 border-b border-border">
        <span className="text-sm font-medium text-foreground">{title}</span>
      </div>
      <div className="flex-1 flex items-center justify-center text-muted-foreground text-sm">
        {message}
      </div>
    </div>
  );
}
