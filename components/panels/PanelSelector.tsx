// components/panels/PanelSelector.tsx
// Command palette style panel type picker for adding panels to the dashboard

"use client";

import { useState } from "react";
import { panelRegistry } from "@/lib/panels/registry";
import { useDashboardStore } from "@/lib/stores/dashboardStore";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

// ==================== Props ====================

interface PanelSelectorProps {
  /** Called when a panel is selected, receives the new panel ID */
  onSelect: (panelId: string) => void;
}

// ==================== Component ====================

export function PanelSelector({ onSelect }: PanelSelectorProps) {
  const [open, setOpen] = useState(false);
  const addPanel = useDashboardStore((s) => s.addPanel);
  const mode = useDashboardStore((s) => s.mode);

  // Get panels and filter by supported sources
  const availablePanels = panelRegistry.getAll().filter((panel) => {
    // If no supportedSources specified, default to supporting both
    if (!panel.supportedSources || panel.supportedSources.length === 0) {
      return true;
    }
    return panel.supportedSources.includes(mode);
  });

  const handleSelect = (type: string) => {
    try {
      const panelId = addPanel(type);
      onSelect(panelId);
      setOpen(false);
    } catch (error) {
      console.error("Failed to add panel:", error);
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm">
          <Plus className="size-4 mr-2" />
          Add Panel
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-64 p-0" align="start">
        <Command>
          <CommandInput placeholder="Search panels..." />
          <CommandList>
            <CommandEmpty>No panels found</CommandEmpty>
            <CommandGroup heading="Available Panels">
              {availablePanels.map((panel) => {
                const Icon = panel.icon;
                return (
                  <CommandItem
                    key={panel.type}
                    value={panel.type}
                    onSelect={() => handleSelect(panel.type)}
                    className="cursor-pointer"
                  >
                    <Icon className="size-4 mr-2 text-muted-foreground" />
                    <span>{panel.title}</span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
