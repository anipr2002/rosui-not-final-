import React from "react";
import {
  LifecycleDisplay,
  SettingsPanel,
} from "@/components/pages/monitoring/lifecycle";

export default function LifecycleSettingsPage() {
  return (
    <LifecycleDisplay activeTab="settings">
      <SettingsPanel />
    </LifecycleDisplay>
  );
}
