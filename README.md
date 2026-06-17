# 🎤 Versant Mastery AI

> An AI-powered English speaking improvement platform for **Pearson Versant** test preparation and professional communication interviews. **100% local, offline-first, and free** — no OpenAI key or paid APIs required.

Versant Mastery AI simulates the complete Versant-style assessment experience and gives detailed feedback on your **fluency, pronunciation, vocabulary, sentence mastery, listening, story retelling, open responses, and speaking confidence**.

---

## ✨ Highlights

- **Six Versant-style modules** — Reading, Repeat Sentence, Short Answer, Sentence Build, Story Retelling, Open Questions.
- **Vocabulary trainer**, **Fluency coach**, **weakness-based daily plans**, and a **full timed mock exam**.
- **Local AI** via [Ollama](https://ollama.com) — auto-detects `llama3`, `qwen`, `mistral`, `gemma`; with a deterministic **procedural fallback** so it works with **zero models installed**.
- **Free speech** — browser Web Speech API for live transcription, browser SpeechSynthesis for prompts, optional local Whisper.
- **Detailed scoring engine** — word-level accuracy, pronunciation reports (fillers, pauses, problem sounds), WPM, fluency consistency.
- **Gamification** — XP, levels, daily streaks, achievements.
- **Analytics dashboard** with Recharts, plus **PDF & CSV export**.
- **Admin panel** — generate content in bulk, view stats, back up the database.
- **Works fully offline** — local SQLite, local AI, local speech.
- **📱 Mobile-first & installable** — responsive down to 320px with a bottom nav, an installable **PWA** (service worker, offline page, install prompt), mic noise-suppression + level meter, practice reminders, offline sync, and a **Capacitor Android** wrapper for APK builds.

---

## 🖥️ Desktop (Windows) — recommended

Install the one-click desktop app. It **bundles the server and database**, starts
automatically (no terminal), and the **microphone works with no certificates**
because it runs on `localhost` (a secure context).

- Download **`Versant Mastery AI Setup x.y.z.exe`** from [Releases](../../releases), or build it:

```bash
npm run release:windows   # → dist-desktop/Versant Mastery AI Setup x.y.z.exe
```

Full instructions for all platforms: **[INSTALL.md](INSTALL.md)**.

> **Architecture note:** this is a server app (Next.js + Prisma + SQLite). The
> Android/PWA builds connect to a running server (your desktop app or `npm run
> start:https` on the same Wi-Fi); they are companions, not standalone offline apps.

---

## 📱 Mobile / Android / PWA

The app is fully responsive (Android phones, tablets, 320px+, portrait/landscape) and installs as a PWA or native APK while **preserving the full desktop experience**.

- **Install as a PWA (recommended):** [docs/PWA_INSTALL.md](docs/PWA_INSTALL.md)
- **Build an Android APK (Capacitor):** [docs/ANDROID_BUILD.md](docs/ANDROID_BUILD.md)
- **Mobile testing checklist:** [docs/MOBILE_TESTING.md](docs/MOBILE_TESTING.md)

```bash
# PWA: just build & serve over https (or localhost), then "Add to home screen"
npm run build && npm run start

# Android APK (needs Android Studio/SDK):
#   set the server URL the app should load, then:
npm run android:sync     # sync web shell + plugins into android/
npm run android:apk      # debug APK  → android/app/build/outputs/apk/debug/
npm run android:open     # or open in Android Studio
```

> Architecture note: because the app uses server-side API routes + Prisma, the Android wrapper loads the running Next.js server via a configurable `CAP_SERVER_URL` (see the Android guide). The PWA is the self-contained, offline-capable install path.

---

## 🧱 Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 14 (App Router) + TypeScript |
| Styling | TailwindCSS + ShadCN UI (Radix) |
| State | Zustand |
| Charts | Recharts |
| Database | SQLite + Prisma ORM |
| Auth | Local credentials (bcrypt + DB-backed sessions) |
| AI | Ollama (local LLMs) with procedural fallback |
| Speech-to-text | Web Speech API → optional local Whisper |
| Text-to-speech | Browser SpeechSynthesis |
| Audio capture | MediaRecorder API |

---

## 🚀 Quick Start (Windows — recommended)

1. **Install [Node.js 18+](https://nodejs.org)** (LTS).
2. Double-click **`setup.bat`** (or run `powershell -ExecutionPolicy Bypass -File scripts\setup.ps1`).
   This installs dependencies, creates the `.env`, and builds + seeds the database.
3. Double-click **`start.bat`** (or run `scripts\start.ps1`).
4. Open **http://localhost:3000**.

**Demo accounts (created by the seed):**

| Role | Email | Password |
|---|---|---|
| Learner | `demo@versant.local` | `demo1234` |
| Admin | `admin@versant.local` | `admin123` |

> 💡 The app works immediately **without Ollama**. For AI-generated feedback/content, install Ollama and run `ollama pull llama3`.

---

## 🛠️ Quick Start (any OS / manual)

```bash
# 1. Install dependencies
npm install

# 2. Create your env file
cp .env.example .env          # Windows: copy .env.example .env

# 3. Set up the database
npm run db:generate
npm run db:push
npm run db:seed

# 4. Run
npm run dev                   # http://localhost:3000
```

---

## 📦 NPM Scripts

| Script | Purpose |
|---|---|
| `npm run dev` | Start the dev server (hot reload) |
| `npm run build` | Production build (`prisma generate` + `next build`) |
| `npm run start` | Start the production server |
| `npm run db:push` | Create/sync the SQLite schema |
| `npm run db:seed` | Seed demo users, achievements & starter content |
| `npm run db:studio` | Open Prisma Studio (DB browser) |
| `npm run content:generate` | Bulk-generate practice content offline |
| `npm run setup` | install + generate + push + seed (all-in-one) |

**Bulk content generation examples:**

```bash
npm run content:generate                                  # top up all types
npm run content:generate -- --type repeat --count 5000
npm run content:generate -- --type reading --count 10000 --difficulty advanced
```

---

## 🧠 AI & Speech (free, local)

### Ollama (LLM)
- Install from <https://ollama.com>, then `ollama pull llama3` (or `qwen2`, `mistral`, `gemma`).
- The app **auto-detects** installed models via `http://127.0.0.1:11434`.
- Choose your model on the **Settings** page.
- If Ollama is unavailable, AI features gracefully fall back to a **deterministic local generator/scorer** — nothing breaks.

### Speech-to-text
- **Default:** Browser Web Speech API (Chrome / Edge) — zero install, live transcription.
- **Optional:** local Whisper (whisper.cpp / faster-whisper). Set `WHISPER_ENABLED=true` and `WHISPER_BASE_URL` in `.env`.

### Text-to-speech
- Browser **SpeechSynthesis** reads prompts aloud. Pick a voice & rate in Settings.

> **Microphone:** the speaking modules need mic permission. Use **Chrome or Edge** for the best Web Speech support. `localhost` is treated as a secure origin so the mic works without HTTPS.

---

## 🗂️ Project Structure

```
versant-mastery-ai/
├── prisma/
│   ├── schema.prisma          # complete data model
│   └── seed.ts                # demo users, achievements, starter content
├── scripts/
│   ├── setup.ps1 / start.ps1  # Windows installer & launcher
│   └── generate-content.ts    # offline bulk content generator
├── src/
│   ├── app/
│   │   ├── (auth)/            # login, register
│   │   ├── (app)/             # protected shell: dashboard, practice/*, vocabulary,
│   │   │                      #   fluency, plan, mock-test, analytics, achievements,
│   │   │                      #   settings, admin
│   │   ├── api/               # auth, ollama, practice, content, vocabulary, plan,
│   │   │                      #   mock, analytics, achievements, settings, export, admin
│   │   └── page.tsx           # landing page
│   ├── components/            # ui/ (shadcn) + practice/ + charts/ + layout/ + ...
│   ├── hooks/                 # use-recorder, use-speech-recognition, use-text-to-speech, ...
│   ├── lib/
│   │   ├── ai/                # Ollama evaluation + content service
│   │   ├── auth/              # password + session
│   │   ├── content/           # generators, word banks, repository, seed data
│   │   ├── scoring/           # text, fluency, pronunciation, per-module scorers
│   │   ├── gamification.ts    # XP, levels, streaks, achievements
│   │   └── plan.ts            # daily plan generator
│   ├── stores/                # Zustand (auth, settings, app)
│   └── types/
└── README.md
```

---

## 🗄️ Database Schema (overview)

`User`, `Session`, `UserSettings`, `UserStats` · `PracticeHistory`, `Score`, `PronunciationReport` · content: `ReadingPassage`, `RepeatSentence`, `ShortAnswerQuestion`, `SentenceBuild`, `StoryPrompt`, `OpenQuestion`, `VocabularyWord` · progress: `VocabularyProgress`, `DailyPlan`, `ActivityLog` · gamification: `Achievement`, `UserAchievement` · `MockTest` · `ContentGenerationJob`.

See [`prisma/schema.prisma`](prisma/schema.prisma) for the full model. SQLite has no enums/arrays, so enum-like fields are `String` and arrays/objects are stored as JSON strings (`*Json`).

---

## 🧩 How Scoring Works

Scoring is **deterministic and offline** (Ollama only adds optional qualitative feedback):

- **Text alignment** — token-level edit-distance alignment → accuracy, missing/extra/substituted/mispronounced words.
- **Pronunciation** — speech rate, pauses (from speech segment timing), fillers (`um`, `uh`, `like`…), problem sounds, repeated-word hesitation.
- **Fluency** — WPM band scoring (sweet spot 120–160), pause penalties, pacing consistency.
- **Per-module** — Reading, Repeat, Short Answer, Sentence Build, Story (structure/vocabulary/grammar/confidence), Open Question (complexity/richness).

---

## 🌐 Deployment

This is an **offline-first desktop web app**; the intended deployment is **local** (`npm run build && npm run start`). See [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) for production builds, running as a Windows background service, and notes on hosting.

---

## 🧰 Troubleshooting

| Problem | Fix |
|---|---|
| Mic not working | Use Chrome/Edge; allow mic permission; ensure you're on `localhost` or HTTPS. |
| "Speech recognition not supported" | Web Speech API is Chromium-only. Use Chrome/Edge, or type your answer in the review box. |
| Ollama shows "Offline" | Start Ollama (`ollama serve`) and `ollama pull llama3`. The app still works without it. |
| No content for a module | Generate more: `npm run content:generate -- --type <type> --count 500`, or use the Admin panel. |
| Reset the database | Delete `prisma/dev.db`, then `npm run db:push && npm run db:seed`. |

---

## 📄 License & Disclaimer

For educational use. **Not affiliated with or endorsed by Pearson.** "Versant" is a trademark of its respective owner; this project is an independent practice tool.
