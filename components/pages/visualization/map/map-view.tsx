"use client";

import React, { useCallback, useEffect, useMemo, useRef } from "react";
import Map, { MapRef, Marker, NavigationControl } from "react-map-gl/maplibre";
import { DeckGL } from "@deck.gl/react";
import { PathLayer, ScatterplotLayer } from "@deck.gl/layers";
import type { MapViewState } from "@deck.gl/core";
import "maplibre-gl/dist/maplibre-gl.css";

import { useMapStore } from "@/lib/stores/mapStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import {
  TILE_LAYERS,
  parseFixStatus,
  type NavSatFixMessage,
  type GpsPoint,
} from "@/lib/map/types";
import { MapControls } from "./map-controls";

// Initial view state (centered on world)
const INITIAL_VIEW_STATE: MapViewState = {
  longitude: 0,
  latitude: 0,
  zoom: 2,
  pitch: 0,
  bearing: 0,
};

export function MapView() {
  const mapRef = useRef<MapRef>(null);
  const subscriptionRef = useRef<(() => void) | null>(null);

  // Store state
  const settings = useMapStore((s) => s.settings);
  const gpsTrail = useMapStore((s) => s.gpsTrail);
  const currentPosition = useMapStore((s) => s.currentPosition);
  const isSubscribed = useMapStore((s) => s.isSubscribed);
  const addGpsPoint = useMapStore((s) => s.addGpsPoint);
  const setSubscribed = useMapStore((s) => s.setSubscribed);

  // Connection state
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = connectionState.isConnected;

  // View state for deck.gl
  const [viewState, setViewState] = React.useState<MapViewState>({
    ...INITIAL_VIEW_STATE,
    zoom: settings.zoomLevel,
  });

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

  // Subscribe to GPS topic
  useEffect(() => {
    if (!isConnected || !settings.gpsTopic) {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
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

    subscriptionRef.current = unsubscribe;
    setSubscribed(true);

    return () => {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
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

  // Follow mode: center on current position
  useEffect(() => {
    if (settings.followMode && currentPosition) {
      setViewState((prev) => ({
        ...prev,
        longitude: currentPosition.longitude,
        latitude: currentPosition.latitude,
      }));
    }
  }, [settings.followMode, currentPosition]);

  // Convert trail to path data for deck.gl
  const pathData = useMemo(() => {
    if (gpsTrail.length < 2) return [];

    return [
      {
        path: gpsTrail.map((p) => [p.longitude, p.latitude]),
        color: hexToRgb(settings.pathColor),
      },
    ];
  }, [gpsTrail, settings.pathColor]);

  // Current position marker data
  const markerData = useMemo(() => {
    if (!currentPosition) return [];

    return [
      {
        position: [currentPosition.longitude, currentPosition.latitude],
        color: hexToRgb(settings.markerColor),
        fixStatus: currentPosition.fixStatus,
      },
    ];
  }, [currentPosition, settings.markerColor]);

  // Deck.gl layers
  const layers = useMemo(
    () => [
      // GPS Trail path
      new PathLayer({
        id: "gps-trail",
        data: pathData,
        getPath: (d) => d.path,
        getColor: (d) => d.color,
        getWidth: settings.pathWidth,
        widthUnits: "pixels",
        widthMinPixels: 1,
        capRounded: true,
        jointRounded: true,
      }),

      // Dot marker using ScatterplotLayer (only when markerType is "dot")
      ...(settings.markerType === "dot"
        ? [
            new ScatterplotLayer({
              id: "current-position",
              data: markerData,
              getPosition: (d) => d.position as [number, number],
              getFillColor: (d) => d.color,
              getRadius: 12,
              radiusUnits: "pixels",
              radiusMinPixels: 8,
              radiusMaxPixels: 20,
              stroked: true,
              getLineColor: [255, 255, 255],
              lineWidthMinPixels: 2,
            }),

            // Outer ring for current position (pulse effect indicator)
            new ScatterplotLayer({
              id: "current-position-outer",
              data: markerData,
              getPosition: (d) => d.position as [number, number],
              getFillColor: [0, 0, 0, 0],
              getRadius: 20,
              radiusUnits: "pixels",
              stroked: true,
              getLineColor: (d): [number, number, number, number] => [
                d.color[0],
                d.color[1],
                d.color[2],
                128,
              ],
              lineWidthMinPixels: 2,
            }),
          ]
        : []),
    ],
    [pathData, markerData, settings.pathWidth, settings.markerType]
  );

  // Get tile layer URL
  const tileUrl = TILE_LAYERS[settings.tileLayer].url;

  // Map style for MapLibre (raster tiles from OSM/Esri)
  const mapStyle = useMemo(
    () => ({
      version: 8 as const,
      sources: {
        "raster-tiles": {
          type: "raster" as const,
          tiles: [tileUrl],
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
    }),
    [tileUrl, settings.tileLayer]
  );

  return (
    <div className="relative w-full h-full min-h-[500px]">
      <DeckGL
        viewState={viewState}
        onViewStateChange={({ viewState: newViewState }) =>
          setViewState(newViewState as MapViewState)
        }
        controller={true}
        layers={layers}
      >
        <Map ref={mapRef} mapStyle={mapStyle}>
          <NavigationControl position="top-left" />
          {/* Car emoji marker using react-map-gl Marker */}
          {settings.markerType === "car" && currentPosition && (
            <Marker
              longitude={currentPosition.longitude}
              latitude={currentPosition.latitude}
              anchor="center"
            >
              <span style={{ fontSize: "32px", cursor: "pointer" }}>🚗</span>
            </Marker>
          )}
        </Map>
      </DeckGL>

      {/* Controls overlay */}
      <MapControls viewState={viewState} setViewState={setViewState} />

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

// Helper: Convert hex color to RGB array
function hexToRgb(hex: string): [number, number, number] {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? [
        parseInt(result[1], 16),
        parseInt(result[2], 16),
        parseInt(result[3], 16),
      ]
    : [59, 130, 246]; // Default blue
}
