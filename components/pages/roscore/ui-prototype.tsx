"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";
import { Info } from "lucide-react";

/**
 * Ceramic Design System Tokens (Mapped from globals.css)
 *
 * Backgrounds:
 * - bg-ceramic-gray-50 (#fafafa)
 * - bg-ceramic-gray-1500 (#2b2b34) (?) -> checked globals.css, found #2b2b34 is gray-1200 or similar
 *   Actually globals.css has:
 *   --color-ceramic-gray-50: #fafafa;
 *   --color-ceramic-main: (Not explicitly defined in :root for light, but likely white or background)
 *   --color-ceramic-focus: #0066ff;
 *
 *   We will use equivalent Tailwind classes where the exact ceramic classes might be missing or custom defined.
 *   The user snippet uses: `bg-ceramic-gray-50`, `bg-ceramic-main`, `text-ceramic-secondary`
 *   We'll use arbitrary values or standard tailwind colors that match if the custom classes aren't fully set up in tailwind config yet.
 *   However, since I saw `globals.css` defining some `--color-ceramic-*` vars, I'll rely on those if I can, or fallback to hex/generic.
 *
 *   Revisiting globals.css:
 *   --color-ceramic-gray-700: #767684;
 *   --color-ceramic-gray-1200: #2b2b34;
 *   --color-ceramic-primary: #2b2b34;
 *   --color-ceramic-gray-50: #fafafa;
 *
 *   The snippet uses `bg-ceramic-main`. I don't see that in globals.css. I will assume it's white for light mode.
 */

// Tab definition
interface Tab {
  id: string;
  label: string;
  value: number;
  subtitle: string;
  info?: boolean;
}

const TABS: Tab[] = [
  {
    id: "active",
    label: "Active users",
    value: 4,
    subtitle: "Week of December 15th",
    info: true,
  },
  {
    id: "new",
    label: "New users",
    value: 4,
    subtitle: "Week of December 15th",
  },
  {
    id: "retained",
    label: "Retained users",
    value: 0,
    subtitle: "Week of December 15th",
  },
  {
    id: "reactivated",
    label: "Reactivated users",
    value: 0,
    subtitle: "Week of December 15th",
  },
];

export function UIPrototype() {
  const [selectedTab, setSelectedTab] = useState("active");

  return (
    <div className="w-full max-w-6xl mx-auto p-6">
      <div className="overflow-hidden rounded-3xl bg-[#fafafa] p-1 dark:bg-sidebar">
        {/* Tab List */}
        <div
          className="relative z-10 isolate grid grid-cols-2 grid-rows-2 md:grid-cols-4 md:grid-rows-1"
          role="tablist"
        >
          {TABS.map((tab) => {
            const isSelected = selectedTab === tab.id;

            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedTab(tab.id)}
                className={cn(
                  "group/tab relative flex-1 cursor-pointer px-6 py-4 text-left transition-all outline-none",
                  // Corner rounding for first and last
                  "first:rounded-l-xl last:rounded-r-xl",
                  // Background for unselected
                  !isSelected && "bg-[#fafafa] dark:bg-sidebar",
                  // Focus ring
                  "focus-visible:ring-2 focus-visible:ring-[#0066ff] focus-visible:z-20"
                )}
              >
                {/* Active Tab Background (Simulating the white card effect) */}
                {isSelected && (
                  <span className="absolute inset-0 z-[-1] rounded-xl bg-white shadow-[0_0_0_1px_rgba(25,28,33,0.04),0_1px_2px_rgba(25,28,33,0.06),0px_0px_2px_rgba(0,0,0,0.08)] dark:bg-background dark:shadow-none" />
                )}

                <div className="relative z-10 flex flex-col gap-1">
                  {/* Label Row */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={cn(
                          "text-[13px] font-medium transition-colors duration-200",
                          isSelected
                            ? "text-black dark:text-white"
                            : "text-[#767684]"
                        )}
                      >
                        {tab.label}
                      </span>
                      {tab.info && <Info className="size-3.5 text-[#767684]" />}
                    </div>
                  </div>

                  {/* Value */}
                  <span
                    className={cn(
                      "text-2xl font-semibold transition-colors duration-200",
                      isSelected
                        ? "text-black dark:text-white"
                        : "text-[#767684]"
                    )}
                  >
                    {tab.value}
                  </span>

                  {/* Subtitle */}
                  <span className="text-[13px] text-[#767684]">
                    {tab.subtitle}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Tab Panel Content (Placeholder) */}
        <div className="mt-1 relative">
          <div className="rounded-xl bg-white dark:bg-background min-h-[500px] shadow-[0_0_0_1px_rgba(25,28,33,0.04),0_1px_2px_rgba(25,28,33,0.06),0px_0px_2px_rgba(0,0,0,0.08)] flex flex-col">
            {/* We strictly follow "Ignore the graph... Just keep it empty for now" */}
            <div className="flex-1 w-full h-full flex items-center justify-center p-8">
              <div className="text-center space-y-2">
                <p className="text-sm font-medium text-muted-foreground">
                  Chart Area for {TABS.find((t) => t.id === selectedTab)?.label}
                </p>
                <p className="text-xs text-muted-foreground/60">
                  (Placeholder)
                </p>
              </div>
            </div>

            {/* Footer Legend/Note from snippet */}
          </div>
          <div className="p-4">
            <div className="flex items-center gap-2 text-xs text-[#767684]">
              <span className="flex items-center justify-center size-4">✦</span>
              <span>
                Click any segment of the chart above to view the user list for
                that cohort
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default UIPrototype;
