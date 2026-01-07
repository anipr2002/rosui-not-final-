// components/panels/LifecyclePanel.tsx
// Lifecycle panel adapter for the dashboard system

"use client";

import {
  LifecycleStoreProvider,
  useLifecyclePanelStore,
} from "@/lib/panels/PanelStoreContext";
import type { PanelProps } from "@/lib/panels/types";
import type { LifecyclePanelSettings } from "./LifecyclePanelSettings";
import {
  LifecycleState,
  LIFECYCLE_STATE_COLORS,
  LIFECYCLE_STATE_LABELS,
} from "@/components/pages/monitoring/lifecycle/types";
import { Layers } from "lucide-react";

// ==================== Inner Content Component ====================

interface LifecyclePanelContentProps {
  settings: LifecyclePanelSettings;
  source: "live" | "playback";
  connectionName?: string;
}

function LifecyclePanelContent({
  settings,
  source,
  connectionName,
}: LifecyclePanelContentProps) {
  // Get panel store
  const store = useLifecyclePanelStore();
  const series = store((s) => s.series);
  const stateSpans = store((s) => s.stateSpans);
  const storeSettings = store((s) => s.settings);
  const updateSettings = store((s) => s.updateSettings);
  const latestRosTime = store((s) => s.latestRosTime);

  const enabledSeries = series.filter((s) => s.enabled);
  const hasData = enabledSeries.length > 0;

  // Get current time range - use latest ROS time if available
  const now = latestRosTime ?? Date.now();
  const windowMs = storeSettings.xAxis.rangeSeconds * 1000;
  const startTime = now - windowMs;

  // Primary states for legend
  const primaryStates = [
    LifecycleState.PRIMARY_STATE_UNCONFIGURED,
    LifecycleState.PRIMARY_STATE_INACTIVE,
    LifecycleState.PRIMARY_STATE_ACTIVE,
    LifecycleState.PRIMARY_STATE_FINALIZED,
  ];

  return (
    <div className="relative w-full h-full min-h-[200px] flex flex-col p-4">
      {hasData ? (
        <div className="flex-1 space-y-4">
          {/* Legend */}
          {settings.showLegend && (
            <div className="flex flex-wrap gap-3 text-xs">
              {primaryStates.map((state) => (
                <div key={state} className="flex items-center gap-1.5">
                  <div
                    className="w-3 h-3 rounded"
                    style={{ backgroundColor: LIFECYCLE_STATE_COLORS[state] }}
                  />
                  <span>{LIFECYCLE_STATE_LABELS[state]}</span>
                </div>
              ))}
            </div>
          )}

          {/* Timeline for each series */}
          <div className="space-y-3">
            {enabledSeries.map((s) => {
              const spans = stateSpans.get(s.id) || [];
              const visibleSpans = spans.filter(
                (span) =>
                  (span.endTime === null || span.endTime > startTime) &&
                  span.startTime < now
              );

              return (
                <div key={s.id}>
                  <div className="text-sm font-medium mb-1">{s.label}</div>
                  <div className="relative h-8 bg-muted rounded overflow-hidden">
                    {visibleSpans.map((span, idx) => {
                      const spanStart = Math.max(span.startTime, startTime);
                      const spanEnd = span.endTime ?? now;
                      const left = ((spanStart - startTime) / windowMs) * 100;
                      const width = ((spanEnd - spanStart) / windowMs) * 100;

                      return (
                        <div
                          key={idx}
                          className="absolute h-full"
                          style={{
                            left: `${Math.max(0, left)}%`,
                            width: `${Math.min(100 - left, width)}%`,
                            backgroundColor:
                              LIFECYCLE_STATE_COLORS[span.state] || "#6b7280",
                          }}
                          title={`${LIFECYCLE_STATE_LABELS[span.state] || "Unknown"}: ${new Date(span.startTime).toLocaleTimeString()}`}
                        />
                      );
                    })}
                    {/* Current state label */}
                    {visibleSpans.length > 0 && (
                      <div className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-medium text-white/90">
                        {LIFECYCLE_STATE_LABELS[visibleSpans[visibleSpans.length - 1]?.state] || "Unknown"}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Time axis */}
          <div className="flex justify-between text-xs text-muted-foreground">
            <span>{new Date(startTime).toLocaleTimeString()}</span>
            <span>{new Date(now).toLocaleTimeString()}</span>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
          <Layers className="h-8 w-8 mb-2 opacity-50" />
          <span className="text-sm">No lifecycle data</span>
          <span className="text-xs mt-1 opacity-70">
            Configure series to monitor node states
          </span>
        </div>
      )}
    </div>
  );
}

// ==================== Main Panel Component ====================

export function LifecyclePanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<LifecyclePanelSettings>) {
  return (
    <LifecycleStoreProvider key={panelId}>
      <LifecyclePanelContent
        settings={settings}
        source={source}
        connectionName={connectionName}
      />
    </LifecycleStoreProvider>
  );
}

