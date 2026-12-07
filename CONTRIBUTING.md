# Contributing

Thanks for contributing.

## Quick start

```bash
npm ci
npm run sync:github
npm run dev
```

## Adding a newly starred project

New starred repositories are added automatically by `npm run sync:github`:

- `src/data/github.json` is refreshed from GitHub stars.
- A stub curated file is created in `src/content/projects/<slug>.json` if missing.
- Run `npm run gifs` to generate the preview GIF/poster.

After auto-sync, improve the stub with real scope, use cases, demo command, and safety notes.

## Real demo captures

Generated GIFs are the default. To replace a project GIF with a real capture:

1. Run the project locally (prefer Docker) on `127.0.0.1`.
2. Add/update config in `scripts/demo-captures.json`.
3. Run `node scripts/capture-demo.mjs <slug>`.

Use synthetic/demo data only. Never capture secrets, personal data, or health data.

## Quality checks

```bash
npm run check
```

## Safety and data

- No secrets, private keys, credentials, or personal data.
- No real health/biomedical recordings or derived assets.
- Safety/health projects are advisory/research-only unless documented evidence exists.
