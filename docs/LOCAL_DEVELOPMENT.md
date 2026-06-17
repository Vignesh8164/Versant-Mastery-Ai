# 🧑‍💻 Local Development Guide — Versant Mastery AI

## Prerequisites

- Node.js 18+ and npm
- (Optional) [Ollama](https://ollama.com) for AI features
- A Chromium browser (Chrome/Edge) for Web Speech API

## First-time setup

```bash
npm install
cp .env.example .env          # Windows: copy .env.example .env
npm run db:generate           # generate Prisma client
npm run db:push               # create the SQLite schema
npm run db:seed               # demo users + starter content
npm run dev                   # http://localhost:3000
```

## Day-to-day commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` / `npm run start` | Production build / serve |
| `npm test` | Run scoring-engine unit tests (Node test runner) |
| `npm run db:studio` | Browse/edit the DB in Prisma Studio |
| `npm run content:generate -- --type repeat --count 2000` | Bulk content |

## Architecture at a glance

- **Server components** (App Router) render pages and read the DB directly via `getCurrentUser()` + Prisma.
- **API routes** (`src/app/api/**`) handle mutations and scoring; all run on the Node runtime.
- **Scoring** is pure & deterministic (`src/lib/scoring/**`) and unit-tested; Ollama only adds optional qualitative feedback.
- **Client state** uses Zustand (`src/stores/**`); audio uses hooks in `src/hooks/**`.
- **Content** is procedurally generated (`src/lib/content/**`) so the app is never empty and works offline.

## Changing the database schema

1. Edit `prisma/schema.prisma`.
2. `npm run db:push` (dev) or `npm run db:migrate` (to create a migration).
3. `npm run db:generate` if the client types need updating.

> SQLite has no enums/arrays — use `String` for enum-like fields and `*Json` string columns for arrays/objects, with helpers in `src/lib/json.ts`.

## Adding content types or modules

- New procedural content → add a generator in `src/lib/content/generators.ts` and wire it into `content-service.ts` + `repository.ts`.
- New scoring logic → add to `src/lib/scoring/` and dispatch in `src/lib/scoring/index.ts`, then add a test in `tests/`.

## Notes

- `next/font` is intentionally **not** used (offline-first); a system font stack is configured in `tailwind.config.ts`.
- The mic requires a secure origin; `localhost` qualifies, so no HTTPS is needed in dev.
- If `prisma` CLI isn't found on PATH in some shells, prefer the `npm run db:*` scripts (npm adds `node_modules/.bin`).
