import withPWAInit from "@ducanh2912/next-pwa";

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Self-contained server bundle for the Electron desktop build (and easy deploys).
  output: "standalone",
  // Prisma + bcryptjs are server-only; keep them external to the server bundle.
  experimental: {
    serverComponentsExternalPackages: ["@prisma/client", "bcryptjs"],
    // Improve tree-shaking / cut bundle size for large icon & chart libraries.
    optimizePackageImports: ["lucide-react", "recharts", "date-fns"],
    // Ensure the Prisma client + native query engine are traced into standalone.
    outputFileTracingIncludes: {
      "/**": ["./node_modules/.prisma/client/**", "./prisma/schema.prisma"],
    },
  },
  // Story prompts and vocabulary images are loaded from local/remote sources.
  images: {
    remotePatterns: [{ protocol: "https", hostname: "**" }],
  },
  // The app is designed to run fully offline; disable telemetry-friendly defaults.
  poweredByHeader: false,
};

// ── PWA (service worker, offline cache, installability) ───────────────────────
// Disabled in development to avoid caching headaches; enabled for production builds.
const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  cacheOnFrontEndNav: true,
  aggressiveFrontEndNavCaching: true,
  reloadOnOnline: true,
  // Offline fallback page when a navigation request can't be served from cache.
  fallbacks: {
    document: "/offline",
  },
  workboxOptions: {
    // Drop precaches from previous builds so a stale worker can't serve old chunks
    // (which 404 against a fresh build and surface as failed navigations).
    cleanupOutdatedCaches: true,
    // Never try to cache API mutations or auth — those must hit the network.
    navigateFallbackDenylist: [/^\/api\//],
    runtimeCaching: [
      {
        // App shell & pages: serve fast from cache, refresh in background.
        urlPattern: ({ request }) => request.mode === "navigate",
        handler: "NetworkFirst",
        options: {
          cacheName: "pages",
          networkTimeoutSeconds: 5,
          expiration: { maxEntries: 60, maxAgeSeconds: 7 * 24 * 60 * 60 },
        },
      },
      {
        urlPattern: ({ request }) => ["style", "script", "worker"].includes(request.destination),
        handler: "StaleWhileRevalidate",
        options: { cacheName: "assets", expiration: { maxEntries: 120 } },
      },
      {
        urlPattern: ({ request }) => request.destination === "image",
        handler: "StaleWhileRevalidate",
        options: { cacheName: "images", expiration: { maxEntries: 120, maxAgeSeconds: 30 * 24 * 60 * 60 } },
      },
      {
        urlPattern: ({ request }) => request.destination === "font",
        handler: "CacheFirst",
        options: { cacheName: "fonts", expiration: { maxEntries: 20, maxAgeSeconds: 365 * 24 * 60 * 60 } },
      },
      {
        // Read-only content APIs: usable offline after first fetch.
        urlPattern: /\/api\/(ollama\/models|achievements|analytics\/summary|vocabulary\/daily)/,
        handler: "NetworkFirst",
        options: { cacheName: "content-api", networkTimeoutSeconds: 5, expiration: { maxEntries: 40, maxAgeSeconds: 24 * 60 * 60 } },
      },
    ],
  },
});

export default withPWA(nextConfig);
