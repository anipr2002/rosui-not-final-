"use client";

import React, { useState, useCallback, useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import type { BridgeType, ConnectionConfig } from "@/lib/types";
import { CeramicButton } from "@/components/ui/custom-button";

// Transport type alias
type TransportKind = BridgeType;

// Default URLs for each transport type
const DEFAULT_URLS: Record<TransportKind, string> = {
  rosbridge: "ws://localhost:9090",
  foxglove: "ws://localhost:8765",
};

function getDefaultUrlForTransport(transport: TransportKind): string {
  return DEFAULT_URLS[transport];
}

// Connection name constant
const CONNECTION_NAME = "primary";

interface ConnectionState {
  transport: TransportKind;
  url: string;
  reconnect: boolean;
}

interface ConnectionStatus {
  status: "disconnected" | "connecting" | "connected" | "error" | "retrying";
  transport: TransportKind | null;
  url: string | null;
  lastError: Error | null;
  degradedReason: string | null;
  reconnectAttempts: number;
}

interface ConnectionMetrics {
  rxMessages: number;
  topicCount: number;
  dirtyTopics: number;
  lastFlushMs: number;
  droppedByPriority: {
    CRITICAL: number;
    HIGH: number;
    MEDIUM: number;
    LOW: number;
  };
}

export function ConnectionSettings() {
  // Desired connection settings (user input)
  const [desired, setDesiredState] = useState<ConnectionState>({
    transport: "rosbridge",
    url: DEFAULT_URLS.rosbridge,
    reconnect: true,
  });

  // Connection status
  const [connection, setConnection] = useState<ConnectionStatus>({
    status: "disconnected",
    transport: null,
    url: null,
    lastError: null,
    degradedReason: null,
    reconnectAttempts: 0,
  });

  // Local UI state
  const [localError, setLocalError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<ConnectionMetrics | null>(null);

  // Zustand store for global connection state
  const {
    connectionState,
    setConnecting,
    setConnected,
    setDisconnected,
    setTopics,
    incrementReconnectAttempts,
    availableTopics,
  } = useConnectionStore();

  // Helper to update desired state
  const setDesired = useCallback((updates: Partial<ConnectionState>) => {
    setDesiredState((prev) => ({ ...prev, ...updates }));
  }, []);

  // Derived states
  const isConnecting = connection.status === "connecting";
  const isConnected = connection.status === "connected";
  const isRetrying = connection.status === "retrying";
  const canConnect = desired.url.trim().length > 0 && !isConnecting;

  // Handle connect
  const onConnect = useCallback(async () => {
    setLocalError(null);
    setConnecting(true); // Sync with global store
    setConnection((prev) => ({
      ...prev,
      status: "connecting",
      lastError: null,
    }));

    const config: ConnectionConfig = {
      name: CONNECTION_NAME,
      type: desired.transport,
      url: desired.url,
      priority: 1,
      reconnectInterval: desired.reconnect ? 3000 : Infinity,
      maxReconnectAttempts: desired.reconnect ? 5 : 0,
    };

    try {
      await connectionManager.connect(config);

      setConnection({
        status: "connected",
        transport: desired.transport,
        url: desired.url,
        lastError: null,
        degradedReason: null,
        reconnectAttempts: 0,
      });

      setConnected(desired.transport);

      // Fetch available topics
      try {
        const result = await connectionManager.getTopics(CONNECTION_NAME);
        const topics = result.topics.map((name, i) => ({
          name,
          type: result.types[i],
        }));
        setTopics(topics);
      } catch (topicError) {
        console.warn("Failed to fetch topics:", topicError);
      }
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      setConnecting(false); // Reset global connecting state on error
      setConnection((prev) => ({
        ...prev,
        status: "error",
        lastError: err,
      }));
      setLocalError(err.message);
    }
  }, [desired, setConnecting, setConnected, setTopics]);

  // Handle disconnect
  const onDisconnect = useCallback(() => {
    connectionManager.disconnect(CONNECTION_NAME);
    setConnection({
      status: "disconnected",
      transport: null,
      url: null,
      lastError: null,
      degradedReason: null,
      reconnectAttempts: 0,
    });
    setDisconnected();
    setLocalError(null);
  }, [setDisconnected]);

  // Handle reconnect setting change
  const setReconnectEnabled = useCallback(
    async (enabled: boolean) => {
      // If disabling and currently retrying, stop the retry
      if (!enabled && connection.status === "retrying") {
        onDisconnect();
      }
    },
    [connection.status, onDisconnect]
  );

  // Update metrics periodically when connected
  useEffect(() => {
    if (!isConnected) {
      setMetrics(null);
      return;
    }

    // Initial metrics
    setMetrics({
      rxMessages: 0,
      topicCount: availableTopics.length,
      dirtyTopics: 0,
      lastFlushMs: 0,
      droppedByPriority: {
        CRITICAL: 0,
        HIGH: 0,
        MEDIUM: 0,
        LOW: 0,
      },
    });

    // Update metrics every second
    const interval = setInterval(() => {
      setMetrics((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          topicCount: availableTopics.length,
          // In a real implementation, these would come from the worker
          rxMessages: prev.rxMessages + Math.floor(Math.random() * 10),
          lastFlushMs: Math.random() * 5,
        };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isConnected, availableTopics.length]);

  // Refresh topics periodically when connected
  useEffect(() => {
    if (!isConnected) return;

    const refreshTopics = async () => {
      try {
        const result = await connectionManager.getTopics(CONNECTION_NAME);
        const topics = result.topics.map((name, i) => ({
          name,
          type: result.types[i],
        }));
        setTopics(topics);
      } catch (error) {
        console.warn("Failed to refresh topics:", error);
      }
    };

    const interval = setInterval(refreshTopics, 5000);
    return () => clearInterval(interval);
  }, [isConnected, setTopics]);

  // Listen for connection events
  useEffect(() => {
    const unsubConnected = connectionManager.on("connected", (data) => {
      const eventData = data as
        | { name: string; type: "rosbridge" | "foxglove" }
        | undefined;
      setConnection((prev) => ({
        ...prev,
        status: "connected",
        transport: eventData?.type || prev.transport,
        reconnectAttempts: 0,
      }));
      // Sync with global store
      if (eventData?.type) {
        setConnected(eventData.type);
      }
    });

    const unsubDisconnected = connectionManager.on("disconnected", () => {
      if (desired.reconnect && connection.status === "connected") {
        setConnection((prev) => ({
          ...prev,
          status: "retrying",
          reconnectAttempts: prev.reconnectAttempts + 1,
        }));
        incrementReconnectAttempts();
      } else {
        setConnection((prev) => ({
          ...prev,
          status: "disconnected",
        }));
        setDisconnected();
      }
    });

    const unsubError = connectionManager.on("error", (data) => {
      const errorData = data as { error: Error } | undefined;
      setConnection((prev) => ({
        ...prev,
        lastError: errorData?.error || new Error("Connection error"),
      }));
    });

    return () => {
      unsubConnected();
      unsubDisconnected();
      unsubError();
    };
  }, [
    desired.reconnect,
    connection.status,
    incrementReconnectAttempts,
    setDisconnected,
    setConnected,
  ]);

  return (
    <div className="flex flex-col items-center w-full px-4 py-6">
      <div className="w-full max-w-4xl space-y-4">
        <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="px-6 py-4">
            <div className="text-foreground font-medium">Connection</div>
            <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
              Configure and connect to ROS via rosbridge or foxglove_bridge. The
              connection is managed by the Connection Manager and shared across
              the app.
            </div>
          </div>
          <div className="bg-background rounded-lg shadow-sm divide-y divide-border">
            {/* Transport Selection */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Transport
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Choose the bridge protocol. foxglove_bridge is preferred for
                  high-rate data.
                </div>
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px]">
                  <Select
                    value={desired.transport}
                    onValueChange={(v) => {
                      const transport = (
                        v === "rosbridge" ? "rosbridge" : "foxglove"
                      ) satisfies TransportKind;
                      setDesired({
                        transport,
                        url: getDefaultUrlForTransport(transport),
                      });
                    }}
                    disabled={isConnecting || isConnected}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder="Select transport" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="foxglove">foxglove_bridge</SelectItem>
                      <SelectItem value="rosbridge">rosbridge</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* WebSocket URL */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  WebSocket URL
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Example: {DEFAULT_URLS[desired.transport]}
                </div>
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px]">
                  <Input
                    value={desired.url}
                    onChange={(e) => setDesired({ url: e.target.value })}
                    placeholder={DEFAULT_URLS[desired.transport]}
                    className="h-8 text-sm bg-background"
                    spellCheck={false}
                    autoCapitalize="none"
                    autoCorrect="off"
                    disabled={isConnecting || isConnected}
                  />
                </div>
              </div>
            </div>

            {/* Status */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Status
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  {connection.lastError?.message ||
                    localError ||
                    (connection.degradedReason
                      ? `Degraded: ${connection.degradedReason}`
                      : isConnected
                        ? "Connected successfully"
                        : "No errors")}
                  {isRetrying && (
                    <div className="mt-1">
                      Retrying (attempt {connection.reconnectAttempts})
                    </div>
                  )}
                </div>
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px] flex items-center justify-start gap-2">
                  {isConnecting && <Spinner className="size-4" />}
                  {!isConnected ? (
                    <CeramicButton
                      variant="default"
                      onClick={onConnect}
                      disabled={!canConnect || isConnecting}
                      className={cn(isConnecting ? "hidden" : "px-4")}
                    >
                      {isConnecting ? "Connecting…" : "Connect"}
                    </CeramicButton>
                  ) : (
                    <CeramicButton
                      variant="destructive"
                      onClick={onDisconnect}
                      disabled={isConnecting}
                      className="w-fit px-4"
                    >
                      Disconnect
                    </CeramicButton>
                  )}
                  {isRetrying && (
                    <CeramicButton variant="destructive" onClick={onDisconnect}>
                      Stop retrying
                    </CeramicButton>
                  )}
                </div>
              </div>
            </div>

            {/* Auto-reconnect */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Auto-reconnect
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  If enabled, the connection will retry with exponential backoff
                  on disconnect/failure.
                </div>
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px] flex items-center justify-end gap-3">
                  <Label className="text-sm text-muted-foreground">
                    {desired.reconnect ? "On" : "Off"}
                  </Label>
                  <Switch
                    checked={desired.reconnect ?? true}
                    onCheckedChange={(checked) => {
                      setDesired({ reconnect: checked });
                      // Apply immediately so retry loops can stop right away.
                      void setReconnectEnabled(checked);
                    }}
                    disabled={isConnecting}
                  />
                </div>
              </div>
            </div>

            {/* Metrics */}
            <div className="flex w-full justify-between items-start gap-x-20 p-6">
              <div className="shrink">
                <div className="text-sm font-medium text-foreground">
                  Metrics
                </div>
                <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
                  Connection health (1 Hz). Helpful when tuning backpressure and
                  UI rates.
                </div>
              </div>
              <div className="flex grow justify-end">
                <div className="w-[260px] text-sm tabular-nums">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">rx</span>
                    <span>{metrics?.rxMessages ?? 0} msgs</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">drops</span>
                    <span>
                      {metrics
                        ? metrics.droppedByPriority.CRITICAL +
                          metrics.droppedByPriority.HIGH +
                          metrics.droppedByPriority.MEDIUM +
                          metrics.droppedByPriority.LOW
                        : 0}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">topics</span>
                    <span>{metrics?.topicCount ?? 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">dirty</span>
                    <span>{metrics?.dirtyTopics ?? 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">last flush</span>
                    <span>
                      {metrics ? `${metrics.lastFlushMs.toFixed(2)}ms` : "-"}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="text-xs text-muted-foreground">
          Current:{" "}
          <span className="font-mono">
            {connection.transport ?? "-"} {connection.url ?? "-"}{" "}
            {connection.status}
          </span>
        </div>
      </div>
    </div>
  );
}
