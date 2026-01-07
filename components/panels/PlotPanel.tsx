// components/panels/PlotPanel.tsx
// Plot panel for real-time data visualization using ECharts

"use client";

import { useEffect, useCallback, useRef, useMemo } from "react";
import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { LineChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import {
  PlotStoreProvider,
  usePlotPanelStore,
} from "@/lib/panels/PanelStoreContext";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { getValueByPath } from "@/lib/stores/createPlotStore";
import type { PanelProps } from "@/lib/panels/types";
import type { PlotPanelSettings } from "./PlotPanelSettings";
import { TrendingUp } from "lucide-react";
import type { PlotSeries } from "@/lib/stores/createPlotStore";

// Register ECharts components
echarts.use([
  LineChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  CanvasRenderer,
]);

// ==================== Inner Content Component ====================

interface PlotPanelContentProps {
  settings: PlotPanelSettings;
  source: "live" | "playback";
  connectionName?: string;
}

function PlotPanelContent({
  settings,
  source,
  connectionName,
}: PlotPanelContentProps) {
  const subscriptionsRef = useRef<Map<string, () => void>>(new Map());
  const chartRef = useRef<ReactEChartsCore>(null);
  const prevSeriesRef = useRef<PlotSeries[]>([]);

  // Get panel store
  const store = usePlotPanelStore();
  const storeSettings = store((s) => s.settings);
  const series = store((s) => s.series);
  const data = store((s) => s.data);
  const isPaused = store((s) => s.isPaused);
  const setSettings = store((s) => s.setSettings);
  const addSeries = store((s) => s.addSeries);
  const updateSeries = store((s) => s.updateSeries);
  const removeSeries = store((s) => s.removeSeries);
  const addDataPoint = store((s) => s.addDataPoint);
  const setSubscribed = store((s) => s.setSubscribed);

  // Connection state (for live mode)
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = source === "live" ? connectionState.isConnected : true;

  // Playback engine (for playback mode)
  const playbackEngine = usePlaybackStore((s) => s.engine);

  // Sync panel settings with store
  useEffect(() => {
    setSettings({
      timeWindow: settings.timeWindow,
      showGrid: settings.showGrid,
      showLegend: settings.showLegend,
      yAxisAuto: settings.yAxisAuto,
      yAxisMin: settings.yAxisMin,
      yAxisMax: settings.yAxisMax,
    });
  }, [settings, setSettings]);

  // Sync series from settings - using ref to prevent infinite loop
  useEffect(() => {
    const settingsSeriesIds = new Set(settings.series.map((s) => s.id));
    const storeSeriesIds = new Set(prevSeriesRef.current.map((s) => s.id));

    // Add new series from settings
    settings.series.forEach((s) => {
      if (!storeSeriesIds.has(s.id)) {
        addSeries(s);
      } else {
        // Only update if something actually changed
        const existing = prevSeriesRef.current.find((ex) => ex.id === s.id);
        if (existing && JSON.stringify(existing) !== JSON.stringify(s)) {
          updateSeries(s.id, s);
        }
      }
    });

    // Remove series not in settings
    prevSeriesRef.current.forEach((s) => {
      if (!settingsSeriesIds.has(s.id)) {
        removeSeries(s.id);
      }
    });

    // Update ref for next comparison
    prevSeriesRef.current = [...settings.series];
  }, [settings.series, addSeries, updateSeries, removeSeries]);

  // Handle message callback for a series
  const createMessageHandler = useCallback(
    (seriesId: string, fieldPath: string) => {
      return (message: unknown) => {
        const value = getValueByPath(message, fieldPath);
        if (value !== null) {
          addDataPoint(seriesId, {
            timestamp: Date.now(),
            value,
          });
        }
      };
    },
    [addDataPoint]
  );

  // Subscribe to topics for all enabled series (live mode)
  useEffect(() => {
    if (source !== "live" || !isConnected) {
      // Unsubscribe all
      subscriptionsRef.current.forEach((unsub) => unsub());
      subscriptionsRef.current.clear();
      setSubscribed(false);
      return;
    }

    const enabledSeries = series.filter((s) => s.enabled);

    // Unsubscribe from removed/disabled series
    subscriptionsRef.current.forEach((unsub, id) => {
      if (!enabledSeries.find((s) => s.id === id)) {
        unsub();
        subscriptionsRef.current.delete(id);
      }
    });

    // Subscribe to new series
    enabledSeries.forEach((s) => {
      if (!subscriptionsRef.current.has(s.id)) {
        const handler = createMessageHandler(s.id, s.fieldPath);
        const unsub = connectionManager.subscribeToTopic(
          connectionName || "primary",
          s.topic,
          s.messageType,
          handler,
          {
            throttleRate: storeSettings.throttleRate,
            priority: storeSettings.priority,
          }
        );
        subscriptionsRef.current.set(s.id, unsub);
      }
    });

    setSubscribed(subscriptionsRef.current.size > 0);

    return () => {
      subscriptionsRef.current.forEach((unsub) => unsub());
      subscriptionsRef.current.clear();
    };
  }, [
    source,
    isConnected,
    connectionName,
    series,
    storeSettings.throttleRate,
    storeSettings.priority,
    createMessageHandler,
    setSubscribed,
  ]);

  // Subscribe to topics for all enabled series (playback mode)
  useEffect(() => {
    if (source !== "playback" || !playbackEngine) {
      return;
    }

    const enabledSeries = series.filter((s) => s.enabled);

    // Unsubscribe from removed/disabled series
    subscriptionsRef.current.forEach((unsub, id) => {
      if (!enabledSeries.find((s) => s.id === id)) {
        unsub();
        subscriptionsRef.current.delete(id);
      }
    });

    // Subscribe to new series via PlaybackEngine
    enabledSeries.forEach((s) => {
      if (!subscriptionsRef.current.has(s.id)) {
        const handler = createMessageHandler(s.id, s.fieldPath);
        const unsub = playbackEngine.subscribe(s.topic, s.messageType, handler);
        subscriptionsRef.current.set(s.id, unsub);
      }
    });

    setSubscribed(subscriptionsRef.current.size > 0);

    return () => {
      subscriptionsRef.current.forEach((unsub) => unsub());
      subscriptionsRef.current.clear();
    };
  }, [source, playbackEngine, series, createMessageHandler, setSubscribed]);

  // Build ECharts options
  const chartOptions = useMemo(() => {
    const cutoff = Date.now() - storeSettings.timeWindow * 1000;
    const enabledSeries = series.filter((s) => s.enabled);

    // Build series data for ECharts
    const seriesData = enabledSeries.map((s) => {
      const seriesPoints = data.get(s.id) || [];
      const filteredPoints = seriesPoints
        .filter((p) => p.timestamp >= cutoff)
        .map((p) => [p.timestamp, p.value]);

      return {
        name: s.label,
        type: "line" as const,
        showSymbol: false,
        smooth: false,
        lineStyle: {
          width: s.lineWidth,
          color: s.color,
        },
        itemStyle: {
          color: s.color,
        },
        data: filteredPoints,
      };
    });

    // Determine Y-axis bounds
    const yAxisConfig = storeSettings.yAxisAuto
      ? { type: "value" as const, scale: true }
      : {
          type: "value" as const,
          min: storeSettings.yAxisMin,
          max: storeSettings.yAxisMax,
        };

    return {
      animation: false,
      backgroundColor: "transparent",
      grid: {
        left: 50,
        right: 20,
        top: storeSettings.showLegend ? 40 : 20,
        bottom: 30,
        containLabel: false,
      },
      tooltip: {
        trigger: "axis" as const,
        backgroundColor: "hsl(var(--background))",
        borderColor: "hsl(var(--border))",
        borderWidth: 1,
        textStyle: {
          color: "hsl(var(--foreground))",
          fontSize: 12,
        },
        axisPointer: {
          type: "cross" as const,
          lineStyle: {
            color: "hsl(var(--muted-foreground))",
            width: 1,
            type: "dashed" as const,
          },
        },
        formatter: (
          params: {
            seriesName: string;
            value: [number, number];
            marker: string;
          }[]
        ) => {
          if (!params || params.length === 0) return "";
          const time = new Date(params[0].value[0]).toLocaleTimeString();
          const lines = params.map(
            (p) =>
              `${p.marker} ${p.seriesName}: ${p.value[1]?.toFixed(3) ?? "N/A"}`
          );
          return `<strong>${time}</strong><br/>${lines.join("<br/>")}`;
        },
      },
      legend: {
        show: storeSettings.showLegend,
        top: 5,
        left: "center",
        textStyle: {
          color: "hsl(var(--foreground))",
          fontSize: 11,
        },
      },
      xAxis: {
        type: "time" as const,
        axisLine: {
          show: storeSettings.showGrid,
          lineStyle: { opacity: 0.3 },
        },
        axisTick: { show: false },
        axisLabel: {
          fontSize: 10,
          color: "hsl(var(--muted-foreground))",
          formatter: (value: number) => new Date(value).toLocaleTimeString(),
        },
        splitLine: {
          show: storeSettings.showGrid,
          lineStyle: {
            type: "dashed" as const,
            opacity: 0.3,
          },
        },
      },
      yAxis: {
        ...yAxisConfig,
        axisLine: {
          show: storeSettings.showGrid,
          lineStyle: { opacity: 0.3 },
        },
        axisTick: { show: false },
        axisLabel: {
          fontSize: 10,
          color: "hsl(var(--muted-foreground))",
        },
        splitLine: {
          show: storeSettings.showGrid,
          lineStyle: {
            type: "dashed" as const,
            opacity: 0.3,
          },
        },
      },
      series: seriesData,
    };
  }, [data, series, storeSettings]);

  const enabledSeries = series.filter((s) => s.enabled);
  const hasSeries = enabledSeries.length > 0;
  const hasData = useMemo(() => {
    const cutoff = Date.now() - storeSettings.timeWindow * 1000;
    return enabledSeries.some((s) => {
      const seriesData = data.get(s.id) || [];
      return seriesData.some((p) => p.timestamp >= cutoff);
    });
  }, [data, enabledSeries, storeSettings.timeWindow]);

  return (
    <div className="relative w-full h-full min-h-[200px] flex flex-col">
      {/* Chart */}
      {hasSeries && hasData ? (
        <div className="flex-1">
          <ReactEChartsCore
            ref={chartRef}
            echarts={echarts}
            option={chartOptions}
            notMerge={true}
            lazyUpdate={false}
            style={{ width: "100%", height: "100%" }}
          />
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center text-muted-foreground">
          <TrendingUp className="h-8 w-8 mb-2 opacity-50" />
          <span className="text-sm">
            {!hasSeries ? "No series configured" : "Waiting for data..."}
          </span>
        </div>
      )}

      {/* Paused indicator */}
      {isPaused && (
        <div className="absolute top-2 left-2 bg-amber-500/90 text-white px-2 py-1 rounded text-xs font-medium">
          Paused
        </div>
      )}

      {/* Status overlay */}
      {source === "live" && !isConnected && (
        <div className="absolute top-2 right-2 bg-amber-500/90 text-white px-2 py-1 rounded text-xs font-medium">
          Disconnected
        </div>
      )}
    </div>
  );
}

// ==================== Main Panel Component ====================

export function PlotPanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<PlotPanelSettings>) {
  return (
    <PlotStoreProvider key={panelId}>
      <PlotPanelContent
        settings={settings}
        source={source}
        connectionName={connectionName}
      />
    </PlotStoreProvider>
  );
}





