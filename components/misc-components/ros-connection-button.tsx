"use client";

import { Wifi, WifiOff, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { useConnectionStore } from "@/lib/stores/connectionStore";

type ConnectionStatus =
  | "READY"
  | "CONNECTING"
  | "RECONNECTING"
  | "STOPPED"
  | "DEGRADED";

export function RosConnectionStatus() {
  const { connectionState, isConnecting } = useConnectionStore();

  // Derive status from connectionState
  const getStatus = (): ConnectionStatus => {
    if (connectionState.isConnected) {
      return "READY";
    }
    if (isConnecting) {
      return "CONNECTING";
    }
    if (connectionState.reconnectAttempts > 0) {
      return "RECONNECTING";
    }
    return "STOPPED";
  };

  const status = getStatus();
  const isConnected = status === "READY";
  const isConnectingOrReconnecting =
    status === "CONNECTING" || status === "RECONNECTING";
  const isDisconnected = status === "STOPPED";
  const isDegraded = status === "DEGRADED";

  return (
    <Link
      href="/connection"
      className={cn(
        "flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium transition-all",
        "border",
        isConnected &&
          "text-green-700 bg-green-50 border-green-200 hover:bg-green-100 dark:text-green-400 dark:bg-green-950 dark:border-green-800 dark:hover:bg-green-900",
        isDisconnected &&
          "text-red-700 bg-red-50 border-red-200 hover:bg-red-100 dark:text-red-400 dark:bg-red-950 dark:border-red-800 dark:hover:bg-red-900",
        (isConnectingOrReconnecting || isDegraded) &&
          "text-amber-700 bg-amber-50 border-amber-200 hover:bg-amber-100 dark:text-amber-400 dark:bg-amber-950 dark:border-amber-800 dark:hover:bg-amber-900"
      )}
    >
      {isConnectingOrReconnecting && (
        <Loader2 className="h-4 w-4 animate-spin" />
      )}
      {isConnected && <Wifi className="h-4 w-4" />}
      {(isDisconnected || isDegraded) && <WifiOff className="h-4 w-4" />}
      <span className="hidden sm:inline">
        {isConnectingOrReconnecting && "Connecting"}
        {isConnected && "Connected"}
        {isDegraded && "Degraded"}
        {isDisconnected && "Disconnected"}
      </span>
    </Link>
  );
}
