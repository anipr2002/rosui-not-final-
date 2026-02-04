// components/panels/MapPanel.tsx
// Map panel adapter for the dashboard system

"use client";

import { useEffect, useCallback, useRef, useMemo, useState } from "react";
import Map, { MapRef, Marker, NavigationControl } from "react-map-gl/maplibre";
import { DeckGL } from "@deck.gl/react";
import { PathLayer, ScatterplotLayer } from "@deck.gl/layers";
import type { MapViewState } from "@deck.gl/core";
import "maplibre-gl/dist/maplibre-gl.css";

import {
  MapStoreProvider,
  useMapPanelStore,
} from "@/lib/panels/PanelStoreContext";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { usePlaybackStore } from "@/lib/stores/playbackStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import {
  TILE_LAYERS,
  parseFixStatus,
  type NavSatFixMessage,
  type GpsPoint,
} from "@/lib/map/types";
import type { PanelProps } from "@/lib/panels/types";
import type { MapPanelSettings } from "./MapPanelSettings";

// Initial view state
const INITIAL_VIEW_STATE: MapViewState = {
  longitude: 0,
  latitude: 0,
  zoom: 2,
  pitch: 0,
  bearing: 0,
};

// ==================== Inner Content Component ====================

interface MapPanelContentProps {
  settings: MapPanelSettings;
  source: "live" | "playback";
  connectionName?: string;
}

function MapPanelContent({
  settings,
  source,
  connectionName,
}: MapPanelContentProps) {
  const mapRef = useRef<MapRef>(null);
  const subscriptionRef = useRef<(() => void) | null>(null);

  // Get panel store
  const store = useMapPanelStore();
  const storeSettings = store((s) => s.settings);
  const gpsTrail = store((s) => s.gpsTrail);
  const currentPosition = store((s) => s.currentPosition);
  const isSubscribed = store((s) => s.isSubscribed);
  const addGpsPoint = store((s) => s.addGpsPoint);
  const setSubscribed = store((s) => s.setSubscribed);
  const setSettings = store((s) => s.setSettings);

  // Connection state (for live mode)
  const connectionState = useConnectionStore((s) => s.connectionState);
  const isConnected = source === "live" ? connectionState.isConnected : true;

  // Playback engine (for playback mode)
  const playbackEngine = usePlaybackStore((s) => s.engine);

  // Sync panel settings with store
  useEffect(() => {
    setSettings({
      gpsTopic: settings.gpsTopic,
      tileLayer: settings.tileLayer,
      markerType: settings.markerType,
      maxTrailLength: settings.maxTrailLength,
      markerColor: settings.markerColor,
      pathColor: settings.pathColor,
      pathWidth: settings.pathWidth,
      followMode: settings.followMode,
    });
  }, [settings, setSettings]);

  // View state for deck.gl
  const [viewState, setViewState] = useState<MapViewState>({
    ...INITIAL_VIEW_STATE,
    zoom: storeSettings.zoomLevel,
  });

  // Handle GPS message callback
  const handleGpsMessage = useCallback(
    (message: unknown) => {
      const msg = message as NavSatFixMessage;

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
    [addGpsPoint],
  );

  // Subscribe to GPS topic (live mode)
  useEffect(() => {
    if (source !== "live") return;

    if (!isConnected || !storeSettings.gpsTopic) {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
      return;
    }

    const unsubscribe = connectionManager.subscribeToTopic(
      connectionName || "primary",
      storeSettings.gpsTopic,
      "sensor_msgs/NavSatFix",
      handleGpsMessage,
      {
        throttleRate: storeSettings.throttleRate,
        priority: storeSettings.priority,
      },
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
    source,
    isConnected,
    connectionName,
    storeSettings.gpsTopic,
    storeSettings.throttleRate,
    storeSettings.priority,
    handleGpsMessage,
    setSubscribed,
  ]);

  // Subscribe to GPS topic (playback mode)
  useEffect(() => {
    if (source !== "playback" || !playbackEngine) return;

    if (!storeSettings.gpsTopic) {
      if (subscriptionRef.current) {
        subscriptionRef.current();
        subscriptionRef.current = null;
        setSubscribed(false);
      }
      return;
    }

    const unsubscribe = playbackEngine.subscribe(
      storeSettings.gpsTopic,
      "sensor_msgs/NavSatFix",
      handleGpsMessage,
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
    source,
    playbackEngine,
    storeSettings.gpsTopic,
    handleGpsMessage,
    setSubscribed,
  ]);

  // Follow mode: center on current position
  useEffect(() => {
    if (storeSettings.followMode && currentPosition) {
      setViewState((prev) => ({
        ...prev,
        longitude: currentPosition.longitude,
        latitude: currentPosition.latitude,
      }));
    }
  }, [storeSettings.followMode, currentPosition]);

  // Convert trail to path data for deck.gl
  const pathData = useMemo(() => {
    if (gpsTrail.length < 2) return [];

    return [
      {
        path: gpsTrail.map((p) => [p.longitude, p.latitude]),
        color: hexToRgb(storeSettings.pathColor),
      },
    ];
  }, [gpsTrail, storeSettings.pathColor]);

  // Current position marker data
  const markerData = useMemo(() => {
    if (!currentPosition) return [];

    return [
      {
        position: [currentPosition.longitude, currentPosition.latitude],
        color: hexToRgb(storeSettings.markerColor),
        fixStatus: currentPosition.fixStatus,
      },
    ];
  }, [currentPosition, storeSettings.markerColor]);

  // Deck.gl layers
  const layers = useMemo(
    () => [
      new PathLayer({
        id: "gps-trail",
        data: pathData,
        getPath: (d) => d.path,
        getColor: (d) => d.color,
        getWidth: storeSettings.pathWidth,
        widthUnits: "pixels",
        widthMinPixels: 1,
        capRounded: true,
        jointRounded: true,
      }),

      ...(storeSettings.markerType === "dot"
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
    [pathData, markerData, storeSettings.pathWidth, storeSettings.markerType],
  );

  // Get tile layer URL
  const tileUrl = TILE_LAYERS[storeSettings.tileLayer].url;

  // Map style for MapLibre
  const mapStyle = useMemo(
    () => ({
      version: 8 as const,
      sources: {
        "raster-tiles": {
          type: "raster" as const,
          tiles: [tileUrl].filter((t): t is string => !!t),
          tileSize: 256,
          attribution:
            storeSettings.tileLayer === "osm"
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
    [tileUrl, storeSettings.tileLayer],
  );

  return (
    <div className="relative w-full h-full min-h-[200px]">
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
          {storeSettings.markerType === "car" && currentPosition && (
            <Marker
              longitude={currentPosition.longitude}
              latitude={currentPosition.latitude}
              anchor="center"
            >
              <span style={{ fontSize: "24px", cursor: "pointer" }}>🚗</span>
            </Marker>
          )}
        </Map>
      </DeckGL>

      {/* Status overlay */}
      {source === "live" && !isConnected && (
        <div className="absolute top-2 right-2 bg-amber-500/90 text-white px-2 py-1 rounded text-xs font-medium shadow">
          Disconnected
        </div>
      )}

      {source === "live" && isConnected && !isSubscribed && (
        <div className="absolute top-2 right-2 bg-blue-500/90 text-white px-2 py-1 rounded text-xs font-medium shadow">
          Subscribing...
        </div>
      )}
    </div>
  );
}

// ==================== Main Panel Component ====================

export function MapPanel({
  panelId,
  settings,
  source,
  connectionName,
}: PanelProps<MapPanelSettings>) {
  // Ensure we only render on the client to avoid SSR validation issues
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return null;
  }

  return (
    <MapStoreProvider key={panelId}>
      <MapPanelContent
        settings={settings}
        source={source}
        connectionName={connectionName}
      />
    </MapStoreProvider>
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
    : [59, 130, 246];
}
