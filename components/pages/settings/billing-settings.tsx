"use client";

import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api";
import { SettingsSection } from "./settings-section";
import { SettingsField } from "./settings-field";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CustomerPortalLink } from "@convex-dev/polar/react";
import { format } from "date-fns";
import Link from "next/link";
import {
  CreditCard,
  Calendar,
  DollarSign,
  RefreshCw,
  ExternalLink,
} from "lucide-react";
import { BillingSkeleton } from "./billing-skeleton";

function formatCurrency(amount: number | null, currency: string | null) {
  if (amount === null) return "—";
  const formatter = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "USD",
    minimumFractionDigits: 2,
  });
  // Polar stores amounts in cents
  return formatter.format(amount / 100);
}

function formatInterval(interval: string | null) {
  if (!interval) return "—";
  const intervals: Record<string, string> = {
    day: "Daily",
    week: "Weekly",
    month: "Monthly",
    year: "Yearly",
  };
  return intervals[interval] || interval;
}

function getStatusBadgeVariant(status: string) {
  switch (status) {
    case "active":
      return "default";
    case "canceled":
    case "revoked":
      return "destructive";
    case "past_due":
      return "secondary";
    default:
      return "outline";
  }
}

export function BillingSettings() {
  // TODO: align Convex `api.polar` public surface with billing UI expectations.
  const subscription = useQuery((api.polar as any).getCurrentSubscription);

  // Show skeleton while loading
  if (subscription === undefined) {
    return <BillingSkeleton />;
  }

  // No subscription state
  if (!subscription) {
    return (
      <div className="space-y-4">
        <SettingsSection
          title="Current Plan"
          description="You don't have an active subscription"
        >
          <div className="p-6">
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CreditCard className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="font-medium text-foreground mb-2">
                No Active Subscription
              </h3>
              <p className="text-sm text-muted-foreground mb-6 max-w-sm">
                Subscribe to a plan to unlock premium features and get the most
                out of ROSUI.
              </p>
              <Button asChild>
                <Link href="/pricing">View Pricing Plans</Link>
              </Button>
            </div>
          </div>
        </SettingsSection>
      </div>
    );
  }

  const planName = subscription.product?.name || "Unknown Plan";
  const planDescription = subscription.product?.description || "";
  const nextBillingDate = subscription.currentPeriodEnd
    ? format(new Date(subscription.currentPeriodEnd), "MMMM d, yyyy")
    : "—";
  const amount = formatCurrency(subscription.amount, subscription.currency);
  const interval = formatInterval(subscription.recurringInterval);
  const status = subscription.status;
  const cancelAtPeriodEnd = subscription.cancelAtPeriodEnd;

  return (
    <div className="space-y-4">
      {/* Current Plan Section */}
      <SettingsSection
        title="Current Plan"
        description="Your active subscription plan"
      >
        <div className="p-6">
          <div className="flex w-full justify-between items-start">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <h4 className="text-lg font-semibold">{planName}</h4>
                <Badge variant={getStatusBadgeVariant(status)}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </Badge>
              </div>
              {planDescription && (
                <p className="text-sm text-muted-foreground max-w-md">
                  {planDescription}
                </p>
              )}
              {cancelAtPeriodEnd && (
                <p className="text-sm text-amber-600 mt-2">
                  ⚠️ Your subscription will be canceled at the end of the
                  current billing period.
                </p>
              )}
            </div>
          </div>
        </div>
      </SettingsSection>

      {/* Billing Information Section */}
      <SettingsSection
        title="Billing Information"
        description="Your billing details and payment schedule"
      >
        <SettingsField
          label="Next Billing Date"
          description="When your next payment will be processed"
          alignment="center"
        >
          <div className="flex items-center gap-2 text-sm">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <span>{nextBillingDate}</span>
          </div>
        </SettingsField>

        <SettingsField
          label="Amount"
          description="Your recurring payment amount"
          alignment="center"
        >
          <div className="flex items-center gap-2 text-sm">
            <DollarSign className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium">{amount}</span>
          </div>
        </SettingsField>

        <SettingsField
          label="Billing Cycle"
          description="How often you are billed"
          alignment="center"
        >
          <div className="flex items-center gap-2 text-sm">
            <RefreshCw className="h-4 w-4 text-muted-foreground" />
            <span>{interval}</span>
          </div>
        </SettingsField>
      </SettingsSection>

      {/* Manage Subscription Section */}
      <SettingsSection
        title="Manage Subscription"
        description="Update payment methods, change plans, or cancel your subscription"
      >
        <div className="p-6">
          <CustomerPortalLink
            polarApi={{
              generateCustomerPortalUrl: (api.polar as any).generateCustomerPortalUrl,
            }}
          >
            <Button variant="outline" className="gap-2">
              <ExternalLink className="h-4 w-4" />
              Manage Subscription
            </Button>
          </CustomerPortalLink>
        </div>
      </SettingsSection>
    </div>
  );
}
