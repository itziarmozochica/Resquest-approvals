# Iterating and deploying

## Run locally

Requires access to Fever's GitHub Packages and the FontAwesome Pro registry (tokens in `GITHUB_TOKEN` and `FONTAWESOME_TOKEN`).

```bash
cp .npmrc.example .npmrc        # .npmrc is git-ignored; never commit tokens
corepack enable && pnpm install
pnpm exec ng serve --configuration localStaging --port 6300
```

Open `http://localhost:6300/project-management/projects`. No login. The `localStaging` configuration only selects the environment file; the mock layer answers every API call.
Check the build with `pnpm exec ng build --configuration development`.

## Iterating on the design

1. Pick the screen in [02](02-screens-and-routes.md); templates are `*.component.html` next to each component, styles are `*.component.scss`.
2. Reuse Ignite (`ignt-*`) before writing new CSS; tokens are in `projects/ignite/theme`.
3. Need different data or states? Edit `src/mock/data.ts` ([04](04-api-and-mocks.md)).
4. Copy lives in `src/assets/i18n/en.json` under `projectManagement`, `informationRequests`, `approvals`, `adminProjectManagement`.

## Deploying to GitHub Pages

The site is public on GitHub Pages:

- `https://itziarmozochica.github.io/Resquest-approvals/` is the handoff docs (from `main`).
- `https://itziarmozochica.github.io/Resquest-approvals/prototype/` is the prototype.

Pages cannot build the prototype, because the build needs the private registries. So the prototype is built locally and published as plain static files:

```bash
scripts/publish-pages-build.sh
```

This builds the prototype (`scripts/build-static-site.sh`, which also copies the docs into `handoff/` and keeps only the English translations), then force-pushes the result to the `pages-build` branch of `origin`.
That branch holds only the built site, so build output never piles up in the history of `main`. Do not delete it: the Pages workflow reads the prototype from it.

The workflow `.github/workflows/pages.yml` runs on every push to `main` or `pages-build`. It joins the handoff docs from `main` with the built prototype from `pages-build` (`scripts/assemble-pages.sh` rewrites the prototype's paths for `/prototype/`) and deploys the result.
Run the publish script again after every prototype change you want online; handoff changes only need a merge to `main`.
To try the built prototype locally, serve `dist/static-site` with any static server that falls back to `index.html` (all paths except `/handoff/` and `/assets/`).

Notes:
- The build needs the private registries once (see "Run locally"). Pages itself does not.
- The site is public. The prototype contains only mock data, but never publish real keys, internal hosts or partner data.
