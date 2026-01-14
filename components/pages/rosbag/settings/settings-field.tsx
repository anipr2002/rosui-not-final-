"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SettingsFieldProps {
  label: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
  isFirst?: boolean;
  alignment?: "start" | "center";
}

export function SettingsField({
  label,
  description,
  children,
  className,
  isFirst,
  alignment = "center",
}: SettingsFieldProps) {
  return (
    <div
      className={cn(
        "flex w-full justify-between gap-x-20 p-6",
        alignment === "start" ? "items-start" : "items-center",
        className
      )}
    >
      <div className="shrink">
        <div className="text-sm font-medium text-foreground">{label}</div>
        {description && (
          <div className="text-[13px] font-normal text-muted-foreground text-pretty max-w-[490px]">
            {description}
          </div>
        )}
      </div>
      <div className="flex grow justify-end">
        <div className="w-[260px]">{children}</div>
      </div>
    </div>
  );
}
