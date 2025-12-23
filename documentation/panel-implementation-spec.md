# Panel Implementation Technical Specification

> **Version**: 1.0  
> **Last Updated**: 2025-12-23  
> **Scope**: Complete specification for implementing new panels in the mosaic dashboard system.

---

## 1. Architecture Overview

```mermaid
graph TB
    subgraph "Panel Creation Pipeline"
        A["1. Store Factory<br/>createXxxStore.ts"] --> B["2. Context Provider<br/>PanelStoreContext.tsx"]
        B --> C["3. Panel Component<br/>XxxPanel.tsx"]
        C --> D["4. Settings Component<br/>XxxPanelSettings.tsx"]
        D --> E["5. Panel Definition<br/>definitions/xxx.ts"]
        E --> F["6. Registry Init<br/>init.ts"]
    end

    subgraph "Runtime Structure"
        G["PanelWrapper"] --> H["StoreProvider"]
        H --> I["PanelContent"]
        I --> J["Live Subscription"]
        I --> K["Playback Subscription"]
    end
```

---

## 2. Required Files

For a new panel named `Example`, you must create/modify the following files:

| #   | File                                         | Purpose                        |
| --- | -------------------------------------------- | ------------------------------ |
| 1   | `lib/stores/createExampleStore.ts`           | Zustand store factory function |
| 2   | `lib/panels/PanelStoreContext.tsx`           | Add context provider + hook    |
| 3   | `components/panels/ExamplePanel.tsx`         | Main panel component           |
| 4   | `components/panels/ExamplePanelSettings.tsx` | Settings editor component      |
| 5   | `lib/panels/definitions/example.ts`          | Panel definition + metadata    |
| 6   | `lib/panels/init.ts`                         | Register panel in registry     |

---

## 3. Store Factory Specification

### 3.1 File Location

```
lib/stores/createExampleStore.ts
```

### 3.2 Required Exports

```typescript
// Required type exports
export interface ExampleState { ... }
export interface ExampleActions { ... }
export type ExampleStore = ExampleState & ExampleActions;
export type ExampleStoreType = UseBoundStore<StoreApi<ExampleStore>>;

// Required function export
export function createExampleStore(): ExampleStoreType;

// Required default settings constant
export const DEFAULT_EXAMPLE_SETTINGS: ExampleSettings;
```

### 3.3 State Interface Requirements

```typescript
export interface ExampleState {
  // Settings (synced from PanelSettings)
  settings: ExampleSettings;

  // Subscription state
  isSubscribed: boolean;

  // Domain-specific state
  data: YourDataType;

  // Optional: pause/buffer controls
  isPaused?: boolean;
}
```

### 3.4 Actions Interface Requirements

```typescript
export interface ExampleActions {
  // Required: Settings mutation
  setSettings: (settings: Partial<ExampleSettings>) => void;

  // Required: Subscription state
  setSubscribed: (subscribed: boolean) => void;

  // Domain-specific actions
  processMessage: (msg: unknown) => void;

  // Required: Cleanup
  reset: () => void;
}
```

### 3.5 Template Implementation

```typescript
// lib/stores/createExampleStore.ts

import { create, StoreApi, UseBoundStore } from "zustand";

export interface ExampleSettings {
  topic: string;
  throttleRate: number;
  priority: "high" | "medium" | "low";
  // Panel-specific settings...
}

export interface ExampleState {
  settings: ExampleSettings;
  isSubscribed: boolean;
  data: YourDataType | null;
}

export interface ExampleActions {
  setSettings: (settings: Partial<ExampleSettings>) => void;
  setSubscribed: (subscribed: boolean) => void;
  processData: (data: YourDataType) => void;
  reset: () => void;
}

export type ExampleStore = ExampleState & ExampleActions;
export type ExampleStoreType = UseBoundStore<StoreApi<ExampleStore>>;

export const DEFAULT_EXAMPLE_SETTINGS: ExampleSettings = {
  topic: "",
  throttleRate: 10,
  priority: "medium",
};

export function createExampleStore(): ExampleStoreType {
  return create<ExampleStore>((set, get) => ({
    // Initial state
    settings: DEFAULT_EXAMPLE_SETTINGS,
    isSubscribed: false,
    data: null,

    // Actions
    setSettings: (newSettings) =>
      set((state) => ({
        settings: { ...state.settings, ...newSettings },
      })),

    setSubscribed: (subscribed) => set({ isSubscribed: subscribed }),

    processData: (data) => set({ data }),

    reset: () =>
      set({
        settings: DEFAULT_EXAMPLE_SETTINGS,
        isSubscribed: false,
        data: null,
      }),
  }));
}
```

---

## 4. Context Provider Specification

### 4.1 File Location

```
lib/panels/PanelStoreContext.tsx
```

### 4.2 Required Additions

Add the following pattern for each new panel:

```typescript
// ==================== Example Store Context ====================

import {
  createExampleStore,
  type ExampleStore,
  type ExampleStoreType,
} from "../stores/createExampleStore";

const ExampleStoreContext = createContext<ExampleStoreType | null>(null);

interface ExampleStoreProviderProps {
  children: ReactNode;
}

/**
 * Provides an isolated Example store instance for a panel.
 * Each panel wrapped with this provider gets independent state.
 */
export function ExampleStoreProvider({ children }: ExampleStoreProviderProps) {
  const store = useMemo(() => createExampleStore(), []);

  return (
    <ExampleStoreContext.Provider value={store}>
      {children}
    </ExampleStoreContext.Provider>
  );
}

/**
 * Hook to access the panel-scoped Example store.
 * Must be used within an ExampleStoreProvider.
 */
export function useExamplePanelStore(): ExampleStoreType {
  const store = useContext(ExampleStoreContext);
  if (!store) {
    throw new Error(
      "useExamplePanelStore must be used within an ExampleStoreProvider"
    );
  }
  return store;
}
```

---

## 5. Panel Component Specification

### 5.1 File Location

```
components/panels/ExamplePanel.tsx
```

### 5.2 Structure

```typescript
// components/panels/ExamplePanel.tsx

"use client";

import { useEffect, useCallback, useRef } from "react";
import { ExampleStoreProvider, useExamplePanelStore } from "@/lib/panels/PanelStoreContext";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import type { PanelProps } from "@/lib/panels/types";
import type { ExamplePanelSettings } from "./ExamplePanelSettings";

// ==================== Inner Content Component ====================

interface ExamplePanelContentProps {
  settings: ExamplePanelSettings;
  source: "live" | "playback";
  connectionName?: string;
}

function ExamplePanelContent({
  settings,
  source,
  connectionName,
}: ExamplePanelContentProps) {
  const subscriptionRef = useRef<(() => void) | null>(null);

  // Get panel store (isolated instance)
  const store = useExamplePanelStore();
  const storeSettings = store((s) => s.settings);
  const data = store((s) => s.data);
  const isSubscribed = store((s) => s.isSubscribed);
  const setSettings = store((s) => s.setSettings);
  const processData = store((s) => s.processData);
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
      // ... map all relevant settings
    });
  }, [settings, setSettings]);

  // Message handler
  const handleMessage = useCallback(
    (message: unknown) => {
      // Parse and process message
      processData(message as YourDataType);
    },
    [processData]
  );

  // Subscribe to topic (LIVE MODE)
  useEffect(() => {
    if (source !== "live") return;

    if (!isConnected || !storeSettings.topic) {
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
      "your_ros_msgs/YourMessageType",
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
    storeSettings.throttleRate,
    storeSettings.priority,
    handleMessage,
    setSubscribed,
  ]);

  // Subscribe to topic (PLAYBACK MODE)
  useEffect(() => {
    if (source !== "playback" || !playbackEngine) return;

    if (!storeSettings.topic) {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
      return;
    }

    const unsub = playbackEngine.subscribe(
      storeSettings.topic,
      "your_ros_msgs/YourMessageType",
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
  }, [source, playbackEngine, storeSettings.topic, handleMessage, setSubscribed]);

  // Render panel UI
  return (
    <div className="relative w-full h-full min-h-[200px]">
      {data ? (
        <YourVisualization data={data} />
      ) : (
        <EmptyState topic={storeSettings.topic} />
      )}

      {/* Status overlay for live mode */}
      {source === "live" && !isConnected && (
        <div className="absolute top-2 right-2 bg-amber-500/90 text-white px-2 py-1 rounded text-xs font-medium">
          Disconnected
        </div>
      )}
    </div>
  );
}

// ==================== Main Panel Component ====================

export function ExamplePanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<ExamplePanelSettings>) {
  return (
    <ExampleStoreProvider key={panelId}>
      <ExamplePanelContent
        settings={settings}
        source={source}
        connectionName={connectionName}
      />
    </ExampleStoreProvider>
  );
}
```

### 5.3 Critical Requirements

| Requirement                 | Description                                              |
| --------------------------- | -------------------------------------------------------- |
| **Store Provider wrapping** | Main component MUST wrap content with `XxxStoreProvider` |
| **`key={panelId}`**         | Provider MUST have key prop for proper isolation         |
| **Dual subscriptions**      | MUST have BOTH live AND playback `useEffect` blocks      |
| **Cleanup functions**       | MUST unsubscribe in cleanup to prevent memory leaks      |
| **Settings sync**           | MUST sync `PanelSettings` → store `settings` on change   |

---

## 6. Settings Component Specification

### 6.1 File Location

```
components/panels/ExamplePanelSettings.tsx
```

### 6.2 Required Interface

```typescript
export interface ExamplePanelSettings {
  // Topic configuration
  topic: string;

  // Display options
  showLabels: boolean;
  colorScheme: string;

  // Performance
  throttleRate: number;

  // ... additional settings
}

export const DEFAULT_EXAMPLE_PANEL_SETTINGS: ExamplePanelSettings = {
  topic: "",
  showLabels: true,
  colorScheme: "default",
  throttleRate: 10,
};
```

### 6.3 Component Implementation

```typescript
"use client";

import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { TopicSelector } from "@/components/panels/shared/TopicSelector";
import type { PanelSettingsProps } from "@/lib/panels/types";

export interface ExamplePanelSettings {
  topic: string;
  showLabels: boolean;
  // ...
}

export const DEFAULT_EXAMPLE_PANEL_SETTINGS: ExamplePanelSettings = {
  topic: "",
  showLabels: true,
};

export function ExamplePanelSettings({
  panelId,
  settings,
  onSettingsChange,
  source,
}: PanelSettingsProps<ExamplePanelSettings>) {
  return (
    <div className="space-y-4">
      {/* Topic Selector */}
      <div className="space-y-2">
        <Label>Topic</Label>
        <TopicSelector
          value={settings.topic}
          onChange={(topic) => onSettingsChange({ topic })}
          source={source}
          filter={(t) => t.messageType.includes("YourMessageType")}
        />
      </div>

      {/* Toggle Setting */}
      <div className="flex items-center justify-between">
        <Label>Show Labels</Label>
        <Switch
          checked={settings.showLabels}
          onCheckedChange={(showLabels) => onSettingsChange({ showLabels })}
        />
      </div>
    </div>
  );
}
```

---

## 7. Panel Definition Specification

### 7.1 File Location

```
lib/panels/definitions/example.ts
```

### 7.2 Implementation

```typescript
import { TrendingUp } from "lucide-react"; // Choose appropriate icon
import { ExamplePanel } from "@/components/panels/ExamplePanel";
import {
  ExamplePanelSettings,
  DEFAULT_EXAMPLE_PANEL_SETTINGS,
} from "@/components/panels/ExamplePanelSettings";
import type { PanelDefinition } from "../types";

export const examplePanelDefinition: PanelDefinition<ExamplePanelSettings> = {
  // Unique identifier (lowercase, used in URLs/storage)
  type: "example",

  // Display name (shown in UI)
  title: "Example Panel",

  // Icon from lucide-react
  icon: TrendingUp,

  // Main panel component
  component: ExamplePanel,

  // Settings component
  settingsComponent: ExamplePanelSettings,

  // Default settings for new instances
  defaultSettings: DEFAULT_EXAMPLE_PANEL_SETTINGS,

  // Optional: minimum dimensions
  minWidth: 200,
  minHeight: 150,

  // Optional: source restrictions
  // supportedSources: ["live"], // Omit for both live + playback
};
```

---

## 8. Registry Registration

### 8.1 File Location

```
lib/panels/init.ts
```

### 8.2 Add Import and Registration

```typescript
import { examplePanelDefinition } from "./definitions/example";

export function initializePanelRegistry(): void {
  // ... existing registrations
  panelRegistry.register(examplePanelDefinition);
}
```

---

## 9. Type Contracts

### 9.1 PanelProps<TSettings>

```typescript
interface PanelProps<TSettings> {
  panelId: string; // UUID, unique per instance
  settings: TSettings; // Current panel settings
  source: "live" | "playback";
  connectionName?: string; // ROS connection name (live mode)
}
```

### 9.2 PanelSettingsProps<TSettings>

```typescript
interface PanelSettingsProps<TSettings> {
  panelId: string;
  settings: TSettings;
  onSettingsChange: (partial: Partial<TSettings>) => void;
  source: "live" | "playback";
}
```

### 9.3 PanelDefinition<TSettings>

```typescript
interface PanelDefinition<TSettings> {
  type: string; // Unique key
  title: string; // Display name
  icon: ComponentType<{ className?: string }>;
  component: ComponentType<PanelProps<TSettings>>;
  settingsComponent: ComponentType<PanelSettingsProps<TSettings>>;
  defaultSettings: TSettings;
  minWidth?: number;
  minHeight?: number;
  supportedSources?: ("live" | "playback")[];
}
```

---

## 10. Subscription API Reference

### 10.1 Live Mode: ConnectionManager

```typescript
// Subscribe to ROS topic via rosbridge
const unsubscribe = connectionManager.subscribeToTopic(
  connectionName: string,      // "primary" or custom name
  topic: string,               // "/my/topic"
  messageType: string,         // "std_msgs/String"
  callback: (msg: unknown) => void,
  options?: {
    throttleRate?: number;     // Hz limit
    priority?: "high" | "medium" | "low";
  }
): () => void;                 // Returns unsubscribe function
```

### 10.2 Playback Mode: PlaybackEngine

```typescript
// Subscribe to MCAP topic during playback
const unsubscribe = playbackEngine.subscribe(
  topic: string,               // "/my/topic"
  messageType: string,         // "std_msgs/String"
  callback: (msg: unknown) => void
): () => void;                 // Returns unsubscribe function
```

---

## 11. Shared Components

### 11.1 TopicSelector

```typescript
import { TopicSelector } from "@/components/panels/shared/TopicSelector";

<TopicSelector
  value={settings.topic}
  onChange={(topic) => onSettingsChange({ topic })}
  source={source}
  filter={(t) => t.messageType.includes("sensor_msgs")}
  placeholder="Select topic..."
/>
```

### 11.2 FieldPathSelector

```typescript
import { FieldPathSelector } from "@/components/panels/shared/FieldPathSelector";

<FieldPathSelector
  topic={settings.topic}
  messageType="geometry_msgs/Twist"
  value={settings.fieldPath}
  onChange={(fieldPath) => onSettingsChange({ fieldPath })}
  source={source}
/>
```

---

## 12. Checklist for New Panel Implementation

```markdown
## Pre-Implementation

- [ ] Identify ROS message type(s) to consume
- [ ] Define panel settings interface
- [ ] Design store state structure
- [ ] Choose lucide-react icon

## Implementation

- [ ] Create `lib/stores/createXxxStore.ts`
  - [ ] Export state interface
  - [ ] Export actions interface
  - [ ] Export combined store type
  - [ ] Export store type for context
  - [ ] Export default settings constant
  - [ ] Implement `createXxxStore()` factory

- [ ] Update `lib/panels/PanelStoreContext.tsx`
  - [ ] Import store types and factory
  - [ ] Create React context
  - [ ] Create provider component
  - [ ] Create consumer hook
  - [ ] Export provider and hook

- [ ] Create `components/panels/XxxPanelSettings.tsx`
  - [ ] Define settings interface
  - [ ] Export default settings
  - [ ] Implement settings component
  - [ ] Use TopicSelector where needed

- [ ] Create `components/panels/XxxPanel.tsx`
  - [ ] Import store provider and hook
  - [ ] Import connection + playback stores
  - [ ] Create inner content component
  - [ ] Sync panel settings → store
  - [ ] Implement live mode subscription
  - [ ] Implement playback mode subscription
  - [ ] Implement visualization/UI
  - [ ] Add status overlays
  - [ ] Wrap with store provider

- [ ] Create `lib/panels/definitions/xxx.ts`
  - [ ] Import panel and settings components
  - [ ] Define panel definition object
  - [ ] Export definition

- [ ] Update `lib/panels/init.ts`
  - [ ] Import panel definition
  - [ ] Register in `initializePanelRegistry()`

## Verification

- [ ] Panel appears in Add Panel menu
- [ ] Panel renders in Live Dashboard
- [ ] Panel renders in Playback Dashboard
- [ ] Settings dialog opens and saves
- [ ] Multiple instances have isolated state
- [ ] Subscription cleanup works (no memory leaks)
- [ ] TypeScript compiles without errors
```

---

## 13. Common Patterns

### 13.1 Topic-Based Panel with Single Subscription

```
PlotPanel, MapPanel, ImagePanel, LogsPanel, DiagnosticsPanel
```

Pattern: Single topic → Single subscription → Process messages → Update store

### 13.2 Multi-Topic Panel

```
TfTreePanel, Scene3DPanel
```

Pattern: Multiple topics → Multiple subscriptions → Aggregate data → Update store

### 13.3 Request-Response Panel (No Subscription)

```
RqtGraphPanel
```

Pattern: Fetch on demand → No continuous subscription → Display snapshot

---

## 14. Performance Considerations

| Concern                   | Mitigation                                       |
| ------------------------- | ------------------------------------------------ |
| **High-frequency topics** | Use `throttleRate` in subscription options       |
| **Large messages**        | Process in chunks or use web workers             |
| **Re-renders**            | Use Zustand selectors to minimize re-renders     |
| **Memory**                | Implement data windowing (e.g., `maxDataPoints`) |
| **Cleanup**               | Always unsubscribe in useEffect cleanup          |

---

## 15. File Structure Summary

```
lib/
├── panels/
│   ├── types.ts                      # Core interfaces
│   ├── registry.ts                   # Panel registry class
│   ├── init.ts                       # Registry initialization
│   ├── PanelStoreContext.tsx         # All store providers/hooks
│   └── definitions/
│       ├── scene3d.ts
│       ├── map.ts
│       ├── image.ts
│       ├── plot.ts
│       ├── tf-tree.ts
│       ├── diagnostics.ts
│       ├── logs.ts
│       ├── lifecycle.ts
│       ├── rqt-graph.ts
│       └── example.ts                # Your new panel
└── stores/
    ├── createScene3DStore.ts
    ├── createMapStore.ts
    ├── createImageStore.ts
    ├── createPlotStore.ts
    ├── createTfStore.ts
    ├── createDiagnosticsStore.ts
    ├── createLogsStore.ts
    ├── createLifecycleStore.ts
    ├── createRqtGraphStore.ts
    └── createExampleStore.ts         # Your new store

components/
└── panels/
    ├── PanelWrapper.tsx
    ├── PanelSelector.tsx
    ├── Scene3DPanel.tsx
    ├── MapPanel.tsx
    ├── ImagePanel.tsx
    ├── PlotPanel.tsx
    ├── TfTreePanel.tsx
    ├── DiagnosticsPanel.tsx
    ├── LogsPanel.tsx
    ├── LifecyclePanel.tsx
    ├── RqtGraphPanel.tsx
    ├── ExamplePanel.tsx              # Your new panel
    ├── Scene3DPanelSettings.tsx
    ├── MapPanelSettings.tsx
    ├── ImagePanelSettings.tsx
    ├── PlotPanelSettings.tsx
    ├── TfTreePanelSettings.tsx
    ├── DiagnosticsPanelSettings.tsx
    ├── LogsPanelSettings.tsx
    ├── LifecyclePanelSettings.tsx
    ├── RqtGraphPanelSettings.tsx
    ├── ExamplePanelSettings.tsx      # Your new settings
    └── shared/
        ├── TopicSelector.tsx
        └── FieldPathSelector.tsx
```
