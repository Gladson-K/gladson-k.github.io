# Gladson K. Engineering Observatory

A static, GitHub Pages-ready portfolio that maps **all starred GitHub repositories** for `Gladson-K` into an interactive observatory.

It includes:
- auto-sync from GitHub stars (new stars get added automatically)
- per-project scope, use cases, demo command, and contribution links
- generated GIF previews for every project
- real-demo capture tooling (Playwright) for runnable projects
- Docker Compose deployment for local preview

## Run locally

```bash
npm ci
npm run sync:github
npm run gifs
npm run dev
```

Open http://127.0.0.1:5173.

## Production build

```bash
npm run check
npm run preview
```

## Docker

```bash
docker compose up --build
```

Open http://127.0.0.1:8080.

## Keep starred repos updated

```bash
npm run sync:github
npm run gifs
npm run validate:data
```

`sync:github` fetches starred repos and auto-creates a curated stub in `src/content/projects/` for any new starred repo. The scheduled GitHub Action also opens a PR with updates.

## Real demo GIF capture

For a running local app:

```bash
node scripts/capture-demo.mjs productmesh
```

See `scripts/demo-captures.json`. Use synthetic/demo data only.

## Project structure

- `src/data/github.json` — synced GitHub star metadata
- `src/content/projects/*.json` — curated scope/use-cases/demo metadata
- `scripts/sync-github.mjs` — star sync + auto-add stub
- `scripts/generate-gifs.mjs` — generates GIF/poster for every project
- `scripts/capture-demo.mjs` — captures real UI demo GIFs
- `public/gifs/` — project previews

## Safety

Health/safety/privacy-sensitive projects are marked with notices. Demos must use synthetic data only. This portfolio makes no clinical, certified-safety, or legal-compliance claims.
