# Gladson K. Product Portfolio

A responsive product portfolio focused on engineering, research, and edge-AI work. Each project shows its scope, use cases, demo path, latest public change, and source link.

## What it includes

- Product-first project summaries for a technical audience
- Signal bench: every project as a pulse on its focus-area channel
- Card, update, and index views
- Certifications, background, and coding profile stats
- Local Docker demo commands
- Latest commit metadata synced from GitHub
- Dark and light themes with accessible contrast
- Profile visit counter stored only in the browser
- Prewritten product review request email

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

## Keep project metadata current

```bash
GITHUB_TOKEN="$(gh auth token)" npm run sync:github
npm run sync:coding
npm run gifs
npm run validate:data
```

`sync:github` refreshes public project metadata and the latest commit for each project. Projects come from starred repositories plus any repository with a file in `src/content/projects`. `sync:coding` refreshes public LeetCode and Codeforces stats and keeps the saved data if either site is unavailable. The scheduled workflow opens a pull request with updates.

## Project preview GIFs

Generate branded preview GIFs/posters for all projects (includes latest change + demo command scenes):

```bash
npm run gifs
```

Capture a real running local app (synthetic/public data only):

```bash
npm run capture:demo -- driftgate
npm run capture:demo -- testasafe
```

Capture a GitHub README/demo scroll preview (when no local GUI is running):

```bash
npm run capture:readme -- driftgate
```

Configs: `scripts/demo-captures.json`. Real captures overwrite `public/gifs/<slug>.gif`.

## Project structure

- `src/data/github.json` — public project metadata and latest commit
- `src/data/profile.json` — certifications, background, and profile links (edit by hand when LinkedIn changes)
- `src/data/coding.json` — LeetCode and Codeforces stats
- `src/content/projects/*.json` — curated product summaries
- `scripts/sync-github.mjs` — metadata sync
- `scripts/generate-gifs.mjs` — project preview GIFs and posters
- `scripts/capture-demo.mjs` — real UI demo capture
- `public/gifs/` — project previews

## Safety

Health and safety-sensitive projects are marked with notices. Demos must use synthetic or public data only. This portfolio makes no clinical, certified-safety, or legal-compliance claims.
