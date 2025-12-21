import {
  DiagnosticsDisplay,
  HardwarePanel,
} from "@/components/pages/monitoring/diagnostics";

export default function DiagnosticsHardwarePage() {
  return (
    <DiagnosticsDisplay activeTab="hardware">
      <HardwarePanel />
    </DiagnosticsDisplay>
  );
}
