import {
  DiagnosticsDisplay,
  SettingsPanel,
} from "@/components/pages/monitoring/diagnostics";

export default function DiagnosticsSettingsPage() {
  return (
    <DiagnosticsDisplay activeTab="settings">
      <SettingsPanel />
    </DiagnosticsDisplay>
  );
}
