import { LogsNav, LogsSettings } from "@/components/pages/monitoring/logs";

export default function LogsSettingsPage() {
  return (
    <div className="flex flex-col h-full">
      <LogsNav />
      <div className="flex-1 overflow-auto">
        <LogsSettings />
      </div>
    </div>
  );
}
