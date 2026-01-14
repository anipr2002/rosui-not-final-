"use client";

import React, { useMemo, useRef, useState, useEffect } from "react";
import { SettingsSection } from "@/components/pages/rosbag/settings/settings-section";
import { SettingsField } from "@/components/pages/rosbag/settings/settings-field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { UnsavedChangesBar } from "@/components/misc-components/unsaved-changes-bar";
import {
  useImageStore,
  DEFAULT_IMAGE_SETTINGS,
  type ColorMapType,
  type ColorModeType,
  type RotationType,
} from "@/lib/stores/imageStore";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import type { MessagePriority } from "@/lib/types";

export function ImageSettings() {
  const settings = useImageStore((s) => s.settings);
  const setSettings = useImageStore((s) => s.setSettings);
  const availableTopics = useImageStore((s) => s.availableTopics);
  const setAvailableTopics = useImageStore((s) => s.setAvailableTopics);
  const connectionState = useConnectionStore((s) => s.connectionState);

  // Local state for unsaved changes tracking
  const [localTopic, setLocalTopic] = useState(settings.imageTopic);
  const [localMessageType, setLocalMessageType] = useState(
    settings.messageType
  );
  const [localFlipH, setLocalFlipH] = useState(settings.flipHorizontal);
  const [localFlipV, setLocalFlipV] = useState(settings.flipVertical);
  const [localRotation, setLocalRotation] = useState(settings.rotation);
  const [localColorMode, setLocalColorMode] = useState(settings.colorMode);
  const [localColorMap, setLocalColorMap] = useState(settings.colorMap);
  const [localMinValue, setLocalMinValue] = useState(settings.minValue);
  const [localMaxValue, setLocalMaxValue] = useState(settings.maxValue);
  const [localThrottleRate, setLocalThrottleRate] = useState(
    settings.throttleRate
  );
  const [localPriority, setLocalPriority] = useState(settings.priority);
  const [localShowInspector, setLocalShowInspector] = useState(
    settings.showInspector
  );
  const [localShowControls, setLocalShowControls] = useState(
    settings.showControls
  );

  const [isSaving, setIsSaving] = useState(false);

  // Initial values for reset
  const initialRef = useRef({
    topic: settings.imageTopic,
    messageType: settings.messageType,
    flipH: settings.flipHorizontal,
    flipV: settings.flipVertical,
    rotation: settings.rotation,
    colorMode: settings.colorMode,
    colorMap: settings.colorMap,
    minValue: settings.minValue,
    maxValue: settings.maxValue,
    throttleRate: settings.throttleRate,
    priority: settings.priority,
    showInspector: settings.showInspector,
    showControls: settings.showControls,
  });

  // Fetch available image topics
  useEffect(() => {
    if (!connectionState.isConnected) return;

    const fetchTopics = async () => {
      try {
        const result = await connectionManager.getTopics("primary");
        const imageTopics = result.topics
          .map((topic, i) => ({ topic, type: result.types[i] }))
          .filter(
            (t) =>
              t.type === "sensor_msgs/msg/Image" ||
              t.type === "sensor_msgs/msg/CompressedImage" ||
              t.type === "sensor_msgs/Image" ||
              t.type === "sensor_msgs/CompressedImage"
          );
        setAvailableTopics(imageTopics);
      } catch (err) {
        console.error("Failed to fetch topics:", err);
      }
    };

    fetchTopics();
  }, [connectionState.isConnected, setAvailableTopics]);

  // Check if there are unsaved changes
  const hasChanges = useMemo(() => {
    const initial = initialRef.current;
    return (
      localTopic !== initial.topic ||
      localMessageType !== initial.messageType ||
      localFlipH !== initial.flipH ||
      localFlipV !== initial.flipV ||
      localRotation !== initial.rotation ||
      localColorMode !== initial.colorMode ||
      localColorMap !== initial.colorMap ||
      localMinValue !== initial.minValue ||
      localMaxValue !== initial.maxValue ||
      localThrottleRate !== initial.throttleRate ||
      localPriority !== initial.priority ||
      localShowInspector !== initial.showInspector ||
      localShowControls !== initial.showControls
    );
  }, [
    localTopic,
    localMessageType,
    localFlipH,
    localFlipV,
    localRotation,
    localColorMode,
    localColorMap,
    localMinValue,
    localMaxValue,
    localThrottleRate,
    localPriority,
    localShowInspector,
    localShowControls,
  ]);

  function handleReset() {
    const initial = initialRef.current;
    setLocalTopic(initial.topic);
    setLocalMessageType(initial.messageType);
    setLocalFlipH(initial.flipH);
    setLocalFlipV(initial.flipV);
    setLocalRotation(initial.rotation);
    setLocalColorMode(initial.colorMode);
    setLocalColorMap(initial.colorMap);
    setLocalMinValue(initial.minValue);
    setLocalMaxValue(initial.maxValue);
    setLocalThrottleRate(initial.throttleRate);
    setLocalPriority(initial.priority);
    setLocalShowInspector(initial.showInspector);
    setLocalShowControls(initial.showControls);
  }

  async function handleSave() {
    setIsSaving(true);
    try {
      setSettings({
        imageTopic: localTopic,
        messageType: localMessageType,
        flipHorizontal: localFlipH,
        flipVertical: localFlipV,
        rotation: localRotation,
        colorMode: localColorMode,
        colorMap: localColorMap,
        minValue: localMinValue,
        maxValue: localMaxValue,
        throttleRate: localThrottleRate,
        priority: localPriority,
        showInspector: localShowInspector,
        showControls: localShowControls,
      });

      // Update initial values
      initialRef.current = {
        topic: localTopic,
        messageType: localMessageType,
        flipH: localFlipH,
        flipV: localFlipV,
        rotation: localRotation,
        colorMode: localColorMode,
        colorMap: localColorMap,
        minValue: localMinValue,
        maxValue: localMaxValue,
        throttleRate: localThrottleRate,
        priority: localPriority,
        showInspector: localShowInspector,
        showControls: localShowControls,
      };
    } finally {
      setIsSaving(false);
    }
  }

  // Handle topic selection
  const handleTopicChange = (topic: string) => {
    setLocalTopic(topic);
    const topicInfo = availableTopics.find((t) => t.topic === topic);
    if (topicInfo) {
      setLocalMessageType(
        topicInfo.type as
          | "sensor_msgs/msg/Image"
          | "sensor_msgs/msg/CompressedImage"
      );
    }
  };

  return (
    <>
      <div className="space-y-4">
        <SettingsSection
          title="Image Source"
          description="Configure which image topic to display. Only ROS2 sensor_msgs/msg/Image and sensor_msgs/msg/CompressedImage are supported."
        >
          <SettingsField
            label="Image Topic"
            description="Select an image topic from the available ROS topics."
            isFirst
            alignment="center"
          >
            <Select
              value={localTopic || undefined}
              onValueChange={handleTopicChange}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select image topic..." />
              </SelectTrigger>
              <SelectContent>
                {availableTopics.length === 0 ? (
                  <div className="px-2 py-4 text-center text-sm text-muted-foreground">
                    {connectionState.isConnected
                      ? "No image topics found"
                      : "Not connected to ROS"}
                  </div>
                ) : (
                  availableTopics.map((t) => (
                    <SelectItem key={t.topic} value={t.topic}>
                      <div className="flex flex-col items-start">
                        <span className="font-mono text-sm">{t.topic}</span>
                        <span className="text-xs text-muted-foreground">
                          {t.type}
                        </span>
                      </div>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </SettingsField>

          <SettingsField
            label="Message Type"
            description="Detected message type based on selected topic."
            alignment="center"
          >
            <Input
              value={localMessageType}
              className="h-8 text-sm bg-muted font-mono"
              disabled
            />
          </SettingsField>
        </SettingsSection>

        <SettingsSection
          title="Display"
          description="Configure image display transformations."
        >
          <SettingsField
            label="Flip Horizontal"
            description="Mirror the image horizontally."
            isFirst
            alignment="center"
          >
            <Switch checked={localFlipH} onCheckedChange={setLocalFlipH} />
          </SettingsField>

          <SettingsField
            label="Flip Vertical"
            description="Mirror the image vertically."
            alignment="center"
          >
            <Switch checked={localFlipV} onCheckedChange={setLocalFlipV} />
          </SettingsField>

          <SettingsField
            label="Rotation"
            description="Rotate the image by the specified degrees."
            alignment="center"
          >
            <Select
              value={String(localRotation)}
              onValueChange={(v) => setLocalRotation(Number(v) as RotationType)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">0° (No rotation)</SelectItem>
                <SelectItem value="90">90° Clockwise</SelectItem>
                <SelectItem value="180">180°</SelectItem>
                <SelectItem value="270">270° Clockwise</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>
        </SettingsSection>

        <SettingsSection
          title="Color Mapping"
          description="Configure color mapping for mono16 and 16UC1 depth images."
        >
          <SettingsField
            label="Color Mode"
            description="How to colorize 16-bit depth images."
            isFirst
            alignment="center"
          >
            <Select
              value={localColorMode}
              onValueChange={(v) => setLocalColorMode(v as ColorModeType)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="normal">Grayscale</SelectItem>
                <SelectItem value="colorMap">Color Map</SelectItem>
                <SelectItem value="gradient">Gradient</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>

          <SettingsField
            label="Color Map Preset"
            description="Predefined color palette for depth visualization."
            alignment="center"
          >
            <Select
              value={localColorMap}
              onValueChange={(v) => setLocalColorMap(v as ColorMapType)}
              disabled={localColorMode !== "colorMap"}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="turbo">Turbo (Google)</SelectItem>
                <SelectItem value="rainbow">Rainbow (RViz)</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>

          <SettingsField
            label="Min Value"
            description="Minimum value for color mapping range."
            alignment="center"
          >
            <Input
              type="number"
              value={localMinValue}
              onChange={(e) => setLocalMinValue(Number(e.target.value))}
              className="h-8 text-sm bg-background"
              min={0}
              max={65535}
              disabled={localColorMode === "normal"}
            />
          </SettingsField>

          <SettingsField
            label="Max Value"
            description="Maximum value for color mapping range."
            alignment="center"
          >
            <Input
              type="number"
              value={localMaxValue}
              onChange={(e) => setLocalMaxValue(Number(e.target.value))}
              className="h-8 text-sm bg-background"
              min={0}
              max={65535}
              disabled={localColorMode === "normal"}
            />
          </SettingsField>
        </SettingsSection>

        <SettingsSection
          title="Performance"
          description="Configure subscription throttling and priority."
        >
          <SettingsField
            label="Throttle Rate (Hz)"
            description="Maximum frames per second. Lower values reduce CPU usage."
            isFirst
            alignment="center"
          >
            <Input
              type="number"
              value={localThrottleRate}
              onChange={(e) => setLocalThrottleRate(Number(e.target.value))}
              className="h-8 text-sm bg-background"
              min={1}
              max={120}
            />
          </SettingsField>

          <SettingsField
            label="Priority"
            description="Message processing priority."
            alignment="center"
          >
            <Select
              value={localPriority}
              onValueChange={(v) => setLocalPriority(v as MessagePriority)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>
        </SettingsSection>

        <SettingsSection
          title="Interface"
          description="Configure UI visibility options."
        >
          <SettingsField
            label="Show Inspector"
            description="Display image metadata panel."
            isFirst
            alignment="center"
          >
            <Switch
              checked={localShowInspector}
              onCheckedChange={setLocalShowInspector}
            />
          </SettingsField>

          <SettingsField
            label="Show Controls"
            description="Display toolbar with topic selector and controls."
            alignment="center"
          >
            <Switch
              checked={localShowControls}
              onCheckedChange={setLocalShowControls}
            />
          </SettingsField>
        </SettingsSection>
      </div>

      <UnsavedChangesBar
        show={hasChanges}
        onReset={handleReset}
        onSave={handleSave}
        isSaving={isSaving}
      />
    </>
  );
}
