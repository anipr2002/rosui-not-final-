import React from "react";
import { TopicsDisplay } from "@/components/pages/roscore/topics-display";

export default function TopicsPage() {
  return (
    <div className="flex-1 w-full bg-white dark:bg-background">
      <TopicsDisplay />
    </div>
  );
}
