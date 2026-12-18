# AI Agent Guidelines for `workspace-scripts`

**Parent:** [../../AGENTS.md](../../AGENTS.md)

Shared Node helpers used by the repo's tooling. Plain ESM (`"type": "module"`), typed with
`// @ts-check` and JSDoc rather than TypeScript.

## What Lives Here

| File                    | Role                                                                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `git-affected.mjs`      | `findAffectedFiles()` — changed files, CI mode diffs against the target branch (default `origin/master`), local mode collects staged, unstaged and committed |
| `angular-workspace.mjs` | Reads and caches `angular.json` from the workspace root                                                                                                      |
| `eslint-metrics/`       | Metrics helpers for the lint reporting pipeline                                                                                                              |

## Public Surface

`package.json#exports` lists exactly two entries:

```json
{ "./angular-workspace.mjs": "./angular-workspace.mjs", "./git-affected.mjs": "./git-affected.mjs" }
```

That map is the contract. A new file in this folder is **invisible to consumers** until it is added
there, and the import specifier keeps the `.mjs` extension.

## Invariants

- Keep `// @ts-check` and the JSDoc types on every export. They are the only type checking these
  files get.
- `angular-workspace.mjs` resolves `angular.json` from `process.cwd()` and caches it for the life of
  the process. Callers must run from the repo root, and a test that mutates `angular.json` will not
  see the change through this helper.
- `findAffectedFiles()` is what makes `--affected` and the `lint:diff` tasks correct. Changing its
  filtering changes what CI checks, so treat a broadened exclusion list as a coverage decision.

## Testing

No test suite. Exercise a change through the callers: `pnpm lint:diff` and the `--affected` variants
of the Turborepo tasks in [`turbo.json`](../../turbo.json).
