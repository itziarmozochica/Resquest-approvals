# `<legacy>` → `<ReplacementComponent>` (`@ignite/<package>`)

| Field                | Value                                                             |
| -------------------- | ----------------------------------------------------------------- |
| **Storybook**        | <url>                                                             |
| **ESLint rule**      | `fz/no-<rule>` — `rule.mjs`, beside this file, is what it forbids |
| **Suppressed files** | <n> — <per-package breakdown>; <n> are specs                      |
| **Usages**           | <n> tags in <n> templates                                         |
| **Counts verified**  | <YYYY-MM-DD> — see the note below                                 |

**What ages here, and what must not.** <Every count is a snapshot of the working tree on the date above: read the
numbers as scale rather than fact, and re-derive against `rule.mjs`'s own patterns before relying on one. The API
rows are the opposite — the prop map, the content model, the gotchas and the escalations describe the components as
they are, and a stale row there ships a broken build or a silent behaviour change, not a wrong estimate.>

**Shape change first.** <The one structural difference between the two components, and what follows from it for
content, attributes and bindings.>

## Prop map

| Legacy | Usages | `<ReplacementComponent>` | Notes |
| ------ | ------ | ------------------------ | ----- |
|        |        |                          |       |

## Content model

| Legacy body | Usages | `<ReplacementComponent>` |
| ----------- | ------ | ------------------------ |
|             |        |                          |

## Gotchas

- <A trap that costs a build, a silent behaviour change, or a test that passes for the wrong reason.>

## Escalations — stop and state the blocker

| Pattern | Usages | Why |
| ------- | ------ | --- |
|         |        |     |

## Known blocked files

<None yet.>
