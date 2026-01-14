"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { SettingsSection } from "./settings-section";
import { SettingsField, SettingsAvatarField } from "./settings-field";

export function AccountSkeleton() {
  return (
    <div className="space-y-4">
      {/* General Section */}
      <SettingsSection
        title="General"
        description="General settings related to your profile."
      >
        {/* Name Field */}
        <SettingsField
          label="Name"
          description="Your full name."
          htmlFor="name"
          isFirst
        >
          <Skeleton className="h-8 w-full" />
        </SettingsField>

        {/* Username Field */}
        <SettingsField
          label="Username"
          description="Your unique username."
          htmlFor="username"
        >
          <Skeleton className="h-8 w-full" />
        </SettingsField>

        {/* Email Field */}
        <SettingsField
          label="Email"
          description="The email address used for authentication and notifications."
          htmlFor="email"
        >
          <Skeleton className="h-8 w-full" />
        </SettingsField>

        {/* Profile Photo Field */}
        <SettingsAvatarField
          label="Profile photo"
          description="Used for attribution on deployments and other events."
        >
          <div className="flex items-center gap-6">
            <Skeleton className="size-20 rounded-full" />
            <Skeleton className="h-9 w-28" />
          </div>
        </SettingsAvatarField>
      </SettingsSection>

      {/* Danger Section */}
      <SettingsSection
        title="Danger"
        description="Destructive settings that cannot be undone."
        className="bg-red-50/50 dark:bg-red-950/20 text-destructive"
      >
        <div className="flex items-center justify-between px-6 py-4">
          <div className="space-y-1">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-64" />
          </div>
          <Skeleton className="h-9 w-32" />
        </div>
      </SettingsSection>
    </div>
  );
}
