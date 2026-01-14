import { Scene3DNav } from "@/components/pages/visualization/3d/scene3d-nav";
import { Scene3DCanvas } from "@/components/pages/visualization/3d/scene3d-canvas";

function Scene3DHeader() {
  return (
    <div className="bg-background border-b border-border">
      <div className="px-6 py-4 flex items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="text-foreground font-medium">3D Visualization</div>
          <div className="text-[13px] text-muted-foreground text-pretty max-w-[720px]">
            Display raw and compressed ROS2 images. Supports rqt_graph, rviz2,
            map/tf, and compressed formats (.JPEG, PNG, WebP). Use the toolbar
            to fit, rotate, and zoom.
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Visualization3DPage() {
  return (
    <div className="flex h-full flex-col">
      <Scene3DNav />
      <Scene3DHeader />
      <div className="flex-1 overflow-hidden">
        <Scene3DCanvas />
      </div>
    </div>
  );
}
