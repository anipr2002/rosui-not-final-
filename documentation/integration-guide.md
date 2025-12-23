# Live Dashboard Integration Guide

This document explains how to integrate MCAP playback and the Panels system into a unified Live Dashboard experience.

---

## Overview

```mermaid
flowchart TB
    subgraph Entry["Dashboard Entry"]
        Selector["Mode Selector<br/>Live | Playback"]
    end

    subgraph Live["Live Mode"]
        ConnMgr["ConnectionManager"]
        LiveProvider["LiveMessageProvider"]
    end

    subgraph Playback["Playback Mode"]
        FileLoader["MCAP Loader"]
        PlaybackEngine["PlaybackEngine"]
        Timeline["Timeline Controls"]
    end

    subgraph Common["Shared Infrastructure"]
        Hook["useMessageSubscription"]
        Panels["Panel Registry"]
        Dashboard["Mosaic Dashboard"]
        Store["Dashboard Store"]
    end

    Selector -->|"live"| ConnMgr
    Selector -->|"playback"| FileLoader
    ConnMgr --> LiveProvider
    FileLoader --> PlaybackEngine
    PlaybackEngine --> Timeline
    LiveProvider --> Hook
    PlaybackEngine --> Hook
    Hook --> Panels
    Panels --> Dashboard
    Dashboard --> Store
```

---

## 1. Dashboard Modes

The user **selects mode before entering** the dashboard. No switching mid-session.

### Mode Selection Page

```typescript
// app/(dashboard)/dashboard/page.tsx

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Radio, PlayCircle, Upload, Link } from "lucide-react";

export default function DashboardEntryPage() {
  const router = useRouter();
  const setMode = useDashboardStore((s) => s.setMode);
  const loadFile = usePlaybackStore((s) => s.loadFile);
  const loadUrl = usePlaybackStore((s) => s.loadUrl);

  const [mcapUrl, setMcapUrl] = useState("");

  const handleLiveMode = () => {
    setMode("live");
    router.push("/dashboard/live");
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setMode("playback");
      await loadFile(file);
      router.push("/dashboard/playback");
    }
  };

  const handleUrlLoad = async () => {
    if (mcapUrl) {
      setMode("playback");
      await loadUrl(mcapUrl);
      router.push("/dashboard/playback");
    }
  };

  return (
    <div className="container max-w-4xl py-12">
      <h1 className="text-3xl font-bold mb-8">Choose Dashboard Mode</h1>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Live Mode Card */}
        <Card className="p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <Radio className="size-8 text-green-500" />
            <h2 className="text-xl font-semibold">Live Dashboard</h2>
          </div>
          <p className="text-muted-foreground flex-1">
            Connect to a running ROS2 system and visualize real-time data
            streams from your robot.
          </p>
          <Button onClick={handleLiveMode} className="w-full">
            <PlayCircle className="size-4 mr-2" />
            Start Live Dashboard
          </Button>
        </Card>

        {/* Playback Mode Card */}
        <Card className="p-6 flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <PlayCircle className="size-8 text-blue-500" />
            <h2 className="text-xl font-semibold">Playback Dashboard</h2>
          </div>
          <p className="text-muted-foreground">
            Load an MCAP file and replay recorded data with full timeline
            controls.
          </p>

          {/* File Upload */}
          <div className="space-y-2">
            <label className="relative flex cursor-pointer items-center justify-center rounded-lg border-2 border-dashed p-6 hover:bg-muted/50">
              <input
                type="file"
                accept=".mcap"
                onChange={handleFileUpload}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
              <div className="text-center">
                <Upload className="size-8 mx-auto mb-2 text-muted-foreground" />
                <div className="text-sm">Drop MCAP file or click to browse</div>
              </div>
            </label>
          </div>

          {/* URL Input */}
          <div className="flex gap-2">
            <Input
              placeholder="Or enter MCAP URL..."
              value={mcapUrl}
              onChange={(e) => setMcapUrl(e.target.value)}
            />
            <Button onClick={handleUrlLoad} disabled={!mcapUrl}>
              <Link className="size-4" />
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
```

---

## 2. Live Dashboard Implementation

```typescript
// app/(dashboard)/dashboard/live/page.tsx

"use client";

import { useEffect } from "react";
import { LiveMosaicDashboard } from "@/components/dashboard/LiveMosaicDashboard";
import { initializePanelRegistry } from "@/lib/panels/init";
import { useDashboardStore } from "@/lib/stores/dashboardStore";

export default function LiveDashboardPage() {
  const mode = useDashboardStore((s) => s.mode);

  useEffect(() => {
    initializePanelRegistry();
  }, []);

  // Redirect if mode is not live
  if (mode !== "live") {
    return <div>Invalid mode</div>;
  }

  return <LiveMosaicDashboard />;
}
```

```typescript
// components/dashboard/LiveMosaicDashboard.tsx

"use client";

import { Mosaic, MosaicNode, MosaicWindow } from "react-mosaic-component";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import { PanelWrapper } from "@/components/panels/PanelWrapper";
import { PanelSelector } from "@/components/panels/PanelSelector";
import { ConnectionStatus } from "@/components/connection/ConnectionStatus";

export function LiveMosaicDashboard() {
  const layout = useDashboardStore((s) => s.layout);
  const setLayout = useDashboardStore((s) => s.setLayout);
  const panels = useDashboardStore((s) => s.panels);
  const connectionName = useDashboardStore((s) => s.connectionName);
  const removePanel = useDashboardStore((s) => s.removePanel);

  const handleAddPanel = (panelId: string) => {
    // Add to layout (simplified - actual implementation needs mosaic logic)
    if (!layout) {
      setLayout(panelId);
    } else {
      setLayout({
        direction: "row",
        first: layout,
        second: panelId,
      });
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Dashboard Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-semibold">Live Dashboard</h1>
          <ConnectionStatus connectionName={connectionName} />
        </div>
        <PanelSelector onSelect={handleAddPanel} />
      </div>

      {/* Mosaic Area */}
      <div className="flex-1">
        <Mosaic<string>
          className="rosui-mosaic"
          value={layout}
          onChange={setLayout}
          renderTile={(id, path) => {
            const panel = panels.get(id);
            if (!panel) return null;

            return (
              <MosaicWindow<string>
                path={path}
                title=""
                toolbarControls={<></>}
                renderToolbar={() => null}
              >
                <PanelWrapper
                  panelId={id}
                  panelType={panel.type}
                  source="live"
                  connectionName={connectionName}
                  onClose={() => removePanel(id)}
                  onExpand={() => {/* expand logic */}}
                  isExpanded={false}
                />
              </MosaicWindow>
            );
          }}
        />
      </div>
    </div>
  );
}
```

---

## 3. Playback Dashboard Implementation

```typescript
// app/(dashboard)/dashboard/playback/page.tsx

"use client";

import { useEffect } from "react";
import { PlaybackMosaicDashboard } from "@/components/dashboard/PlaybackMosaicDashboard";
import { initializePanelRegistry } from "@/lib/panels/init";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";

export default function PlaybackDashboardPage() {
  const mode = useDashboardStore((s) => s.mode);
  const engine = usePlaybackStore((s) => s.engine);

  useEffect(() => {
    initializePanelRegistry();
  }, []);

  if (mode !== "playback" || !engine) {
    return <div>No MCAP file loaded</div>;
  }

  return <PlaybackMosaicDashboard />;
}
```

```typescript
// components/dashboard/PlaybackMosaicDashboard.tsx

"use client";

import { Mosaic, MosaicNode, MosaicWindow } from "react-mosaic-component";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import { PanelWrapper } from "@/components/panels/PanelWrapper";
import { PanelSelector } from "@/components/panels/PanelSelector";
import { PlaybackTimeline } from "@/components/playback/PlaybackTimeline";

export function PlaybackMosaicDashboard() {
  const layout = useDashboardStore((s) => s.layout);
  const setLayout = useDashboardStore((s) => s.setLayout);
  const panels = useDashboardStore((s) => s.panels);
  const removePanel = useDashboardStore((s) => s.removePanel);

  const handleAddPanel = (panelId: string) => {
    if (!layout) {
      setLayout(panelId);
    } else {
      setLayout({
        direction: "row",
        first: layout,
        second: panelId,
      });
    }
  };

  return (
    <div className="h-full flex flex-col">
      {/* Dashboard Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <h1 className="text-xl font-semibold">Playback Dashboard</h1>
        <PanelSelector onSelect={handleAddPanel} />
      </div>

      {/* Mosaic Area */}
      <div className="flex-1">
        <Mosaic<string>
          className="rosui-mosaic"
          value={layout}
          onChange={setLayout}
          renderTile={(id, path) => {
            const panel = panels.get(id);
            if (!panel) return null;

            return (
              <MosaicWindow<string>
                path={path}
                title=""
                toolbarControls={<></>}
                renderToolbar={() => null}
              >
                <PanelWrapper
                  panelId={id}
                  panelType={panel.type}
                  source="playback"
                  onClose={() => removePanel(id)}
                  onExpand={() => {}}
                  isExpanded={false}
                />
              </MosaicWindow>
            );
          }}
        />
      </div>

      {/* Timeline Controls (Playback only) */}
      <PlaybackTimeline />
    </div>
  );
}
```

---

## 4. Unified Message Subscription

The key integration point is the `useMessageSubscription` hook:

```typescript
// hooks/useMessageSubscription.ts

import { useEffect, useState, useRef } from "react";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { usePlaybackStore } from "@/lib/stores/playbackStore";

interface UseMessageSubscriptionOptions {
  source: "live" | "playback";
  connectionName?: string;
  throttleRate?: number;
  priority?: "high" | "medium" | "low";
  enableDeduplication?: boolean;
}

interface UseMessageSubscriptionResult<T> {
  data: T | null;
  isLoading: boolean;
  error: Error | null;
  messageCount: number;
  lastUpdated: number | null;
}

export function useMessageSubscription<T = unknown>(
  topic: string,
  messageType: string,
  options: UseMessageSubscriptionOptions
): UseMessageSubscriptionResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [messageCount, setMessageCount] = useState(0);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  const playbackEngine = usePlaybackStore((s) => s.engine);

  useEffect(() => {
    setIsLoading(true);
    setError(null);

    const handleMessage = (message: unknown) => {
      setData(message as T);
      setMessageCount((c) => c + 1);
      setLastUpdated(Date.now());
      setIsLoading(false);
    };

    let unsubscribe: (() => void) | undefined;

    try {
      if (options.source === "live") {
        if (!options.connectionName) {
          throw new Error("connectionName is required for live source");
        }

        unsubscribe = connectionManager.subscribeToTopic(
          options.connectionName,
          topic,
          messageType,
          handleMessage,
          {
            throttleRate: options.throttleRate,
            priority: options.priority,
          }
        );
      } else if (options.source === "playback") {
        if (!playbackEngine) {
          throw new Error("PlaybackEngine not initialized");
        }

        unsubscribe = playbackEngine.subscribe(
          topic,
          messageType,
          handleMessage
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err : new Error(String(err)));
      setIsLoading(false);
    }

    return () => {
      unsubscribe?.();
    };
  }, [
    topic,
    messageType,
    options.source,
    options.connectionName,
    playbackEngine,
  ]);

  return { data, isLoading, error, messageCount, lastUpdated };
}
```

---

## 5. Application Layout

```typescript
// app/(dashboard)/layout.tsx

"use client";

import { useEffect } from "react";
import { orchestrator } from "@/lib/workers/orchestrator";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import { useConnectionStore } from "@/lib/stores/connectionStore";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const connectionConfig = useConnectionStore((s) => s.config);

  useEffect(() => {
    // Initialize workers
    orchestrator.initialize(2);

    // Connect to ROS if in live mode
    if (connectionConfig) {
      connectionManager.connect(connectionConfig);
    }

    return () => {
      orchestrator.terminate();
    };
  }, [connectionConfig]);

  return <div className="h-screen">{children}</div>;
}
```

---

## 6. Route Structure

```
app/
└── (dashboard)/
    ├── layout.tsx              # Dashboard layout with initialization
    └── dashboard/
        ├── page.tsx            # Mode selection entry
        ├── live/
        │   └── page.tsx        # Live dashboard
        └── playback/
            └── page.tsx        # Playback dashboard
```

---

## 7. Complete File Structure

```
lib/
├── connections/
│   └── ConnectionManager.ts        # Existing
├── mcap/
│   ├── PlaybackEngine.ts           # NEW: Playback controller
│   └── decoders/
│       └── cdr.ts                  # NEW: CDR decoder
├── panels/
│   ├── types.ts                    # NEW: Panel interfaces
│   ├── registry.ts                 # NEW: Panel registry
│   ├── init.ts                     # NEW: Registry init
│   └── definitions/                # NEW: Panel definitions
│       ├── scene3d.ts
│       ├── map.ts
│       └── ...
├── providers/
│   ├── types.ts                    # NEW: Provider interface
│   ├── LiveProvider.ts             # NEW: Live wrapper
│   └── PlaybackProvider.ts         # NEW: Playback wrapper
├── workers/
│   ├── orchestrator.ts             # Existing
│   ├── messageProcessor.worker.ts  # Existing
│   └── mcapProcessor.worker.ts     # NEW: MCAP worker
└── stores/
    ├── connectionStore.ts          # Existing
    ├── messageStore.ts             # Existing
    ├── playbackStore.ts            # NEW: Playback state
    ├── dashboardStore.ts           # NEW: Dashboard/panels state
    ├── createScene3DStore.ts       # NEW: Store factory
    └── create*.ts                  # NEW: Other factories

components/
├── panels/
│   ├── PanelWrapper.tsx            # NEW: Panel container
│   ├── PanelSelector.tsx           # NEW: Panel picker
│   ├── Scene3DPanel.tsx            # NEW: 3D adapter
│   └── ...Panel.tsx                # NEW: Other adapters
├── playback/
│   ├── PlaybackTimeline.tsx        # NEW: Timeline UI
│   └── FileLoader.tsx              # NEW: File upload
├── dashboard/
│   ├── LiveMosaicDashboard.tsx     # NEW: Live dashboard
│   └── PlaybackMosaicDashboard.tsx # NEW: Playback dashboard
└── pages/
    └── visualization/              # Existing (unchanged)
        ├── 3d/
        ├── map/
        └── ...

hooks/
├── useRosSubscription.ts           # Existing (keep for standalone)
└── useMessageSubscription.ts       # NEW: Unified hook
```

---

## 8. Implementation Order

```mermaid
gantt
    title Implementation Phases
    dateFormat  X
    axisFormat %s

    section Phase 1: Foundation
    Panel Types & Registry       :p1, 0, 2
    Dashboard Store              :p2, 0, 2
    Store Factories              :p3, 1, 3

    section Phase 2: MCAP
    MCAP Worker                  :m1, 2, 4
    Playback Engine              :m2, 3, 5
    Timeline UI                  :m3, 4, 5

    section Phase 3: Panels
    Panel Wrapper                :a1, 3, 5
    Unified Hook                 :a2, 4, 5
    Convert 3D Panel             :a3, 5, 6
    Convert Map Panel            :a4, 5, 6
    Convert Other Panels         :a5, 6, 7

    section Phase 4: Dashboard
    Mode Selection               :d1, 6, 7
    Live Dashboard               :d2, 7, 8
    Playback Dashboard           :d3, 7, 8
    Integration Testing          :d4, 8, 9
```

### Recommended Order:

1. **Phase 1 (Foundation)**
   - Create `lib/panels/types.ts`
   - Create `lib/panels/registry.ts`
   - Create `lib/stores/dashboardStore.ts`
   - Create store factories for existing stores

2. **Phase 2 (MCAP)**
   - Install `@mcap/core` and `@foxglove/cdr`
   - Create `lib/workers/mcapProcessor.worker.ts`
   - Create `lib/mcap/PlaybackEngine.ts`
   - Create `lib/stores/playbackStore.ts`
   - Create `components/playback/PlaybackTimeline.tsx`

3. **Phase 3 (Panels)**
   - Create `components/panels/PanelWrapper.tsx`
   - Create `hooks/useMessageSubscription.ts`
   - Convert 3D visualization to panel (template for others)
   - Convert remaining visualizations

4. **Phase 4 (Dashboard)**
   - Create mode selection page
   - Create `LiveMosaicDashboard`
   - Create `PlaybackMosaicDashboard`
   - Integration testing

---

## 9. Testing Strategy

| Component              | Test Type   | Focus                            |
| ---------------------- | ----------- | -------------------------------- |
| Panel Registry         | Unit        | Registration, retrieval          |
| Dashboard Store        | Unit        | Panel CRUD, persistence          |
| Playback Engine        | Integration | File loading, seek, playback     |
| useMessageSubscription | Integration | Both sources work                |
| PanelWrapper           | Component   | Settings popover, actions        |
| Full Dashboard         | E2E         | Add panels, configure, visualize |

---

## 10. Migration Notes

### Standalone Pages Remain Unchanged

The existing standalone visualization pages (`/visualization/3d`, `/visualization/map`, etc.) continue to work with their global stores:

```
/visualization/3d    →  Uses global useScene3DStore
/dashboard/live      →  Uses per-panel store instances
```

### Gradual Migration Path

1. First release: Dashboard works with 3D and Map panels
2. Second release: Add remaining panels
3. Third release: Polish UX, add presets/templates
