"use client";

import React from "react";
import { cn } from "@/lib/utils";

interface SettingsFieldProps {
  label: string;
  description?: string;
  htmlFor?: string;
  children: React.ReactNode;
  className?: string;
  isFirst?: boolean;
  alignment?: "start" | "center";
}

export function SettingsField({
  label,
  description,
  htmlFor,
  children,
  className,
  isFirst = false,
  alignment = "start",
}: SettingsFieldProps) {
  return (
    <div
      className={cn(
        "scroll-my-[140px] flex w-full justify-between p-6 gap-x-20 gap-y-8",
        alignment === "center" ? "items-center" : "items-start",
        isFirst && "border-none pb-0",
        className
      )}
      data-slot="field"
    >
      {/* Label Section */}
      <label
        data-slot="label"
        htmlFor={htmlFor}
        className="font-medium select-none shrink text-foreground"
      >
        {label}
        {description && (
          <p
            data-slot="description"
            className="text-[13px] mt-1 max-w-[490px] font-normal text-pretty text-muted-foreground"
          >
            {description}
          </p>
        )}
      </label>

      {/* Control Section */}
      <div className="flex grow justify-end items-end">
        <div className="w-[260px]">{children}</div>
      </div>
    </div>
  );
}

interface SettingsAvatarFieldProps {
  label: string;
  description?: string;
  children: React.ReactNode;
  className?: string;
}

export function SettingsAvatarField({
  label,
  description,
  children,
  className,
}: SettingsAvatarFieldProps) {
  return (
    <div
      className={cn(
        "scroll-my-[140px] flex w-full justify-between p-6 items-center gap-x-20 gap-y-8",
        className
      )}
      data-slot="field"
    >
      {/* Label Section */}
      <label
        data-slot="label"
        htmlFor="avatar"
        className="font-medium select-none shrink text-foreground w-full"
      >
        {label}
        {description && (
          <p
            data-slot="description"
            className="text-[13px] mt-1 max-w-[490px] font-normal text-pretty text-muted-foreground"
          >
            {description}
          </p>
        )}
      </label>

      {/* Control Section */}
      <div className="flex grow justify-end items-center">{children}</div>
    </div>
  );
}
