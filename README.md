# gym-log

A simple, offline-first workout logger. Create workout templates, log your sets during sessions, browse your history, and back everything up as JSON.

- **React 19 + TypeScript + Vite**
- **PWA** — installable on mobile, works offline (service worker + auto-update)
- **Local-only storage** — all data lives in your browser's localStorage
- **JSON export/import** — backup and restore your workouts from Settings
- **Bodyweight sets** — log pull-ups, dips, etc. with no weight (shown as `BW`)
- **Catppuccin Frappé design** — dark blue-violet palette, Sapphire accent everywhere, single theme by design, Inter Variable self-hosted

> 🤖 **AI-generated project** — this codebase was generated with a local LLM (Qwen4) and iteratively built with human review.

## Features

- **Workouts** — build favorite templates, start a session, log sets with
  weight/reps steppers, optional notes, and an automatic rest timer
- **Bodyweight mode** — tap the `BW` toggle to log sets with no weight;
  history and PRs show `BW` instead of `0 kg`
- **Progressive overload** — double-progression suggestions after each
  session: add weight, add a rep (bodyweight exercises), keep up, or deload
- **History** — per-session and per-exercise history, personal bests,
  weekly volume, streaks
- **Settings** — weight unit (kg/lbs), weight step, rest timer duration,
  rest-end notifications, JSON export/import

## Getting started

```bash
npm install
npm run dev
```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the dev server with HMR |
| `npm run build` | Type-check and build for production |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Lint with oxlint |

## Architecture

- `src/App.tsx` — root component and view-state machine (discriminated-union
  navigation, no router)
- `src/components/` — one component per concern (`ActiveSession`,
  `ExerciseCard`, `SetInput`, `History`, `SessionDetail`, `Settings`, ...)
- `src/storage.ts` — all localStorage access, migrations, and the overload
  suggestion logic
- `src/types.ts` — shared types (`WorkoutTemplate`, `LoggedSet`, `AppSettings`)
- `src/utils.ts` — pure helpers (dates, weight rounding/conversion/formatting)
- `src/sound.ts` — rest-timer finish sound (WebAudio, no assets)
- `scripts/generate-icons.py` — regenerates every app icon (PWA, maskable,
  apple-touch, favicon) with Pillow; run `python3 scripts/generate-icons.py`
  after changing the icon design

## Deployment

Deployed on GitHub Pages at `/gym-log/` (see `base` in `vite.config.ts`). Pushes to `main` trigger the Pages workflow. The `Deploy to GitHub Pages` step occasionally fails on the first run; re-pushing an empty commit (`git commit --allow-empty`) reliably retriggers it.