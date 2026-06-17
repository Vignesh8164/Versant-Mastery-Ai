# 🚢 Deployment Guide — Versant Mastery AI

Versant Mastery AI is **offline-first** and designed to run **locally** on the user's machine. This guide covers production builds, running it persistently, and notes for hosting.

---

## Production build (local)

```bash
npm install
npm run db:generate
npm run db:push
npm run db:seed          # first time only
npm run build            # prisma generate + next build
npm run start            # serves on http://localhost:3000
```

Set a strong secret in `.env`:

```env
AUTH_SECRET="<64+ random hex chars>"
NODE_ENV="production"
```

Generate one:
```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## Run persistently on Windows

**Option A — Scheduled Task (simplest):**
1. Open *Task Scheduler* → *Create Task*.
2. Trigger: *At log on*.
3. Action: *Start a program* → `powershell.exe`
   Arguments: `-ExecutionPolicy Bypass -File "E:\VERSANT\scripts\start.ps1" -Prod`
   Start in: `E:\VERSANT`

**Option B — PM2 (Node process manager):**
```bash
npm i -g pm2
npm run build
pm2 start "npm run start" --name versant
pm2 save
pm2 startup        # follow printed instructions to run on boot
```

---

## Data, backup & reset

- All data lives in **`prisma/dev.db`** (SQLite). Back it up by copying that file, or use the **Admin → Download database backup** button.
- Reset everything: delete `prisma/dev.db`, then `npm run db:push && npm run db:seed`.
- Migrate to a server DB later by changing the Prisma `datasource` provider (e.g. to `postgresql`) and running `prisma migrate`.

---

## Android / LAN device testing (microphone)

Android Chrome only exposes the microphone APIs (`getUserMedia`, `MediaRecorder`) in a
**secure context** — `https://`, `localhost`, or `127.0.0.1`. Opening the app at
`http://192.168.x.x:3000` makes `window.isSecureContext === false`, so the mic is hidden and
every speaking module shows "Microphone not available". The recorder code is correct — it
just needs HTTPS. Full workflow: **[ANDROID-TESTING.md](ANDROID-TESTING.md)**.

Quick version:

```bash
# one-time: install mkcert, trust a local CA, issue a cert for this machine's LAN IP
winget install FiloSottile.mkcert
mkcert -install
mkcert -key-file certs/key.pem -cert-file certs/cert.pem 192.168.0.100 localhost 127.0.0.1

npm run build
npm run start:https        # serves HTTPS on 0.0.0.0:3000 (PWA/offline active)
# open https://192.168.0.100:3000 on Android (install mkcert rootCA there for zero warnings)
```

---

## Hosting notes (optional)

This app assumes **local AI and local speech**, so a typical cloud host won't have Ollama or a microphone-friendly origin. If you still want to host the web UI:

- **Microphone requires a secure context** — serve over **HTTPS** (Web Speech & MediaRecorder are blocked on plain HTTP except `localhost`).
- **Ollama** would need to be reachable from the server; set `OLLAMA_BASE_URL` accordingly, or rely on the built-in procedural fallback.
- SQLite works on a single instance with a persistent disk. For multi-instance hosting, switch Prisma to PostgreSQL/MySQL.
- A Node host (not edge) is required — Prisma and bcrypt run on the Node.js runtime (already configured via `runtime = "nodejs"` on the API routes).

---

## Performance

- Next.js App Router with server components keeps initial payloads small.
- Charts, jsPDF and audio code are **client components / dynamically imported**, so they don't bloat first load.
- SQLite reads are local and sub-millisecond; random prompt selection uses indexed counts.
- Targets: < 2s first load, < 1s client navigation.
