# Changelog

All notable changes to this project are documented here.
The format is based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased] — Production / open-source release hardening

### Added
- **Windows desktop app (Electron)** — one-click NSIS installer, Desktop + Start
  Menu shortcuts, automatic local-server startup and window launch. Runs on
  `localhost`, so the **microphone works with no certificates**. Scripts:
  `build:windows`, `release:windows`; staging via `scripts/prepare-electron.mjs`.
- `output: "standalone"` Next build for a self-contained server bundle.
- Open-source docs: `LICENSE` (MIT), `INSTALL.md`, `CONTRIBUTING.md`, this changelog.
- GitHub Actions: CI (lint, type-check, test, build) and a Windows release workflow.
- Android `build:android` / `release:android` script aliases.

### Fixed
- **Transcript duplication** — speech results are now rebuilt from the engine's
  result list each event (idempotent) instead of appended, eliminating repeated
  partial phrases. Pure aggregator in `src/lib/audio/transcript.ts` with tests.
- **Android empty transcripts** — on mobile the recorder uses SpeechRecognition
  alone to avoid microphone contention with MediaRecorder.
- **HTTPS server stability** — the local HTTPS server no longer crashes on aborted
  requests, and binds IPv4 + IPv6 loopback.

### Changed
- Developer audio diagnostics are hidden from end users (shown only in development
  or with `NEXT_PUBLIC_DEBUG_AUDIO=true`).

## [1.0.0]
- Initial feature-complete release: six Versant-style speaking modules, vocabulary
  trainer, fluency coach, daily plans, full mock exam, local scoring engine,
  gamification, analytics, admin panel, PWA, and Capacitor Android wrapper.
