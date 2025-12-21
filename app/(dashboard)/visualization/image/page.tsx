"use client";

import React from "react";
import { ImageNav } from "@/components/pages/visualization/image/image-nav";
import { ImageView } from "@/components/pages/visualization/image/image-view";
import { ImageInspector } from "@/components/pages/visualization/image/image-info";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useImageStore } from "@/lib/stores/imageStore";

function ImageHeader() {
  return (
    <div className="bg-background border-b border-border">
      <div className="px-6 py-4 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-foreground font-medium">Image Viewer</div>
          <div className="text-[13px] text-muted-foreground text-pretty max-w-[720px]">
            Display raw and compressed ROS2 images. Supports rgb8, bgr8, mono8,
            mono16, and compressed formats (JPEG, PNG, WebP). Use the toolbar to
            flip, rotate, and zoom.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ImagePage() {
  const showInspector = useImageStore((s) => s.settings.showInspector);

  return (
    <TooltipProvider>
      <div className="flex flex-col h-full">
        <ImageNav />
        <ImageHeader />
        <div className="flex flex-1 min-h-0">
          <div className="flex-1 relative">
            <ImageView className="h-full" />
          </div>
          {showInspector && <ImageInspector />}
        </div>
      </div>
    </TooltipProvider>
  );
}
