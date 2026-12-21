# AGENTS.md

Guidance for AI agents (and humans) working on this codebase.

## Project overview

`gym-log` is an offline-first workout logger: React 19 + TypeScript + Vite,
no backend, all data in the browser's localStorage. Deployed as a PWA on
GitHub Pages (auto-deploy on push to `main`).

## Stack & conventions

- **No router** — navigation is a discriminated-union view state in
  `src/App.tsx`. To add a view, extend that union and handle it in the
  render switch.
- **Storage** — every localStorage read/write goes through `src/storage.ts`
  (key constants in `KEYS`, migrations in `normalizeSettings`). Never call
  `localStorage` directly from components.
- **Types** — shared types live in `src/types.ts`. Sets are `LoggedSet` with
  `weight` (kg or lbs), `reps`, optional `note`. `weight: 0` means
  bodyweight; display it via `formatWeight()` from `src/utils.ts`, never as
  a raw `0 kg`.
- **Pure helpers** — dates, weight math, and formatting go in
  `src/utils.ts`. Keep components free of formatting logic.
- **Styling** — one global stylesheet `src/App.css`, themes via
  `[data-theme='retro' | 'neon']` attribute on the app root. Use CSS custom
  properties (`--primary`, `--bg-input`, `--border`, ...) — never hardcode
  colors. Both themes must stay coherent when adding styles.
- **Fonts** — the Retro theme uses a bundled pixel font
  (`src/fonts/press-start-2p.woff2`, Press Start 2P, SIL OFL). Do not add
  external font requests; the app must work fully offline.

## Data model notes

- `WorkoutTemplate` (the user's plan) vs `LoggedExercise`/`LoggedSet` (what
  actually happened) — keep these concepts separate.
- Progressive overload suggestions (`getOverloadSuggestion` in storage.ts)
  follow double progression: add weight → add a rep for bodyweight
  (`increase-reps`) → hold → deload.
- Personal bests and history are derived from logged sessions in
  `getExerciseHistory` / `getPersonalBest`.

## Commands

```bash
npm run dev      # dev server
npm run lint     # oxlint
npm run build    # tsc -b && vite build
```

Always run `npm run lint` and `npm run build` before committing.

## Gotchas

- The PWA service worker uses `registerType: 'autoUpdate'`; after deploy,
  users may need a hard refresh to see changes.
- Rest timer must stay wall-clock accurate: compute from `Date.now()` and an
  absolute end time, never by decrementing a counter (mobile throttles
  `setInterval` when backgrounded). See `RestTimer.tsx`.
- Keep the app English-only in UI strings.