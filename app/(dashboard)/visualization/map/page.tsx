import React from "react";
import { MapNav } from "@/components/pages/visualization/map/map-nav";
import { MapView } from "@/components/pages/visualization/map/map-view";

export default function MapPage() {
  return (
    <div className="flex flex-col h-full">
      <MapNav />
      <div className="flex-1">
        <MapView />
      </div>
    </div>
  );
}
