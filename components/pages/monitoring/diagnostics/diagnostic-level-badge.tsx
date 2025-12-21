"use client";

import { cn } from "@/lib/utils";
import { DiagnosticLevel, getLevelName, getLevelColorClasses } from "./types";

interface DiagnosticLevelBadgeProps {
  level: DiagnosticLevel;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export function DiagnosticLevelBadge({
  level,
  size = "md",
  showLabel = true,
  className,
}: DiagnosticLevelBadgeProps) {
  const colors = getLevelColorClasses(level);
  const label = getLevelName(level);

  const sizeClasses = {
    sm: "h-5 px-1.5 text-[10px]",
    md: "h-6 px-2 text-xs",
    lg: "h-7 px-3 text-sm",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center font-medium rounded-md border",
        colors.bg,
        colors.text,
        colors.border,
        sizeClasses[size],
        className
      )}
    >
      {showLabel ? label : <span className="sr-only">{label}</span>}
    </span>
  );
}

// Dot indicator version
interface LevelDotProps {
  level: DiagnosticLevel;
  size?: "sm" | "md" | "lg";
  pulse?: boolean;
  className?: string;
}

export function LevelDot({
  level,
  size = "md",
  pulse = false,
  className,
}: LevelDotProps) {
  const dotColors: Record<DiagnosticLevel, string> = {
    [DiagnosticLevel.OK]: "bg-emerald-500",
    [DiagnosticLevel.WARN]: "bg-amber-500",
    [DiagnosticLevel.ERROR]: "bg-red-500",
    [DiagnosticLevel.STALE]: "bg-gray-400",
  };

  const sizeClasses = {
    sm: "size-2",
    md: "size-3",
    lg: "size-4",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center justify-center rounded-full",
        dotColors[level],
        sizeClasses[size],
        pulse && level === DiagnosticLevel.ERROR && "animate-pulse",
        className
      )}
      title={getLevelName(level)}
    />
  );
}
