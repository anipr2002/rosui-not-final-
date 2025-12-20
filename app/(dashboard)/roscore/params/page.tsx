import React from "react";

export default function ParamsPage() {
  return (
    <div className="flex-1 w-full bg-white dark:bg-background">
      <div className="w-full max-w-6xl mx-auto p-6">
        <div className="bg-[#fafafa] dark:bg-sidebar rounded-3xl p-1">
          {/* Header */}
          <div className="px-6 py-4">
            <h2 className="text-foreground font-medium">Parameters</h2>
            <p className="text-[13px] text-muted-foreground">
              ROS parameter server management
            </p>
          </div>

          {/* Content */}
          <div className="rounded-xl bg-white dark:bg-background min-h-[400px] shadow-[0_0_0_1px_rgba(25,28,33,0.04),0_1px_2px_rgba(25,28,33,0.06),0px_0px_2px_rgba(0,0,0,0.08)] flex items-center justify-center">
            <div className="text-center space-y-2">
              <p className="text-sm font-medium text-muted-foreground">
                Parameters Page
              </p>
              <p className="text-xs text-muted-foreground/60">Coming soon</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
