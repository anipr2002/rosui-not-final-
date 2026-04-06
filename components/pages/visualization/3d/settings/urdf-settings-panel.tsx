import { useCallback, useRef } from "react";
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
import { Box, Plus, Trash2, Upload, FolderOpen, X, FileText } from "lucide-react";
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
  const handleUrdfFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>, layerId: string) => {
      const file = e.target.files?.[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        onUpdateLayer(layerId, {
          urdfFileContent: reader.result as string,
          urdfFileName: file.name,
        });
      };
      reader.readAsText(file);
    },
    [onUpdateLayer]
  );

  const handleMeshFilesChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>, layerId: string, layer: URDFLayerConfig) => {
      const files = e.target.files;
      if (!files || files.length === 0) return;

      // Revoke previous blob URLs if any
      if (layer.meshBlobUrls) {
        Object.values(layer.meshBlobUrls).forEach((url) =>
          URL.revokeObjectURL(url)
        );
      }

      const meshExtensions = [".stl", ".dae", ".obj", ".STL", ".DAE", ".OBJ"];
      const blobUrls: Record<string, string> = {};

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const ext = file.name.substring(file.name.lastIndexOf("."));
        if (!meshExtensions.includes(ext)) continue;

        const blobUrl = URL.createObjectURL(file);
        // Use webkitRelativePath (folder upload) or just name (multi-file)
        const relativePath = file.webkitRelativePath || file.name;
        blobUrls[relativePath] = blobUrl;

        // Also index by just filename for fallback matching
        blobUrls[file.name] = blobUrl;
      }

      onUpdateLayer(layerId, { meshBlobUrls: blobUrls });
    },
    [onUpdateLayer]
  );

  const handleClearFiles = useCallback(
    (layerId: string, layer: URDFLayerConfig) => {
      if (layer.meshBlobUrls) {
        // Deduplicate blob URLs before revoking (same URL may appear under multiple keys)
        const uniqueUrls = new Set(Object.values(layer.meshBlobUrls));
        uniqueUrls.forEach((url) => URL.revokeObjectURL(url));
      }
      onUpdateLayer(layerId, {
        urdfFileContent: undefined,
        urdfFileName: undefined,
        meshBlobUrls: undefined,
      });
    },
    [onUpdateLayer]
  );

  const handleRemoveLayer = useCallback(
    (id: string) => {
      const layer = layers.find((l) => l.id === id);
      if (layer?.meshBlobUrls) {
        const uniqueUrls = new Set(Object.values(layer.meshBlobUrls));
        uniqueUrls.forEach((url) => URL.revokeObjectURL(url));
      }
      onRemoveLayer(id);
    },
    [layers, onRemoveLayer]
  );

  const meshFileCount = (layer: URDFLayerConfig) => {
    if (!layer.meshBlobUrls) return 0;
    // Count unique blob URLs (not keys, since we index by both path and filename)
    return new Set(Object.values(layer.meshBlobUrls)).size;
  };

  return (
    <SettingsSection
      title="URDF Layers"
      description="Load robot models from URDF files. Supports HTTP URLs, ROS parameters, topics, and local file uploads."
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
                      <SelectItem value="file">File Upload</SelectItem>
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

                {/* File Upload */}
                {layer.sourceType === "file" && (
                  <div className="space-y-4">
                    {/* URDF File */}
                    <div className="space-y-2">
                      <Label className="text-sm">URDF File</Label>
                      {layer.urdfFileName ? (
                        <div className="flex items-center gap-2 rounded-md border border-border bg-muted/50 px-3 py-2">
                          <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span className="text-sm truncate flex-1">
                            {layer.urdfFileName}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() =>
                              onUpdateLayer(layer.id, {
                                urdfFileContent: undefined,
                                urdfFileName: undefined,
                              })
                            }
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 py-3 text-sm text-muted-foreground hover:border-primary/50 hover:bg-muted/50 transition-colors">
                          <Upload className="h-4 w-4" />
                          <span>Choose URDF file...</span>
                          <input
                            type="file"
                            accept=".urdf,.xacro,.xml"
                            className="hidden"
                            onChange={(e) =>
                              handleUrdfFileChange(e, layer.id)
                            }
                          />
                        </label>
                      )}
                    </div>

                    {/* Mesh Files */}
                    <div className="space-y-2">
                      <Label className="text-sm">
                        Mesh Files (Optional)
                      </Label>
                      <p className="text-xs text-muted-foreground">
                        Upload the folder containing STL/DAE mesh files
                        referenced by the URDF.
                      </p>
                      {meshFileCount(layer) > 0 ? (
                        <div className="flex items-center gap-2 rounded-md border border-border bg-muted/50 px-3 py-2">
                          <FolderOpen className="h-4 w-4 text-muted-foreground shrink-0" />
                          <span className="text-sm flex-1">
                            {meshFileCount(layer)} mesh file
                            {meshFileCount(layer) !== 1 ? "s" : ""} loaded
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-6 w-6 p-0"
                            onClick={() => {
                              if (layer.meshBlobUrls) {
                                const uniqueUrls = new Set(
                                  Object.values(layer.meshBlobUrls)
                                );
                                uniqueUrls.forEach((url) =>
                                  URL.revokeObjectURL(url)
                                );
                              }
                              onUpdateLayer(layer.id, {
                                meshBlobUrls: undefined,
                              });
                            }}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <label className="flex cursor-pointer items-center gap-2 rounded-md border border-dashed border-border px-3 py-3 text-sm text-muted-foreground hover:border-primary/50 hover:bg-muted/50 transition-colors">
                          <FolderOpen className="h-4 w-4" />
                          <span>Choose mesh folder...</span>
                          <input
                            type="file"
                            className="hidden"
                            multiple
                            onChange={(e) =>
                              handleMeshFilesChange(e, layer.id, layer)
                            }
                            {...({ webkitdirectory: "", directory: "" } as any)}
                          />
                        </label>
                      )}
                    </div>

                    {/* Clear All */}
                    {(layer.urdfFileName || meshFileCount(layer) > 0) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleClearFiles(layer.id, layer)}
                        className="w-full"
                      >
                        <X className="h-4 w-4 mr-2" />
                        Clear All Files
                      </Button>
                    )}
                  </div>
                )}

                {/* Asset Base URL - hide for file uploads */}
                {layer.sourceType !== "file" && (
                  <div className="space-y-2">
                    <Label className="text-sm">Asset Base URL</Label>
                    <Input
                      type="text"
                      placeholder="http://localhost:8080"
                      value={layer.assetBaseUrl}
                      onChange={(e) =>
                        onUpdateLayer(layer.id, {
                          assetBaseUrl: e.target.value,
                        })
                      }
                      className="h-8 text-sm"
                    />
                    <p className="text-xs text-muted-foreground">
                      Base URL for resolving package:// paths
                    </p>
                  </div>
                )}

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

                {/* Frame Axes */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-sm">Show Frame Axes</Label>
                    <Switch
                      checked={layer.showFrameAxes}
                      onCheckedChange={(checked) =>
                        onUpdateLayer(layer.id, { showFrameAxes: checked })
                      }
                    />
                  </div>
                  {layer.showFrameAxes && (
                    <div className="space-y-2">
                      <Label className="text-sm">Axes Scale</Label>
                      <Input
                        type="number"
                        min={0.01}
                        max={2}
                        step={0.05}
                        value={layer.frameAxesScale}
                        onChange={(e) =>
                          onUpdateLayer(layer.id, {
                            frameAxesScale:
                              parseFloat(e.target.value) || 0.2,
                          })
                        }
                        className="h-8 text-sm"
                      />
                    </div>
                  )}
                </div>

                {/* Delete Button */}
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => handleRemoveLayer(layer.id)}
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
