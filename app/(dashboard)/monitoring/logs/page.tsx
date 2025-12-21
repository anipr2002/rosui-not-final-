import { LogsNav, LogsDisplay } from "@/components/pages/monitoring/logs";

export default function LogsPage() {
  return (
    <div className="flex flex-col h-full">
      <LogsNav />
      <div className="flex-1 overflow-hidden">
        <LogsDisplay />
      </div>
    </div>
  );
}
