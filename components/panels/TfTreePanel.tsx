// components/panels/TfTreePanel.tsx
// TF Tree panel adapter for the dashboard system

"use client";

import { useEffect, useCallback, useRef, useMemo } from "react";
import {
  TfStoreProvider,
  useTfPanelStore,
} from "@/lib/panels/PanelStoreContext";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import type { PanelProps } from "@/lib/panels/types";
import type { TfTreePanelSettings } from "./TfTreePanelSettings";
import type {
  TfMessage,
  TfTransform,
  TfFrameRecord,
  TfLayoutNode,
  TfLayoutEdge,
} from "@/lib/tf/types";
import { GitBranch, AlertTriangle } from "lucide-react";

// ==================== Inner Content Component ====================

interface TfTreePanelContentProps {
  settings: TfTreePanelSettings;
  source: "live" | "playback";
  connectionName?: string;
}

function TfTreePanelContent({
  settings,
  source,
  connectionName,
}: TfTreePanelContentProps) {
  const subscriptionsRef = useRef<(() => void)[]>([]);
  const framesRef = useRef<Map<string, TfFrameRecord>>(new Map());

  // Get panel store
  const store = useTfPanelStore();
  const storeSettings = store((s) => s.settings);
  const snapshot = store((s) => s.snapshot);
  const isSubscribed = store((s) => s.isSubscribed);
  const setSettings = store((s) => s.setSettings);
  const setSnapshot = store((s) => s.setSnapshot);
  const setSubscribed = store((s) => s.setSubscribed);

  // Connection state (for live mode)
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = source === "live" ? connectionState.isConnected : true;

  // Playback engine (for playback mode)
  const playbackEngine = usePlaybackStore((s) => s.engine);

  // Sync panel settings with store
  useEffect(() => {
    setSettings({
      tfTopics: settings.tfTopics,
      stalenessMs: settings.stalenessMs,
    });
  }, [settings, setSettings]);

  // Process TF message
  const processTfMessage = useCallback(
    (message: unknown, isStatic: boolean) => {
      const msg = message as TfMessage;
      if (!msg.transforms || !Array.isArray(msg.transforms)) return;

      const now = Date.now();

      msg.transforms.forEach((t) => {
        const stampMs =
          t.header.stamp.sec * 1000 +
          (t.header.stamp.nanosec || t.header.stamp.nsec || 0) / 1e6;

        const transform: TfTransform = {
          parentFrame: t.header.frame_id,
          childFrame: t.child_frame_id,
          translation: t.transform.translation,
          rotation: t.transform.rotation,
          stampMs,
          isStatic,
        };

        // Update child frame record
        const existingChild = framesRef.current.get(transform.childFrame);
        framesRef.current.set(transform.childFrame, {
          frame: transform.childFrame,
          parent: transform.parentFrame,
          childCount: existingChild?.childCount || 0,
          lastReceivedAtMs: now,
          lastStampMs: stampMs,
          isStatic,
        });

        // Ensure parent frame exists
        if (!framesRef.current.has(transform.parentFrame)) {
          framesRef.current.set(transform.parentFrame, {
            frame: transform.parentFrame,
            parent: null,
            childCount: 0,
            lastReceivedAtMs: now,
            lastStampMs: null,
            isStatic: false,
          });
        }

        // Update parent's child count
        const parent = framesRef.current.get(transform.parentFrame);
        if (parent) {
          const children = Array.from(framesRef.current.values()).filter(
            (f) => f.parent === transform.parentFrame
          );
          framesRef.current.set(transform.parentFrame, {
            ...parent,
            childCount: children.length,
          });
        }
      });
    },
    []
  );

  // Update snapshot periodically
  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const frames = Array.from(framesRef.current.values());

      if (frames.length === 0) return;

      // Build layout
      const nodes: TfLayoutNode[] = [];
      const edges: TfLayoutEdge[] = [];
      const warnings: string[] = [];

      // Simple hierarchical layout
      const frameDepths = new Map<string, number>();
      const rootFrames = frames.filter((f) => !f.parent);

      // Calculate depths
      const calculateDepth = (frame: string, depth: number) => {
        frameDepths.set(frame, depth);
        frames
          .filter((f) => f.parent === frame)
          .forEach((child) => calculateDepth(child.frame, depth + 1));
      };

      rootFrames.forEach((root) => calculateDepth(root.frame, 0));

      // Create nodes
      const levelCounts = new Map<number, number>();
      frames.forEach((f) => {
        const depth = frameDepths.get(f.frame) || 0;
        const levelIndex = levelCounts.get(depth) || 0;
        levelCounts.set(depth, levelIndex + 1);

        const isStale =
          now - f.lastReceivedAtMs > (storeSettings.stalenessMs || 500);
        if (isStale && !f.isStatic) {
          warnings.push(`Frame "${f.frame}" is stale`);
        }

        nodes.push({
          id: f.frame,
          position: {
            x: levelIndex * 200,
            y: depth * 120,
          },
          data: {
            label: f.frame,
            parent: f.parent,
            childCount: f.childCount,
            isRoot: !f.parent,
          },
        });

        // Create edge to parent
        if (f.parent) {
          edges.push({
            id: `${f.parent}-${f.frame}`,
            source: f.parent,
            target: f.frame,
            data: {
              stale: isStale && !f.isStatic,
              isStatic: f.isStatic,
              ageMs: now - f.lastReceivedAtMs,
            },
          });
        }
      });

      setSnapshot({
        atMs: now,
        frames,
        layout: { nodes, edges },
        warnings: warnings.slice(0, 5), // Limit warnings
      });
    }, 100); // Update at 10Hz

    return () => clearInterval(interval);
  }, [storeSettings.stalenessMs, setSnapshot]);

  // Subscribe to TF topics (live mode)
  useEffect(() => {
    if (source !== "live") return;

    // Unsubscribe previous
    subscriptionsRef.current.forEach((unsub) => unsub());
    subscriptionsRef.current = [];

    if (!isConnected || !storeSettings.tfTopics.length) {
      setSubscribed(false);
      return;
    }

    storeSettings.tfTopics.forEach((topic) => {
      const isStatic = topic.includes("static");
      const unsub = connectionManager.subscribeToTopic(
        connectionName || "primary",
        topic,
        "tf2_msgs/TFMessage",
        (msg) => processTfMessage(msg, isStatic),
        {
          throttleRate: isStatic ? 1 : 10,
          priority: isStatic ? "medium" : "high",
        }
      );
      subscriptionsRef.current.push(unsub);
    });

    setSubscribed(true);

    return () => {
      subscriptionsRef.current.forEach((unsub) => unsub());
      subscriptionsRef.current = [];
    };
  }, [
    source,
    isConnected,
    connectionName,
    storeSettings.tfTopics,
    processTfMessage,
    setSubscribed,
  ]);

  // Subscribe to TF topics (playback mode)
  useEffect(() => {
    if (source !== "playback" || !playbackEngine) return;

    // Unsubscribe previous
    subscriptionsRef.current.forEach((unsub) => unsub());
    subscriptionsRef.current = [];

    if (!storeSettings.tfTopics.length) {
      setSubscribed(false);
      return;
    }

    storeSettings.tfTopics.forEach((topic) => {
      const isStatic = topic.includes("static");
      const unsub = playbackEngine.subscribe(
        topic,
        "tf2_msgs/TFMessage",
        (msg) => processTfMessage(msg, isStatic)
      );
      subscriptionsRef.current.push(unsub);
    });

    setSubscribed(true);

    return () => {
      subscriptionsRef.current.forEach((unsub) => unsub());
      subscriptionsRef.current = [];
    };
  }, [
    source,
    playbackEngine,
    storeSettings.tfTopics,
    processTfMessage,
    setSubscribed,
  ]);

  // Render simple tree visualization
  const frameCount = snapshot?.frames.length || 0;
  const rootFrames = snapshot?.frames.filter((f) => !f.parent) || [];
  const hasData = frameCount > 0;

  return (
    <div className="relative w-full h-full min-h-[200px] overflow-auto p-4">
      {hasData ? (
        <div className="space-y-4">
          {/* Stats */}
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span>{frameCount} frames</span>
            <span>{rootFrames.length} root(s)</span>
          </div>

          {/* Warnings */}
          {snapshot?.warnings && snapshot.warnings.length > 0 && (
            <div className="flex items-start gap-2 text-amber-500 text-xs">
              <AlertTriangle className="h-4 w-4 flex-shrink-0" />
              <div>{snapshot.warnings.join(", ")}</div>
            </div>
          )}

          {/* Tree view */}
          <div className="space-y-1">
            {rootFrames.map((root) => (
              <FrameNode
                key={root.frame}
                frame={root}
                frames={snapshot?.frames || []}
                depth={0}
                stalenessMs={storeSettings.stalenessMs}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center h-full text-muted-foreground">
          <GitBranch className="h-8 w-8 mb-2 opacity-50" />
          <span className="text-sm">No TF data</span>
          <span className="text-xs mt-1 font-mono opacity-70">
            {storeSettings.tfTopics.join(", ")}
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

// ==================== Frame Node Component ====================

interface FrameNodeProps {
  frame: TfFrameRecord;
  frames: TfFrameRecord[];
  depth: number;
  stalenessMs: number;
}

function FrameNode({ frame, frames, depth, stalenessMs }: FrameNodeProps) {
  const children = frames.filter((f) => f.parent === frame.frame);
  const now = Date.now();
  const isStale = !frame.isStatic && now - frame.lastReceivedAtMs > stalenessMs;

  return (
    <div className="text-sm" style={{ marginLeft: depth * 16 }}>
      <div
        className={`flex items-center gap-2 py-0.5 px-2 rounded ${
          isStale ? "text-amber-500" : ""
        } ${frame.isStatic ? "text-blue-500" : ""}`}
      >
        <span className="font-mono">{frame.frame}</span>
        {frame.isStatic && (
          <span className="text-[10px] bg-blue-500/20 text-blue-500 px-1 rounded">
            static
          </span>
        )}
        {isStale && (
          <span className="text-[10px] bg-amber-500/20 text-amber-500 px-1 rounded">
            stale
          </span>
        )}
      </div>
      {children.map((child) => (
        <FrameNode
          key={child.frame}
          frame={child}
          frames={frames}
          depth={depth + 1}
          stalenessMs={stalenessMs}
        />
      ))}
    </div>
  );
}

// ==================== Main Panel Component ====================

export function TfTreePanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<TfTreePanelSettings>) {
  return (
    <TfStoreProvider key={panelId}>
      <TfTreePanelContent
        settings={settings}
        source={source}
        connectionName={connectionName}
      />
    </TfStoreProvider>
  );
}





