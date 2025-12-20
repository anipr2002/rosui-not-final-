import React from "react";
import { RoscoreNav } from "@/components/pages/roscore/roscore-nav";

export default function RoscoreLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-full flex-col">
      <RoscoreNav />
      <div className="flex-1 w-full overflow-auto">{children}</div>
    </div>
  );
}
