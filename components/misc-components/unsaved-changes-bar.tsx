"use client";

import React from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle, LoaderIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface UnsavedChangesBarProps {
  show: boolean;
  onReset: () => void;
  onSave: () => void;
  isSaving?: boolean;
  className?: string;
}

export function UnsavedChangesBar({
  show,
  onReset,
  onSave,
  isSaving = false,
  className,
}: UnsavedChangesBarProps) {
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
        <div className="flex items-center gap-2 text-sm">
          <AlertCircle className="h-4 w-4 text-amber-500" />
          <span className="text-zinc-300">Unsaved changes</span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onReset}
            disabled={isSaving}
            className="text-white hover:bg-zinc-800 hover:text-white"
          >
            Reset
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onSave}
            disabled={isSaving}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            {isSaving && (
              <LoaderIcon className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            )}
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}
