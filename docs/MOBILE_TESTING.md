# ✅ Mobile Testing Checklist

Use this to verify the mobile/Android experience. Test in **Chrome Android** and **Samsung Internet**, in both **portrait** and **landscape**, on a small phone (**320–360px**), a large phone, and a tablet.

## Android version matrix

Smoke-test the core flow (login → record a reading → see score → mock test) on each:

- [ ] Android 10
- [ ] Android 11
- [ ] Android 12
- [ ] Android 13 (notification permission prompt appears for reminders)
- [ ] Android 14
- [ ] Android 15

## Layout & navigation

- [ ] No horizontal scroll at 320px width on any page
- [ ] **Bottom navigation** (Home / Plan / Mock / Stats / More) visible on phones, hidden on desktop (≥ md)
- [ ] **More** opens the full navigation drawer; drawer closes on selection
- [ ] Desktop sidebar still shows on wide screens (regression check)
- [ ] Content isn't hidden behind the bottom bar (safe-area padding)
- [ ] Status-bar / notch safe areas respected in installed/standalone mode
- [ ] Landscape: cards/charts reflow without clipping
- [ ] Tablet: comfortable use of width (grids expand)

## Touch & input

- [ ] All buttons/nav items are ≥ 44px tap targets
- [ ] Inputs don't trigger iOS/Android auto-zoom (16px font on mobile)
- [ ] Sentence-build: tap-to-place words works on touch; reset/check work
- [ ] No accidental text selection / tap highlight flashes

## Audio (per module: Reading, Repeat, Short Answer, Story, Open Q)

- [ ] Mic permission prompt appears on first record; denial shows a clear message
- [ ] Recording status (pulsing button + timer) is visible
- [ ] **Input-level meter** moves while speaking
- [ ] **Background-noise warning** appears in a noisy environment
- [ ] **Recording quality** selector (Standard/High) in Settings takes effect
- [ ] Transcript appears; review/re-record/submit all work
- [ ] Story: 30s prep timer → 60s record cap works
- [ ] Repeat/Short-answer: prompt is spoken via TTS (auto-play setting respected)

## PWA

- [ ] Install banner appears; "Install" adds to home screen
- [ ] Launches full-screen (standalone), correct icon & splash (theme color)
- [ ] Offline indicator banner shows when network is off
- [ ] Offline page shows for an uncached route
- [ ] Make an attempt offline → "saved offline" message → reconnect → "Synced" toast; XP/history updated
- [ ] Settings → Clear app cache reloads fresh
- [ ] Export/restore local backup works

## Reminders (installed app)

- [ ] Enable daily reminder + time → notification permission prompt → "Reminders scheduled"
- [ ] Streak reminder toggle persists
- [ ] Notification fires at the set time (test with a near-future time)

## Functionics regression (must still pass)

- [ ] Login / register / logout
- [ ] All 6 practice modules score and award XP
- [ ] Vocabulary flashcards + review
- [ ] Daily plan generates
- [ ] Full mock test runs end-to-end with section scores
- [ ] Analytics charts render (lazy-loaded)
- [ ] Achievements unlock
- [ ] Admin: content generation + DB backup (admin account)
- [ ] Settings: Ollama model detection / selection

## Performance

- [ ] First load < 3s on a mid-range device / throttled "Fast 3G"
- [ ] Smooth scrolling & transitions on a 4GB-RAM device
- [ ] Lighthouse (mobile) — run on each main route; target Performance/PWA/Best-Practices/Accessibility ≥ 90
      (`/`, `/login`, `/dashboard`, `/practice/reading`, `/vocabulary`, `/analytics`)

## How to run Lighthouse

```
npm run build && npm run start
# Chrome DevTools → Lighthouse → Mobile → Analyze (per route)
```
