import React from "react";
import { MapNav } from "@/components/pages/visualization/map/map-nav";
import { MapView } from "@/components/pages/visualization/map/map-view";

function MapHeader() {
  return (
    <div className="bg-background border-b border-border">
      <div className="px-6 py-4 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-foreground font-medium">Map</div>
          <div className="text-[13px] text-muted-foreground text-pretty max-w-[720px]">
            Display raw and compressed ROS2 images. Supports rqt_graph, rviz2,
            map/tf, and compressed formats (.JPEG, PNG, WebP). Use the toolbar
            to fit, rotate, and zoom.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MapPage() {
  return (
    <div className="flex flex-col h-full">
      <MapNav />
      <MapHeader />
      <div className="flex-1">
        <MapView />
      </div>
    </div>
  );
}
