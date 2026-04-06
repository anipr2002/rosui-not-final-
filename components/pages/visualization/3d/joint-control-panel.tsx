"use client";

import { useCallback, useMemo, useState } from "react";
import { useScene3DStore } from "@/lib/stores/scene3dStore";
import { cn } from "@/lib/utils";
import { ChevronDown, ChevronUp, SlidersHorizontal, RotateCcw } from "lucide-react";

// ==================== URDF Joint Parsing ====================

interface UrdfJointInfo {
  name: string;
  type: string; // revolute, continuous, prismatic, fixed
  lower: number;
  upper: number;
}

function parseUrdfJoints(urdfXml: string): UrdfJointInfo[] {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(urdfXml, "text/xml");
    const robotEl = doc.querySelector("robot");
    if (!robotEl) return [];

    const joints: UrdfJointInfo[] = [];
    const jointEls = robotEl.querySelectorAll("joint");

    for (const el of jointEls) {
      const name = el.getAttribute("name");
      const type = el.getAttribute("type") || "fixed";
      if (!name) continue;

      // Skip fixed joints
      if (type === "fixed") continue;

      const limitEl = el.querySelector("limit");
      let lower = 0;
      let upper = 0;

      if (type === "continuous") {
        lower = -Math.PI;
        upper = Math.PI;
      } else if (limitEl) {
        lower = parseFloat(limitEl.getAttribute("lower") || "0");
        upper = parseFloat(limitEl.getAttribute("upper") || "0");
      }

      joints.push({ name, type, lower, upper });
    }

    return joints;
  } catch {
    return [];
  }
}

// ==================== Slider Component ====================

function JointSlider({
  joint,
  value,
  onChange,
}: {
  joint: UrdfJointInfo;
  value: number;
  onChange: (value: number) => void;
}) {
  const range = joint.upper - joint.lower;
  const progress = range > 0 ? ((value - joint.lower) / range) * 100 : 50;

  const displayValue =
    joint.type === "prismatic"
      ? `${value.toFixed(3)} m`
      : `${((value * 180) / Math.PI).toFixed(1)}\u00B0`;

  return (
    <div className="group">
      <div
        className={cn(
          "relative rounded-lg overflow-hidden",
          "bg-white/5 hover:bg-white/8 transition-colors"
        )}
      >
        {/* Progress bar background */}
        <div
          className="absolute inset-0 bg-white/[0.07] rounded-lg"
          style={{ width: `${progress}%` }}
        />

        {/* Content */}
        <div className="relative flex items-center justify-between px-3 py-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[11px] text-white/70 font-mono truncate">
              {joint.name}
            </span>
          </div>
          <span className="text-[11px] text-white/50 font-mono tabular-nums shrink-0 ml-2">
            {displayValue}
          </span>
        </div>

        {/* Invisible range input overlay */}
        <input
          type="range"
          min={joint.lower}
          max={joint.upper}
          step={(joint.upper - joint.lower) / 200 || 0.01}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
        />
      </div>
    </div>
  );
}

// ==================== Main Panel ====================

export function JointControlPanel() {
  const urdfLayers = useScene3DStore((s) => s.urdfLayers);
  const updateUrdfLayer = useScene3DStore((s) => s.updateUrdfLayer);

  const [isExpanded, setIsExpanded] = useState(false);

  // Collect joints from all enabled URDF layers that have content
  const layerJoints = useMemo(() => {
    const result: Array<{
      layerId: string;
      layerIndex: number;
      joints: UrdfJointInfo[];
      manualValues: Record<string, number>;
    }> = [];

    urdfLayers.forEach((layer, index) => {
      if (!layer.enabled || !layer.urdfFileContent) return;

      const joints = parseUrdfJoints(layer.urdfFileContent);
      if (joints.length === 0) return;

      result.push({
        layerId: layer.id,
        layerIndex: index,
        joints,
        manualValues: layer.manualJointValues || {},
      });
    });

    return result;
  }, [urdfLayers]);

  const totalJoints = layerJoints.reduce(
    (sum, l) => sum + l.joints.length,
    0
  );

  const handleJointChange = useCallback(
    (layerId: string, jointName: string, value: number) => {
      const layer = urdfLayers.find((l) => l.id === layerId);
      const currentValues = layer?.manualJointValues || {};
      updateUrdfLayer(layerId, {
        manualJointValues: { ...currentValues, [jointName]: value },
      });
    },
    [urdfLayers, updateUrdfLayer]
  );

  const handleResetAll = useCallback(
    (layerId: string, joints: UrdfJointInfo[]) => {
      const resetValues: Record<string, number> = {};
      for (const j of joints) {
        resetValues[j.name] = 0;
      }
      updateUrdfLayer(layerId, { manualJointValues: resetValues });
    },
    [updateUrdfLayer]
  );

  // Don't show if no movable joints
  if (totalJoints === 0) return null;

  // Collapsed pill
  if (!isExpanded) {
    return (
      <div className="absolute top-4 left-4 z-10">
        <button
          onClick={() => setIsExpanded(true)}
          className={cn(
            "flex items-center gap-1.5 rounded-lg px-2.5 py-1.5",
            "bg-black/60 text-white text-xs backdrop-blur-sm",
            "hover:bg-black/70 transition-colors",
            "border border-white/10"
          )}
        >
          <SlidersHorizontal className="h-3 w-3" />
          <span>Joints</span>
          <span className="text-white/50 font-mono">({totalJoints})</span>
          <ChevronUp className="h-3 w-3 text-white/50" />
        </button>
      </div>
    );
  }

  // Expanded panel
  return (
    <div className="absolute top-4 left-4 z-10">
      <div
        className={cn(
          "rounded-lg border border-white/10 bg-black/80 backdrop-blur-md",
          "overflow-hidden shadow-lg"
        )}
        style={{ width: 300, maxHeight: 400 }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
          <div className="flex items-center gap-1.5 text-xs text-white">
            <SlidersHorizontal className="h-3 w-3" />
            <span>Joint Control</span>
            <span className="text-white/50 font-mono">({totalJoints})</span>
          </div>
          <button
            onClick={() => setIsExpanded(false)}
            className="text-white/50 hover:text-white transition-colors"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Joint sliders */}
        <div className="overflow-y-auto" style={{ maxHeight: 360 }}>
          {layerJoints.map(({ layerId, layerIndex, joints, manualValues }) => (
            <div key={layerId}>
              {/* Layer header (only if multiple layers) */}
              {layerJoints.length > 1 && (
                <div className="flex items-center justify-between px-3 py-1.5 bg-white/5">
                  <span className="text-[10px] text-white/40 uppercase tracking-wide">
                    Layer {layerIndex + 1}
                  </span>
                  <button
                    onClick={() => handleResetAll(layerId, joints)}
                    className="text-white/30 hover:text-white/60 transition-colors"
                    title="Reset all joints"
                  >
                    <RotateCcw className="h-3 w-3" />
                  </button>
                </div>
              )}

              {/* Reset button for single layer */}
              {layerJoints.length === 1 && (
                <div className="flex justify-end px-3 pt-1.5">
                  <button
                    onClick={() => handleResetAll(layerId, joints)}
                    className="flex items-center gap-1 text-[10px] text-white/30 hover:text-white/60 transition-colors"
                    title="Reset all joints"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    <span>Reset</span>
                  </button>
                </div>
              )}

              <div className="px-2 py-1.5 space-y-1">
                {joints.map((joint) => (
                  <JointSlider
                    key={joint.name}
                    joint={joint}
                    value={manualValues[joint.name] ?? 0}
                    onChange={(v) =>
                      handleJointChange(layerId, joint.name, v)
                    }
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
