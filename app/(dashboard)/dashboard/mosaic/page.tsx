import React from "react";
import { MosaicDashboard } from "@/components/pages/dashboard/mosaic/mosaic-dashboard";

export default function MosaicPrototypePage() {
  return (
    <div className="flex flex-1 min-h-0 flex-col bg-background">
      {/* <div className="flex-1 min-h-0 px-4 py-6"> */}
      {/* <div className="h-full min-h-0 bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
          <div className="h-full min-h-0 bg-background rounded-lg shadow-sm overflow-hidden"> */}
      <MosaicDashboard />
      {/* </div>
        </div> */}
      {/* </div> */}
    </div>
  );
}
