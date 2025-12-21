import { Scene3DNav } from "@/components/pages/visualization/3d/scene3d-nav";
import { Scene3DSettingsForm } from "@/components/pages/visualization/3d/scene3d-settings-form";

export default function Scene3DSettingsPage() {
  return (
    <div className="flex h-full flex-col">
      <Scene3DNav />
      <div className="flex-1 overflow-auto">
        <div className="flex flex-col items-center w-full px-4 py-6">
          <div className="w-full max-w-4xl space-y-4">
            <div className="mb-6">
              <h1 className="text-2xl font-semibold text-foreground">
                3D Settings
              </h1>
              <p className="text-[13px] text-muted-foreground mt-1">
                Configure the 3D visualization panel appearance and topic
                visibility.
              </p>
            </div>
            <Scene3DSettingsForm />
          </div>
        </div>
      </div>
    </div>
  );
}
