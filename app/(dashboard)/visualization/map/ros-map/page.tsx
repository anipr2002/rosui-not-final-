import React from "react";
import { MapNav } from "@/components/pages/visualization/map/map-nav";
import { Ros2DView } from "@/components/pages/visualization/map/ros2d-view";

function RosMapHeader() {
  return (
    <div className="bg-background border-b border-border">
      <div className="px-6 py-4 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-foreground font-medium">ROS Map</div>
          <div className="text-[13px] text-muted-foreground text-pretty max-w-[720px]">
            2D visualization of ROS map data. Displays OccupancyGrid from /map,
            LaserScan from /scan, and navigation Path from /plan topics. Use
            mouse to pan and scroll to zoom.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RosMapPage() {
  return (
    <div className="flex flex-col h-full">
      <MapNav />
      <RosMapHeader />
      <div className="flex-1">
        <Ros2DView />
      </div>
    </div>
  );
}
