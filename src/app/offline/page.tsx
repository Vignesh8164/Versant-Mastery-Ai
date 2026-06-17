import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata = { title: "Offline — Versant Mastery AI" };

// Standalone fallback page served by the service worker when a navigation
// request can't be fulfilled (used by next-pwa `fallbacks.document`).
export default function OfflinePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-muted">
        <WifiOff className="h-8 w-8 text-muted-foreground" />
      </div>
      <h1 className="text-2xl font-bold">You're offline</h1>
      <p className="max-w-sm text-muted-foreground">
        This page isn't cached yet. Versant Mastery AI works offline for pages you've already visited — reconnect to
        load new content.
      </p>
      <Link
        href="/dashboard"
        className="rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground"
      >
        Go to dashboard
      </Link>
    </div>
  );
}
