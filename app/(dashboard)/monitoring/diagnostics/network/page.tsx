import {
  DiagnosticsDisplay,
  NetworkPanel,
} from "@/components/pages/monitoring/diagnostics";

export default function DiagnosticsNetworkPage() {
  return (
    <DiagnosticsDisplay activeTab="network">
      <NetworkPanel />
    </DiagnosticsDisplay>
  );
}
