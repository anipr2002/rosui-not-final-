// components/panels/shared/PanelSettingsDialog.tsx
// Dialog wrapper for panel settings with native settings styling

"use client";

import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { PanelSettingsDialogSize } from "@/lib/panels/types";

// ==================== Types ====================

export interface PanelSettingsDialogProps {
  /** Whether the dialog is open */
  open: boolean;
  /** Callback when open state changes */
  onOpenChange: (open: boolean) => void;
  /** Dialog title */
  title: string;
  /** Dialog content */
  children: React.ReactNode;
  /** Additional class names for content */
  className?: string;
  /** Size of the dialog */
  size?: PanelSettingsDialogSize;
}

// Size class mapping - using !important to override base DialogContent max-w-lg
const SIZE_CLASSES: Record<PanelSettingsDialogSize, string> = {
  default: "!max-w-[520px]",
  large: "!max-w-[720px]",
  xl: "!max-w-[900px]",
};

// ==================== Component ====================

export function PanelSettingsDialog({
  open,
  onOpenChange,
  title,
  children,
  className,
  size = "default",
}: PanelSettingsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          SIZE_CLASSES[size],
          "max-h-[85vh] overflow-hidden flex flex-col p-0",
          className
        )}
        showCloseButton={true}
      >
        {/* Header */}
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border shrink-0">
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>

        {/* Scrollable content area */}
        <div className="flex-1 overflow-y-auto">{children}</div>
      </DialogContent>
    </Dialog>
  );
}

// ==================== Settings Section ====================

interface SettingsSectionProps {
  title?: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function SettingsSection({
  title,
  description,
  children,
  className,
}: SettingsSectionProps) {
  return (
    <div
      className={cn(
        "bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 mx-4 my-3 shadow-inner",
        className
      )}
    >
      {(title || description) && (
        <div className="px-5 py-3">
          {title && (
            <div className="text-foreground font-medium text-sm">{title}</div>
          )}
          {description && (
            <div className="text-[12px] text-muted-foreground text-pretty max-w-[400px]">
              {description}
            </div>
          )}
        </div>
      )}
      <div className="bg-background rounded-lg shadow-sm divide-y divide-border">
        {children}
      </div>
    </div>
  );
}

// ==================== Settings Field ====================

interface SettingsFieldProps {
  label: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  alignment?: "start" | "center";
}

export function SettingsField({
  label,
  description,
  children,
  className,
  alignment = "center",
}: SettingsFieldProps) {
  return (
    <div
      className={cn(
        "flex w-full justify-between gap-x-4 p-4",
        alignment === "start" ? "items-start" : "items-center",
        className
      )}
    >
      <div className="shrink min-w-0">
        <div className="text-sm font-medium text-foreground">{label}</div>
        {description && (
          <div className="text-[12px] font-normal text-muted-foreground text-pretty max-w-[280px]">
            {description}
          </div>
        )}
      </div>
      <div className="flex shrink-0">
        <div className="w-[180px]">{children}</div>
      </div>
    </div>
  );
}

// ==================== Export Index ====================

export { TopicSelector } from "./TopicSelector";
export type { TopicSelectorProps, TopicOption } from "./TopicSelector";
export { FieldPathSelector } from "./FieldPathSelector";
export type { FieldPathSelectorProps } from "./FieldPathSelector";
