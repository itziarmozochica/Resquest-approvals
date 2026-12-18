# `lint-debt`

Diff-scoped tech-debt gate layered on the per-package `eslint-suppressions.json` and `stylelint-suppressions.json` baselines. It stops those freely-editable baselines from silently growing, and can pressure them to shrink.

- **Script:** [`lint-debt.mjs`](./lint-debt.mjs)
- **Manifest (thresholds/policy):** [`lint-debt.config.json`](../../../lint-debt.config.json) (repo root, Platform-owned)
- **Schema:** [`schemas/lint-debt.schema.json`](../schemas/lint-debt.schema.json)

It is **pure JSON math** on suppression counts vs. the merge-base — it never runs ESLint or Stylelint, so it is cheap and deterministic. Both files share one shape and their keys never collide (`.ts`, `.html`, `.mjs` against `.scss`), so each scope's two baselines are read as one.

## Why it exists

`eslint-suppressions.json` and `stylelint-suppressions.json` grandfather existing lint violations so `lint` stays green. The files are freely editable, so anyone can silence a **new** violation by appending to the baseline instead of fixing it. This gate replaces a blunt CODEOWNERS lock on those files: new debt is blocked, and (optionally) touched files must pay some down.

## The two gates

Each runs per workspace package (and the root app), independently.

### 1. no-increase

No suppression count may **grow** vs. the merge-base. Adding a suppressed violation (baselining new debt) is rejected. This is the hard floor. Default `enforce: strict`.

Opt out of a legitimate baseline: `LINT_DEBT_ALLOW_INCREASE=true` (local), an exempt label/branch, or manifest config.

> **Renaming a file with suppressions** trips this: the counts reappear under the new path as `0 → N`, so the gate blocks and the message says "fix the new violation(s)" even though nothing changed. It's a genuine move, not new debt — opt out with `LINT_DEBT_ALLOW_INCREASE=true` (local) or the `lint-debt-exempt` label. (Once the rename lands on the target branch, the merge-base includes the new path and the gate stops flagging it.)

### 2. reduction

The files a PR **touches** must shed `minReduction` suppressions per rule **bucket**:

```
have_bucket <= max(0, avail_bucket - minReduction_bucket)
```

"Reduce by N, or drain to zero if fewer than N exist." Enforcement is set **per bucket**, not on the gate,
so adding a bucket can never change how an existing one behaves — a new one rolls out `warn-local` while
the established ones keep blocking.

## `enforce` levels

On `noIncrease`, and on each reduction **bucket**. Names describe _severity_, not which env. On a bucket,
`off` makes it inert **but it still claims its rules** — first-match assignment runs over all buckets, so an
off bucket is not a deleted one. Filtering it out would release its rules to the next matching bucket, which
would count and demand them under the wrong name; that guarantee is what keeps "catch-all last" safe.

| value        | local | CI    |
| ------------ | ----- | ----- |
| `strict`     | block | block |
| `warn-local` | warn  | block |
| `off`        | skip  | skip  |

`LINT_DEBT_DRY_RUN=true` downgrades **every** gate to warn-only (use during a warn-first rollout).

## Buckets (reduction only)

Ordered list; each suppressed rule id is assigned to **exactly one** bucket — the **first** whose `rules` globs match it (first-match, no double-counting). So order matters: **specific → general**, catch-all last.

```json
{
  "name": "<new-bucket>",
  "rules": ["fz/no-<deprecation>"],
  "minReduction": 1,
  "enforce": "warn-local"
}
```

`warn-local` is the rollout position for a bucket nobody has met yet. The shipped `design-system` bucket is
`strict` instead: it arrived with a reviewed guide and a rule message that routes to it, so the local block is the
point rather than a cost.

Bucket a deprecation rule only once it has a `migration.md` guide (see
[`deprecations/`](../deprecations)); the gate must never demand a migration that has no recipe. A blanket
`fz/*` glob would block every developer on rules nobody has written a recipe for yet.

The report names the file and the rule id, and nothing more: the rule's own ESLint message states what
replaces what and where its guide is, and whoever acts on the report reads the guide from there. That is what keeps
this script pure JSON math — it never loads a rule module, a parser, or ESLint.

- `rules` — globs (via `micromatch`). An exact rule id works as a literal, e.g. `"@typescript-eslint/no-explicit-any"`. Mix exact + globs freely.
- `minReduction` — the toll. `required = min(minReduction, avail)`, so a bucket with no debt in the touched files (`avail = 0`) requires nothing (auto-pass).
- **All buckets must pass** (AND). Any bucket that has debt in the touched files and isn't paid down fails the gate.
- A trailing `{ "rules": ["**"] }` **default** bucket catches everything unlisted (`**`, not `*` — micromatch stars don't cross `/`, so a single `*` would miss scoped ids like `@typescript-eslint/no-unused-vars`). Omit it and unbucketed rules are invisible to reduction (never required to shrink) — but `no-increase` still forbids them from growing.

## Base ref resolution

Counts are compared against `git merge-base <base> HEAD`, so a PR is judged only on its own delta. The base is resolved (same precedence as `git-affected`):

`TURBO_SCM_BASE` → `CHANGE_TARGET` → `origin/master`, and a bare name (e.g. `master`) is retried as `origin/master`. If nothing resolves (e.g. a shallow CI checkout missing the ref), the gate **skips** rather than compare against an empty baseline (which would false-flag all existing debt as new).

## Exemptions

```json
"exemptions": {
  "labels": ["debt-exempt"],
  "branchPrefixes": ["hotfix/", "revert/"],
  "kinds": ["revert", "merge"],
  "paths": ["**/*.generated.ts"]
}
```

Whole-PR skip (both gates):

- **`labels`** — matched against the PR's labels, supplied via the generic `PR_LABELS` env var (comma-separated) in CI. The script does the matching.
- **`branchPrefixes`** — current branch starts with one of these (emergencies shouldn't be blocked).
- **`kinds`** — `revert` (every commit since base is a `Revert …`) and `merge` (an in-progress `git merge` — incoming debt was already gated on the merged branch).

Per-file exclusion (not a PR skip):

- **`paths`** — globs dropped from every count on both gates (e.g. generated files). Matched **package-relative** (same base as the suppression keys), so write `src/generated/**`, not `projects/x/src/generated/**`.

### When a file cannot be migrated

There is deliberately **no per-file waiver list**: a growing registry of blessed exceptions is just debt
with a nicer name, and this manifest already carries enough escape hatches. If the reduction gate demands a
migration that genuinely cannot be done (a guide escalation blocked on a design decision), the developer
decides on their PR: migrate it manually per the guide, or ship today with the `lint-debt-exempt` label and
say why in the PR body. Recurring blocks on the same file are the signal to resolve the underlying decision
or pull the rule from its bucket — not to park the file.

## Environment variables

| var                        | purpose                                                        |
| -------------------------- | -------------------------------------------------------------- |
| `CI`                       | `true` in CI — flips `warn-local` from warn to block.          |
| `TURBO_SCM_BASE`           | Preferred base ref (origin-qualified by the Jenkinsfile).      |
| `CHANGE_TARGET`            | Fallback base ref (Jenkins PR target branch).                  |
| `GIT_BRANCH`               | Branch name for `branchPrefixes` matching (falls back to git). |
| `PR_LABELS`                | Comma-separated PR labels for `labels` exemption.              |
| `LINT_DEBT_ALLOW_INCREASE` | `true` downgrades no-increase to warn (opt-in baseline).       |
| `LINT_DEBT_DRY_RUN`        | `true` downgrades every gate to warn-only.                     |

## Wiring

- **Package scripts:** `lint:debt:diff` (workspaces) / `lint-legacy:debt:diff` (root app) → the `lint-debt` bin in `workspace-lint`.
- **Turbo:** `lint:debt:diff` and `//#lint-legacy:debt:diff` tasks (`cache: false`); env inputs declared in `turbo.json`.
- **Orchestration:** runs as part of `pnpm lint:diff`.
- **CI (Jenkinsfile):** `setupTurbo()` sets `TURBO_SCM_BASE` and `PR_LABELS`; the Lint stage passes both into `pnpm lint:diff`/`lint:ci`.

## Run locally

```bash
# from a package dir or the repo root
node projects/workspace-lint/scripts/lint-debt.mjs

# simulate CI
CI=true TURBO_SCM_BASE=origin/master node projects/workspace-lint/scripts/lint-debt.mjs
```
