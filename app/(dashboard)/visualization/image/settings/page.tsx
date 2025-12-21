"use client";

import React from "react";
import { ImageNav } from "@/components/pages/visualization/image/image-nav";
import { ImageSettings } from "@/components/pages/visualization/image/image-settings";

export default function ImageSettingsPage() {
  return (
    <div className="flex flex-col h-full">
      <ImageNav />
      <div className="flex-1 overflow-auto">
        <div className="flex flex-col items-center w-full px-4 py-6">
          <div className="w-full max-w-4xl">
            <div className="mb-6">
              <h1 className="text-2xl font-semibold text-foreground">
                Image Settings
              </h1>
              <p className="text-[13px] text-muted-foreground mt-1">
                Configure image topics, display options, color mapping, and
                performance settings.
              </p>
            </div>
            <ImageSettings />
          </div>
        </div>
      </div>
    </div>
  );
}
