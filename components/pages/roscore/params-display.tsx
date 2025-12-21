"use client";

import React, { useState, useCallback, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import {
  RefreshCw,
  Search,
  Save,
  Trash2,
  Plus,
  AlertCircle,
  CheckCircle2,
  Loader2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const CONNECTION_NAME = "primary";

// Infer type from value
function inferType(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "boolean") return "bool";
  if (typeof value === "number") {
    return Number.isInteger(value) ? "int" : "float";
  }
  if (typeof value === "string") return "string";
  if (Array.isArray(value)) return "array";
  if (typeof value === "object") return "object";
  return typeof value;
}

// Get type badge color
function getTypeBadgeColor(type: string): string {
  switch (type) {
    case "bool":
      return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400";
    case "int":
    case "float":
      return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
    case "string":
      return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400";
    case "array":
      return "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400";
    case "object":
      return "bg-pink-100 text-pink-700 dark:bg-pink-900/30 dark:text-pink-400";
    default:
      return "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-400";
  }
}

// Format value for display
function formatValue(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "object") {
    return JSON.stringify(value, null, 2);
  }
  return String(value);
}

// Parse value from string input based on type
function parseValue(input: string, originalValue: unknown): unknown {
  const trimmed = input.trim();

  // Try to preserve the original type
  if (typeof originalValue === "boolean") {
    return trimmed.toLowerCase() === "true";
  }
  if (typeof originalValue === "number") {
    const num = parseFloat(trimmed);
    return isNaN(num) ? originalValue : num;
  }
  if (Array.isArray(originalValue) || typeof originalValue === "object") {
    try {
      return JSON.parse(trimmed);
    } catch {
      return originalValue;
    }
  }
  return trimmed;
}

// Sidebar item component
function ParamSidebarItem({
  paramName,
  paramType,
  isSelected,
  onClick,
}: {
  paramName: string;
  paramType: string;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "w-full text-left px-3 py-2 transition-colors",
        "hover:bg-muted/50 dark:hover:bg-muted/20",
        isSelected && "bg-muted dark:bg-muted/30"
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span
          className={cn(
            "font-mono text-sm truncate flex-1",
            isSelected ? "text-foreground" : "text-muted-foreground"
          )}
        >
          {paramName}
        </span>
        <span
          className={cn(
            "text-[10px] font-medium px-1.5 py-0.5 rounded",
            getTypeBadgeColor(paramType)
          )}
        >
          {paramType}
        </span>
      </div>
    </button>
  );
}

// Create new parameter dialog
function CreateParamDialog({
  open,
  onOpenChange,
  onCreate,
  isCreating,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (name: string, value: string) => void;
  isCreating: boolean;
}) {
  const [name, setName] = useState("");
  const [value, setValue] = useState("");

  const handleCreate = () => {
    if (name.trim()) {
      onCreate(name.trim(), value.trim());
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Create New Parameter</DialogTitle>
          <DialogDescription>
            Add a new parameter to the ROS parameter server.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">
              Parameter Name
            </label>
            <Input
              placeholder="/my_package/my_param"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="font-mono"
            />
          </div>
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">Value</label>
            <Textarea
              placeholder='Enter value (e.g., "hello", 42, true, {"key": "value"})'
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="font-mono min-h-[100px]"
            />
            <p className="text-xs text-muted-foreground">
              Use JSON format for arrays and objects
            </p>
          </div>
        </div>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isCreating}
          >
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={!name.trim() || isCreating}>
            {isCreating ? (
              <Loader2 className="size-4 mr-2 animate-spin" />
            ) : (
              <Plus className="size-4 mr-2" />
            )}
            Create
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ParamsDisplay() {
  const { connectionState } = useConnectionStore();

  const [availableParams, setAvailableParams] = useState<string[]>([]);
  const [paramValues, setParamValues] = useState<Map<string, unknown>>(
    new Map()
  );
  const [selectedParam, setSelectedParam] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoadingValue, setIsLoadingValue] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);

  // Clear messages after delay
  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => setSuccess(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [success]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => setError(null), 5000);
      return () => clearTimeout(timer);
    }
  }, [error]);

  // Refresh parameters list
  const refreshParams = useCallback(async () => {
    if (!connectionState.isConnected) return;

    setIsRefreshing(true);
    setError(null);
    try {
      const params = await connectionManager.getParams(CONNECTION_NAME);
      setAvailableParams(params.sort());
    } catch (err) {
      console.error("Failed to refresh params:", err);
      setError("Failed to fetch parameters list");
    } finally {
      setIsRefreshing(false);
    }
  }, [connectionState.isConnected]);

  // Auto-refresh when connected
  useEffect(() => {
    if (!connectionState.isConnected) return;
    refreshParams();
  }, [connectionState.isConnected, refreshParams]);

  // Load parameter value when selected
  useEffect(() => {
    if (!selectedParam || !connectionState.isConnected) {
      setEditValue("");
      return;
    }

    const loadValue = async () => {
      setIsLoadingValue(true);
      setError(null);
      try {
        const value = await connectionManager.getParam(
          CONNECTION_NAME,
          selectedParam
        );
        setParamValues((prev) => new Map(prev).set(selectedParam, value));
        setEditValue(formatValue(value));
      } catch (err) {
        console.error("Failed to load param value:", err);
        setError(`Failed to load parameter: ${selectedParam}`);
      } finally {
        setIsLoadingValue(false);
      }
    };

    loadValue();
  }, [selectedParam, connectionState.isConnected]);

  // Save parameter value
  const handleSave = useCallback(async () => {
    if (!selectedParam) return;

    setIsSaving(true);
    setError(null);
    try {
      const originalValue = paramValues.get(selectedParam);
      const newValue = parseValue(editValue, originalValue);

      await connectionManager.setParam(
        CONNECTION_NAME,
        selectedParam,
        newValue
      );
      setParamValues((prev) => new Map(prev).set(selectedParam, newValue));
      setSuccess(`Parameter "${selectedParam}" updated successfully`);
    } catch (err) {
      console.error("Failed to save param:", err);
      setError(err instanceof Error ? err.message : "Failed to save parameter");
    } finally {
      setIsSaving(false);
    }
  }, [selectedParam, editValue, paramValues]);

  // Delete parameter
  const handleDelete = useCallback(async () => {
    if (!selectedParam) return;

    setIsDeleting(true);
    setError(null);
    try {
      await connectionManager.deleteParam(CONNECTION_NAME, selectedParam);
      setAvailableParams((prev) => prev.filter((p) => p !== selectedParam));
      setParamValues((prev) => {
        const next = new Map(prev);
        next.delete(selectedParam);
        return next;
      });
      setSuccess(`Parameter "${selectedParam}" deleted successfully`);
      setSelectedParam(null);
      setDeleteConfirmOpen(false);
    } catch (err) {
      console.error("Failed to delete param:", err);
      setError(
        err instanceof Error ? err.message : "Failed to delete parameter"
      );
    } finally {
      setIsDeleting(false);
    }
  }, [selectedParam]);

  // Create new parameter
  const handleCreate = useCallback(async (name: string, valueStr: string) => {
    setIsCreating(true);
    setError(null);
    try {
      // Try to parse the value
      let value: unknown = valueStr;
      try {
        value = JSON.parse(valueStr);
      } catch {
        // If JSON parse fails, keep as string
        // But check for booleans and numbers
        if (valueStr.toLowerCase() === "true") value = true;
        else if (valueStr.toLowerCase() === "false") value = false;
        else if (!isNaN(parseFloat(valueStr)) && valueStr.trim() !== "") {
          value = parseFloat(valueStr);
        }
      }

      await connectionManager.setParam(CONNECTION_NAME, name, value);
      setAvailableParams((prev) => [...prev, name].sort());
      setParamValues((prev) => new Map(prev).set(name, value));
      setSelectedParam(name);
      setSuccess(`Parameter "${name}" created successfully`);
      setCreateDialogOpen(false);
    } catch (err) {
      console.error("Failed to create param:", err);
      setError(
        err instanceof Error ? err.message : "Failed to create parameter"
      );
    } finally {
      setIsCreating(false);
    }
  }, []);

  // Filter and group parameters
  const filteredParams = useMemo(() => {
    return availableParams.filter((param) =>
      param.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [availableParams, searchQuery]);

  const groupedParams = useMemo(() => {
    return filteredParams.reduce(
      (acc, param) => {
        const parts = param.split("/").filter(Boolean);
        const namespace = parts.length > 1 ? `/${parts[0]}` : "/";
        if (!acc[namespace]) acc[namespace] = [];
        acc[namespace].push(param);
        return acc;
      },
      {} as Record<string, string[]>
    );
  }, [filteredParams]);

  // Get current value and type
  const currentValue = selectedParam ? paramValues.get(selectedParam) : null;
  const currentType =
    currentValue !== undefined ? inferType(currentValue) : null;
  const isComplexType = currentType === "array" || currentType === "object";

  if (!connectionState.isConnected) {
    return (
      <div className="flex items-center justify-center h-[400px]">
        <div className="text-center space-y-2">
          <p className="text-foreground font-medium">Not Connected</p>
          <p className="text-sm text-muted-foreground">
            Connect to a ROS bridge to view parameters
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full p-6">
      <div className="bg-[#fafafa] dark:bg-sidebar rounded-3xl p-1 h-full">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4">
          <div>
            <h2 className="text-foreground font-medium">Parameters</h2>
            <p className="text-[13px] text-muted-foreground">
              {availableParams.length} parameters available
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCreateDialogOpen(true)}
              className="h-8"
            >
              <Plus className="size-4 mr-1" />
              New
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={refreshParams}
              disabled={isRefreshing}
              className="h-8"
            >
              <RefreshCw
                className={cn("size-4", isRefreshing && "animate-spin")}
              />
            </Button>
          </div>
        </div>

        {/* Main Content */}
        <div className="rounded-xl bg-white dark:bg-background shadow-[0_0_0_1px_rgba(25,28,33,0.04),0_1px_2px_rgba(25,28,33,0.06),0px_0px_2px_rgba(0,0,0,0.08)] overflow-hidden flex h-[calc(100vh-220px)]">
          <ResizablePanelGroup direction="horizontal">
            {/* Sidebar */}
            <ResizablePanel
              defaultSize={220}
              minSize={200}
              maxSize={400}
              className="flex flex-col border-r border-border"
            >
              {/* Search */}
              <div className="p-3 border-b border-border">
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                  <Input
                    placeholder="Search parameters..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 h-8 text-sm"
                  />
                </div>
              </div>

              {/* Parameter List */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden">
                {Object.entries(groupedParams).map(([namespace, params]) => (
                  <div key={namespace}>
                    <div className="px-3 py-2 bg-muted/30 dark:bg-muted/10 border-b border-border">
                      <span className="text-[11px] font-medium text-[#767684] uppercase tracking-wide">
                        {namespace}
                      </span>
                    </div>
                    {params.map((param) => {
                      const value = paramValues.get(param);
                      const type = value !== undefined ? inferType(value) : "?";
                      return (
                        <ParamSidebarItem
                          key={param}
                          paramName={param}
                          paramType={type}
                          isSelected={selectedParam === param}
                          onClick={() => setSelectedParam(param)}
                        />
                      );
                    })}
                  </div>
                ))}
                {filteredParams.length === 0 && (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    {searchQuery
                      ? "No parameters match"
                      : "No parameters found"}
                  </div>
                )}
              </div>
            </ResizablePanel>

            <ResizableHandle />

            {/* Main Panel */}
            <ResizablePanel
              defaultSize={75}
              className="flex flex-col min-h-0 overflow-hidden"
            >
              {selectedParam ? (
                <>
                  {/* Parameter Header */}
                  <div className="p-4 border-b border-border flex-shrink-0">
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0 flex-1 overflow-hidden">
                        <h3
                          className="font-mono text-foreground font-medium truncate"
                          title={selectedParam}
                        >
                          {selectedParam}
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          {currentType && (
                            <span
                              className={cn(
                                "text-xs font-medium px-2 py-0.5 rounded",
                                getTypeBadgeColor(currentType)
                              )}
                            >
                              {currentType}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => setDeleteConfirmOpen(true)}
                          className="h-8"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Error/Success Banner */}
                  {error && (
                    <div className="mx-4 mt-3 p-3 bg-destructive/10 border border-destructive/30 rounded-lg flex items-center gap-2">
                      <AlertCircle className="size-4 text-destructive flex-shrink-0" />
                      <span className="text-sm text-destructive flex-1">
                        {error}
                      </span>
                      <button onClick={() => setError(null)}>
                        <X className="size-4 text-destructive" />
                      </button>
                    </div>
                  )}

                  {success && (
                    <div className="mx-4 mt-3 p-3 bg-green-500/10 border border-green-500/30 rounded-lg flex items-center gap-2">
                      <CheckCircle2 className="size-4 text-green-500 flex-shrink-0" />
                      <span className="text-sm text-green-600 dark:text-green-400">
                        {success}
                      </span>
                    </div>
                  )}

                  {/* Content */}
                  <div className="flex-1 overflow-auto p-4 space-y-4">
                    {isLoadingValue ? (
                      <div className="flex items-center justify-center h-32">
                        <Loader2 className="size-6 animate-spin text-muted-foreground" />
                      </div>
                    ) : (
                      <>
                        {/* Value Editor */}
                        <div>
                          <h4 className="text-sm font-medium text-foreground mb-2">
                            Value
                          </h4>
                          {isComplexType ? (
                            <Textarea
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="font-mono text-sm min-h-[200px]"
                              placeholder="Enter JSON value..."
                            />
                          ) : (
                            <Input
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="font-mono"
                              placeholder="Enter value..."
                            />
                          )}
                          {isComplexType && (
                            <p className="text-xs text-muted-foreground mt-1">
                              Edit the JSON value above. Make sure it&apos;s
                              valid JSON for arrays and objects.
                            </p>
                          )}
                        </div>

                        {/* Save Button */}
                        <Button
                          onClick={handleSave}
                          disabled={isSaving}
                          className="w-full"
                        >
                          {isSaving ? (
                            <Loader2 className="size-4 mr-2 animate-spin" />
                          ) : (
                            <Save className="size-4 mr-2" />
                          )}
                          Save Changes
                        </Button>
                      </>
                    )}
                  </div>

                  {/* Delete Confirmation Dialog */}
                  <Dialog
                    open={deleteConfirmOpen}
                    onOpenChange={setDeleteConfirmOpen}
                  >
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Delete Parameter</DialogTitle>
                        <DialogDescription>
                          Are you sure you want to delete the parameter &quot;
                          {selectedParam}&quot;? This action cannot be undone.
                        </DialogDescription>
                      </DialogHeader>
                      <DialogFooter>
                        <Button
                          variant="outline"
                          onClick={() => setDeleteConfirmOpen(false)}
                          disabled={isDeleting}
                        >
                          Cancel
                        </Button>
                        <Button
                          variant="destructive"
                          onClick={handleDelete}
                          disabled={isDeleting}
                        >
                          {isDeleting ? (
                            <Loader2 className="size-4 mr-2 animate-spin" />
                          ) : (
                            <Trash2 className="size-4 mr-2" />
                          )}
                          Delete
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  Select a parameter from the sidebar
                </div>
              )}
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </div>

      {/* Create Parameter Dialog */}
      <CreateParamDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onCreate={handleCreate}
        isCreating={isCreating}
      />
    </div>
  );
}
