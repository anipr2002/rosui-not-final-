import { Suspense } from "react";
import { AccountSettings, AccountSkeleton } from "@/components/pages/settings";

export default function SettingsPage() {
  return (
    <div className="flex flex-col items-center w-full px-4 py-6">
      <div className="w-full max-w-4xl">
        <h1 className="text-2xl font-semibold mb-6">Account Settings</h1>
        <Suspense fallback={<AccountSkeleton />}>
          <AccountSettings />
        </Suspense>
      </div>
    </div>
  );
}
