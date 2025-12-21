import { Scene3DNav } from "@/components/pages/visualization/3d/scene3d-nav";
import { Scene3DCanvas } from "@/components/pages/visualization/3d/scene3d-canvas";

export default function Visualization3DPage() {
  return (
    <div className="flex h-full flex-col">
      <Scene3DNav />
      <div className="flex-1 overflow-hidden">
        <Scene3DCanvas />
      </div>
    </div>
  );
}
