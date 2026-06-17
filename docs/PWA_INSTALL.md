# 📲 PWA Installation Guide

Versant Mastery AI is a **Progressive Web App** — installable straight from the browser, no app store, with offline support and a full-screen app experience. This is the **recommended** way to use it on mobile.

## Requirements

- Served over **HTTPS** (or `http://localhost` during development). Service workers, the mic, and "Add to Home screen" require a secure origin.
- A production build (`npm run build && npm run start`) — the service worker is disabled in dev mode by design.

## Install on Android — Chrome

1. Open the app URL in **Chrome**.
2. Either tap the **“Install Versant Mastery”** banner that appears, **or** open the **⋮ menu → Install app / Add to Home screen**.
3. Confirm. The app icon appears on your home screen and launches full-screen (no browser bar).

## Install on Android — Samsung Internet

1. Open the app URL in **Samsung Internet**.
2. Tap the **≡ menu** → **Add page to → Home screen**.
3. Confirm. Launches as a standalone app.

## Install on iOS — Safari

1. Open the app URL in **Safari**.
2. Tap the **Share** icon → **Add to Home Screen**.
3. Confirm. (iOS PWAs work, but background notifications are limited by the OS.)

## What works offline

After your first visit, the service worker caches the app shell and visited pages:

- ✅ Browsing previously-opened pages
- ✅ The dashboard shell, navigation, vocabulary cards already loaded
- ✅ A friendly **offline page** for uncached routes
- ✅ An **offline indicator** banner when you lose connection
- ✅ **Offline practice queue** — attempts you make offline are saved and **auto-synced** when you reconnect (XP/history catch up)
- ⚠️ Live AI feedback and brand-new content still need a connection (they hit the local server/Ollama)

## Managing the app

- **Update to the latest version / clear cache:** Settings → *Backup & Storage* → **Clear app cache** (unregisters the service worker and reloads).
- **Back up local data:** Settings → *Backup & Storage* → **Export backup** (downloads your preferences + offline queue as JSON; restore with **Restore backup**).
- **Uninstall:** long-press the home-screen icon → Uninstall / Remove.

## Verifying it's a valid PWA

In Chrome DevTools → **Application**:
- **Manifest** → `Versant Mastery AI`, icons 192/512 + maskable present.
- **Service Workers** → `sw.js` activated.
- **Lighthouse → PWA** → installable.
