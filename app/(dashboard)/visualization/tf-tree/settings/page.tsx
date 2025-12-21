"use client";

import React from "react";
import { TfTreeNav } from "@/components/pages/visualization/tf-tree/tf-tree-nav";
import { TfSettings } from "@/components/pages/visualization/tf-tree/tf-settings";

export default function TfTreeSettingsPage() {
  return (
    <div className="flex flex-col h-full">
      <TfTreeNav />
      <div className="flex-1 overflow-auto">
        <div className="flex flex-col items-center w-full px-4 py-6">
          <div className="w-full max-w-4xl">
            <div className="mb-6">
              <h1 className="text-2xl font-semibold text-foreground">
                TF Settings
              </h1>
              <p className="text-[13px] text-muted-foreground mt-1">
                Configure TF topics, subscription rates, and layout parameters.
              </p>
            </div>
            <TfSettings />
          </div>
        </div>
      </div>
    </div>
  );
}
