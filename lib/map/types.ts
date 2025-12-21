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
export type TileLayerType = "osm" | "satellite";

// Marker type options
export type MarkerType = "dot" | "car";

// Map settings configuration
export interface MapSettings {
  gpsTopic: string;
  tileLayer: TileLayerType;
  markerType: MarkerType;
  maxTrailLength: number;
  markerColor: string;
  pathColor: string;
  pathWidth: number;
  followMode: boolean;
  zoomLevel: number;
  throttleRate: number;
  priority: MessagePriority;
}

// Default settings
export const DEFAULT_MAP_SETTINGS: MapSettings = {
  gpsTopic: "/gps/fix",
  tileLayer: "osm",
  markerType: "dot",
  maxTrailLength: 500,
  markerColor: "#3b82f6", // Blue
  pathColor: "#22c55e", // Green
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

// Tile layer URLs
export const TILE_LAYERS: Record<TileLayerType, { url: string; name: string }> =
  {
    osm: {
      url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      name: "OpenStreetMap",
    },
    satellite: {
      url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      name: "Satellite (Esri)",
    },
  };
