"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SettingsSectionProps {
  title: string;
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
        "rounded-xl bg-[#f9f9fb] dark:bg-sidebar p-1 shadow-inner",
        className
      )}
      data-slot="settings-section"
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-6 py-4"
        data-slot="header"
      >
        <div className="space-y-1">
          <h3 className="font-medium text-foreground">{title}</h3>
          {description && (
            <p
              className="w-full text-[13px] text-pretty text-muted-foreground"
              data-slot="description"
            >
              {description}
            </p>
          )}
        </div>
      </div>

      {/* Content Card */}
      <div
        className="divide-y divide-border rounded-lg bg-background shadow-sm border"
        data-slot="content"
      >
        {children}
      </div>
    </div>
  );
}
