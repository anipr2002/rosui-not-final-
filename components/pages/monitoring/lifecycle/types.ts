"use client";

// ROS2 lifecycle states (matching lifecycle_msgs/msg/State)
export enum LifecycleState {
  PRIMARY_STATE_UNKNOWN = 0,
  PRIMARY_STATE_UNCONFIGURED = 1,
  PRIMARY_STATE_INACTIVE = 2,
  PRIMARY_STATE_ACTIVE = 3,
  PRIMARY_STATE_FINALIZED = 4,
  // Transition states
  TRANSITION_STATE_CONFIGURING = 10,
  TRANSITION_STATE_CLEANINGUP = 11,
  TRANSITION_STATE_SHUTTINGDOWN = 12,
  TRANSITION_STATE_ACTIVATING = 13,
  TRANSITION_STATE_DEACTIVATING = 14,
  TRANSITION_STATE_ERRORPROCESSING = 15,
}

// State labels for display
export const LIFECYCLE_STATE_LABELS: Record<LifecycleState, string> = {
  [LifecycleState.PRIMARY_STATE_UNKNOWN]: "Unknown",
  [LifecycleState.PRIMARY_STATE_UNCONFIGURED]: "Unconfigured",
  [LifecycleState.PRIMARY_STATE_INACTIVE]: "Inactive",
  [LifecycleState.PRIMARY_STATE_ACTIVE]: "Active",
  [LifecycleState.PRIMARY_STATE_FINALIZED]: "Finalized",
  [LifecycleState.TRANSITION_STATE_CONFIGURING]: "Configuring",
  [LifecycleState.TRANSITION_STATE_CLEANINGUP]: "Cleaning Up",
  [LifecycleState.TRANSITION_STATE_SHUTTINGDOWN]: "Shutting Down",
  [LifecycleState.TRANSITION_STATE_ACTIVATING]: "Activating",
  [LifecycleState.TRANSITION_STATE_DEACTIVATING]: "Deactivating",
  [LifecycleState.TRANSITION_STATE_ERRORPROCESSING]: "Error Processing",
};

// State colors for the Gantt chart (matching Foxglove style)
export const LIFECYCLE_STATE_COLORS: Record<LifecycleState, string> = {
  [LifecycleState.PRIMARY_STATE_UNKNOWN]: "#888888",
  [LifecycleState.PRIMARY_STATE_UNCONFIGURED]: "#d96dba", // Pink
  [LifecycleState.PRIMARY_STATE_INACTIVE]: "#4a90d9", // Blue
  [LifecycleState.PRIMARY_STATE_ACTIVE]: "#4caf50", // Green
  [LifecycleState.PRIMARY_STATE_FINALIZED]: "#888888", // Gray
  [LifecycleState.TRANSITION_STATE_CONFIGURING]: "#f5a623", // Yellow
  [LifecycleState.TRANSITION_STATE_CLEANINGUP]: "#ff9800", // Orange
  [LifecycleState.TRANSITION_STATE_SHUTTINGDOWN]: "#9e9e9e", // Gray
  [LifecycleState.TRANSITION_STATE_ACTIVATING]: "#8bc34a", // Yellow-Green
  [LifecycleState.TRANSITION_STATE_DEACTIVATING]: "#ff9800", // Orange
  [LifecycleState.TRANSITION_STATE_ERRORPROCESSING]: "#f44336", // Red
};

// A single state transition event from the lifecycle node
export interface TransitionEvent {
  id: string; // Unique ID for this event
  timestamp: number; // Unix timestamp in ms
  startState: LifecycleState;
  goalState: LifecycleState;
  transitionId: number; // From transition_event.transition.id
}

// Configuration for a series in the chart
export interface LifecycleSeries {
  id: string;
  messagePath: string; // e.g., /lifecycle_node/transition_event
  label: string;
  timestampField: "receive_time" | "header_stamp";
  stateField: "start_state" | "goal_state";
  color?: string; // Override color, otherwise uses state-based coloring
  enabled: boolean;
}

// Time-series data with state spans for the Gantt chart
export interface StateSpan {
  seriesId: string;
  state: LifecycleState;
  startTime: number; // timestamp in ms
  endTime: number | null; // null if still in this state
  transitionId: number;
}

// ROS message type: lifecycle_msgs/msg/TransitionEvent
export interface TransitionEventMessage {
  timestamp: { sec: number; nanosec: number };
  transition: {
    id: number;
    label: string;
  };
  start_state: {
    id: number;
    label: string;
  };
  goal_state: {
    id: number;
    label: string;
  };
}

// Settings for the lifecycle visualization
export interface LifecycleSettings {
  title: string;
  syncWithOtherPlots: boolean;
  xAxis: {
    minMode: "auto" | "manual";
    minValue: number;
    maxMode: "auto" | "manual";
    maxValue: number;
    rangeSeconds: number;
  };
}

// Helper to get state label
export function getStateLabel(state: LifecycleState): string {
  return LIFECYCLE_STATE_LABELS[state] ?? `Unknown (${state})`;
}

// Helper to get state color
export function getStateColor(state: LifecycleState): string {
  return LIFECYCLE_STATE_COLORS[state] ?? "#888888";
}

// Default series configuration
export const DEFAULT_SERIES: LifecycleSeries[] = [];

// Default settings
export const DEFAULT_SETTINGS: LifecycleSettings = {
  title: "State Transitions",
  syncWithOtherPlots: false,
  xAxis: {
    minMode: "auto",
    minValue: 0,
    maxMode: "auto",
    maxValue: 60,
    rangeSeconds: 30,
  },
};
