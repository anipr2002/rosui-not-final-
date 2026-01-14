import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Box, Plus, Trash2 } from "lucide-react";
import { SettingsSection } from "@/components/pages/rosbag/settings/settings-section";
import type {
  URDFLayerConfig,
  URDFSourceType,
  URDFGeometryType,
} from "@/lib/3d/types";

export function URDFSettingsPanel({
  layers,
  onAddLayer,
  onUpdateLayer,
  onRemoveLayer,
  onToggleEnabled,
}: {
  layers: URDFLayerConfig[];
  onAddLayer: () => void;
  onUpdateLayer: (
    id: string,
    updates: Partial<Omit<URDFLayerConfig, "id">>
  ) => void;
  onRemoveLayer: (id: string) => void;
  onToggleEnabled: (id: string) => void;
}) {
  return (
    <SettingsSection
      title="URDF Layers"
      description="Load robot models from URDF files. Supports HTTP URLs and local files via HTTP server."
    >
      <div className="p-4">
        <Button
          variant="outline"
          size="sm"
          onClick={onAddLayer}
          className="mb-4"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add URDF Layer
        </Button>
      </div>

      {layers.length > 0 ? (
        <Accordion type="multiple" className="w-full">
          {layers.map((layer, index) => (
            <AccordionItem key={layer.id} value={layer.id}>
              <AccordionTrigger className="px-4">
                <div className="flex items-center gap-3">
                  <Switch
                    checked={layer.enabled}
                    onCheckedChange={() => onToggleEnabled(layer.id)}
                    onClick={(e) => e.stopPropagation()}
                  />
                  <Box className="h-4 w-4" />
                  <span>URDF Layer {index + 1}</span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4 space-y-4">
                {/* Source Type */}
                <div className="space-y-2">
                  <Label className="text-sm">Source Type</Label>
                  <Select
                    value={layer.sourceType}
                    onValueChange={(value: URDFSourceType) =>
                      onUpdateLayer(layer.id, { sourceType: value })
                    }
                  >
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="url">
                        URL (http/https/package://)
                      </SelectItem>
                      <SelectItem value="parameter">ROS Parameter</SelectItem>
                      <SelectItem value="topic">ROS Topic</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* URL Input */}
                {layer.sourceType === "url" && (
                  <div className="space-y-2">
                    <Label className="text-sm">URDF URL</Label>
                    <Input
                      type="text"
                      placeholder="http://localhost:8080/my_robot/urdf/robot.urdf"
                      value={layer.url}
                      onChange={(e) =>
                        onUpdateLayer(layer.id, { url: e.target.value })
                      }
                      className="h-8 text-sm"
                    />
                  </div>
                )}

                {/* Parameter Input */}
                {layer.sourceType === "parameter" && (
                  <div className="space-y-2">
                    <Label className="text-sm">Parameter Name</Label>
                    <Input
                      type="text"
                      placeholder="/robot_description"
                      value={layer.parameter}
                      onChange={(e) =>
                        onUpdateLayer(layer.id, { parameter: e.target.value })
                      }
                      className="h-8 text-sm"
                    />
                  </div>
                )}

                {/* Topic Input */}
                {layer.sourceType === "topic" && (
                  <div className="space-y-2">
                    <Label className="text-sm">Topic Name</Label>
                    <Input
                      type="text"
                      placeholder="/robot_description"
                      value={layer.topic}
                      onChange={(e) =>
                        onUpdateLayer(layer.id, { topic: e.target.value })
                      }
                      className="h-8 text-sm"
                    />
                  </div>
                )}

                {/* Asset Base URL */}
                <div className="space-y-2">
                  <Label className="text-sm">Asset Base URL</Label>
                  <Input
                    type="text"
                    placeholder="http://localhost:8080"
                    value={layer.assetBaseUrl}
                    onChange={(e) =>
                      onUpdateLayer(layer.id, { assetBaseUrl: e.target.value })
                    }
                    className="h-8 text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    Base URL for resolving package:// paths
                  </p>
                </div>

                {/* Geometry Type */}
                <div className="space-y-2">
                  <Label className="text-sm">Geometry Type</Label>
                  <Select
                    value={layer.geometryType}
                    onValueChange={(value: URDFGeometryType) =>
                      onUpdateLayer(layer.id, { geometryType: value })
                    }
                  >
                    <SelectTrigger className="h-8 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">
                        Auto (visual, fallback to collision)
                      </SelectItem>
                      <SelectItem value="visual">Visual only</SelectItem>
                      <SelectItem value="collision">Collision only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Opacity */}
                <div className="space-y-2">
                  <Label className="text-sm">Opacity</Label>
                  <Input
                    type="number"
                    min={0}
                    max={1}
                    step={0.1}
                    value={layer.opacity}
                    onChange={(e) =>
                      onUpdateLayer(layer.id, {
                        opacity: parseFloat(e.target.value) || 1,
                      })
                    }
                    className="h-8 text-sm"
                  />
                </div>

                {/* Joint State Topic */}
                <div className="space-y-2">
                  <Label className="text-sm">
                    Joint State Topic (Optional)
                  </Label>
                  <Input
                    type="text"
                    placeholder="/joint_states"
                    value={layer.jointStateTopic}
                    onChange={(e) =>
                      onUpdateLayer(layer.id, {
                        jointStateTopic: e.target.value,
                      })
                    }
                    className="h-8 text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    For articulated robots. Leave empty for mobile robots.
                  </p>
                </div>

                {/* Delete Button */}
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => onRemoveLayer(layer.id)}
                  className="w-full"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Remove Layer
                </Button>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      ) : (
        <div className="p-6 text-center text-sm text-muted-foreground">
          No URDF layers configured. Click &quot;Add URDF Layer&quot; to load a
          robot model.
        </div>
      )}
    </SettingsSection>
  );
}
