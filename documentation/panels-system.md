# Panels System Implementation Guide

This document details how to convert existing standalone visualizations into reusable panels for the mosaic dashboard.

---

## Overview

```mermaid
flowchart TB
    subgraph Registry["Panel Registry"]
        Scene3D["3D Panel"]
        MapPanel["Map Panel"]
        ImagePanel["Image Panel"]
        PlotPanel["Plot Panel"]
        TFPanel["TF Tree Panel"]
        DiagPanel["Diagnostics Panel"]
        LogPanel["Logs Panel"]
        LifePanel["Lifecycle Panel"]
    end

    subgraph Panel["Panel Instance"]
        Wrapper["PanelWrapper"]
        Content["Panel Content<br/>(existing component)"]
        Settings["Settings Popover"]
        Store["Panel-Instance Store"]
    end

    subgraph Dashboard["Mosaic Dashboard"]
        Mosaic["react-mosaic-component"]
        Toolbar["Panel Toolbar"]
        Selector["Panel Type Selector"]
    end

    Registry -->|"createPanel(type)"| Wrapper
    Wrapper --> Content
    Wrapper --> Settings
    Wrapper --> Store
    Mosaic --> Toolbar
    Toolbar --> Selector
    Selector -->|"select type"| Registry
```

---

## 1. Panel Architecture

### Key Principle: Adapter Pattern

Instead of rewriting existing visualizations, wrap them in a **Panel Adapter** that:

1. Provides per-instance Zustand store (isolated state)
2. Injects data source (live or playback)
3. Renders settings popover on-demand
4. Handles panel lifecycle (mount/unmount cleanup)

```typescript
// lib/panels/types.ts

export interface PanelDefinition<TSettings = unknown> {
  // Metadata
  type: string; // Unique identifier: "3d", "map", "plot", etc.
  title: string; // Display name: "3D Scene", "Map View"
  icon: React.ComponentType<{ className?: string }>;

  // Components
  component: React.ComponentType<PanelProps<TSettings>>;
  settingsComponent: React.ComponentType<PanelSettingsProps<TSettings>>;

  // Defaults
  defaultSettings: TSettings;

  // Optional
  minWidth?: number;
  minHeight?: number;
  supportedSources?: ("live" | "playback")[]; // Default: both
}

export interface PanelProps<TSettings = unknown> {
  panelId: string;
  settings: TSettings;
  source: "live" | "playback";
  connectionName?: string; // For live source
}

export interface PanelSettingsProps<TSettings = unknown> {
  panelId: string;
  settings: TSettings;
  onSettingsChange: (settings: Partial<TSettings>) => void;
}

export interface PanelInstance {
  id: string; // UUID
  type: string; // Panel type from registry
  settings: unknown; // Panel-specific settings
}
```

---

## 2. Panel Registry

Central registry for all available panel types:

```typescript
// lib/panels/registry.ts

import { PanelDefinition } from "./types";

class PanelRegistry {
  private panels: Map<string, PanelDefinition> = new Map();

  register<T>(definition: PanelDefinition<T>): void {
    if (this.panels.has(definition.type)) {
      console.warn(`Panel type "${definition.type}" already registered`);
    }
    this.panels.set(definition.type, definition as PanelDefinition);
  }

  get(type: string): PanelDefinition | undefined {
    return this.panels.get(type);
  }

  getAll(): PanelDefinition[] {
    return Array.from(this.panels.values());
  }

  getTypes(): string[] {
    return Array.from(this.panels.keys());
  }
}

export const panelRegistry = new PanelRegistry();
```

---

## 3. Converting Existing Components

### Strategy: Minimal Changes to Existing Code

Your existing components already use Zustand stores. The key insight is to make them **store-agnostic** by accepting store hooks as props or using React Context.

#### Option A: Store Factory Pattern (Recommended)

Create isolated store instances per panel:

```typescript
// lib/stores/createScene3DStore.ts

import { create, StoreApi, UseBoundStore } from "zustand";
import { Scene3DSettings /* ... */ } from "../3d/types";

export interface Scene3DState {
  settings: Scene3DSettings;
  // ... same as existing store
}

export interface Scene3DActions {
  setSettings: (settings: Partial<Scene3DSettings>) => void;
  // ... same as existing store
}

export type Scene3DStore = Scene3DState & Scene3DActions;

// Factory function - creates NEW store for each panel
export function createScene3DStore(): UseBoundStore<StoreApi<Scene3DStore>> {
  return create<Scene3DStore>((set, get) => ({
    // Copy existing store implementation
    settings: DEFAULT_SCENE3D_SETTINGS,
    // ...
  }));
}
```

#### Option B: Context-Based Store Injection

```typescript
// lib/panels/PanelStoreContext.tsx

import { createContext, useContext, useMemo } from "react";
import { createScene3DStore, Scene3DStore } from "../stores/createScene3DStore";

const Scene3DStoreContext = createContext<ReturnType<
  typeof createScene3DStore
> | null>(null);

export function Scene3DStoreProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const store = useMemo(() => createScene3DStore(), []);
  return (
    <Scene3DStoreContext.Provider value={store}>
      {children}
    </Scene3DStoreContext.Provider>
  );
}

export function useScene3DPanelStore() {
  const store = useContext(Scene3DStoreContext);
  if (!store) throw new Error("Scene3DStoreProvider not found");
  return store;
}
```

---

## 4. Example: Converting 3D Visualization

### Step 1: Create Panel Adapter

```typescript
// components/panels/Scene3DPanel.tsx

"use client";

import { Scene3DCanvas } from "../pages/visualization/3d/scene3d-canvas";
import { Scene3DStoreProvider, useScene3DPanelStore } from "@/lib/panels/Scene3DStoreContext";
import { useMessageSubscription } from "@/hooks/useMessageSubscription";
import type { PanelProps, PanelSettingsProps } from "@/lib/panels/types";
import type { Scene3DSettings } from "@/lib/3d/types";

// Panel-specific settings (subset of full store)
export interface Scene3DPanelSettings {
  topics: string[];
  gridEnabled: boolean;
  backgroundColor: string;
  // ... relevant settings
}

// Inner component that uses panel-scoped store
function Scene3DPanelContent({ source, connectionName }: {
  source: "live" | "playback";
  connectionName?: string;
}) {
  const store = useScene3DPanelStore();
  const settings = store((s) => s.settings);
  const topicConfigs = store((s) => s.topicConfigs);

  // Subscribe to TF transforms
  const { data: tfData } = useMessageSubscription(
    "/tf",
    "tf2_msgs/TFMessage",
    { source, connectionName }
  );

  // Existing canvas component works unmodified
  return <Scene3DCanvas />;
}

// Main panel component with store provider
export function Scene3DPanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<Scene3DPanelSettings>) {
  return (
    <Scene3DStoreProvider key={panelId}>
      <Scene3DPanelContent source={source} connectionName={connectionName} />
    </Scene3DStoreProvider>
  );
}

// Settings component
export function Scene3DPanelSettings({
  panelId,
  settings,
  onSettingsChange,
}: PanelSettingsProps<Scene3DPanelSettings>) {
  return (
    <div className="p-4 space-y-4">
      <div>
        <label className="text-sm font-medium">Topics</label>
        {/* Topic selector */}
      </div>
      <div>
        <label className="text-sm font-medium">Show Grid</label>
        {/* Grid toggle */}
      </div>
      {/* ... more settings */}
    </div>
  );
}
```

### Step 2: Register Panel

```typescript
// lib/panels/definitions/scene3d.ts

import { Box } from "lucide-react";
import {
  Scene3DPanel,
  Scene3DPanelSettings,
} from "@/components/panels/Scene3DPanel";
import type { PanelDefinition } from "../types";
import type { Scene3DPanelSettings as Settings } from "@/components/panels/Scene3DPanel";

export const scene3DPanelDefinition: PanelDefinition<Settings> = {
  type: "3d",
  title: "3D Scene",
  icon: Box,
  component: Scene3DPanel,
  settingsComponent: Scene3DPanelSettings,
  defaultSettings: {
    topics: [],
    gridEnabled: true,
    backgroundColor: "#1a1a2e",
  },
  minWidth: 300,
  minHeight: 200,
};
```

### Step 3: Initialize Registry

```typescript
// lib/panels/init.ts

import { panelRegistry } from "./registry";
import { scene3DPanelDefinition } from "./definitions/scene3d";
import { mapPanelDefinition } from "./definitions/map";
import { imagePanelDefinition } from "./definitions/image";
import { plotPanelDefinition } from "./definitions/plot";
import { tfTreePanelDefinition } from "./definitions/tf-tree";
import { diagnosticsPanelDefinition } from "./definitions/diagnostics";
import { logsPanelDefinition } from "./definitions/logs";
import { lifecyclePanelDefinition } from "./definitions/lifecycle";
import { rqtGraphPanelDefinition } from "./definitions/rqt-graph";

export function initializePanelRegistry(): void {
  panelRegistry.register(scene3DPanelDefinition);
  panelRegistry.register(mapPanelDefinition);
  panelRegistry.register(imagePanelDefinition);
  panelRegistry.register(plotPanelDefinition);
  panelRegistry.register(tfTreePanelDefinition);
  panelRegistry.register(diagnosticsPanelDefinition);
  panelRegistry.register(logsPanelDefinition);
  panelRegistry.register(lifecyclePanelDefinition);
  panelRegistry.register(rqtGraphPanelDefinition);
}
```

---

## 5. Panel Wrapper with Settings Popover

```typescript
// components/panels/PanelWrapper.tsx

"use client";

import { useState, useMemo } from "react";
import { panelRegistry } from "@/lib/panels/registry";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Settings, X, Maximize2, Minimize2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface PanelWrapperProps {
  panelId: string;
  panelType: string;
  source: "live" | "playback";
  connectionName?: string;
  onClose: () => void;
  onExpand: () => void;
  isExpanded: boolean;
}

export function PanelWrapper({
  panelId,
  panelType,
  source,
  connectionName,
  onClose,
  onExpand,
  isExpanded,
}: PanelWrapperProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  const definition = panelRegistry.get(panelType);
  const settings = useDashboardStore((s) => s.getPanelSettings(panelId));
  const updateSettings = useDashboardStore((s) => s.updatePanelSettings);

  if (!definition) {
    return <div>Unknown panel type: {panelType}</div>;
  }

  const PanelComponent = definition.component;
  const SettingsComponent = definition.settingsComponent;
  const Icon = definition.icon;

  return (
    <div className="h-full flex flex-col">
      {/* Toolbar */}
      <div
        className={cn(
          "flex items-center justify-between gap-2 px-3 h-10",
          "bg-white dark:bg-background border-b border-border",
          "rounded-t-lg"
        )}
      >
        {/* Title */}
        <div className="flex items-center gap-2 min-w-0">
          <Icon className="size-4 text-muted-foreground shrink-0" />
          <span className="text-sm font-medium truncate">
            {definition.title}
          </span>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1">
          {/* Settings Popover */}
          <Popover open={settingsOpen} onOpenChange={setSettingsOpen}>
            <PopoverTrigger asChild>
              <Button variant="ghost" size="icon" className="size-7">
                <Settings className="size-4" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              side="bottom"
              align="end"
              className="w-80 max-h-96 overflow-y-auto"
            >
              <div className="font-medium mb-3">{definition.title} Settings</div>
              <SettingsComponent
                panelId={panelId}
                settings={settings ?? definition.defaultSettings}
                onSettingsChange={(partial) =>
                  updateSettings(panelId, partial)
                }
              />
            </PopoverContent>
          </Popover>

          {/* Expand/Collapse */}
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={onExpand}
          >
            {isExpanded ? (
              <Minimize2 className="size-4" />
            ) : (
              <Maximize2 className="size-4" />
            )}
          </Button>

          {/* Close */}
          <Button
            variant="ghost"
            size="icon"
            className="size-7"
            onClick={onClose}
          >
            <X className="size-4" />
          </Button>
        </div>
      </div>

      {/* Panel Content */}
      <div className="flex-1 overflow-hidden rounded-b-lg">
        <PanelComponent
          panelId={panelId}
          settings={settings ?? definition.defaultSettings}
          source={source}
          connectionName={connectionName}
        />
      </div>
    </div>
  );
}
```

---

## 6. Dashboard Store with Panel Instances

```typescript
// lib/stores/dashboardStore.ts

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { v4 as uuidv4 } from "uuid";
import { MosaicNode } from "react-mosaic-component";
import { panelRegistry } from "../panels/registry";

export interface PanelInstance {
  id: string;
  type: string;
  settings: Record<string, unknown>;
}

interface DashboardStore {
  // Dashboard configuration
  mode: "live" | "playback";
  connectionName: string;

  // Panel instances
  panels: Map<string, PanelInstance>;

  // Mosaic layout
  layout: MosaicNode<string> | null;

  // Actions
  setMode: (mode: "live" | "playback") => void;
  setConnectionName: (name: string) => void;

  // Panel management
  addPanel: (type: string) => string; // Returns panel ID
  removePanel: (id: string) => void;
  getPanelSettings: (id: string) => Record<string, unknown> | undefined;
  updatePanelSettings: (id: string, settings: Record<string, unknown>) => void;

  // Layout
  setLayout: (layout: MosaicNode<string> | null) => void;

  // Reset
  reset: () => void;
}

export const useDashboardStore = create<DashboardStore>()(
  persist(
    (set, get) => ({
      mode: "live",
      connectionName: "primary",
      panels: new Map(),
      layout: null,

      setMode: (mode) => set({ mode }),
      setConnectionName: (name) => set({ connectionName: name }),

      addPanel: (type) => {
        const definition = panelRegistry.get(type);
        if (!definition) throw new Error(`Unknown panel type: ${type}`);

        const id = uuidv4();
        const instance: PanelInstance = {
          id,
          type,
          settings: { ...definition.defaultSettings },
        };

        set((state) => {
          const panels = new Map(state.panels);
          panels.set(id, instance);
          return { panels };
        });

        return id;
      },

      removePanel: (id) => {
        set((state) => {
          const panels = new Map(state.panels);
          panels.delete(id);
          return { panels };
        });
      },

      getPanelSettings: (id) => {
        return get().panels.get(id)?.settings;
      },

      updatePanelSettings: (id, newSettings) => {
        set((state) => {
          const panels = new Map(state.panels);
          const existing = panels.get(id);
          if (existing) {
            panels.set(id, {
              ...existing,
              settings: { ...existing.settings, ...newSettings },
            });
          }
          return { panels };
        });
      },

      setLayout: (layout) => set({ layout }),

      reset: () =>
        set({
          panels: new Map(),
          layout: null,
        }),
    }),
    {
      name: "rosui-dashboard",
      partialize: (state) => ({
        mode: state.mode,
        connectionName: state.connectionName,
        panels: Array.from(state.panels.entries()),
        layout: state.layout,
      }),
    }
  )
);
```

---

## 7. Panel Selector Component

```typescript
// components/panels/PanelSelector.tsx

"use client";

import { panelRegistry } from "@/lib/panels/registry";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { useState } from "react";

interface PanelSelectorProps {
  onSelect: (panelId: string) => void;
}

export function PanelSelector({ onSelect }: PanelSelectorProps) {
  const [open, setOpen] = useState(false);
  const addPanel = useDashboardStore((s) => s.addPanel);
  const mode = useDashboardStore((s) => s.mode);

  const availablePanels = panelRegistry.getAll().filter((p) => {
    // Filter by supported sources
    if (!p.supportedSources) return true;
    return p.supportedSources.includes(mode);
  });

  const handleSelect = (type: string) => {
    const panelId = addPanel(type);
    onSelect(panelId);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="size-4 mr-2" />
          Add Panel
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder="Search panels..." />
          <CommandList>
            <CommandEmpty>No panels found</CommandEmpty>
            <CommandGroup>
              {availablePanels.map((panel) => {
                const Icon = panel.icon;
                return (
                  <CommandItem
                    key={panel.type}
                    value={panel.type}
                    onSelect={() => handleSelect(panel.type)}
                  >
                    <Icon className="size-4 mr-2" />
                    {panel.title}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
```

---

## 8. File Structure

```
lib/
├── panels/
│   ├── types.ts                   # Panel interfaces
│   ├── registry.ts                # Panel registry
│   ├── init.ts                    # Registry initialization
│   ├── PanelStoreContext.tsx      # Store context providers
│   └── definitions/               # Panel definitions
│       ├── scene3d.ts
│       ├── map.ts
│       ├── image.ts
│       ├── plot.ts
│       ├── tf-tree.ts
│       ├── diagnostics.ts
│       ├── logs.ts
│       ├── lifecycle.ts
│       └── rqt-graph.ts
└── stores/
    ├── dashboardStore.ts          # Dashboard state
    ├── createScene3DStore.ts      # Factory for 3D stores
    ├── createMapStore.ts          # Factory for Map stores
    └── ...                        # Other store factories

components/
└── panels/
    ├── PanelWrapper.tsx           # Panel container with toolbar
    ├── PanelSelector.tsx          # Panel type picker
    ├── Scene3DPanel.tsx           # 3D panel adapter
    ├── MapPanel.tsx               # Map panel adapter
    ├── ImagePanel.tsx             # Image panel adapter
    ├── PlotPanel.tsx              # Plot panel adapter
    ├── TFTreePanel.tsx            # TF Tree panel adapter
    ├── DiagnosticsPanel.tsx       # Diagnostics panel adapter
    ├── LogsPanel.tsx              # Logs panel adapter
    ├── LifecyclePanel.tsx         # Lifecycle panel adapter
    └── RqtGraphPanel.tsx          # RQT Graph panel adapter
```

---

## 9. Conversion Checklist

For each existing visualization, follow these steps:

| Step | Action                                                                |
| ---- | --------------------------------------------------------------------- |
| 1    | Create store factory (`createXxxStore.ts`) from existing global store |
| 2    | Create store context provider (`XxxStoreProvider`)                    |
| 3    | Create panel adapter component (`XxxPanel.tsx`)                       |
| 4    | Extract settings to panel settings component                          |
| 5    | Create panel definition with metadata                                 |
| 6    | Register in `init.ts`                                                 |
| 7    | Test in isolation and within mosaic                                   |

### Example conversion for each panel:

| Panel       | Existing Store        | Existing Component    |
| ----------- | --------------------- | --------------------- |
| 3D          | `scene3dStore.ts`     | `scene3d-canvas.tsx`  |
| Map         | `mapStore.ts`         | `map-view.tsx`        |
| Image       | `imageStore.ts`       | `ImageView` component |
| Plot        | (new)                 | (new)                 |
| TF Tree     | `tfStore.ts`          | `TFTreeGraph`         |
| Diagnostics | `diagnosticsStore.ts` | `DiagnosticsView`     |
| Logs        | `logsStore.ts`        | `LogsView`            |
| Lifecycle   | `lifecycleStore.ts`   | `LifecycleView`       |
| RQT Graph   | `rqtGraphStore.ts`    | `RqtGraphView`        |

---

## 10. Benefits of This Approach

| Benefit           | Description                           |
| ----------------- | ------------------------------------- |
| **No Rewrites**   | Existing components used as-is        |
| **Isolation**     | Each panel has own store instance     |
| **Persistence**   | Panel settings saved per-instance     |
| **Composability** | Mix any panels in same dashboard      |
| **Testability**   | Panels testable in isolation          |
| **Performance**   | Store updates don't cross-contaminate |
