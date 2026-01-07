// lib/panels/PanelStoreContext.tsx
// React context providers for panel-scoped Zustand stores

"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import {
  createScene3DStore,
  type Scene3DStore,
} from "../stores/createScene3DStore";
import {
  createMapStore,
  type MapStore,
  type MapStoreType,
} from "../stores/createMapStore";
import {
  createImageStore,
  type ImageStore,
  type ImageStoreType,
} from "../stores/createImageStore";
import {
  createTfStore,
  type TfStore,
  type TfStoreType,
} from "../stores/createTfStore";
import {
  createLogsStore,
  type LogsStore,
  type LogsStoreType,
} from "../stores/createLogsStore";
import {
  createDiagnosticsStore,
  type DiagnosticsStore,
  type DiagnosticsStoreType,
} from "../stores/createDiagnosticsStore";
import {
  createLifecycleStore,
  type LifecycleStore,
  type LifecycleStoreType,
} from "../stores/createLifecycleStore";
import {
  createRqtGraphStore,
  type RqtGraphStore,
  type RqtGraphStoreType,
} from "../stores/createRqtGraphStore";
import {
  createPlotStore,
  type PlotStore,
  type PlotStoreType,
} from "../stores/createPlotStore";
import {
  createGaugeStore,
  type GaugeStore,
  type GaugeStoreType,
} from "../stores/createGaugeStore";
import type { StoreApi, UseBoundStore } from "zustand";

// ==================== Scene3D Store Context ====================

type Scene3DStoreType = UseBoundStore<StoreApi<Scene3DStore>>;

const Scene3DStoreContext = createContext<Scene3DStoreType | null>(null);

interface Scene3DStoreProviderProps {
  children: ReactNode;
}

/**
 * Provides an isolated Scene3D store instance for a panel.
 * Each panel wrapped with this provider gets its own independent state.
 */
export function Scene3DStoreProvider({ children }: Scene3DStoreProviderProps) {
  // Create store once per provider instance
  const store = useMemo(() => createScene3DStore(), []);

  return (
    <Scene3DStoreContext.Provider value={store}>
      {children}
    </Scene3DStoreContext.Provider>
  );
}

/**
 * Hook to access the panel-scoped Scene3D store.
 * Must be used within a Scene3DStoreProvider.
 */
export function useScene3DPanelStore(): Scene3DStoreType {
  const store = useContext(Scene3DStoreContext);
  if (!store) {
    throw new Error(
      "useScene3DPanelStore must be used within a Scene3DStoreProvider"
    );
  }
  return store;
}

// Import global store for fallback
import { useScene3DStore as useGlobalScene3DStore } from "../stores/scene3dStore";

/**
 * Hook to access the Scene3D store.
 * Uses the panel store if within a Scene3DStoreProvider, otherwise uses the global store.
 * This allows renderers to work in both panel and standalone contexts.
 */
export function useScene3DStore(): Scene3DStoreType {
  const panelStore = useContext(Scene3DStoreContext);
  return panelStore || useGlobalScene3DStore;
}

// ==================== Map Store Context ====================

const MapStoreContext = createContext<MapStoreType | null>(null);

interface MapStoreProviderProps {
  children: ReactNode;
}

/**
 * Provides an isolated Map store instance for a panel.
 */
export function MapStoreProvider({ children }: MapStoreProviderProps) {
  const store = useMemo(() => createMapStore(), []);

  return (
    <MapStoreContext.Provider value={store}>
      {children}
    </MapStoreContext.Provider>
  );
}

/**
 * Hook to access the panel-scoped Map store.
 */
export function useMapPanelStore(): MapStoreType {
  const store = useContext(MapStoreContext);
  if (!store) {
    throw new Error("useMapPanelStore must be used within a MapStoreProvider");
  }
  return store;
}

// ==================== Image Store Context ====================

const ImageStoreContext = createContext<ImageStoreType | null>(null);

interface ImageStoreProviderProps {
  children: ReactNode;
}

/**
 * Provides an isolated Image store instance for a panel.
 */
export function ImageStoreProvider({ children }: ImageStoreProviderProps) {
  const store = useMemo(() => createImageStore(), []);

  return (
    <ImageStoreContext.Provider value={store}>
      {children}
    </ImageStoreContext.Provider>
  );
}

/**
 * Hook to access the panel-scoped Image store.
 */
export function useImagePanelStore(): ImageStoreType {
  const store = useContext(ImageStoreContext);
  if (!store) {
    throw new Error(
      "useImagePanelStore must be used within an ImageStoreProvider"
    );
  }
  return store;
}

// ==================== TF Store Context ====================

const TfStoreContext = createContext<TfStoreType | null>(null);

interface TfStoreProviderProps {
  children: ReactNode;
}

/**
 * Provides an isolated TF store instance for a panel.
 */
export function TfStoreProvider({ children }: TfStoreProviderProps) {
  const store = useMemo(() => createTfStore(), []);

  return (
    <TfStoreContext.Provider value={store}>{children}</TfStoreContext.Provider>
  );
}

/**
 * Hook to access the panel-scoped TF store.
 */
export function useTfPanelStore(): TfStoreType {
  const store = useContext(TfStoreContext);
  if (!store) {
    throw new Error("useTfPanelStore must be used within a TfStoreProvider");
  }
  return store;
}

// ==================== Logs Store Context ====================

const LogsStoreContext = createContext<LogsStoreType | null>(null);

interface LogsStoreProviderProps {
  children: ReactNode;
}

/**
 * Provides an isolated Logs store instance for a panel.
 */
export function LogsStoreProvider({ children }: LogsStoreProviderProps) {
  const store = useMemo(() => createLogsStore(), []);

  return (
    <LogsStoreContext.Provider value={store}>
      {children}
    </LogsStoreContext.Provider>
  );
}

/**
 * Hook to access the panel-scoped Logs store.
 */
export function useLogsPanelStore(): LogsStoreType {
  const store = useContext(LogsStoreContext);
  if (!store) {
    throw new Error(
      "useLogsPanelStore must be used within a LogsStoreProvider"
    );
  }
  return store;
}

// ==================== Diagnostics Store Context ====================

const DiagnosticsStoreContext = createContext<DiagnosticsStoreType | null>(
  null
);

interface DiagnosticsStoreProviderProps {
  children: ReactNode;
}

/**
 * Provides an isolated Diagnostics store instance for a panel.
 */
export function DiagnosticsStoreProvider({
  children,
}: DiagnosticsStoreProviderProps) {
  const store = useMemo(() => createDiagnosticsStore(), []);

  return (
    <DiagnosticsStoreContext.Provider value={store}>
      {children}
    </DiagnosticsStoreContext.Provider>
  );
}

/**
 * Hook to access the panel-scoped Diagnostics store.
 */
export function useDiagnosticsPanelStore(): DiagnosticsStoreType {
  const store = useContext(DiagnosticsStoreContext);
  if (!store) {
    throw new Error(
      "useDiagnosticsPanelStore must be used within a DiagnosticsStoreProvider"
    );
  }
  return store;
}

// ==================== Lifecycle Store Context ====================

const LifecycleStoreContext = createContext<LifecycleStoreType | null>(null);

interface LifecycleStoreProviderProps {
  children: ReactNode;
}

/**
 * Provides an isolated Lifecycle store instance for a panel.
 */
export function LifecycleStoreProvider({
  children,
}: LifecycleStoreProviderProps) {
  const store = useMemo(() => createLifecycleStore(), []);

  return (
    <LifecycleStoreContext.Provider value={store}>
      {children}
    </LifecycleStoreContext.Provider>
  );
}

/**
 * Hook to access the panel-scoped Lifecycle store.
 */
export function useLifecyclePanelStore(): LifecycleStoreType {
  const store = useContext(LifecycleStoreContext);
  if (!store) {
    throw new Error(
      "useLifecyclePanelStore must be used within a LifecycleStoreProvider"
    );
  }
  return store;
}

// ==================== RQT Graph Store Context ====================

const RqtGraphStoreContext = createContext<RqtGraphStoreType | null>(null);

interface RqtGraphStoreProviderProps {
  children: ReactNode;
}

/**
 * Provides an isolated RQT Graph store instance for a panel.
 */
export function RqtGraphStoreProvider({
  children,
}: RqtGraphStoreProviderProps) {
  const store = useMemo(() => createRqtGraphStore(), []);

  return (
    <RqtGraphStoreContext.Provider value={store}>
      {children}
    </RqtGraphStoreContext.Provider>
  );
}

/**
 * Hook to access the panel-scoped RQT Graph store.
 */
export function useRqtGraphPanelStore(): RqtGraphStoreType {
  const store = useContext(RqtGraphStoreContext);
  if (!store) {
    throw new Error(
      "useRqtGraphPanelStore must be used within a RqtGraphStoreProvider"
    );
  }
  return store;
}

// ==================== Plot Store Context ====================

const PlotStoreContext = createContext<PlotStoreType | null>(null);

interface PlotStoreProviderProps {
  children: ReactNode;
}

/**
 * Provides an isolated Plot store instance for a panel.
 */
export function PlotStoreProvider({ children }: PlotStoreProviderProps) {
  const store = useMemo(() => createPlotStore(), []);

  return (
    <PlotStoreContext.Provider value={store}>
      {children}
    </PlotStoreContext.Provider>
  );
}

/**
 * Hook to access the panel-scoped Plot store.
 */
export function usePlotPanelStore(): PlotStoreType {
  const store = useContext(PlotStoreContext);
  if (!store) {
    throw new Error(
      "usePlotPanelStore must be used within a PlotStoreProvider"
    );
  }
  return store;
}

// ==================== Gauge Store Context ====================

const GaugeStoreContext = createContext<GaugeStoreType | null>(null);

interface GaugeStoreProviderProps {
  children: ReactNode;
}

/**
 * Provides an isolated Gauge store instance for a panel.
 */
export function GaugeStoreProvider({ children }: GaugeStoreProviderProps) {
  const store = useMemo(() => createGaugeStore(), []);

  return (
    <GaugeStoreContext.Provider value={store}>
      {children}
    </GaugeStoreContext.Provider>
  );
}

/**
 * Hook to access the panel-scoped Gauge store.
 */
export function useGaugePanelStore(): GaugeStoreType {
  const store = useContext(GaugeStoreContext);
  if (!store) {
    throw new Error(
      "useGaugePanelStore must be used within a GaugeStoreProvider"
    );
  }
  return store;
}
