"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { DiagnosticLevel, getLevelColorClasses } from "./types";
import { LevelDot } from "./diagnostic-level-badge";

interface StatusCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  level?: DiagnosticLevel;
  icon?: React.ReactNode;
  className?: string;
}

export function StatusCard({
  title,
  value,
  subtitle,
  level,
  icon,
  className,
}: StatusCardProps) {
  const colors = level !== undefined ? getLevelColorClasses(level) : null;

  return (
    // Outer container with double-border effect
    <div
      className={cn(
        "bg-[#f9f9fb] dark:bg-sidebar rounded-xl p-1 shadow-inner",
        className
      )}
    >
      {/* Inner card container with level color */}
      <div
        className={cn(
          "rounded-lg overflow-hidden min-h-[60px] flex items-center justify-center",
          colors ? cn(colors.bg, colors.border, "border") : "bg-background"
        )}
      >
        {level !== undefined && <LevelDot level={level} pulse size="lg" />}
        {icon && !level && (
          <span className="text-muted-foreground">{icon}</span>
        )}
      </div>

      {/* Footer with title and value */}
      <div className="px-3 py-2 flex justify-between items-center">
        <div className="flex flex-col">
          <span
            className={cn(
              "text-sm font-medium",
              colors ? colors.text : "text-foreground"
            )}
          >
            {title}
          </span>
          {subtitle && (
            <span className="text-xs text-muted-foreground">{subtitle}</span>
          )}
        </div>
        <span
          className={cn(
            "text-2xl font-semibold tabular-nums",
            colors ? colors.text : "text-foreground"
          )}
        >
          {value}
        </span>
      </div>
    </div>
  );
}

// Grid layout for status cards
interface StatusCardGridProps {
  children: React.ReactNode;
  className?: string;
}

export function StatusCardGrid({ children, className }: StatusCardGridProps) {
  return (
    <div className={cn("grid grid-cols-2 md:grid-cols-4 gap-4", className)}>
      {children}
    </div>
  );
}
