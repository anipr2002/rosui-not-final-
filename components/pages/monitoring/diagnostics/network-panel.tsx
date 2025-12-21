"use client";

import React from "react";
import { useDiagnosticsStore } from "@/lib/stores/diagnosticsStore";
import { MetricChart, EmptyChart } from "./metric-chart";
import { ArrowDown, ArrowUp, Network, Wifi } from "lucide-react";

export function NetworkPanel() {
  const resourceMetrics = useDiagnosticsStore((s) => s.resourceMetrics);
  const settings = useDiagnosticsStore((s) => s.settings);

  const hasRxData = resourceMetrics.network_rx.length > 0;
  const hasTxData = resourceMetrics.network_tx.length > 0;

  // Calculate current rates
  const currentRx =
    hasRxData && resourceMetrics.network_rx.length > 0
      ? resourceMetrics.network_rx[resourceMetrics.network_rx.length - 1].value
      : 0;
  const currentTx =
    hasTxData && resourceMetrics.network_tx.length > 0
      ? resourceMetrics.network_tx[resourceMetrics.network_tx.length - 1].value
      : 0;

  // Format bytes for display
  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return "0 B/s";
    const k = 1024;
    const sizes = ["B/s", "KB/s", "MB/s", "GB/s"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
  };

  return (
    <div className="p-6 space-y-6">
      {/* Section Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-foreground">
            Network Metrics
          </h2>
          <p className="text-sm text-muted-foreground">
            Network bandwidth and connection statistics
          </p>
        </div>
        <div className="text-xs text-muted-foreground">
          Time window: {settings.timeWindow}s
        </div>
      </div>

      {/* Current Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Download Rate Card */}
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="bg-white dark:bg-background rounded-lg overflow-hidden min-h-[60px] flex items-center justify-center">
            <ArrowDown className="h-6 w-6 text-emerald-500" />
          </div>
          <div className="px-4 py-3 flex justify-between items-center">
            <span className="text-sm font-medium text-foreground">
              Download Rate
            </span>
            <span className="text-lg font-semibold text-foreground tabular-nums">
              {formatBytes(currentRx)}
            </span>
          </div>
        </div>

        {/* Upload Rate Card */}
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="bg-white dark:bg-background rounded-lg overflow-hidden min-h-[60px] flex items-center justify-center">
            <ArrowUp className="h-6 w-6 text-blue-500" />
          </div>
          <div className="px-4 py-3 flex justify-between items-center">
            <span className="text-sm font-medium text-foreground">
              Upload Rate
            </span>
            <span className="text-lg font-semibold text-foreground tabular-nums">
              {formatBytes(currentTx)}
            </span>
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Network RX Chart Card */}
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="bg-white dark:bg-background rounded-lg overflow-hidden">
            <div className="bg-background min-h-[180px]">
              {hasRxData ? (
                <MetricChart
                  data={resourceMetrics.network_rx}
                  title=""
                  unit=""
                  color="#10b981"
                  timeWindow={settings.timeWindow}
                  height={180}
                />
              ) : (
                <div className="flex items-center justify-center h-full min-h-[180px] text-muted-foreground text-sm">
                  No network receive data. Ensure diagnostics publishes
                  rx_bytes.
                </div>
              )}
            </div>
          </div>
          <div className="px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Network className="h-4 w-4" />
              <span>Network Receive (RX)</span>
            </div>
            <span className="text-lg font-semibold text-foreground tabular-nums">
              {formatBytes(currentRx)}
            </span>
          </div>
        </div>

        {/* Network TX Chart Card */}
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="bg-white dark:bg-background rounded-lg overflow-hidden">
            <div className="bg-background min-h-[180px]">
              {hasTxData ? (
                <MetricChart
                  data={resourceMetrics.network_tx}
                  title=""
                  unit=""
                  color="#3b82f6"
                  timeWindow={settings.timeWindow}
                  height={180}
                />
              ) : (
                <div className="flex items-center justify-center h-full min-h-[180px] text-muted-foreground text-sm">
                  No network transmit data. Ensure diagnostics publishes
                  tx_bytes.
                </div>
              )}
            </div>
          </div>
          <div className="px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Wifi className="h-4 w-4" />
              <span>Network Transmit (TX)</span>
            </div>
            <span className="text-lg font-semibold text-foreground tabular-nums">
              {formatBytes(currentTx)}
            </span>
          </div>
        </div>
      </div>

      {/* Info text */}
      <div className="text-xs text-muted-foreground p-4 bg-muted/30 rounded-lg">
        <strong>Note:</strong> Network metrics are extracted from diagnostic
        messages using common key patterns (rx_bytes, tx_bytes, network_rx,
        network_tx, etc.). Values are displayed as received - ensure your
        publisher sends rate data (bytes/sec).
      </div>
    </div>
  );
}
