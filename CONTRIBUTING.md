# Contributing to Versant Mastery AI

Thanks for your interest! This project is **100% local and open source** — no paid
services, cloud APIs, or subscriptions are required to develop or run it.

## Prerequisites
- Node.js **18.18+**
- (Optional) [Ollama](https://ollama.com) for local LLM features — the app falls
  back to deterministic logic when it's absent.

## Setup
```bash
git clone <repo-url>
cd versant-mastery-ai
npm install
npm run setup        # prisma generate + db push + seed (creates prisma/dev.db)
npm run dev          # http://localhost:3000   (demo login: demo@versant.local / demo1234)
```

## Useful scripts
| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server (HTTP, PWA disabled) |
| `npm run build` / `npm run start` | Production build / serve |
| `npm run start:https` | Serve over local HTTPS (LAN device testing) |
| `npm test` | Unit tests (`node:test` via tsx) |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type-check |
| `npm run db:studio` | Inspect the SQLite DB |
| `npm run build:windows` | Build the Electron Windows installer |

## Project layout
- `src/app` — Next.js App Router (pages + API routes)
- `src/components`, `src/hooks` — UI and client logic (the recorder lives here)
- `src/lib` — scoring, audio, auth, db, content
- `prisma/` — schema + seed
- `electron/` — desktop wrapper
- `tests/` — unit tests

## Guidelines
- **Match existing style** (TypeScript, small focused functions, comments only
  where non-obvious).
- **Add tests** for scoring/transcript/logic changes (see `tests/`).
- Before opening a PR: `npm run lint && npx tsc --noEmit && npm test` must pass.
- Keep it **offline-first** — don't add required paid services or cloud calls.
- Describe user-facing changes in [CHANGELOG.md](CHANGELOG.md) under *Unreleased*.

## Reporting bugs
Open an issue with steps to reproduce, expected vs actual behavior, OS/browser,
and (for audio issues) whether you used Desktop, PWA, or APK.
