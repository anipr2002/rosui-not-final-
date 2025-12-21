"use client";

import React, { useEffect, useState } from "react";
import { TfTreeNav } from "@/components/pages/visualization/tf-tree/tf-tree-nav";
import { TfGraph } from "@/components/pages/visualization/tf-tree/tf-graph";
import { TfInspector } from "@/components/pages/visualization/tf-tree/tf-inspector";
import { startTfSubscriptions, stopTfSubscriptions } from "@/lib/tf/client";
import { useConnectionStore } from "@/lib/stores/connectionStore";

function TfHeader() {
  return (
    <div className="bg-background border-b border-border">
      <div className="px-6 py-4 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-foreground font-medium">TF Transforms</div>
          <div className="text-[13px] text-muted-foreground text-pretty max-w-[720px]">
            Interactive frame graph built from your configured TF topics. Edges
            show staleness based on receive time (latest-wins, no
            interpolation).
          </div>
        </div>
        {/* <div className="text-xs text-muted-foreground text-right space-y-0.5">
          <div>
            Stale threshold:{" "}
            <span className="font-mono">{fmtAge(settings.stalenessMs)}</span>
          </div>
          <div>
            Frames:{" "}
            <span className="font-mono">{snapshot?.stats.frameCount ?? 0}</span>{" "}
            · Edges:{" "}
            <span className="font-mono">{snapshot?.stats.edgeCount ?? 0}</span>{" "}
            · Stale:{" "}
            <span className="font-mono">
              {snapshot?.stats.staleEdgeCount ?? 0}
            </span>
          </div>
        </div> */}
      </div>
    </div>
  );
}

export default function TfTreePage() {
  const [selectedFrame, setSelectedFrame] = useState<string | null>(null);
  const connectionState = useConnectionStore((s) => s.connectionState);

  // Start TF subscriptions when connected
  useEffect(() => {
    if (connectionState.isConnected) {
      startTfSubscriptions();
    }
    return () => {
      stopTfSubscriptions();
    };
  }, [connectionState.isConnected]);

  return (
    <div className="flex flex-col h-full">
      <TfTreeNav />
      <TfHeader />
      <div className="flex flex-1 min-h-0 relative">
        <div className="flex-1 relative">
          <TfGraph onNodeSelect={setSelectedFrame} />
        </div>
        <TfInspector selectedFrame={selectedFrame} />
      </div>
    </div>
  );
}
