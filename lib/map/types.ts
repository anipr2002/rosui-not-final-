// Map visualization types

import type { MessagePriority } from "../types";

// GPS Point from NavSatFix messages
export interface GpsPoint {
  latitude: number;
  longitude: number;
  altitude: number;
  timestamp: number;
  fixStatus: GpsFixStatus;
}

// GPS Fix Status (from sensor_msgs/NavSatFix)
export type GpsFixStatus = "no_fix" | "fix_2d" | "fix_3d";

// Tile layer options
export type TileLayerType = "default" | "osm" | "satellite";

// Marker type options
export type MarkerType = "dot" | "car";

// Map settings configuration
export interface MapSettings {
  gpsTopic: string;
  routeTopic: string; // For planned route (nav_msgs/Path)
  tileLayer: TileLayerType;
  markerType: MarkerType;
  maxTrailLength: number;
  markerColor: string;
  pathColor: string;
  routeColor: string; // Color for planned route
  pathWidth: number;
  followMode: boolean;
  zoomLevel: number;
  throttleRate: number;
  priority: MessagePriority;
}

// Default settings
export const DEFAULT_MAP_SETTINGS: MapSettings = {
  gpsTopic: "/gps/fix",
  routeTopic: "/planned_route", // Default planned route topic
  tileLayer: "default",
  markerType: "dot",
  maxTrailLength: 500,
  markerColor: "#3b82f6", // Blue
  pathColor: "#22c55e", // Green (traveled path)
  routeColor: "#f59e0b", // Amber (planned route)
  pathWidth: 3,
  followMode: true,
  zoomLevel: 15,
  throttleRate: 10,
  priority: "medium",
};

// NavSatFix message structure (from sensor_msgs/NavSatFix)
export interface NavSatFixMessage {
  header: {
    stamp: { sec: number; nanosec: number };
    frame_id: string;
  };
  status: {
    status: number; // -1: No fix, 0: Fix, 1: SBAS, 2: GBAS
    service: number;
  };
  latitude: number;
  longitude: number;
  altitude: number;
  position_covariance: number[];
  position_covariance_type: number;
}

// Helper to convert NavSatFix status to GpsFixStatus
export function parseFixStatus(status: number): GpsFixStatus {
  if (status < 0) return "no_fix";
  if (status === 0) return "fix_2d";
  return "fix_3d";
}

// Path message structure (from nav_msgs/Path)
export interface PathMessage {
  header: {
    stamp: { sec: number; nanosec: number };
    frame_id: string;
  };
  poses: Array<{
    header: {
      stamp: { sec: number; nanosec: number };
      frame_id: string;
    };
    pose: {
      position: { x: number; y: number; z: number };
      orientation: { x: number; y: number; z: number; w: number };
    };
  }>;
}

// Route point (simplified for map display)
export interface RoutePoint {
  longitude: number;
  latitude: number;
}

// Tile layer URLs (null url means use mapcn default styles)
export const TILE_LAYERS: Record<
  TileLayerType,
  { url: string | null; name: string }
> = {
  default: {
    url: null, // Uses mapcn's Carto styles (dark-matter/positron)
    name: "Default (Carto)",
  },
  osm: {
    url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    name: "OpenStreetMap",
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    name: "Satellite (Esri)",
  },
};

// =============================================================================
// ROS 2D Map Visualization Types (for OccupancyGrid, LaserScan, Path)
// =============================================================================

// OccupancyGrid message structure (from nav_msgs/OccupancyGrid)
export interface OccupancyGridMessage {
  header: {
    stamp: { sec: number; nanosec: number };
    frame_id: string;
  };
  info: {
    map_load_time: { sec: number; nanosec: number };
    resolution: number; // meters per cell
    width: number; // cells
    height: number; // cells
    origin: {
      position: { x: number; y: number; z: number };
      orientation: { x: number; y: number; z: number; w: number };
    };
  };
  data: number[]; // -1 = unknown, 0-100 = probability of occupancy
}

// LaserScan message structure (from sensor_msgs/LaserScan)
export interface LaserScanMessage {
  header: {
    stamp: { sec: number; nanosec: number };
    frame_id: string;
  };
  angle_min: number; // start angle (radians)
  angle_max: number; // end angle (radians)
  angle_increment: number; // angular step (radians)
  time_increment: number; // time between measurements
  scan_time: number; // time between scans
  range_min: number; // minimum range value (meters)
  range_max: number; // maximum range value (meters)
  ranges: number[]; // range data
  intensities: number[]; // intensity data (optional)
}

// ROS 2D Map Settings
export interface Ros2DMapSettings {
  // Topic configuration
  mapTopic: string;
  scanTopic: string;
  planTopic: string;

  // Visibility toggles
  showMap: boolean;
  showScan: boolean;
  showPlan: boolean;

  // Display settings
  scanColor: string;
  scanPointSize: number;
  planColor: string;
  planWidth: number;

  // Viewport
  zoom: number;
  offsetX: number;
  offsetY: number;

  // Subscription
  throttleRate: number;
}

// Default ROS 2D settings
export const DEFAULT_ROS2D_SETTINGS: Ros2DMapSettings = {
  mapTopic: "/map",
  scanTopic: "/scan",
  planTopic: "/plan",
  showMap: true,
  showScan: true,
  showPlan: true,
  scanColor: "#ef4444", // Red
  scanPointSize: 2,
  planColor: "#22c55e", // Green
  planWidth: 2,
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
  throttleRate: 10,
};

// Viewport transform for canvas
export interface Ros2DViewport {
  zoom: number;
  offsetX: number;
  offsetY: number;
}
