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
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { UnsavedChangesBar } from "@/components/misc-components/unsaved-changes-bar";
import { useRqtGraphStore } from "@/lib/stores/rqtGraphStore";
import { pushRqtConfigFromStore } from "@/lib/rqt-graph/client";
import { Plus, X } from "lucide-react";

function normalizeTopic(t: string): string {
  const trimmed = t.trim();
  if (!trimmed) return "";
  return trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
}

interface PatternPillsInputProps {
  patterns: string[];
  onChange: (patterns: string[]) => void;
  placeholder?: string;
}

function PatternPillsInput({
  patterns,
  onChange,
  placeholder = "/rosout",
}: PatternPillsInputProps) {
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function addPattern() {
    const normalized = normalizeTopic(inputValue);
    if (normalized && !patterns.includes(normalized)) {
      onChange([...patterns, normalized]);
    }
    setInputValue("");
    inputRef.current?.focus();
  }

  function removePattern(pattern: string) {
    onChange(patterns.filter((p) => p !== pattern));
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      addPattern();
    }
  }

  return (
    <div className="space-y-3">
      {/* Pills */}
      {patterns.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {patterns.map((pattern) => (
            <span
              key={pattern}
              className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-sm font-mono"
            >
              {pattern}
              <button
                type="button"
                onClick={() => removePattern(pattern)}
                className="rounded-full p-0.5 hover:bg-muted-foreground/20 transition-colors"
                aria-label={`Remove ${pattern}`}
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
          placeholder={placeholder}
          className="h-8 text-sm font-mono bg-background flex-1"
          spellCheck={false}
          autoCapitalize="none"
          autoCorrect="off"
        />
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={addPattern}
          disabled={!inputValue.trim()}
          className="h-8 px-2"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

export function RqtGraphSettings() {
  const settings = useRqtGraphStore((s) => s.settings);
  const setSettings = useRqtGraphStore((s) => s.setSettings);

  // Local state for unsaved changes tracking
  const [localRefreshInterval, setLocalRefreshInterval] = useState(
    settings.refreshIntervalMs
  );
  const [localNamespaceFilter, setLocalNamespaceFilter] = useState(
    settings.namespaceFilter
  );
  const [localHidePatterns, setLocalHidePatterns] = useState(
    settings.hidePatterns
  );
  const [localShowTopicTypes, setLocalShowTopicTypes] = useState(
    settings.showTopicTypes
  );
  const [localShowDeadNodes, setLocalShowDeadNodes] = useState(
    settings.showDeadNodes
  );
  const [localGraphLayout, setLocalGraphLayout] = useState(
    settings.graphLayout
  );
  const [localGraphNodeSpacing, setLocalGraphNodeSpacing] = useState(
    settings.graphNodeSpacing
  );
  const [localGraphGroupByNamespace, setLocalGraphGroupByNamespace] = useState(
    settings.graphGroupByNamespace
  );
  const [localShowTopicsInGraph, setLocalShowTopicsInGraph] = useState(
    settings.showTopicsInGraph
  );

  const [isSaving, setIsSaving] = useState(false);

  // Initial values for reset
  const initialRef = useRef({
    refreshIntervalMs: settings.refreshIntervalMs,
    namespaceFilter: settings.namespaceFilter,
    hidePatterns: settings.hidePatterns,
    showTopicTypes: settings.showTopicTypes,
    showDeadNodes: settings.showDeadNodes,
    graphLayout: settings.graphLayout,
    graphNodeSpacing: settings.graphNodeSpacing,
    graphGroupByNamespace: settings.graphGroupByNamespace,
    showTopicsInGraph: settings.showTopicsInGraph,
  });

  // Check if there are unsaved changes
  const hasChanges = useMemo(() => {
    const initial = initialRef.current;
    return (
      localRefreshInterval !== initial.refreshIntervalMs ||
      localNamespaceFilter !== initial.namespaceFilter ||
      JSON.stringify(localHidePatterns) !==
        JSON.stringify(initial.hidePatterns) ||
      localShowTopicTypes !== initial.showTopicTypes ||
      localShowDeadNodes !== initial.showDeadNodes ||
      localGraphLayout !== initial.graphLayout ||
      localGraphNodeSpacing !== initial.graphNodeSpacing ||
      localGraphGroupByNamespace !== initial.graphGroupByNamespace ||
      localShowTopicsInGraph !== initial.showTopicsInGraph
    );
  }, [
    localRefreshInterval,
    localNamespaceFilter,
    localHidePatterns,
    localShowTopicTypes,
    localShowDeadNodes,
    localGraphLayout,
    localGraphNodeSpacing,
    localGraphGroupByNamespace,
    localShowTopicsInGraph,
  ]);

  function handleReset() {
    const initial = initialRef.current;
    setLocalRefreshInterval(initial.refreshIntervalMs);
    setLocalNamespaceFilter(initial.namespaceFilter);
    setLocalHidePatterns(initial.hidePatterns);
    setLocalShowTopicTypes(initial.showTopicTypes);
    setLocalShowDeadNodes(initial.showDeadNodes);
    setLocalGraphLayout(initial.graphLayout);
    setLocalGraphNodeSpacing(initial.graphNodeSpacing);
    setLocalGraphGroupByNamespace(initial.graphGroupByNamespace);
    setLocalShowTopicsInGraph(initial.showTopicsInGraph);
  }

  async function handleSave() {
    setIsSaving(true);
    try {
      setSettings({
        refreshIntervalMs: localRefreshInterval,
        namespaceFilter: localNamespaceFilter,
        hidePatterns: localHidePatterns,
        showTopicTypes: localShowTopicTypes,
        showDeadNodes: localShowDeadNodes,
        graphLayout: localGraphLayout,
        graphNodeSpacing: localGraphNodeSpacing,
        graphGroupByNamespace: localGraphGroupByNamespace,
        showTopicsInGraph: localShowTopicsInGraph,
      });
      pushRqtConfigFromStore();
      // Update initial values
      initialRef.current = {
        refreshIntervalMs: localRefreshInterval,
        namespaceFilter: localNamespaceFilter,
        hidePatterns: localHidePatterns,
        showTopicTypes: localShowTopicTypes,
        showDeadNodes: localShowDeadNodes,
        graphLayout: localGraphLayout,
        graphNodeSpacing: localGraphNodeSpacing,
        graphGroupByNamespace: localGraphGroupByNamespace,
        showTopicsInGraph: localShowTopicsInGraph,
      };
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <div className="space-y-4">
        <SettingsSection
          title="Refresh Settings"
          description="Configure how often the graph data is refreshed."
        >
          <SettingsField
            label="Refresh interval (ms)"
            description="Auto-refresh interval in milliseconds. Set to 0 for manual refresh only."
            isFirst
            alignment="center"
          >
            <Input
              type="number"
              value={localRefreshInterval}
              onChange={(e) => setLocalRefreshInterval(Number(e.target.value))}
              className="h-8 text-sm bg-background"
              min={0}
              max={60000}
            />
          </SettingsField>
        </SettingsSection>

        <SettingsSection
          title="Filtering"
          description="Filter nodes and topics to show only what you need."
        >
          <SettingsField
            label="Namespace filter"
            description="Only show nodes that match this namespace prefix (e.g., /robot). Leave empty to show all."
            isFirst
            alignment="center"
          >
            <Input
              value={localNamespaceFilter}
              onChange={(e) => setLocalNamespaceFilter(e.target.value)}
              placeholder="/robot"
              className="h-8 text-sm font-mono bg-background"
              spellCheck={false}
            />
          </SettingsField>

          <SettingsField
            label="Hide patterns"
            description="Hide nodes/topics containing these patterns. Supports * wildcards."
            alignment="start"
          >
            <PatternPillsInput
              patterns={localHidePatterns}
              onChange={setLocalHidePatterns}
              placeholder="/rosout"
            />
          </SettingsField>

          <SettingsField
            label="Show dead nodes"
            description="Show nodes with no publishers or subscribers."
            alignment="center"
          >
            <Switch
              checked={localShowDeadNodes}
              onCheckedChange={setLocalShowDeadNodes}
            />
          </SettingsField>
        </SettingsSection>

        <SettingsSection
          title="Display Options"
          description="Customize how the graph is displayed."
        >
          <SettingsField
            label="Show message types"
            description="Display message types in the topics list."
            isFirst
            alignment="center"
          >
            <Switch
              checked={localShowTopicTypes}
              onCheckedChange={setLocalShowTopicTypes}
            />
          </SettingsField>
        </SettingsSection>

        <SettingsSection
          title="Graph Layout"
          description="Configure the graph visualization layout."
        >
          <SettingsField
            label="Layout algorithm"
            description="Choose how nodes are arranged in the graph view."
            isFirst
            alignment="center"
          >
            <Select
              value={localGraphLayout}
              onValueChange={(v) =>
                setLocalGraphLayout(v as "hierarchical" | "force")
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select layout" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="hierarchical">Hierarchical</SelectItem>
                <SelectItem value="force">Force-directed</SelectItem>
              </SelectContent>
            </Select>
          </SettingsField>

          <SettingsField
            label="Node spacing"
            description="Distance between nodes in the graph (pixels)."
            alignment="center"
          >
            <Input
              type="number"
              value={localGraphNodeSpacing}
              onChange={(e) => setLocalGraphNodeSpacing(Number(e.target.value))}
              className="h-8 text-sm bg-background"
              min={80}
              max={400}
            />
          </SettingsField>

          <SettingsField
            label="Group by namespace"
            description="Group nodes by their namespace in the graph view."
            alignment="center"
          >
            <Switch
              checked={localGraphGroupByNamespace}
              onCheckedChange={setLocalGraphGroupByNamespace}
            />
          </SettingsField>

          <SettingsField
            label="Show topics in graph"
            description="Display topic nodes in the graph (can be cluttered). When off, shows direct node-to-node connections."
            alignment="center"
          >
            <Switch
              checked={localShowTopicsInGraph}
              onCheckedChange={setLocalShowTopicsInGraph}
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
