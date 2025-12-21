"use client";

import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn } from "@/lib/utils";
import {
  useLogsStore,
  useFilteredLogs,
  useUniqueNodes,
} from "@/lib/stores/logsStore";
import type { LogLevel, ExportFormat } from "@/lib/logs/types";
import { downloadLogs } from "@/lib/logs/utils";
import {
  Search,
  Filter,
  Trash2,
  Pause,
  Play,
  Download,
  ChevronDown,
} from "lucide-react";

const LOG_LEVELS: LogLevel[] = ["DEBUG", "INFO", "WARN", "ERROR", "FATAL"];

export function LogsToolbar() {
  const filters = useLogsStore((s) => s.filters);
  const setFilters = useLogsStore((s) => s.setFilters);
  const toggleLevel = useLogsStore((s) => s.toggleLevel);
  const isPaused = useLogsStore((s) => s.isPaused);
  const setPaused = useLogsStore((s) => s.setPaused);
  const clearLogs = useLogsStore((s) => s.clearLogs);
  const logs = useLogsStore((s) => s.logs);
  const filteredLogs = useFilteredLogs();
  const uniqueNodes = useUniqueNodes();

  const [exportOpen, setExportOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<ExportFormat>("text");
  const [exportFiltered, setExportFiltered] = useState(true);

  const handleExport = () => {
    const logsToExport = exportFiltered ? filteredLogs : logs;
    downloadLogs(logsToExport, exportFormat);
    setExportOpen(false);
  };

  const activeFilterCount =
    (5 - filters.levels.size > 0 ? 1 : 0) +
    (filters.nodeFilter ? 1 : 0) +
    (filters.textSearch ? 1 : 0);

  return (
    <div className="flex items-center gap-2 p-4 border-b border-border bg-background">
      {/* Search */}
      <div className="relative flex-1 max-w-xs">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          value={filters.textSearch}
          onChange={(e) => setFilters({ textSearch: e.target.value })}
          placeholder="Search logs..."
          className="h-8 pl-9 text-sm bg-background"
          spellCheck={false}
        />
      </div>

      {/* Level Filter */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="sm" className="h-8 gap-2">
            <Filter className="h-4 w-4" />
            Level
            {5 - filters.levels.size > 0 && (
              <span className="ml-1 px-1.5 py-0.5 text-[10px] bg-primary text-primary-foreground rounded">
                {filters.levels.size}
              </span>
            )}
            <ChevronDown className="h-3 w-3" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuLabel>Log Levels</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {LOG_LEVELS.map((level) => (
            <DropdownMenuCheckboxItem
              key={level}
              checked={filters.levels.has(level)}
              onCheckedChange={() => toggleLevel(level)}
            >
              {level}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Node Filter */}
      {uniqueNodes.length > 0 && (
        <Select
          value={filters.nodeFilter || "all"}
          onValueChange={(v) =>
            setFilters({ nodeFilter: v === "all" ? "" : v })
          }
        >
          <SelectTrigger className="h-8 w-[160px] text-sm">
            <SelectValue placeholder="All nodes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All nodes</SelectItem>
            {uniqueNodes.map((node) => (
              <SelectItem key={node} value={node}>
                {node}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <div className="flex-1" />

      {/* Stats */}
      <span className="text-xs text-muted-foreground">
        {filteredLogs.length}
        {filteredLogs.length !== logs.length && ` / ${logs.length}`} logs
      </span>

      {/* Pause/Resume */}
      <Button
        variant={isPaused ? "default" : "outline"}
        size="sm"
        className="h-8 gap-2"
        onClick={() => setPaused(!isPaused)}
      >
        {isPaused ? (
          <>
            <Play className="h-4 w-4" />
            Resume
          </>
        ) : (
          <>
            <Pause className="h-4 w-4" />
            Pause
          </>
        )}
      </Button>

      {/* Clear */}
      <Button
        variant="outline"
        size="sm"
        className="h-8"
        onClick={clearLogs}
        disabled={logs.length === 0}
      >
        <Trash2 className="h-4 w-4" />
      </Button>

      {/* Export Dialog */}
      <Dialog open={exportOpen} onOpenChange={setExportOpen}>
        <DialogTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-8"
            disabled={logs.length === 0}
          >
            <Download className="h-4 w-4" />
          </Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Export Logs</DialogTitle>
            <DialogDescription>
              Download logs as a file. Choose your export options below.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Format</Label>
              <Select
                value={exportFormat}
                onValueChange={(v) => setExportFormat(v as ExportFormat)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="text">Plain Text (.txt)</SelectItem>
                  <SelectItem value="json">JSON (.json)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Logs to Export</Label>
              <Select
                value={exportFiltered ? "filtered" : "all"}
                onValueChange={(v) => setExportFiltered(v === "filtered")}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="filtered">
                    Filtered ({filteredLogs.length} logs)
                  </SelectItem>
                  <SelectItem value="all">All ({logs.length} logs)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setExportOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleExport}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
