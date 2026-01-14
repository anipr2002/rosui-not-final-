"use client";

import React, { useCallback, useEffect, useMemo, useRef } from "react";
import {
  Map,
  MapMarker,
  MarkerContent,
  MapRoute,
  MapControls as MapcnControls,
  useMap,
} from "@/components/ui/map";
import type MapLibreGL from "maplibre-gl";

import { useMapStore } from "@/lib/stores/mapStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import {
  TILE_LAYERS,
  parseFixStatus,
  type NavSatFixMessage,
  type GpsPoint,
  type PathMessage,
  type RoutePoint,
} from "@/lib/map/types";
import { MapControls } from "./map-controls";

// Initial view state (centered on world)
const INITIAL_CENTER: [number, number] = [0, 0];
const INITIAL_ZOOM = 2;

export function MapView() {
  const mapRef = useRef<MapLibreGL.Map | null>(null);
  const gpsSubscriptionRef = useRef<(() => void) | null>(null);
  const routeSubscriptionRef = useRef<(() => void) | null>(null);

  // Store state
  const settings = useMapStore((s) => s.settings);
  const gpsTrail = useMapStore((s) => s.gpsTrail);
  const currentPosition = useMapStore((s) => s.currentPosition);
  const isSubscribed = useMapStore((s) => s.isSubscribed);
  const plannedRoute = useMapStore((s) => s.plannedRoute);
  const isRouteSubscribed = useMapStore((s) => s.isRouteSubscribed);
  const addGpsPoint = useMapStore((s) => s.addGpsPoint);
  const setSubscribed = useMapStore((s) => s.setSubscribed);
  const setPlannedRoute = useMapStore((s) => s.setPlannedRoute);
  const setRouteSubscribed = useMapStore((s) => s.setRouteSubscribed);

  // Connection state
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  // Handle GPS message callback
  const handleGpsMessage = useCallback(
    (message: unknown) => {
      const msg = message as NavSatFixMessage;

      // Validate message has required fields
      if (
        typeof msg.latitude !== "number" ||
        typeof msg.longitude !== "number"
      ) {
        console.warn("Invalid NavSatFix message:", message);
        return;
      }

      const point: GpsPoint = {
        latitude: msg.latitude,
        longitude: msg.longitude,
        altitude: msg.altitude || 0,
        timestamp: Date.now(),
        fixStatus: parseFixStatus(msg.status?.status ?? -1),
      };

      addGpsPoint(point);
    },
    [addGpsPoint]
  );

  // Handle Path message callback (for planned route)
  const handlePathMessage = useCallback(
    (message: unknown) => {
      const msg = message as PathMessage;

      // Validate message has poses
      if (!msg.poses || !Array.isArray(msg.poses)) {
        console.warn("Invalid Path message:", message);
        return;
      }

      // Convert poses to route points
      // Note: nav_msgs/Path uses x,y,z in frame coordinates
      // If the frame is GPS-based (e.g., UTM), x=longitude, y=latitude
      // For geographic paths, we assume pose.position.x=longitude, pose.position.y=latitude
      const routePoints: RoutePoint[] = msg.poses.map((poseStamped) => ({
        longitude: poseStamped.pose.position.x,
        latitude: poseStamped.pose.position.y,
      }));

      setPlannedRoute(routePoints);
    },
    [setPlannedRoute]
  );

  // Subscribe to GPS topic
  useEffect(() => {
    if (!isConnected || !settings.gpsTopic) {
      if (gpsSubscriptionRef.current) {
        gpsSubscriptionRef.current();
        gpsSubscriptionRef.current = null;
        setSubscribed(false);
      }
      return;
    }

    // Subscribe to GPS topic
    const unsubscribe = connectionManager.subscribeToTopic(
      "primary",
      settings.gpsTopic,
      "sensor_msgs/NavSatFix",
      handleGpsMessage,
      {
        throttleRate: settings.throttleRate,
        priority: settings.priority,
      }
    );

    gpsSubscriptionRef.current = unsubscribe;
    setSubscribed(true);

    return () => {
      if (gpsSubscriptionRef.current) {
        gpsSubscriptionRef.current();
        gpsSubscriptionRef.current = null;
        setSubscribed(false);
      }
    };
  }, [
    isConnected,
    settings.gpsTopic,
    settings.throttleRate,
    settings.priority,
    handleGpsMessage,
    setSubscribed,
  ]);

  // Subscribe to Route topic
  useEffect(() => {
    if (!isConnected || !settings.routeTopic) {
      if (routeSubscriptionRef.current) {
        routeSubscriptionRef.current();
        routeSubscriptionRef.current = null;
        setRouteSubscribed(false);
      }
      return;
    }

    // Subscribe to route topic
    const unsubscribe = connectionManager.subscribeToTopic(
      "primary",
      settings.routeTopic,
      "nav_msgs/Path",
      handlePathMessage,
      {
        throttleRate: 1000, // Routes don't change frequently
        priority: "low",
      }
    );

    routeSubscriptionRef.current = unsubscribe;
    setRouteSubscribed(true);

    return () => {
      if (routeSubscriptionRef.current) {
        routeSubscriptionRef.current();
        routeSubscriptionRef.current = null;
        setRouteSubscribed(false);
      }
    };
  }, [isConnected, settings.routeTopic, handlePathMessage, setRouteSubscribed]);

  // Follow mode: center on current position
  useEffect(() => {
    if (settings.followMode && currentPosition && mapRef.current) {
      mapRef.current.flyTo({
        center: [currentPosition.longitude, currentPosition.latitude],
        duration: 500,
      });
    }
  }, [settings.followMode, currentPosition]);

  // Convert GPS trail to coordinates for MapRoute
  const trailCoordinates = useMemo(() => {
    if (gpsTrail.length < 2) return [];
    return gpsTrail.map((p): [number, number] => [p.longitude, p.latitude]);
  }, [gpsTrail]);

  // Convert planned route to coordinates for MapRoute
  const routeCoordinates = useMemo(() => {
    if (plannedRoute.length < 2) return [];
    return plannedRoute.map((p): [number, number] => [p.longitude, p.latitude]);
  }, [plannedRoute]);

  // Get tile layer URL (null for default Carto styles)
  const tileLayer = TILE_LAYERS[settings.tileLayer];

  // Custom map styles for raster tiles (OSM/Satellite) - only used when not default
  const customStyles = useMemo(() => {
    if (!tileLayer.url) return undefined; // Use mapcn defaults (Carto dark-matter/positron)

    const rasterStyle = {
      version: 8 as const,
      sources: {
        "raster-tiles": {
          type: "raster" as const,
          tiles: [tileLayer.url],
          tileSize: 256,
          attribution:
            settings.tileLayer === "osm"
              ? '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              : "© Esri",
        },
      },
      layers: [
        {
          id: "simple-tiles",
          type: "raster" as const,
          source: "raster-tiles",
          minzoom: 0,
          maxzoom: 22,
        },
      ],
    };

    return {
      light: rasterStyle,
      dark: rasterStyle,
    };
  }, [tileLayer.url, settings.tileLayer]);

  return (
    <div className="relative w-full h-full min-h-[500px]">
      <Map
        ref={mapRef}
        center={INITIAL_CENTER}
        zoom={INITIAL_ZOOM}
        styles={customStyles}
      >
        {/* Planned Route (rendered first, so underneath traveled path) */}
        {routeCoordinates.length >= 2 && (
          <MapRoute
            id="planned-route"
            coordinates={routeCoordinates}
            color={settings.routeColor}
            width={settings.pathWidth + 2}
            opacity={0.7}
            dashArray={[4, 4]} // Dashed line for planned route
          />
        )}

        {/* GPS Trail Route (traveled path) */}
        {trailCoordinates.length >= 2 && (
          <MapRoute
            id="gps-trail"
            coordinates={trailCoordinates}
            color={settings.pathColor}
            width={settings.pathWidth}
            opacity={0.9}
          />
        )}

        {/* Current Position Marker */}
        {currentPosition && (
          <MapMarker
            longitude={currentPosition.longitude}
            latitude={currentPosition.latitude}
          >
            <MarkerContent>
              {settings.markerType === "car" ? (
                <span style={{ fontSize: "32px", cursor: "pointer" }}>🚗</span>
              ) : (
                <div
                  className="relative h-4 w-4 rounded-full border-2 border-white shadow-lg"
                  style={{ backgroundColor: settings.markerColor }}
                >
                  {/* Pulse effect ring */}
                  <div
                    className="absolute inset-0 rounded-full animate-ping opacity-30"
                    style={{ backgroundColor: settings.markerColor }}
                  />
                </div>
              )}
            </MarkerContent>
          </MapMarker>
        )}

        {/* Built-in mapcn controls for zoom */}
        <MapcnControls
          position="top-left"
          showZoom={true}
          showCompass={true}
          showLocate={true}
          showFullscreen={true}
        />

        {/* Map ref capture component */}
        <MapRefCapture mapRef={mapRef} />
      </Map>

      {/* Custom controls overlay with GPS-specific functionality */}
      <MapControls mapRef={mapRef} />

      {/* Connection status overlay */}
      {!isConnected && (
        <div className="absolute top-4 right-4 bg-amber-500/90 text-white px-3 py-1.5 rounded-md text-sm font-medium shadow-lg">
          Disconnected - No GPS data
        </div>
      )}

      {/* Subscription status */}
      {isConnected && !isSubscribed && (
        <div className="absolute top-4 right-4 bg-blue-500/90 text-white px-3 py-1.5 rounded-md text-sm font-medium shadow-lg">
          Subscribing to {settings.gpsTopic}...
        </div>
      )}
    </div>
  );
}

// Helper component to capture map ref
function MapRefCapture({
  mapRef,
}: {
  mapRef: React.MutableRefObject<MapLibreGL.Map | null>;
}) {
  const { map, isLoaded } = useMap();

  useEffect(() => {
    if (isLoaded && map) {
      mapRef.current = map;
    }
  }, [map, isLoaded, mapRef]);

  return null;
}
