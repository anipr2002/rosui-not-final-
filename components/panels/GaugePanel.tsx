// components/panels/GaugePanel.tsx
// Gauge panel for displaying numeric values from ROS topics

"use client";

import { useEffect, useCallback, useRef, useMemo } from "react";
import ReactEChartsCore from "echarts-for-react/lib/core";
import * as echarts from "echarts/core";
import { GaugeChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  TitleComponent,
} from "echarts/components";
import { CanvasRenderer } from "echarts/renderers";
import {
  GaugeStoreProvider,
  useGaugePanelStore,
} from "@/lib/panels/PanelStoreContext";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import {
  getValueByPath,
  getColorGradient,
} from "@/lib/stores/createGaugeStore";
import type { PanelProps } from "@/lib/panels/types";
import type { GaugePanelSettings } from "./GaugePanelSettings";
import { Gauge } from "lucide-react";

// Register ECharts components
echarts.use([
  GaugeChart,
  GridComponent,
  TooltipComponent,
  TitleComponent,
  CanvasRenderer,
]);

// ==================== Inner Content Component ====================

interface GaugePanelContentProps {
  settings: GaugePanelSettings;
  source: "live" | "playback";
  connectionName?: string;
}

function GaugePanelContent({
  settings,
  source,
  connectionName,
}: GaugePanelContentProps) {
  const subscriptionRef = useRef<(() => void) | null>(null);
  const chartRef = useRef<ReactEChartsCore>(null);

  // Get panel store
  const store = useGaugePanelStore();
  const storeSettings = store((s) => s.settings);
  const currentValue = store((s) => s.currentValue);
  const isSubscribed = store((s) => s.isSubscribed);
  const setSettings = store((s) => s.setSettings);
  const setValue = store((s) => s.setValue);
  const setSubscribed = store((s) => s.setSubscribed);

  // Connection state (for live mode)
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = source === "live" ? connectionState.isConnected : true;

  // Playback engine (for playback mode)
  const playbackEngine = usePlaybackStore((s) => s.engine);

  // Sync panel settings with store
  useEffect(() => {
    setSettings({
      topic: settings.topic,
      messageType: settings.messageType,
      fieldPath: settings.fieldPath,
      min: settings.min,
      max: settings.max,
      colorMode: settings.colorMode,
      colorMap: settings.colorMap,
      customGradient: settings.customGradient,
      reverseColors: settings.reverseColors,
      reverseDirection: settings.reverseDirection,
    });
  }, [settings, setSettings]);

  // Message handler
  const handleMessage = useCallback(
    (message: unknown) => {
      const value = getValueByPath(message, storeSettings.fieldPath);
      if (value !== null) {
        setValue(value);
      }
    },
    [storeSettings.fieldPath, setValue]
  );

  // Subscribe to topic (LIVE MODE)
  useEffect(() => {
    if (source !== "live") return;

    if (!isConnected || !storeSettings.topic || !storeSettings.fieldPath) {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
      return;
    }

    const unsub = connectionManager.subscribeToTopic(
      connectionName || "primary",
      storeSettings.topic,
      storeSettings.messageType,
      handleMessage,
      {
        throttleRate: storeSettings.throttleRate,
        priority: storeSettings.priority,
      }
    );

    subscriptionRef.current = unsub;
    setSubscribed(true);

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
    };
  }, [
    source,
    isConnected,
    connectionName,
    storeSettings.topic,
    storeSettings.messageType,
    storeSettings.fieldPath,
    storeSettings.throttleRate,
    storeSettings.priority,
    handleMessage,
    setSubscribed,
  ]);

  // Subscribe to topic (PLAYBACK MODE)
  useEffect(() => {
    if (source !== "playback" || !playbackEngine) return;

    if (!storeSettings.topic || !storeSettings.fieldPath) {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
      return;
    }

    const unsub = playbackEngine.subscribe(
      storeSettings.topic,
      storeSettings.messageType,
      handleMessage
    );

    subscriptionRef.current = unsub;
    setSubscribed(true);

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
    };
  }, [
    source,
    playbackEngine,
    storeSettings.topic,
    storeSettings.messageType,
    storeSettings.fieldPath,
    handleMessage,
    setSubscribed,
  ]);

  // Build ECharts options
  const chartOptions = useMemo(() => {
    const colorStops = getColorGradient(storeSettings);

    // Get the color for the current value based on position in gradient
    const getProgressColor = (value: number): string => {
      const { min, max } = storeSettings;
      const percentage = (value - min) / (max - min);
      
      // Find the two color stops that bracket this percentage
      for (let i = 0; i < colorStops.length - 1; i++) {
        const stop1 = colorStops[i];
        const stop2 = colorStops[i + 1];
        
        if (percentage >= stop1.offset && percentage <= stop2.offset) {
          // If exactly at a stop, return that color
          if (percentage === stop1.offset) return stop1.color;
          if (percentage === stop2.offset) return stop2.color;
          
          // Simple interpolation - just return the next color
          // (full color interpolation would be more complex)
          return stop2.color;
        }
      }
      
      // Default to last color if beyond range
      return colorStops[colorStops.length - 1].color;
    };

    // Convert color stops to ECharts format for background arc
    const axisLineColors = colorStops.map((stop) => [stop.offset, stop.color]);

    // Handle reverse direction
    const startAngle = storeSettings.reverseDirection ? -20 : 200;
    const endAngle = storeSettings.reverseDirection ? 200 : -20;

    const progressColor = currentValue !== null ? getProgressColor(currentValue) : "#3b82f6";

    return {
      animation: false,
      backgroundColor: "transparent",
      series: [
        {
          type: "gauge",
          min: storeSettings.min,
          max: storeSettings.max,
          startAngle,
          endAngle,
          center: ["50%", "60%"],
          radius: "85%",
          splitNumber: 10,
          itemStyle: {
            color: progressColor,
          },
          progress: {
            show: true,
            width: 30,
            roundCap: true,
          },
          pointer: {
            show: false,
          },
          axisLine: {
            lineStyle: {
              width: 30,
              color: [[1, "hsl(var(--muted) / 0.3)"]],
            },
          },
          axisTick: {
            distance: -38,
            splitNumber: 5,
            lineStyle: {
              width: 2,
              color: "hsl(var(--muted-foreground) / 0.5)",
            },
          },
          splitLine: {
            distance: -45,
            length: 14,
            lineStyle: {
              width: 3,
              color: "hsl(var(--muted-foreground) / 0.5)",
            },
          },
          axisLabel: {
            distance: -20,
            color: "hsl(var(--foreground))",
            fontSize: 12,
            formatter: (value: number) => {
              // Format numbers nicely
              if (Math.abs(value) >= 1000) {
                return (value / 1000).toFixed(1) + "k";
              }
              if (Math.abs(value) < 1 && value !== 0) {
                return value.toFixed(1);
              }
              return value.toFixed(0);
            },
          },
          anchor: {
            show: false,
          },
          title: {
            show: false,
          },
          detail: {
            valueAnimation: false,
            width: "60%",
            lineHeight: 50,
            borderRadius: 8,
            offsetCenter: [0, "10%"],
            fontSize: 48,
            fontWeight: "bold",
            formatter: (value: number) => {
              if (value === null || value === undefined) return "—";
              if (Math.abs(value) >= 1000) {
                return value.toFixed(0);
              }
              if (Math.abs(value) < 1 && value !== 0) {
                return value.toFixed(3);
              }
              return value.toFixed(2);
            },
            color: "hsl(var(--foreground))",
          },
          data: [
            {
              value: currentValue ?? 0,
            },
          ],
        },
      ],
    };
  }, [currentValue, storeSettings]);

  const hasValue = currentValue !== null;
  const hasTopic = !!storeSettings.topic && !!storeSettings.fieldPath;

  return (
    <div className="relative w-full h-full min-h-[200px] flex flex-col">
      {/* Chart */}
      {hasTopic && hasValue ? (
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
          <Gauge className="h-12 w-12 mb-3 opacity-50" />
          <span className="text-sm">
            {!hasTopic
              ? "Configure topic and field path"
              : "Waiting for data..."}
          </span>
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

export function GaugePanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<GaugePanelSettings>) {
  return (
    <GaugeStoreProvider key={panelId}>
      <GaugePanelContent
        settings={settings}
        source={source}
        connectionName={connectionName}
      />
    </GaugeStoreProvider>
  );
}
