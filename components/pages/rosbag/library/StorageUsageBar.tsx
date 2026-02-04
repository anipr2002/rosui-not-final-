"use client";

import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import { Database } from "lucide-react";

interface StorageUsageBarProps {
  used: number;
  limit: number;
  plan: string;
  fileCount: number;
}

export function StorageUsageBar({
  used,
  limit,
  plan,
  fileCount,
}: StorageUsageBarProps) {
  // Calculate percentage, capped at 100
  const percentage = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;

  // Format bytes helper
  const formatBytes = (bytes: number) => {
    if (bytes === 0) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB", "TB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const isFree = plan === "free";
  const isNearLimit = percentage > 90;

  return (
    <div className="bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner">
      <div className="bg-background rounded-lg shadow-sm p-4 flex items-center gap-4">
        <div className="p-2 bg-muted rounded-md text-foreground">
          <Database className="h-5 w-5" />
        </div>

        <div className="flex-1 space-y-2">
          <div className="flex justify-between items-center text-sm">
            <div className="flex items-center gap-2">
              <span className="font-medium text-foreground">Storage Usage</span>
              <span className="text-xs text-muted-foreground px-2 py-0.5 bg-muted rounded-full capitalize">
                {plan} Plan
              </span>
            </div>
            <span className="text-muted-foreground">
              {formatBytes(used)} of {formatBytes(limit)} used
            </span>
          </div>

          <Progress
            value={percentage}
            className={cn(
              "h-2",
              isNearLimit && "bg-amber-100 dark:bg-amber-950/30"
            )}
            indicatorClassName={cn(isNearLimit ? "bg-amber-500" : "bg-primary")}
          />

          <div className="flex justify-between items-center text-xs text-muted-foreground">
            <span>{fileCount} files stored</span>
            {isFree && (
              <span className="text-amber-500 font-medium">
                Upgrade to upload files
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
