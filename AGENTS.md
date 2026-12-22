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
- **Styling** — one global stylesheet `src/App.css` with a single theme
  ("Catppuccin Frappé", Sapphire accent). Use CSS custom properties
  (`--primary`, `--bg-input`, `--border`, ...) defined in `:root` — never
  hardcode colors.
- **Fonts** — Inter Variable, self-hosted via `@fontsource-variable/inter`
  (imported in `src/main.tsx`, applied in `src/App.css` with `ss01`/`cv05`).
  Fonts are bundled by the build — the app still works fully offline. Do not
  add external font CDNs.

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

## Icons

- All app icons come from `scripts/generate-icons.py` (Pillow, direct RGB
  drawing with built-in color assertions). Regenerate with
  `python3 scripts/generate-icons.py` after design changes. Do NOT convert
  SVGs with ImageMagick or similar — it has produced all-black PNGs here.
- `index.html` uses `%BASE_URL%`-prefixed icon paths (Vite `base` is
  `/gym-log/`). The apple-touch-icon lives in a new filename
  (`apple-touch-icon-v2.png`) to bust iOS's persistent icon cache; iOS only
  picks up a changed icon when the home-screen shortcut is deleted and
  re-added via Safari → Share → Add to Home Screen.

## Gotchas

- The PWA service worker uses `registerType: 'autoUpdate'`; after deploy,
  users may need a hard refresh to see changes.
- The GitHub Pages deploy step sometimes fails on the first run after a push
  (infra flake, the build itself succeeds). Re-pushing an empty commit
  (`git commit --allow-empty -m "chore: retry Pages deployment"`) reliably
  fixes it.
- `src/App.css` is LF-only. Some CSS blocks are shared selectors (e.g.
  `.btn, .toggle-btn`); edit with targeted, assertion-checked replacements
  rather than blind find-and-replace.
- Rest timer must stay wall-clock accurate: compute from `Date.now()` and an
  absolute end time, never by decrementing a counter (mobile throttles
  `setInterval` when backgrounded). See `RestTimer.tsx`.
- Keep the app English-only in UI strings.