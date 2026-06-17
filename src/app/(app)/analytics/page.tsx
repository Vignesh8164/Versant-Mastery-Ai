"use client";

import dynamic from "next/dynamic";
import { Loader2 } from "lucide-react";

// Charts (Recharts) are heavy — load the dashboard on the client only, so the
// chart library stays out of the route's initial JS payload.
const AnalyticsDashboard = dynamic(
  () => import("@/components/analytics/analytics-dashboard").then((m) => m.AnalyticsDashboard),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    ),
  },
);

export default function AnalyticsPage() {
  return <AnalyticsDashboard />;
}
