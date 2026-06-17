"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

// Recharts is heavy; load it only when a chart actually renders. This keeps it
// out of the initial bundle of pages that embed charts (dashboard, fluency).
export const MiniTrend = dynamic(() => import("./mini-trend").then((m) => m.MiniTrend), {
  ssr: false,
  loading: () => <Skeleton className="h-[220px] w-full" />,
});
