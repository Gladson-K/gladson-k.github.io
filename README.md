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

## Local repository consoles

Every scaffolded repository now ships a read-only console under its own `gui/`
folder: a FastAPI backend plus a static dashboard for browsing docs and files.
The site's **Consoles** section lists them with ports and copy-ready commands.

```bash
cd <repo>
docker compose -f gui/docker-compose.yml up --build -d
# open http://127.0.0.1:<port> (see src/data/consoles.json)
docker compose -f gui/docker-compose.yml down
```

The repository is mounted read-only; the console never executes repo code.

## Screenshots

```bash
npm run build
npm run screenshot   # writes docs/screenshots/*.png via Playwright
```

Captures the dark and light observatory, the consoles section, and a project
modal. CI runs the same script and uploads the images as an artifact.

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
