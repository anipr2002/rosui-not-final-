"use client";

import React from "react";
import { RqtGraphNav } from "@/components/pages/visualization/rqt-graph/rqt-graph-nav";
import { RqtGraphSettings } from "@/components/pages/visualization/rqt-graph/rqt-graph-settings";

export default function RqtGraphSettingsPage() {
  return (
    <div className="flex flex-col h-full">
      <RqtGraphNav />
      <div className="flex-1 overflow-auto">
        <div className="flex flex-col items-center w-full px-4 py-6">
          <div className="w-full max-w-4xl">
            <div className="mb-6">
              <h1 className="text-2xl font-semibold text-foreground">
                RQT Graph Settings
              </h1>
              <p className="text-[13px] text-muted-foreground mt-1">
                Configure refresh rate, filtering, and graph layout options.
              </p>
            </div>
            <RqtGraphSettings />
          </div>
        </div>
      </div>
    </div>
  );
}
