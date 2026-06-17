# 🤖 Android (Capacitor) Build & APK Guide

This guide covers building the **native Android APK** with Capacitor.

## Architecture (read this first)

Versant Mastery AI is a **server-rendered Next.js app** (API routes, Prisma, SQLite, server auth). It is **not** a static export, so the Android app is a thin **Capacitor shell that loads the running Next.js server** over the network via `server.url` in [`capacitor.config.ts`](../capacitor.config.ts). This preserves **100% of functionality** (auth, scoring, Ollama, analytics, mock tests) with no rewrite.

> For a fully self-contained, no-server offline native app you would need to refactor to a static client + on-device storage — that is intentionally out of scope (it would mean rewriting the backend). The **PWA** (see [PWA_INSTALL.md](./PWA_INSTALL.md)) is the recommended installable + offline-capable path; the APK is for app-store-style distribution.

## Prerequisites

- **Android Studio** (includes the Android SDK + platform-tools) — <https://developer.android.com/studio>
- **JDK 17** (bundled with recent Android Studio)
- Environment: `ANDROID_HOME` set, `platform-tools` on `PATH` (for `adb`)
- The Next.js server must be **reachable from the device/emulator**

## Step 1 — Run the server

```powershell
npm run build
npm run start          # serves http://localhost:3000
```

Find your PC's LAN IP (same Wi‑Fi as the phone): `ipconfig` → IPv4 Address, e.g. `192.168.1.42`.

## Step 2 — Point the app at the server

Set `CAP_SERVER_URL` **before syncing**:

```powershell
# Android emulator (maps to host localhost):
$env:CAP_SERVER_URL = "http://10.0.2.2:3000"

# Physical device on the same Wi‑Fi:
$env:CAP_SERVER_URL = "http://192.168.1.42:3000"

# Hosted server:
$env:CAP_SERVER_URL = "https://your-domain"
```

## Step 3 — Sync & build

```powershell
npm run android:sync          # copy config + web shell + plugins into android/
```

**Option A — Debug APK (fastest, installs immediately):**
```powershell
npm run android:apk
# → android/app/build/outputs/apk/debug/app-debug.apk
adb install android/app/build/outputs/apk/debug/app-debug.apk
```

**Option B — Android Studio (recommended for first run):**
```powershell
npm run android:open          # opens the project in Android Studio
# Press Run ▶ with a device/emulator selected
```

**Option C — Release APK (signed, for distribution):**
1. Create a keystore (one time):
   ```powershell
   keytool -genkey -v -keystore versant.keystore -alias versant -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Add signing to `android/app/build.gradle` (or `~/.gradle/gradle.properties`):
   ```gradle
   android {
     signingConfigs {
       release {
         storeFile file("/absolute/path/versant.keystore")
         storePassword "••••"
         keyAlias "versant"
         keyPassword "••••"
       }
     }
     buildTypes { release { signingConfig signingConfigs.release } }
   }
   ```
3. Build:
   ```powershell
   npm run android:build
   # → android/app/build/outputs/apk/release/app-release.apk
   ```

## Permissions

The manifest already declares `RECORD_AUDIO`, `MODIFY_AUDIO_SETTINGS`, `POST_NOTIFICATIONS`, `VIBRATE`, `INTERNET`. Android prompts for the mic the first time you record and for notifications when you enable reminders.

## Updating after code changes

```powershell
# (server changes are picked up automatically since the app loads the live URL)
npm run android:sync          # only needed when config/plugins/icons change
```

## Troubleshooting

| Problem | Fix |
|---|---|
| Blank/"Connecting…" screen | `CAP_SERVER_URL` not set or server unreachable. Re-set it, `npm run android:sync`, rebuild. Confirm the phone can open the URL in Chrome. |
| Mic doesn't work | Grant the microphone permission; ensure `RECORD_AUDIO` is in the manifest (it is). |
| `http://` blocked | `allowMixedContent` + `cleartext` are enabled for `http://` URLs in `capacitor.config.ts`. Use HTTPS in production. |
| Gradle/JDK errors | Open once in Android Studio to let it install matching SDK/Gradle. |
