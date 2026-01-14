import { Suspense } from "react";
import { BillingSettings, BillingSkeleton } from "@/components/pages/settings";

export default function BillingPage() {
  return (
    <div className="flex flex-col items-center w-full px-4 py-6">
      <div className="w-full max-w-4xl">
        <h1 className="text-2xl font-semibold mb-6">Billing</h1>
        <Suspense fallback={<BillingSkeleton />}>
          <BillingSettings />
        </Suspense>
      </div>
    </div>
  );
}
