# gym-log

A simple, offline-first workout logger. Create workout templates, log your sets during sessions, browse your history, and back everything up as JSON.

- **React 19 + TypeScript + Vite**
- **PWA** — installable on mobile, works offline (service worker + auto-update)
- **Local-only storage** — all data lives in your browser's localStorage
- **JSON export/import** — backup and restore your workouts from Settings

> 🤖 **AI-generated project** — this codebase was generated with a local LLM (Qwen4) and iteratively built with human review.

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

## Deployment

Deployed on GitHub Pages at `/gym-log/` (see `base` in `vite.config.ts`). Pushes to `main` trigger the Pages workflow.