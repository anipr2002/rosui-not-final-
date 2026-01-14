import { SettingsNav } from "@/components/pages/settings/settings-nav";

export default function SettingsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col">
      <SettingsNav />
      <div className="flex-1">{children}</div>
    </div>
  );
}
