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
        "bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner",
        className
      )}
    >
      <div className="px-6 py-4">
        <div className="text-foreground font-medium">{title}</div>
        {description && (
          <div className="text-[13px] text-muted-foreground text-pretty max-w-[490px]">
            {description}
          </div>
        )}
      </div>
      <div className="bg-background rounded-lg shadow-sm divide-y divide-border">
        {children}
      </div>
    </div>
  );
}
