"use client";

import React, { useMemo, useRef, useState } from "react";
import { SettingsSection } from "@/components/pages/rosbag/settings/settings-section";
import { SettingsField } from "@/components/pages/rosbag/settings/settings-field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { UnsavedChangesBar } from "@/components/misc-components/unsaved-changes-bar";
import { useTfStore } from "@/lib/stores/tfStore";
import { pushTfConfigFromStore } from "@/lib/tf/client";
import type { MessagePriority } from "@/lib/types";
import { Plus, X } from "lucide-react";

function normalizeTopic(t: string): string {
  const trimmed = t.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

interface TopicPillsInputProps {
  topics: string[];
  onChange: (topics: string[]) => void;
}

function TopicPillsInput({ topics, onChange }: TopicPillsInputProps) {
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function addTopic() {
    const normalized = normalizeTopic(inputValue);
    if (normalized && !topics.includes(normalized)) {
      onChange([...topics, normalized]);
    }
    setInputValue("");
    inputRef.current?.focus();
  }

  function removeTopic(topic: string) {
    onChange(topics.filter((t) => t !== topic));
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      addTopic();
    }
  }

  return (
    <div className="space-y-3">
      {/* Pills */}
      {topics.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {topics.map((topic) => (
            <span
              key={topic}
              className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm font-mono"
            >
              {topic}
              <button
                type="button"
                onClick={() => removeTopic(topic)}
                className="rounded-full p-0.5 hover:bg-muted-foreground/20 transition-colors"
                aria-label={`Remove ${topic}`}
              >
                <X className="h-3 w-3 text-muted-foreground" />
              </button>
            </span>
          ))}
        </div>
      )}

      {/* Input + Add Button */}
      <div className="flex gap-2">
        <Input
          ref={inputRef}
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="/tf"
          className="h-8 text-sm font-mono bg-background flex-1"
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={addTopic}
          disabled={!inputValue.trim()}
          className="h-8 px-2"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function TfSettings() {
  const settings = useTfStore((s) => s.settings);
  const setSettings = useTfStore((s) => s.setSettings);

  // Local state for unsaved changes tracking
  const [localTopics, setLocalTopics] = useState<string[]>(
    () => settings.tfTopics ?? ["/tf", "/tf_static"]
  );
  const [localTfUiHz, setLocalTfUiHz] = useState(settings.tfUiHz);
  const [localTfPriority, setLocalTfPriority] = useState(settings.tfPriority);
  const [localTfStaticUiHz, setLocalTfStaticUiHz] = useState(
    settings.tfStaticUiHz
  );
  const [localTfStaticPriority, setLocalTfStaticPriority] = useState(
    settings.tfStaticPriority
  );
  const [localStalenessMs, setLocalStalenessMs] = useState(
    settings.stalenessMs
  );
  const [localLayout, setLocalLayout] = useState(settings.layout);

  const [isSaving, setIsSaving] = useState(false);

  // Initial values for reset
  const initialRef = useRef({
    topics: settings.tfTopics ?? ["/tf", "/tf_static"],
    tfUiHz: settings.tfUiHz,
    tfPriority: settings.tfPriority,
    tfStaticUiHz: settings.tfStaticUiHz,
    tfStaticPriority: settings.tfStaticPriority,
    stalenessMs: settings.stalenessMs,
    layout: settings.layout,
  });

  // Check if there are unsaved changes
  const hasChanges = useMemo(() => {
    const initial = initialRef.current;
    return (
      JSON.stringify(localTopics) !== JSON.stringify(initial.topics) ||
      localTfUiHz !== initial.tfUiHz ||
      localTfPriority !== initial.tfPriority ||
      localTfStaticUiHz !== initial.tfStaticUiHz ||
      localTfStaticPriority !== initial.tfStaticPriority ||
      localStalenessMs !== initial.stalenessMs ||
      JSON.stringify(localLayout) !== JSON.stringify(initial.layout)
    );
  }, [
    localTopics,
    localTfUiHz,
    localTfPriority,
    localTfStaticUiHz,
    localTfStaticPriority,
    localStalenessMs,
    localLayout,
  ]);

  function handleReset() {
    const initial = initialRef.current;
    setLocalTopics(initial.topics);
    setLocalTfUiHz(initial.tfUiHz);
    setLocalTfPriority(initial.tfPriority);
    setLocalTfStaticUiHz(initial.tfStaticUiHz);
    setLocalTfStaticPriority(initial.tfStaticPriority);
    setLocalStalenessMs(initial.stalenessMs);
    setLocalLayout(initial.layout);
  }

  async function handleSave() {
    setIsSaving(true);
    try {
      setSettings({
        tfTopics: localTopics,
        tfUiHz: localTfUiHz,
        tfPriority: localTfPriority,
        tfStaticUiHz: localTfStaticUiHz,
        tfStaticPriority: localTfStaticPriority,
        stalenessMs: localStalenessMs,
        layout: localLayout,
      });
      await pushTfConfigFromStore();
      // Update initial values
      initialRef.current = {
        topics: localTopics,
        tfUiHz: localTfUiHz,
        tfPriority: localTfPriority,
        tfStaticUiHz: localTfStaticUiHz,
        tfStaticPriority: localTfStaticPriority,
        stalenessMs: localStalenessMs,
        layout: localLayout,
      };
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <div className="space-y-4">
        <SettingsSection
          title="TF Topics"
          description="Configure which topics feed the TF graph. Default is /tf + /tf_static."
        >
          <SettingsField
            label="Topic names"
            description="Add topics that publish TF transforms. Leading slash is optional."
            alignment="start"
          >
            <TopicPillsInput topics={localTopics} onChange={setLocalTopics} />
          </SettingsField>
        </SettingsSection>

        <SettingsSection
          title="Subscriptions"
          description="Tune how aggressively the UI consumes TF. uiHz is enforced in the transport worker."
        >
          <SettingsField
            label="/tf uiHz"
            description="Desired UI delivery rate for /tf. Start around 10–30Hz."
            isFirst
            alignment="center"
          >
            <Input
              type="number"
              value={localTfUiHz}
              onChange={(e) => setLocalTfUiHz(Number(e.target.value))}
              className="h-8 text-sm bg-background"
              min={0}
              max={10_000}
            />
          </SettingsField>

          <SettingsField
            label="/tf priority"
            description="Backpressure priority. HIGH is recommended for TF."
            alignment="center"
          >
            <Select
              value={localTfPriority}
              onValueChange={(v) => setLocalTfPriority(v as MessagePriority)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="high">HIGH</SelectItem>
                <SelectItem value="medium">MEDIUM</SelectItem>
                <SelectItem value="low">LOW</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>

          <SettingsField
            label="/tf_static uiHz"
            description="Typically 1Hz is enough (or even 0 once latched)."
            alignment="center"
          >
            <Input
              type="number"
              value={localTfStaticUiHz}
              onChange={(e) => setLocalTfStaticUiHz(Number(e.target.value))}
              className="h-8 text-sm bg-background"
              min={0}
              max={10_000}
            />
          </SettingsField>

          <SettingsField
            label="/tf_static priority"
            description="Priority for /tf_static."
            alignment="center"
          >
            <Select
              value={localTfStaticPriority}
              onValueChange={(v) =>
                setLocalTfStaticPriority(v as MessagePriority)
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="high">HIGH</SelectItem>
                <SelectItem value="medium">MEDIUM</SelectItem>
                <SelectItem value="low">LOW</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>
        </SettingsSection>

        <SettingsSection
          title="Graph semantics"
          description="Staleness is based on receive time (monotonic)."
        >
          <SettingsField
            label="Stale threshold (ms)"
            description="Edges older than this are highlighted as stale (excluding static transforms)."
            alignment="center"
          >
            <Input
              type="number"
              value={localStalenessMs}
              onChange={(e) => setLocalStalenessMs(Number(e.target.value))}
              className="h-8 text-sm bg-background"
              min={0}
              max={60_000}
            />
          </SettingsField>
        </SettingsSection>

        <SettingsSection
          title="Layout limits"
          description="Safety valves for large TF trees. These are enforced in the TF compute worker."
        >
          <SettingsField
            label="Node spacing X"
            description="Horizontal spacing between frames in the same depth."
            isFirst
            alignment="center"
          >
            <Input
              type="number"
              value={localLayout.nodeXSpacing}
              onChange={(e) =>
                setLocalLayout({
                  ...localLayout,
                  nodeXSpacing: Number(e.target.value),
                })
              }
              className="h-8 text-sm bg-background"
              min={80}
              max={800}
            />
          </SettingsField>
          <SettingsField
            label="Node spacing Y"
            description="Vertical spacing between depths."
            alignment="center"
          >
            <Input
              type="number"
              value={localLayout.nodeYSpacing}
              onChange={(e) =>
                setLocalLayout({
                  ...localLayout,
                  nodeYSpacing: Number(e.target.value),
                })
              }
              className="h-8 text-sm bg-background"
              min={60}
              max={600}
            />
          </SettingsField>
          <SettingsField
            label="Max nodes"
            description="Hard cap on rendered frames (prevents UI overload)."
            alignment="center"
          >
            <Input
              type="number"
              value={localLayout.maxNodes}
              onChange={(e) =>
                setLocalLayout({
                  ...localLayout,
                  maxNodes: Number(e.target.value),
                })
              }
              className="h-8 text-sm bg-background"
              min={10}
              max={5000}
            />
          </SettingsField>
          <SettingsField
            label="Max edges"
            description="Hard cap on rendered transforms."
            alignment="center"
          >
            <Input
              type="number"
              value={localLayout.maxEdges}
              onChange={(e) =>
                setLocalLayout({
                  ...localLayout,
                  maxEdges: Number(e.target.value),
                })
              }
              className="h-8 text-sm bg-background"
              min={10}
              max={10_000}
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
