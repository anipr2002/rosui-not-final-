"use client";

import React, { useState, useCallback, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useConnectionStore } from "@/lib/stores/connectionStore";
import { connectionManager } from "@/lib/connections/ConnectionManager";
import {
  ChevronRight,
  ChevronDown,
  RefreshCw,
  Search,
  Play,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";

const CONNECTION_NAME = "primary";

// Type for extracted field info
interface FieldInfo {
  name: string;
  type: string;
  value: unknown;
  isArray: boolean;
  children?: FieldInfo[];
}

// Extract field type from value
function getFieldType(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "boolean") return "bool";
  if (typeof value === "number") {
    return Number.isInteger(value) ? "int32" : "float64";
  }
  if (typeof value === "string") return "string";
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    const innerType = getFieldType(value[0]);
    return `${innerType}[]`;
  }
  if (typeof value === "object") {
    if ("sec" in value && "nanosec" in value) return "time";
    if ("secs" in value && "nsecs" in value) return "time";
    return "object";
  }
  return typeof value;
}

// Extract fields from a message object
function extractFields(obj: unknown, prefix = ""): FieldInfo[] {
  if (obj === null || obj === undefined || typeof obj !== "object") {
    return [];
  }

  const fields: FieldInfo[] = [];

  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    const fieldName = prefix ? `${prefix}.${key}` : `.${key}`;
    const isArray = Array.isArray(value);
    const type = getFieldType(value);

    const field: FieldInfo = {
      name: fieldName,
      type,
      value,
      isArray,
    };

    if (typeof value === "object" && value !== null && !isArray) {
      if (
        !("sec" in value && "nanosec" in value) &&
        !("secs" in value && "nsecs" in value)
      ) {
        field.children = extractFields(value, fieldName);
      }
    } else if (isArray && value.length > 0 && typeof value[0] === "object") {
      field.children = extractFields(value[0], `${fieldName}[:]`);
    }

    fields.push(field);
  }

  return fields;
}

// Generate default value for a field type
function getDefaultValue(type: string): unknown {
  switch (type) {
    case "bool":
      return false;
    case "int8":
    case "int16":
    case "int32":
    case "int64":
    case "uint8":
    case "uint16":
    case "uint32":
    case "uint64":
    case "float32":
    case "float64":
      return 0;
    case "string":
      return "";
    case "time":
      return { sec: 0, nanosec: 0 };
    default:
      if (type.endsWith("[]")) return [];
      return {};
  }
}

// Field row component for viewing response
function ResponseFieldRow({
  field,
  level = 0,
  expanded,
  onToggle,
}: {
  field: FieldInfo;
  level?: number;
  expanded: Set<string>;
  onToggle: (fieldName: string) => void;
}) {
  const hasChildren = field.children && field.children.length > 0;
  const isExpanded = expanded.has(field.name);

  const formatValue = (val: unknown): string => {
    if (val === null || val === undefined) return "null";
    if (typeof val === "object") {
      if ("sec" in val && "nanosec" in val) {
        return `${(val as { sec: number }).sec}.${(val as { nanosec: number }).nanosec}`;
      }
      return JSON.stringify(val).slice(0, 50);
    }
    return String(val);
  };

  return (
    <>
      <div
        className={cn(
          "flex items-center py-1.5 px-2 border-b border-border/30 transition-colors",
          hasChildren && "cursor-pointer hover:bg-muted/50",
          level === 0 && "bg-muted/20"
        )}
        style={{ paddingLeft: `${8 + level * 16}px` }}
        onClick={() => hasChildren && onToggle(field.name)}
      >
        <span className="w-4 text-muted-foreground mr-1 flex-shrink-0">
          {hasChildren ? (
            isExpanded ? (
              <ChevronDown className="size-3" />
            ) : (
              <ChevronRight className="size-3" />
            )
          ) : null}
        </span>

        <span className="font-medium text-xs text-foreground mr-2 flex-shrink-0">
          {field.name.split(".").pop()}
        </span>

        <span className="font-mono text-[11px] text-[#767684] mr-3 flex-shrink-0">
          {field.type}
        </span>

        {!hasChildren && (
          <span className="font-mono text-[11px] text-muted-foreground truncate">
            {formatValue(field.value)}
          </span>
        )}
      </div>

      {hasChildren &&
        isExpanded &&
        field.children!.map((child) => (
          <ResponseFieldRow
            key={child.name}
            field={child}
            level={level + 1}
            expanded={expanded}
            onToggle={onToggle}
          />
        ))}
    </>
  );
}

// Request field editor component
function RequestFieldEditor({
  fieldname,
  fieldtype,
  level = 0,
  values,
  onChange,
}: {
  fieldname: string;
  fieldtype: string;
  level?: number;
  values: Record<string, unknown>;
  onChange: (key: string, value: unknown) => void;
}) {
  const isPrimitive = !fieldtype.includes("/") && !fieldtype.endsWith("[]");

  return (
    <div
      className={cn(
        "flex items-center py-1.5 px-2 border-b border-border/30",
        level === 0 && "bg-muted/20"
      )}
      style={{ paddingLeft: `${8 + level * 16}px` }}
    >
      <span className="font-medium text-xs text-foreground mr-2 flex-shrink-0 min-w-[100px]">
        {fieldname}
      </span>

      <span className="font-mono text-[11px] text-[#767684] mr-3 flex-shrink-0 min-w-[80px]">
        {fieldtype}
      </span>

      {isPrimitive && (
        <Input
          className="h-6 text-xs font-mono flex-1 max-w-[200px]"
          value={String(values[fieldname] ?? getDefaultValue(fieldtype))}
          onChange={(e) => {
            let val: unknown = e.target.value;
            // Parse based on type
            if (
              fieldtype.includes("int") ||
              fieldtype.includes("float") ||
              fieldtype.includes("double")
            ) {
              val = parseFloat(e.target.value) || 0;
            } else if (fieldtype === "bool") {
              val = e.target.value.toLowerCase() === "true";
            }
            onChange(fieldname, val);
          }}
        />
      )}
    </div>
  );
}

// Service sidebar item
function ServiceSidebarItem({
  serviceName,
  isSelected,
  onClick,
}: {
  serviceName: string;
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
      <span
        className={cn(
          "font-mono text-sm truncate block",
          isSelected ? "text-foreground" : "text-muted-foreground"
        )}
      >
        {serviceName}
      </span>
    </button>
  );
}

export function ServicesDisplay() {
  const { connectionState } = useConnectionStore();

  const [availableServices, setAvailableServices] = useState<string[]>([]);
  const [selectedService, setSelectedService] = useState<string | null>(null);
  const [serviceType, setServiceType] = useState<string | null>(null);
  const [requestSchema, setRequestSchema] = useState<{
    fieldnames: string[];
    fieldtypes: string[];
  } | null>(null);
  const [responseSchema, setResponseSchema] = useState<{
    fieldnames: string[];
    fieldtypes: string[];
  } | null>(null);
  const [requestValues, setRequestValues] = useState<Record<string, unknown>>(
    {}
  );
  const [response, setResponse] = useState<unknown>(null);
  const [expandedFields, setExpandedFields] = useState<Set<string>>(new Set());
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isCallingService, setIsCallingService] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [callSuccess, setCallSuccess] = useState(false);

  // Refresh services list
  const refreshServices = useCallback(async () => {
    if (!connectionState.isConnected) return;

    setIsRefreshing(true);
    setError(null);
    try {
      const result = await connectionManager.getServices(CONNECTION_NAME);
      setAvailableServices(result.services);
    } catch (err) {
      console.error("Failed to refresh services:", err);
      setError("Failed to fetch services list");
    } finally {
      setIsRefreshing(false);
    }
  }, [connectionState.isConnected]);

  // Auto-refresh services when connected
  useEffect(() => {
    if (!connectionState.isConnected) return;
    refreshServices();
    const interval = setInterval(refreshServices, 10000);
    return () => clearInterval(interval);
  }, [connectionState.isConnected, refreshServices]);

  // Fetch service type and schema when service is selected
  useEffect(() => {
    if (!selectedService || !connectionState.isConnected) {
      setServiceType(null);
      setRequestSchema(null);
      setResponseSchema(null);
      return;
    }

    const fetchServiceDetails = async () => {
      try {
        setError(null);
        // Get service type
        const type = await connectionManager.getServiceType(
          CONNECTION_NAME,
          selectedService
        );
        setServiceType(type);

        // Get request/response schema
        const details = await connectionManager.getServiceRequestDetails(
          CONNECTION_NAME,
          type
        );
        setRequestSchema(details.request);
        setResponseSchema(details.response);

        // Reset request values
        setRequestValues({});
        setResponse(null);
        setCallSuccess(false);
      } catch (err) {
        console.error("Failed to fetch service details:", err);
        setError("Failed to fetch service details");
      }
    };

    fetchServiceDetails();
  }, [selectedService, connectionState.isConnected]);

  // Call the service
  const handleCallService = useCallback(async () => {
    if (!selectedService || !serviceType) return;

    setIsCallingService(true);
    setError(null);
    setCallSuccess(false);

    try {
      // Build request object from schema and values
      const request: Record<string, unknown> = {};
      if (requestSchema) {
        for (let i = 0; i < requestSchema.fieldnames.length; i++) {
          const fieldname = requestSchema.fieldnames[i];
          const fieldtype = requestSchema.fieldtypes[i];
          request[fieldname] =
            requestValues[fieldname] ?? getDefaultValue(fieldtype);
        }
      }

      const result = await connectionManager.callService(
        CONNECTION_NAME,
        selectedService,
        serviceType,
        request
      );
      setResponse(result);
      setCallSuccess(true);
    } catch (err) {
      console.error("Service call failed:", err);
      setError(err instanceof Error ? err.message : "Service call failed");
    } finally {
      setIsCallingService(false);
    }
  }, [selectedService, serviceType, requestSchema, requestValues]);

  // Toggle field expansion
  const toggleField = (fieldName: string) => {
    setExpandedFields((prev) => {
      const next = new Set(prev);
      if (next.has(fieldName)) {
        next.delete(fieldName);
      } else {
        next.add(fieldName);
      }
      return next;
    });
  };

  // Filter services by search query
  const filteredServices = useMemo(() => {
    return availableServices.filter((service) =>
      service.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [availableServices, searchQuery]);

  // Group services by namespace
  const groupedServices = useMemo(() => {
    return filteredServices.reduce(
      (acc, service) => {
        const parts = service.split("/").filter(Boolean);
        const namespace = parts.length > 1 ? `/${parts[0]}` : "/";
        if (!acc[namespace]) acc[namespace] = [];
        acc[namespace].push(service);
        return acc;
      },
      {} as Record<string, string[]>
    );
  }, [filteredServices]);

  // Extract response fields for display
  const responseFields = response ? extractFields(response) : [];

  if (!connectionState.isConnected) {
    return (
      <div className="flex items-center justify-center h-[400px]">
        <div className="text-center space-y-2">
          <p className="text-foreground font-medium">Not Connected</p>
          <p className="text-sm text-muted-foreground">
            Connect to a ROS bridge to view services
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
            <h2 className="text-foreground font-medium">Services</h2>
            <p className="text-[13px] text-muted-foreground">
              {availableServices.length} services available
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={refreshServices}
            disabled={isRefreshing}
            className="h-8"
          >
            <RefreshCw
              className={cn("size-4", isRefreshing && "animate-spin")}
            />
          </Button>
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
                    placeholder="Search services..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 h-8 text-sm"
                  />
                </div>
              </div>

              {/* Service List */}
              <div className="flex-1 overflow-y-auto overflow-x-hidden">
                {Object.entries(groupedServices).map(
                  ([namespace, services]) => (
                    <div key={namespace}>
                      <div className="px-3 py-2 bg-muted/30 dark:bg-muted/10 border-b border-border">
                        <span className="text-[11px] font-medium text-[#767684] uppercase tracking-wide">
                          {namespace}
                        </span>
                      </div>
                      {services.map((service) => (
                        <ServiceSidebarItem
                          key={service}
                          serviceName={service}
                          isSelected={selectedService === service}
                          onClick={() => setSelectedService(service)}
                        />
                      ))}
                    </div>
                  )
                )}
                {filteredServices.length === 0 && (
                  <div className="p-4 text-center text-sm text-muted-foreground">
                    {searchQuery ? "No services match" : "No services found"}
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
              {selectedService ? (
                <>
                  {/* Service Header */}
                  <div className="p-4 border-b border-border flex-shrink-0">
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0 flex-1 overflow-hidden">
                        <h3
                          className="font-mono text-foreground font-medium truncate"
                          title={selectedService}
                        >
                          {selectedService}
                        </h3>
                        <p
                          className="font-mono text-xs text-[#767684] mt-1 truncate"
                          title={serviceType || undefined}
                        >
                          {serviceType || "Loading..."}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        onClick={handleCallService}
                        disabled={isCallingService || !serviceType}
                        className="flex-shrink-0 whitespace-nowrap"
                      >
                        {isCallingService ? (
                          <Loader2 className="size-4 mr-2 animate-spin" />
                        ) : (
                          <Play className="size-4 mr-2" />
                        )}
                        Call Service
                      </Button>
                    </div>
                  </div>

                  {/* Error/Success Banner */}
                  {error && (
                    <div className="mx-4 mt-3 p-3 bg-destructive/10 border border-destructive/30 rounded-lg flex items-center gap-2">
                      <AlertCircle className="size-4 text-destructive flex-shrink-0" />
                      <span className="text-sm text-destructive">{error}</span>
                    </div>
                  )}

                  {callSuccess && (
                    <div className="mx-4 mt-3 p-3 bg-green-500/10 border border-green-500/30 rounded-lg flex items-center gap-2">
                      <CheckCircle2 className="size-4 text-green-500 flex-shrink-0" />
                      <span className="text-sm text-green-600 dark:text-green-400">
                        Service call successful
                      </span>
                    </div>
                  )}

                  {/* Content */}
                  <div className="flex-1 overflow-auto p-4 space-y-4">
                    {/* Request Section */}
                    <div>
                      <h4 className="text-sm font-medium text-foreground mb-2">
                        Request
                      </h4>
                      {requestSchema && requestSchema.fieldnames.length > 0 ? (
                        <div className="rounded-lg border border-border overflow-hidden">
                          {requestSchema.fieldnames.map((fieldname, i) => (
                            <RequestFieldEditor
                              key={fieldname}
                              fieldname={fieldname}
                              fieldtype={requestSchema.fieldtypes[i]}
                              values={requestValues}
                              onChange={(key, val) =>
                                setRequestValues((prev) => ({
                                  ...prev,
                                  [key]: val,
                                }))
                              }
                            />
                          ))}
                        </div>
                      ) : (
                        <div className="p-4 rounded-lg border border-border text-sm text-muted-foreground text-center">
                          {requestSchema
                            ? "No request parameters"
                            : "Loading schema..."}
                        </div>
                      )}
                    </div>

                    {/* Response Section */}
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="text-sm font-medium text-foreground">
                          Response
                        </h4>
                        {responseSchema &&
                          responseSchema.fieldnames.length > 0 && (
                            <span className="text-xs text-muted-foreground">
                              (Expected: {responseSchema.fieldnames.join(", ")})
                            </span>
                          )}
                      </div>
                      {response ? (
                        <div className="rounded-lg border border-border overflow-hidden">
                          {responseFields.length > 0 ? (
                            responseFields.map((field) => (
                              <ResponseFieldRow
                                key={field.name}
                                field={field}
                                expanded={expandedFields}
                                onToggle={toggleField}
                              />
                            ))
                          ) : (
                            <div className="p-4 text-sm text-muted-foreground text-center">
                              Empty response
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="p-4 rounded-lg border border-border text-sm text-muted-foreground text-center">
                          {responseSchema &&
                          responseSchema.fieldnames.length > 0 ? (
                            <div className="space-y-1">
                              <p>Call the service to see response</p>
                              <p className="text-xs text-[#767684]">
                                Fields:{" "}
                                {responseSchema.fieldnames.map((name, i) => (
                                  <span key={name}>
                                    <span className="font-mono">{name}</span>
                                    <span className="text-[#767684]">
                                      : {responseSchema.fieldtypes[i]}
                                    </span>
                                    {i < responseSchema.fieldnames.length - 1 &&
                                      ", "}
                                  </span>
                                ))}
                              </p>
                            </div>
                          ) : (
                            "Call the service to see response"
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  Select a service from the sidebar
                </div>
              )}
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </div>
    </div>
  );
}
