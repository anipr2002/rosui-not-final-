"use client";

import { ServicesDisplay } from "@/components/pages/roscore/services-display";

export default function ServicesPage() {
  return (
    <div className="flex-1 w-full bg-white dark:bg-background">
      <div className="w-full h-full">
        <ServicesDisplay />
      </div>
    </div>
  );
}
