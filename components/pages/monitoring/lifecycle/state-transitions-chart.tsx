"use client";

import React, { useMemo, useCallback } from "react";
import ReactECharts from "echarts-for-react";
import { useTheme } from "next-themes";
import { useLifecycleStore } from "@/lib/stores/lifecycleStore";
import {
  getStateLabel,
  getStateColor,
  type StateSpan,
  type LifecycleState,
} from "./types";

// Custom Gantt chart for lifecycle state transitions
export function StateTransitionsChart() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const series = useLifecycleStore((s) => s.series);
  const stateSpans = useLifecycleStore((s) => s.stateSpans);
  const settings = useLifecycleStore((s) => s.settings);
  const latestRosTime = useLifecycleStore((s) => s.latestRosTime);

  // Build chart data from state spans
  const chartData = useMemo(() => {
    const enabledSeries = series.filter((s) => s.enabled);
    // Use latest ROS time if available, otherwise fall back to system time
    const now = latestRosTime ?? Date.now();
    const timeRange = settings.xAxis.rangeSeconds * 1000;
    const minTime = now - timeRange;

    // Build categories (Y-axis labels)
    const categories: string[] = [];
    const data: {
      name: string;
      value: [number, number, number, LifecycleState]; // [categoryIndex, start, end, state]
      itemStyle: { color: string };
    }[] = [];

    enabledSeries.forEach((s, seriesIndex) => {
      categories.push(s.label);

      const spans = stateSpans.get(s.id) || [];

      spans.forEach((span) => {
        const spanEnd = span.endTime ?? now;
        const spanStart = span.startTime;

        // Skip spans that are entirely outside the time window
        if (spanEnd < minTime) return;

        // Clamp start to the visible window
        const visibleStart = Math.max(spanStart, minTime);

        // Use actual timestamps (in milliseconds) instead of relative seconds
        const startTime = visibleStart;
        const endTime = spanEnd;

        // Get the state to display based on series configuration
        const displayState =
          s.stateField === "start_state"
            ? // For start_state series, we need to compute what the start state was
              // This is a simplification - we use the span's state
              span.state
            : span.state;

        data.push({
          name: getStateLabel(displayState),
          value: [seriesIndex, startTime, endTime, displayState],
          itemStyle: {
            color: getStateColor(displayState),
          },
        });
      });
    });

    return { categories, data, minTime, now };
  }, [series, stateSpans, settings.xAxis.rangeSeconds, latestRosTime]);

  // ECharts option
  const option = useMemo(() => {
    const { categories, data, minTime, now } = chartData;

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        formatter: (params: {
          name: string;
          value: [number, number, number, LifecycleState];
        }) => {
          const [, start, end, state] = params.value;
          const duration = ((end - start) / 1000).toFixed(2);
          const startTime = new Date(start).toLocaleTimeString();
          const endTime = new Date(end).toLocaleTimeString();
          return `
            <div style="padding: 8px;">
              <div style="font-weight: 600; margin-bottom: 4px;">
                ${getStateLabel(state)}
              </div>
              <div style="color: #888; font-size: 12px;">
                Duration: ${duration}s
              </div>
              <div style="color: #888; font-size: 12px;">
                ${startTime} → ${endTime}
              </div>
            </div>
          `;
        },
      },
      grid: {
        left: 120,
        right: 40,
        top: 40,
        bottom: 60,
        containLabel: false,
      },
      xAxis: {
        type: "time",
        name: "Time",
        nameLocation: "center",
        nameGap: 30,
        min:
          settings.xAxis.minMode === "manual"
            ? now - settings.xAxis.minValue * 1000
            : minTime,
        max: settings.xAxis.maxMode === "manual" 
            ? now + settings.xAxis.maxValue * 1000
            : now,
        axisLine: {
          lineStyle: {
            color: isDark ? "#444" : "#ddd",
          },
        },
        axisLabel: {
          color: isDark ? "#aaa" : "#666",
          formatter: (value: number) => {
            const date = new Date(value);
            return date.toLocaleTimeString(undefined, {
              hour: "2-digit",
              minute: "2-digit",
              second: "2-digit",
            });
          },
        },
        splitLine: {
          lineStyle: {
            color: isDark ? "#333" : "#eee",
          },
        },
      },
      yAxis: {
        type: "category",
        data: categories,
        axisLine: {
          lineStyle: {
            color: isDark ? "#444" : "#ddd",
          },
        },
        axisLabel: {
          color: isDark ? "#ccc" : "#444",
          fontSize: 12,
        },
        splitLine: {
          show: false,
        },
      },
      series: [
        {
          type: "custom",
          renderItem: (
            params: {
              coordSys: { x: number; y: number; width: number; height: number };
            },
            api: {
              value: (dim: number) => number;
              coord: (val: [number, number]) => [number, number];
              size: (val: [number, number]) => [number, number];
              style: () => object;
            }
          ) => {
            const categoryIndex = api.value(0);
            const start = api.coord([api.value(1), categoryIndex]);
            const end = api.coord([api.value(2), categoryIndex]);

            const barHeight = api.size([0, 1])[1] * 0.6;

            return {
              type: "rect",
              shape: {
                x: start[0],
                y: start[1] - barHeight / 2,
                width: Math.max(end[0] - start[0], 2), // Min 2px width
                height: barHeight,
                r: 2,
              },
              style: api.style(),
            };
          },
          encode: {
            x: [1, 2],
            y: 0,
          },
          data,
          clip: true,
        },
      ],
      animation: false,
    };
  }, [chartData, settings.xAxis, isDark]);

  // Auto-refresh for live updates
  const onChartReady = useCallback(() => {
    // Chart is ready
  }, []);

  if (series.filter((s) => s.enabled).length === 0) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        <div className="text-center">
          <p className="mb-2">No series to display.</p>
          <p className="text-xs">
            Add a series from the left panel to start monitoring lifecycle
            states.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
      <div className="h-full w-full bg-white dark:bg-background rounded-lg overflow-hidden">
        <ReactECharts
          option={option}
          style={{ height: "100%", width: "100%" }}
          opts={{ renderer: "svg" }}
          onChartReady={onChartReady}
        />
      </div>
    </div>
  );
}
