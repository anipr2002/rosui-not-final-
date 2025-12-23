// app/(dashboard)/dashboard/live/page.tsx
// Live dashboard page - connects to ROS and displays real-time data

"use client";

import { LiveMosaicDashboard } from "@/components/pages/dashboard/live/LiveMosaicDashboard";

export default function LiveDashboardPage() {
  return <LiveMosaicDashboard />;
}
