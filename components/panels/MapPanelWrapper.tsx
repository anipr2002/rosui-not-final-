"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";
import type { PanelProps } from "@/lib/panels/types";
import type { MapPanelSettings } from "./MapPanelSettings";
import { PanelErrorBoundary } from "./shared/PanelErrorBoundary";

// Dynamically import MapPanel with SSR disabled to avoid WebGL initialization issues
const MapPanelContent = dynamic(
  () => import("./MapPanel").then((mod) => mod.MapPanel),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full flex items-center justify-center bg-muted/10">
        <Loader2 className="size-6 text-muted-foreground animate-spin" />
      </div>
    ),
  },
);

export function MapPanelWrapper(props: PanelProps<MapPanelSettings>) {
  return (
    <PanelErrorBoundary panelId={props.panelId}>
      <MapPanelContent {...props} />
    </PanelErrorBoundary>
  );
}
