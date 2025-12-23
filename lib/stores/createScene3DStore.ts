// lib/stores/createScene3DStore.ts
// Factory function for creating isolated Scene3D store instances

import { create, StoreApi, UseBoundStore } from "zustand";
import type {
  Scene3DSettings,
  TopicConfig,
  FrameTransform,
  ParsedLaserScan,
  ParsedPointCloud,
  ParsedVelodyneScan,
  URDFLayerConfig,
} from "../3d/types";
import {
  DEFAULT_SCENE3D_SETTINGS,
  getDefaultTopicConfig,
  DEFAULT_URDF_LAYER,
} from "../3d/types";

// ==================== Store Interface ====================

export interface Scene3DState {
  // Data source mode
  source: "live" | "playback";
  connectionName: string;

  // Settings
  settings: Scene3DSettings;

  // Topic configurations
  topicConfigs: Map<string, TopicConfig>;

  // Available topics (from ROS)
  availableTopics: Array<{ topic: string; type: string }>;

  // Transform tree (cached from TF processor)
  transforms: Map<string, FrameTransform>;
  availableFrames: string[];

  // Cached render data
  laserScans: Map<string, ParsedLaserScan>;
  pointClouds: Map<string, ParsedPointCloud>;
  velodyneScans: Map<string, ParsedVelodyneScan>;

  // URDF Layers
  urdfLayers: URDFLayerConfig[];

  // UI State
  isSubscribed: boolean;
  selectedTopic: string | null;

  // Performance metrics
  fps: number;
  messageRate: number;
}

export interface Scene3DActions {
  // Source
  setSource: (source: "live" | "playback", connectionName?: string) => void;

  // Settings
  setSettings: (settings: Partial<Scene3DSettings>) => void;
  setFrameSettings: (settings: Partial<Scene3DSettings["frame"]>) => void;
  setSceneSettings: (settings: Partial<Scene3DSettings["scene"]>) => void;
  setViewSettings: (settings: Partial<Scene3DSettings["view"]>) => void;

  // Topic management
  setAvailableTopics: (topics: Array<{ topic: string; type: string }>) => void;
  addTopicConfig: (config: TopicConfig) => void;
  updateTopicConfig: (topic: string, config: Partial<TopicConfig>) => void;
  removeTopicConfig: (topic: string) => void;
  toggleTopicEnabled: (topic: string) => void;
  toggleTopicVisible: (topic: string) => void;

  // Transform management
  setTransform: (transform: FrameTransform) => void;
  setTransforms: (transforms: FrameTransform[]) => void;
  clearTransforms: () => void;

  // Render data
  setLaserScan: (topic: string, data: ParsedLaserScan) => void;
  setPointCloud: (topic: string, data: ParsedPointCloud) => void;
  setVelodyneScan: (topic: string, data: ParsedVelodyneScan) => void;
  clearRenderData: () => void;

  // URDF Layer management
  setUrdfLayers: (layers: URDFLayerConfig[]) => void;
  addUrdfLayer: () => void;
  updateUrdfLayer: (id: string, updates: Partial<URDFLayerConfig>) => void;
  removeUrdfLayer: (id: string) => void;
  toggleUrdfLayerEnabled: (id: string) => void;

  // UI State
  setSubscribed: (subscribed: boolean) => void;
  setSelectedTopic: (topic: string | null) => void;

  // Performance
  setFps: (fps: number) => void;
  setMessageRate: (rate: number) => void;

  // Reset
  reset: () => void;
}

export type Scene3DStore = Scene3DState & Scene3DActions;

// ==================== Initial State ====================

const getInitialState = (): Scene3DState => ({
  source: "live",
  connectionName: "primary",
  settings: DEFAULT_SCENE3D_SETTINGS,
  topicConfigs: new Map(),
  availableTopics: [],
  transforms: new Map(),
  availableFrames: [],
  laserScans: new Map(),
  pointClouds: new Map(),
  velodyneScans: new Map(),
  urdfLayers: [],
  isSubscribed: false,
  selectedTopic: null,
  fps: 0,
  messageRate: 0,
});

// ==================== Factory Function ====================

/**
 * Creates a new Scene3D store instance.
 * Use this for panel-based usage where each panel needs isolated state.
 */
export function createScene3DStore(): UseBoundStore<StoreApi<Scene3DStore>> {
  return create<Scene3DStore>((set, get) => ({
    ...getInitialState(),

    // ==================== Source Action ====================

    setSource: (source, connectionName = "primary") =>
      set({ source, connectionName }),

    // ==================== Settings Actions ====================

    setSettings: (newSettings) =>
      set((state) => ({
        settings: {
          ...state.settings,
          ...newSettings,
          frame: { ...state.settings.frame, ...newSettings.frame },
          scene: { ...state.settings.scene, ...newSettings.scene },
          view: { ...state.settings.view, ...newSettings.view },
        },
      })),

    setFrameSettings: (frameSettings) =>
      set((state) => ({
        settings: {
          ...state.settings,
          frame: { ...state.settings.frame, ...frameSettings },
        },
      })),

    setSceneSettings: (sceneSettings) =>
      set((state) => ({
        settings: {
          ...state.settings,
          scene: { ...state.settings.scene, ...sceneSettings },
        },
      })),

    setViewSettings: (viewSettings) =>
      set((state) => ({
        settings: {
          ...state.settings,
          view: { ...state.settings.view, ...viewSettings },
        },
      })),

    // ==================== Topic Actions ====================

    setAvailableTopics: (topics) => {
      const state = get();
      const newConfigs = new Map(state.topicConfigs);

      // Auto-create configs for new supported topics
      topics.forEach(({ topic, type }) => {
        if (!newConfigs.has(topic)) {
          const config = getDefaultTopicConfig(topic, type);
          if (config) {
            newConfigs.set(topic, config);
          }
        }
      });

      set({ availableTopics: topics, topicConfigs: newConfigs });
    },

    addTopicConfig: (config) =>
      set((state) => {
        const newConfigs = new Map(state.topicConfigs);
        newConfigs.set(config.topic, config);
        return { topicConfigs: newConfigs };
      }),

    updateTopicConfig: (topic, updates) =>
      set((state) => {
        const config = state.topicConfigs.get(topic);
        if (!config) return state;

        const newConfigs = new Map(state.topicConfigs);
        newConfigs.set(topic, { ...config, ...updates } as TopicConfig);
        return { topicConfigs: newConfigs };
      }),

    removeTopicConfig: (topic) =>
      set((state) => {
        const newConfigs = new Map(state.topicConfigs);
        newConfigs.delete(topic);
        return { topicConfigs: newConfigs };
      }),

    toggleTopicEnabled: (topic) =>
      set((state) => {
        const config = state.topicConfigs.get(topic);
        if (!config) return state;

        const newConfigs = new Map(state.topicConfigs);
        newConfigs.set(topic, {
          ...config,
          enabled: !config.enabled,
        } as TopicConfig);
        return { topicConfigs: newConfigs };
      }),

    toggleTopicVisible: (topic) =>
      set((state) => {
        const config = state.topicConfigs.get(topic);
        if (!config) return state;

        const newConfigs = new Map(state.topicConfigs);
        newConfigs.set(topic, {
          ...config,
          visible: !config.visible,
        } as TopicConfig);
        return { topicConfigs: newConfigs };
      }),

    // ==================== Transform Actions ====================

    setTransform: (transform) =>
      set((state) => {
        const newTransforms = new Map(state.transforms);
        newTransforms.set(transform.frameId, transform);

        const frames = Array.from(newTransforms.keys());

        return { transforms: newTransforms, availableFrames: frames };
      }),

    setTransforms: (transforms) =>
      set((state) => {
        const newTransforms = new Map(state.transforms);
        transforms.forEach((t) => newTransforms.set(t.frameId, t));

        const frames = Array.from(newTransforms.keys());

        return { transforms: newTransforms, availableFrames: frames };
      }),

    clearTransforms: () => set({ transforms: new Map(), availableFrames: [] }),

    // ==================== Render Data Actions ====================

    setLaserScan: (topic, data) =>
      set((state) => {
        const newScans = new Map(state.laserScans);
        newScans.set(topic, data);
        return { laserScans: newScans };
      }),

    setPointCloud: (topic, data) =>
      set((state) => {
        const newClouds = new Map(state.pointClouds);
        newClouds.set(topic, data);
        return { pointClouds: newClouds };
      }),

    setVelodyneScan: (topic, data) =>
      set((state) => {
        const newScans = new Map(state.velodyneScans);
        newScans.set(topic, data);
        return { velodyneScans: newScans };
      }),

    clearRenderData: () =>
      set({
        laserScans: new Map(),
        pointClouds: new Map(),
        velodyneScans: new Map(),
      }),

    // ==================== URDF Layer Actions ====================

    setUrdfLayers: (layers) => set({ urdfLayers: layers }),

    addUrdfLayer: () =>
      set((state) => ({
        urdfLayers: [
          ...state.urdfLayers,
          { ...DEFAULT_URDF_LAYER, id: `urdf-${Date.now()}` },
        ],
      })),

    updateUrdfLayer: (id, updates) =>
      set((state) => ({
        urdfLayers: state.urdfLayers.map((layer) =>
          layer.id === id ? { ...layer, ...updates } : layer
        ),
      })),

    removeUrdfLayer: (id) =>
      set((state) => ({
        urdfLayers: state.urdfLayers.filter((layer) => layer.id !== id),
      })),

    toggleUrdfLayerEnabled: (id) =>
      set((state) => ({
        urdfLayers: state.urdfLayers.map((layer) =>
          layer.id === id ? { ...layer, enabled: !layer.enabled } : layer
        ),
      })),

    // ==================== UI State Actions ====================

    setSubscribed: (subscribed) => set({ isSubscribed: subscribed }),

    setSelectedTopic: (topic) => set({ selectedTopic: topic }),

    // ==================== Performance Actions ====================

    setFps: (fps) => set({ fps }),

    setMessageRate: (rate) => set({ messageRate: rate }),

    // ==================== Reset ====================

    reset: () => set(getInitialState()),
  }));
}

// ==================== Selectors ====================

export const selectEnabledTopics = (state: Scene3DStore) =>
  Array.from(state.topicConfigs.values()).filter((config) => config.enabled);

export const selectVisibleTopics = (state: Scene3DStore) =>
  Array.from(state.topicConfigs.values()).filter(
    (config) => config.enabled && config.visible
  );

export const selectTopicsByRenderer = (
  state: Scene3DStore,
  rendererType: string
) =>
  Array.from(state.topicConfigs.values()).filter(
    (config) => config.rendererType === rendererType && config.enabled
  );
