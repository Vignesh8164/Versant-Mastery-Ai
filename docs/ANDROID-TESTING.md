# 📱 Android microphone testing (secure context / HTTPS)

## TL;DR

Android Chrome hides the microphone APIs unless the page is a **secure context**
(`https://`, `localhost`, or `127.0.0.1`). The app is currently opened at
`http://192.168.0.100:3000`, so:

```
window.isSecureContext            = false
navigator.mediaDevices            = undefined   → getUserMedia missing
```

…and every speaking module correctly refuses to record. **Serve the app over HTTPS** and
all of it works — no recorder code changes. Recommended path: locally-trusted cert (mkcert)
+ `npm run start:https`.

---

## Root cause (confirmed)

This is **not** an auth, session, routing, React, or recorder bug. The capture stack is one
chain used by all five speaking modules:

```
RecordPanel  →  useRecorder  →  useMediaRecorder  →  navigator.mediaDevices.getUserMedia
```

`useMediaRecorder` sets `supported = hasGetUserMedia && hasMediaRecorder`
(`src/hooks/use-media-recorder.ts`). On `http://<LAN-IP>` Android Chrome does not attach
`navigator.mediaDevices`, so `getUserMedia` is absent → capability **Level C/D** → the mic
button is disabled. The diagnostics in `src/lib/audio/capabilities.ts` already name this:

> "Microphone capture requires HTTPS or localhost. HTTP LAN addresses such as 192.168.x.x
> are not enough."

`MediaRecorder` and `SpeechRecognition` reporting `true` is a red herring — those globals
exist regardless; the gate is `navigator.mediaDevices`, which the browser withholds on an
insecure origin. Fix the origin → `getUserMedia` reappears → Level **A** → recording works.

---

## Why HTTPS (and not the other options) is the fix

| Option | Verdict |
| --- | --- |
| **A. HTTPS LAN dev/prod server** | ✅ **Chosen.** Directly flips `isSecureContext` to `true`. Implemented below. |
| **D. Trusted (mkcert) cert** | ✅ **This is how we make A trustworthy** on the phone — no warnings, and the PWA/service worker can register over LAN. Folded into A. |
| **E. Reverse proxy / tunnel** | ✅ Valid alternative. A Cloudflare quick tunnel needs zero certs but is public + needs internet. Documented as a fallback. |
| **B. PWA install** | ⚠️ Does **not** change the secure context and *requires* HTTPS to install. It's a UX layer on top of A, not the fix. |
| **C. Capacitor wrapper** | ✅ The real long-term shipping app (already scaffolded). But because this is an SSR app (Prisma/SQLite/API routes, not a static export), the WebView still loads `server.url` from the network — so it **also needs the server on HTTPS**. Same prerequisite as A. Plan at the bottom. |

Every path converges on "serve the Next.js app over HTTPS." A is the minimal, production-grade
way to get there and it unlocks B and C for free.

---

## One-time setup (≈ 3 min)

1. **Install mkcert** (creates a local Certificate Authority and issues trusted certs):

   ```powershell
   winget install FiloSottile.mkcert     # or: choco install mkcert  /  scoop install mkcert
   ```

2. **Trust the local CA on this PC** and **issue a cert for your LAN IP**:

   ```powershell
   mkcert -install
   mkcert -key-file certs/key.pem -cert-file certs/cert.pem 192.168.0.100 localhost 127.0.0.1
   ```

   > Your Wi-Fi LAN IP is **192.168.0.100** (confirmed via `ipconfig`; the phone must be on
   > the same Wi-Fi). If it changes, re-run the second command with the new IP.

3. **Trust the same CA on the Android phone** (gives a clean padlock — no warnings, and lets
   the PWA install). Find the CA file:

   ```powershell
   mkcert -CAROOT      # prints the folder containing rootCA.pem
   ```

   Copy `rootCA.pem` to the phone (USB / email / `\\` share), rename to `rootCA.crt`, then:
   **Settings → Security → Encryption & credentials → Install a certificate → CA certificate**
   → pick the file → accept the "network may be monitored" notice (it's your own dev CA).

   *Skip step 3 if you just want a quick check* — you can instead tap **Advanced → Proceed**
   past the warning each time; the context still becomes secure.

---

## Run it

Stop the existing HTTP server first (port 3000 is currently held by a running `next start` —
that's the `EADDRINUSE` in your terminal). Then:

**Production parity (recommended — PWA + offline active):**

```powershell
npm run build
npm run start:https
```

**Quick dev check (HMR, faster to iterate; PWA disabled in dev):**

```powershell
npm run dev:https
```

Both bind `0.0.0.0:3000` over TLS using `certs/`. On the phone open:

```
https://192.168.0.100:3000
```

> Windows Firewall may prompt the first time — allow Node on **Private** networks.
> To use a different port: `$env:PORT=3443; npm run start:https`.

---

## Verify all five speaking modules

Open `https://192.168.0.100:3000` on Android. Anywhere a recorder appears it shows a
"Temporary audio diagnostics" panel — confirm the top rows now read:

```
window.isSecureContext            = true
navigator.mediaDevices exists?    = true
getUserMedia exists?              = true
Current recording strategy        = MediaRecorder with live speech recognition
```

Then exercise each module (the first tap triggers the Android mic permission prompt — allow it):

- [ ] **Reading** (`speaking-module.tsx`) — read the passage, mic level meter moves, audio plays back on review.
- [ ] **Repeat Sentence** (`sentence-build-module.tsx`) — record, review playback, submit.
- [ ] **Story Retelling** (`story-module.tsx`) — records up to the 60s auto-stop, playback present.
- [ ] **Open Questions** (`speaking-module.tsx`) — free answer captured, transcript editable, submit.
- [ ] **Mock Test** (`mock-test-runner.tsx`) — each speaking section records and advances.

All five flow through the same `RecordPanel`, so a green check on one strongly implies the
rest; run each once to confirm permission + submit wiring end-to-end.

> The on-screen "Temporary audio diagnostics" block was a debugging aid. Once verified, it
> can be removed from `src/components/practice/record-panel.tsx` (the `diagnosticRows` block)
> — optional, not required for functionality.

---

## Fallback: zero-cert tunnel

If you can't install mkcert / a CA on the phone, a tunnel gives a publicly-trusted HTTPS URL
that Android accepts with no setup (needs internet; URL is public but random):

```powershell
npm run start            # plain HTTP on :3000
cloudflared tunnel --url http://localhost:3000
# open the printed https://<random>.trycloudflare.com on Android
```

---

## Long-term: finish the Capacitor Android app (Option C)

Capacitor is already wired (`capacitor.config.ts`, `android/`, `RECORD_AUDIO` in the
manifest, `android:*` npm scripts). Because the app is SSR (not a static export), the WebView
loads the live server via `server.url`, so it must point at the **HTTPS** origin above:

```powershell
# PC: run the HTTPS server (above), then build/sync the wrapper against it
$env:CAP_SERVER_URL = "https://192.168.0.100:3000"
npm run android:sync
npm run android:open      # build & run from Android Studio onto the device
```

Notes / risks for the wrapper:
- `androidScheme: "https"` is already set, and `capacitor.config.ts` correctly sets
  `cleartext:false` for an `https://` URL — good.
- A **user-installed** mkcert CA is trusted by Chrome but **not** by the WebView by default
  on Android 7+. For Capacitor, either (a) add an Android `network_security_config.xml` that
  trusts user CAs for debug builds, or (b) point `CAP_SERVER_URL` at a host with a real
  publicly-trusted cert. For day-to-day device testing, plain Chrome (above) is simpler.
- Capacitor maps the WebView mic request to the native `RECORD_AUDIO` runtime permission
  automatically — the manifest already declares it.

---

## Remaining risks / gotchas

- **LAN IP changes** (DHCP) → re-issue the cert (`mkcert ... <new-ip> ...`) or reserve a
  static lease for the PC.
- **Port 3000 in use** → stop the old HTTP server (or set `PORT`). You saw `EADDRINUSE`
  because a `next start` was already running.
- **Prisma `EPERM` on `npm run build`** (also in your terminal) is a Windows file lock: stop
  all running `node`/`next` processes before `npm run build`, then start the HTTPS server.
- **mkcert CA must be installed on every test phone** for warning-free HTTPS (or use the
  tunnel / tap-through).
- **iOS Safari** behaves the same (needs HTTPS); the mkcert CA install path differs but the
  server side is identical.
