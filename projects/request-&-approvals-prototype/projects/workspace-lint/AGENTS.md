# AI Agent Guidelines for `workspace-lint`

**Parent:** [../../AGENTS.md](../../AGENTS.md)

`workspace-lint` is the monorepo's shared lint infrastructure: the ESLint and Stylelint configs every
package extends, the `fz/*` deprecation rules that drive the Ignite and tracking migrations, and
three CLI bins. It is plain ESM Node (`"type": "module"`), not Angular.

## What Lives Here

| Path            | Role                                                                                                                                                                                                                                |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `configs/`      | The shared flat configs: `angular-config.mjs`, `ts-config.mjs`, `js-config.mjs`, `esm-config.mjs`, `html-config.mjs`, `playwright-config.mjs`, and `stylelint-config.mjs`                                                           |
| `deprecations/` | The `fz/*` rules, grouped `angular/` (ng-bootstrap, FontAwesome, Angular CDK, FeverZone), `html/`, `styles/`. A rule with a migration guide lives in its own folder — see [Folder-shaped deprecations](#folder-shaped-deprecations) |
| `plugins/`      | `html-template` — the local ESLint plugin for Angular templates                                                                                                                                                                     |
| `formatters/`   | The custom ESLint output formatter                                                                                                                                                                                                  |
| `scripts/`      | The three bins, plus [`lint-debt.md`](scripts/lint-debt.md)                                                                                                                                                                         |
| `schemas/`      | `lint-debt.schema.json`, the shape of `lint-debt.config.json`                                                                                                                                                                       |
| `utils.mjs`     | `isEnforcementEnabled()`                                                                                                                                                                                                            |

## Public Surface

Three bins, declared in `package.json`:

| Bin              | Script                       | What it does                                            |
| ---------------- | ---------------------------- | ------------------------------------------------------- |
| `lint-diff`      | `scripts/lint-diff.mjs`      | ESLint over changed files only                          |
| `stylelint-diff` | `scripts/stylelint-diff.mjs` | Stylelint over changed files only; prunes locally       |
| `lint-debt`      | `scripts/lint-debt.mjs`      | Reports deprecation debt against the configured budgets |

Everything else is consumed by direct path import from a package's `eslint.config.mjs`.

## Folder-shaped Deprecations

The aggregator enforces that name: each `rule.mjs` exports its own `import.meta.url`, and `index.mjs`
derives the expected id from the directory it sits in. A mistyped or namespaced `name` therefore fails at
load instead of registering a rule under an id no suppression is keyed on. The `fz-eslint-fix` skill relies
on the same invariant to turn a rule id into a guide path.

A deprecation being actively migrated lives in one directory **named after its rule id, minus the `no-`
prefix**:

```
deprecations/angular/fz-original-ignt-button/
├── rule.mjs        # { name, baseRule, getDefinition(severity) } — required
└── migration.md    # the guide: plain markdown, read by the agent, parsed by nothing
```

`rule.mjs` is the only required file: a folder with no guide yet is a rule that has moved out of a vendor
file but whose recipe is still being written. Nothing in the loader looks for `migration.md`.

- **A rule with a guide names its path in its own `message`.** One hardcoded string, in the same directory
  as the guide it points at, so nothing resolves a path at runtime: not `lint-debt` (which stays pure JSON
  math), not a registry, not a helper. These rules exist to be deleted; a generated hint would be machinery
  outliving its subject. ESLint prints the rule id beside the message on its own, so the message does not
  repeat it. A rule with no guide keeps a message that just names the replacement — never a path to a file
  that is not there.
- **A guide is `deprecations/migration.template.md`, filled in.** The template carries the metadata table, the
  ages-vs-must-not note and the section order; it holds no data, and states nothing the `rule.mjs` beside it
  already states — what a rule forbids is read from the rule, never restated in prose that drifts out of sync.
- **The guide is prose.** Title and replacement, a prop-map table, the content model, gotchas, and an
  Escalations section listing what the agent must refuse to migrate on its own. No fenced data, no schema,
  no `verify:` block: verification is `pnpm lint:diff` plus the Angular compiler in CI, the same for every
  deprecation. A migration that seems to need its own gate script is a signal the _rule_ is wrong.
- When one guide will cover several rules (a legacy import and its ng-bootstrap twin, say), the second
  folder holds a one-line `migration.md` pointing at the first. Delete a folder only once every rule
  pointing at that guide is drained. No such pair exists yet.
- **Once a guide exists, its rule's message says three things:** what is deprecated, what replaces it, and
  where the guide is: `Fix: invoke the "fz-eslint-fix" skill; the guide is <path>`. `lint-debt`'s report
  stops at the rule id; the guide's path follows from the id (`fz/no-<x>` →
  `deprecations/angular/<x>/migration.md`), which is how the skill finds it without searching.
- **`baseRule` is a NAME, not a rule object.** Resolving `builtinRules.get()` inside a rule module would
  drag `eslint/use-at-your-own-risk` into it. Names are resolved centrally in `index.mjs`, which throws on
  an unknown one — an unresolved base rule would otherwise register `undefined`, stop firing, and silently
  stop reporting debt. `index.mjs` also throws when an id is declared in both a vendor file and a folder,
  and when two folders declare the same `name` — `Object.fromEntries` keeps the last of two identical keys,
  so a copy-pasted name would silently replace the first rule.
- **New rule ids never contain a project name.** `fz-original` is a package, not a category, and the `fz/`
  namespace already scopes the repo. Use `no-legacy-<subject>` for our own superseded code,
  `no-<vendor>-<subject>` for third-party. The existing ids are frozen: renaming one moves its suppression
  keys, which the `no-increase` gate reads as new debt.
- Rules still declared in the vendor files (`feverzone.mjs`, `ng-bootstrap.mjs`, …) keep working unchanged.
  Move one into a folder when its migration is actually being worked on, not before.
- A rule belongs in a `lint-debt` reduction bucket **only once its guide is reviewed**. Bucket membership
  is the approval switch; the guide carries no status header.

## Invariants

- **A change here changes lint for the whole monorepo at once.** 17 `eslint.config.mjs` files and
  16 `stylelint.config.mjs` files (the root one and one per package that lints styles) import from this
  package. A package's `stylelint.config.mjs` extends `configs/stylelint-config.mjs` by path and
  `deprecations/styles/index.mjs` as an imported object (`stylesDeprecations`), the way an
  `eslint.config.mjs` extends `angularDeprecations`, and is the only config Stylelint reads for that
  package's files. Before promoting a rule, check what it does
  to the existing baselines in the various `eslint-suppressions.json` files, the root
  `stylelint-suppressions.json` and
  [`lint-debt.config.json`](../../lint-debt.config.json).
- **Severity is decided at load time, not per rule.** `isEnforcementEnabled()` reads
  `process.env.WORKSPACE_LINT_ENFORCEMENT_ENABLED`; anything other than the literal string `'false'`
  means enforcement is on, and every deprecation becomes `error` instead of `warn`. Do not hard-code
  a severity in a deprecation module; pass the computed one through, as `deprecations/angular/index.mjs` and
  `deprecations/styles/index.mjs` do.
- **`fz/*` deprecation rules are `no-restricted-imports` in disguise.** Each id is registered against
  the built-in rule so the message can name a package and a severity. Keep new ones in the same shape,
  with a **plain-string message** (naming the replacement, and for a folder rule its guide).
- **The SCSS `fz/*` rules are built-in Stylelint rules in disguise too.** Each lives in its own folder under
  `deprecations/styles/`, with the same `rule.mjs` shape as above, and `baseRule` names a built-in Stylelint rule.
  `deprecations/styles/index.mjs` checks each `name` against its folder and registers it through
  `plugins/styles/builtin-rule-alias.mjs`, which throws on an unknown base rule. One built-in rule holds a single
  setting per file, so the alias keeps two deprecations, or a deprecation and a config override, from replacing
  each other. A guide, once written, sits next to it as `deprecations/styles/<x>/migration.md`.
  A rule with nothing to wrap sets `plugin` (its own Stylelint plugin, from `plugins/styles/`) in place of `baseRule`.
- **`fz/no-unknown-ignt-custom-properties` knows no `--ignt-*` name by default.** Every `var(--ignt-*)` read is
  reported, fallback or not, unless one of the rule's reference files declares the name; a declaration in the linted
  file does not count. No generated file declares an `--ignt-*` foundation any more, so a foundation read moves to
  its `--fv-*` token. A package lets its stylesheets read a set of names by setting the rule in its own
  `stylelint.config.mjs`. That setting replaces the whole entry, so it repeats `severity: isEnforcementEnabled() ?
'error' : 'warning'` (an `error` on baselined files fails `lint:ci`), and its `referenceFiles` are absolute globs,
  `join(import.meta.dirname, '<glob>')`, since Stylelint 16 does not tell a rule which config it came from. A glob
  that matches no file fails the run.
- **`fz/no-unknown-fv-custom-properties` is its typo-guard twin, from the same plugin.** It is not a deprecation: the
  shared `configs/stylelint-config.mjs` turns it on as an error in every package, with the generated
  `projects/ignite/theme/dist/web/brands/*.css` as its reference files, so a `var(--fv-*)` read passes only when it names
  a generated token. Nothing is baselined, and only the generated files may declare an `--fv-*` name.
- The `fz/no-fz-legacy-tracking` rule is what freezes `src/app/core/tracking/**`. Weakening it
  silently reopens a migration the repo has already decided to finish.

## Testing

There is deliberately **no migration CLI here, and none anywhere.** The work queue and what a PR shed are
read straight off the `eslint-suppressions.json` baselines by the `ignite-legacy-migration` skill, which
carries no script of its own. Verification is `pnpm lint:diff`, which every package already runs, because it
prunes a suppression only when the rule stopped firing.

The `html-template` rules are unit-tested with `@typescript-eslint/rule-tester`, and the stylelint prune with
`node:test`: `pnpm test` runs `node --test plugins/html-template/rules/*.spec.mjs scripts/*.spec.mjs`, and
`test:ci` runs the same suite on CI.
The ambient loop is verified end to end instead, which is cheap: touch a file carrying a bucketed rule, run
`node scripts/lint-debt.mjs` and read the report, fix one violation it names, then run `pnpm lint:diff` — the
suppression is pruned only if the rule stopped firing, and the gate goes green. Every bucketed rule today is
a hygiene rule, so the fix is an ordinary lint fix. Once a deprecation joins a bucket, the same loop runs
with its `deprecations/<target>/<rule>/migration.md` as the recipe.

**Nothing unit-tests the aggregated rule set.** A rule that silently stops being registered fails nothing;
it just stops reporting debt, which is the failure mode a folder rule's `baseRule` typo would cause. Until
a spec covers it, verify a change to `deprecations/*/index.mjs` by counting what the config resolves to:

```bash
pnpm exec eslint --print-config src/app/modules/box-office/custom-tabs/custom-tabs.component.ts \
  | python3 -c "import json,sys;r=json.load(sys.stdin)['rules'];print(len([k for k in r if k.startswith('fz/')]))"
```

Verify anything else by running the lint tasks it affects: `pnpm lint:diff` for a quick pass over changed
files, `pnpm lint` for the full fan-out. A rule change that flips severity should also be checked with
`WORKSPACE_LINT_ENFORCEMENT_ENABLED=false` to confirm the warn path.
