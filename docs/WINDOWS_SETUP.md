# 🪟 Windows Setup Guide — Versant Mastery AI

This guide walks you through installing and running Versant Mastery AI on Windows 10/11, from a clean machine to a running app.

---

## 1. Install Node.js

1. Download the **LTS** installer from <https://nodejs.org> (v18 or newer).
2. Run it and accept the defaults.
3. Verify in a new PowerShell window:
   ```powershell
   node --version   # should print v18.x or higher
   npm --version
   ```

---

## 2. Get the project

Place the `VERSANT` folder anywhere (e.g. `E:\VERSANT`). Open **PowerShell** in that folder:

> Tip: in File Explorer, Shift + Right-click the folder → **Open PowerShell window here**.

---

## 3. One-click setup

Double-click **`setup.bat`**, or run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup.ps1
```

This will:

1. ✅ Check Node.js
2. ✅ Create `.env` with a secure generated secret
3. ✅ Install dependencies (`npm install`)
4. ✅ Generate the Prisma client
5. ✅ Create the SQLite database (`prisma/dev.db`)
6. ✅ Seed demo accounts, achievements and starter content
7. ✅ Offer to set up Ollama (optional)

---

## 4. (Optional) Install Ollama for local AI

The app works without it, but Ollama unlocks AI-generated feedback and content.

1. Download from <https://ollama.com/download/windows> and install.
2. In PowerShell:
   ```powershell
   ollama pull llama3
   # or: ollama pull qwen2   /   ollama pull mistral   /   ollama pull gemma
   ```
3. Ollama runs automatically at `http://127.0.0.1:11434`. The app detects models on the **Settings** page.

---

## 5. Launch

Double-click **`start.bat`**, or run:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\start.ps1
```

Then open **http://localhost:3000** in **Google Chrome** or **Microsoft Edge** (best Web Speech support).

**Log in with:**
- Learner: `demo@versant.local` / `demo1234`
- Admin: `admin@versant.local` / `admin123`

For an optimized production build instead of dev mode:
```powershell
powershell -ExecutionPolicy Bypass -File scripts\start.ps1 -Prod
```

---

## 6. Allow microphone access

The speaking modules need your microphone:

1. When prompted by the browser, click **Allow**.
2. If you blocked it, click the 🔒/🎤 icon in the address bar → allow microphone for `localhost`.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| `running scripts is disabled on this system` | Use the `-ExecutionPolicy Bypass` form shown above, or run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`. |
| Port 3000 in use | Stop the other app, or run `npm run dev -- -p 3001`. |
| Mic / speech not working | Use Chrome or Edge; allow mic permission. |
| Ollama "Offline" badge | Run `ollama serve` and pull a model; not required for the app to work. |
| Want to start over | Delete `prisma\dev.db`, then `npm run db:push` and `npm run db:seed`. |
