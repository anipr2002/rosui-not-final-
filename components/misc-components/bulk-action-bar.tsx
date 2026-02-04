"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface BulkActionBarProps {
  show: boolean;
  selectedCount: number;
  onCancel: () => void;
  onDelete: () => void;
  className?: string;
}

export function BulkActionBar({
  show,
  selectedCount,
  onCancel,
  onDelete,
  className,
}: BulkActionBarProps) {
  return (
    <div
      className={cn(
        "fixed bottom-6 left-1/2 -translate-x-1/2 z-50",
        "transition-all duration-[400ms] ease-[cubic-bezier(1,-0.004,0.039,0.997)]",
        show
          ? "translate-y-0 opacity-100 blur-0"
          : "translate-y-[120%] opacity-0 blur-sm",
        className
      )}
    >
      <div className="flex items-center gap-4 bg-zinc-900/95 backdrop-blur-md text-white px-4 py-2.5 rounded-lg shadow-lg border border-zinc-700/50">
        <span className="text-sm font-medium">
          {selectedCount} file{selectedCount > 1 ? "s" : ""} selected
        </span>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onCancel}
            className="text-white hover:bg-zinc-800 hover:text-white"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onDelete}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            Delete
          </Button>
        </div>
      </div>
    </div>
  );
}
