# 📥 Installing Versant Mastery AI

Three ways to run it. **Windows Desktop is the recommended, fully self-contained
option** — it bundles everything and needs no certificates, terminals, or setup.

---

## 🖥️ Windows Desktop (recommended)

The desktop app bundles the server, database, and microphone support. Because it
runs on `http://localhost` (a browser "secure context"), the microphone works
**without any certificates or HTTPS setup**.

### For users
1. Download **`Versant Mastery AI Setup x.y.z.exe`** from the
   [Releases page](../../releases).
2. Double-click it. It installs, creates a **Desktop** and **Start Menu** shortcut.
3. Launch from the shortcut. The app starts its own local server and opens
   automatically — **no terminal, no browser config**.
4. Allow the microphone when prompted. Done.

Your data (database, settings) lives in your private user folder
(`%APPDATA%\Versant Mastery AI`) and never leaves your machine.

### For maintainers (building the installer)
Requires Windows + Node 18.18+, then:
```bash
npm install
npm run release:windows      # → dist-desktop/Versant Mastery AI Setup x.y.z.exe
```
(Optional branding: drop a 256×256 `build/icon.ico` before building.)

---

## 📱 Android & 🌐 PWA — important architecture note

This app is a **server application** (Next.js + Prisma + SQLite + Node APIs). A
phone's browser/WebView **cannot run that server on the device**, so the Android
(Capacitor) build and the installable PWA are **companions that connect to a
running server** — they are not standalone offline apps.

Practical setup: run the **Windows Desktop app** (or `npm run start:https`) on a
PC, then on the phone open the app's address on the **same Wi-Fi**.

### PWA (no app store)
1. Have the server running and reachable over **HTTPS** (the desktop app uses
   `localhost`; for LAN use `npm run start:https`).
2. On the phone, open the server URL in Chrome → menu → **Install app /
   Add to Home screen**.
3. See [docs/PWA_INSTALL.md](docs/PWA_INSTALL.md).

### Android APK (Capacitor)
The microphone needs a **secure context**, so the APK must point at an **HTTPS**
server URL. See [docs/ANDROID_BUILD.md](docs/ANDROID_BUILD.md) and:
```bash
# point the wrapper at your running HTTPS server, then build:
set CAP_SERVER_URL=https://<server-ip>:3000   # PowerShell: $env:CAP_SERVER_URL=...
npm run build:android        # debug APK   → android/app/build/outputs/apk/debug/
npm run release:android      # release APK (needs a signing keystore)
```
Requires Android Studio / the Android SDK. Release APKs must be signed with your
own keystore (see the Android guide).

---

## 🧑‍💻 Run from source (any OS, for development)
```bash
npm install
npm run setup        # generate client, create + seed the local SQLite DB
npm run dev          # http://localhost:3000
```
See [CONTRIBUTING.md](CONTRIBUTING.md) for the full developer workflow.
