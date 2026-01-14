"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { SettingsSection } from "./settings-section";

export function BillingSkeleton() {
  return (
    <div className="space-y-4">
      {/* Current Plan Section */}
      <SettingsSection
        title="Current Plan"
        description="Your active subscription plan"
      >
        <div className="flex w-full justify-between items-center p-6 gap-x-20">
          <div className="space-y-2">
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-4 w-48" />
          </div>
          <Skeleton className="h-6 w-16 rounded-full" />
        </div>
      </SettingsSection>

      {/* Billing Information Section */}
      <SettingsSection
        title="Billing Information"
        description="Your billing details and payment schedule"
      >
        <div className="divide-y divide-border">
          {/* Next Billing Date */}
          <div className="flex w-full justify-between items-center p-6 gap-x-20">
            <div className="space-y-1">
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-3.5 w-40" />
            </div>
            <Skeleton className="h-5 w-32" />
          </div>

          {/* Amount */}
          <div className="flex w-full justify-between items-center p-6 gap-x-20">
            <div className="space-y-1">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-3.5 w-36" />
            </div>
            <Skeleton className="h-5 w-20" />
          </div>

          {/* Billing Interval */}
          <div className="flex w-full justify-between items-center p-6 gap-x-20">
            <div className="space-y-1">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-3.5 w-32" />
            </div>
            <Skeleton className="h-5 w-16" />
          </div>
        </div>
      </SettingsSection>

      {/* Manage Subscription Section */}
      <SettingsSection
        title="Manage Subscription"
        description="Update payment methods or cancel your subscription"
      >
        <div className="p-6">
          <Skeleton className="h-9 w-44" />
        </div>
      </SettingsSection>
    </div>
  );
}
