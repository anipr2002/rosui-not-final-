import React from "react";
import { MapNav } from "@/components/pages/visualization/map/map-nav";
import { MapSettings } from "@/components/pages/visualization/map/map-settings";

export default function MapSettingsPage() {
  return (
    <div className="flex flex-col h-full">
      <MapNav />
      <div className="flex-1 overflow-auto">
        <MapSettings />
      </div>
    </div>
  );
}
