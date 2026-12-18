# `projects/workspace-scripts/eslint-metrics/` — ESLint suppression metrics generator

Node (`.mjs`) generator for the **Platform / Metrics** Storybook dashboards
(plan: [`docs/_drafts/B2BP-590-deprecation-metrics/plan-v2-metrics.md`](../../../docs/_drafts/B2BP-590-deprecation-metrics/plan-v2-metrics.md)).

Reads each `eslint-suppressions.json` and `stylelint-suppressions.json` (repo root + every `projects/*`) at each
month's end-of-month commit, routes every tracked rule to a family, and writes one
monthly dataset per family plus a shared module registry.

## Families

| Family              | Rules                                                                                                                  | Baseline |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------- | -------- |
| `ds-adoption`       | `fz/*` (DS components, `--ignt-*` foundations) + `fz-template/*` (native HTML)                                         | 2026-04  |
| `legacy-migrations` | custom migration rules (today: `fz/no-fz-legacy-tracking`)                                                             | 2026-04  |
| `code-quality`      | `@typescript-eslint/*`, `@angular-eslint/*`, `playwright/*`, core ESLint (grouped per plugin; per-rule in the dataset) | 2026-02  |

## Files

| File                        | Purpose                                                                                                                                                                                                          |
| --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`config.mjs`**            | **The single source of truth** — families (title/description/baseline/`excludePaths`) and their categories (`slug → { title, description, rules }`; code-quality uses `match`). The only file you normally edit. |
| `metrics-utils.mjs`         | Mechanics: config-derived rule routing, git `rev-list`/`show`, parsing, month range, aggregation (`by_category`/`by_rule`/`by_module`), deterministic JSON.                                                      |
| `build-metrics-dataset.mjs` | Entry point. Per-family baseline + checkpoint; `--force` / `--month` / `--ref`.                                                                                                                                  |

Each dataset embeds family + category metadata and a per-rule list (with friendly
labels), so the dashboard needs no build config at runtime.

## Usage (run from repo root)

```bash
pnpm metrics:eslint:generate                  # incremental, ref=master
pnpm metrics:eslint:generate --ref HEAD       # local dev (picks up unmerged suppressions)
pnpm metrics:eslint:generate --force          # rebuild every family from its baseline
pnpm metrics:eslint:generate --month=2026-06  # repair a single month
```

Outputs to `projects/ignite-storybook/public/metrics/`:
`ds-adoption-monthly.json`, `legacy-migrations-monthly.json`, `code-quality-monthly.json`,
`modules.reference.json`. Requires Node.js 22+. No extra npm dependencies.

## Notes

- **Per-family baseline / exclusions** live in `config.mjs`. The builder aggregates the
  union range (earliest baseline → now) once; each file keeps months ≥ its own baseline.
- **Checkpoint** lives in each dataset (`last_processed_month`); a normal run recomputes from it
  **inclusive**. `--force` ignores it.
- **Add a rule:** custom rules → drop into a category's `rules` in `config.mjs` (tag the family
  via the family it sits under); third-party rules auto-route by prefix. Then `--force`.
- **Excluded rules** (`EXCLUDED_RULES`): `no-restricted-imports` (+ `@typescript-eslint/` variant)
  — became custom `fz/no-ngbootstrap*` rules; would otherwise double-count in Feb–Mar. Also
  `fz/no-ngbootstrap-selectors` (Stylelint), not tracked yet.
- **Excluded paths** (`excludePaths` per family): `projects/ignite/legacy/` is dropped from
  `ds-adoption` and `legacy-migrations` (a DS carries no adoption debt), but **Code Quality sees
  the whole repo** (its `excludePaths` is empty).

## Where to look next

- **Interpretation, layout, caveats** → Storybook **Platform / Metrics** and
  [`../../ignite-storybook/src/platform/metrics/README.md`](../../ignite-storybook/src/platform/metrics/README.md).
