# Deliveries

A delivery is the unit handed to `feverzoneclient`: one design ticket, one development ticket, one worktree, one stack of PRs. It can touch several screens. Shared changes go first in the stack, then one PR per screen.

## Two tickets per delivery

- **Design ticket** (design board, `B2BOPX-xx`): the design work, decisions and prototype.
- **Development ticket** (team board, `OPX-xxxx`): the same scope, written for whoever implements it: what changes on screen, which Ignite components, acceptance criteria, PRs. It links the design ticket.

## Decide first: review Itziar's PRs or write their own

Before anyone starts building a delivery, the OPX developers review the PRs Itziar already opened for it and say which way they want to go:

- **Approve them**, with whatever fixes they ask for, and the design PRs are what merges; or
- **Write their own**, using the design PRs as reference, and the design PRs are closed.

This is the first item of every development ticket, and the delivery stays in `planning` until it is answered. It avoids building the same thing twice.

States: `planning`, `ready` (decisions closed and the review question answered), `in progress`, `shipped`.

Template:

```
## DL-xx · <Short title>
- State: planning | ready | in progress | shipped
- Design ticket: B2BOPX-xx
- Development ticket: OPX-xxxx
- Design PRs: approve | rewrite | <!-- pending answer from OPX -->
- Decisions: D-xx, D-xx
- Screens: <screen>, <screen>
- Prototype: <Release n or route>
- Stack:
  1. <shared change>  · feature/OPX-xxxx_<slug>-1-<step>
  2. <screen A>       · feature/OPX-xxxx_<slug>-2-<step>
  3. <screen B + C>   · feature/OPX-xxxx_<slug>-3-<step>
- Notes: <Ignite gaps, risks, dependencies>
```

---

## DL-01 · Launch items list, Release 2
- State: in progress
- Design ticket: [B2BOPX-6](https://feverup.atlassian.net/browse/B2BOPX-6)
- Development ticket: [OPX-3654](https://feverup.atlassian.net/browse/OPX-3654)
- Design PRs: <!-- pending answer from OPX: approve or rewrite -->
- Decisions: D-01, D-02, D-03, D-04, D-07
- Screens: every Requests & Approval page (background), launch items list, change history
- Prototype: Release 2
- Stack:
  1. White page background · `feature/B2BOPX-6_launch-list-1-page-background`
  2. Breadcrumb and Create menu · `feature/B2BOPX-6_launch-list-2-header-create-menu`
  3. Ignite table, city column, paginated history · `feature/B2BOPX-6_launch-list-3-ds-table`
  4. Row menu and Create event action · `feature/B2BOPX-6_launch-list-4-row-menu`
  5. Filters side panel · `feature/B2BOPX-6_launch-list-5-filters-panel`
  6. Applied filters as pills · `feature/B2BOPX-6_launch-list-6-active-filter-pills`
- Notes: PRs and their state in `delivery-log.md`. The design PRs carry the `B2BOPX-6` key; if OPX approves them, retitle them with the development key.

## DL-02 · Row click and request type cell
- State: planning
- Design ticket: [B2BOPX-6](https://feverup.atlassian.net/browse/B2BOPX-6)
- Development ticket: [OPX-3654](https://feverup.atlassian.net/browse/OPX-3654) (shared with DL-01)
- Design PRs: none yet
- Decisions: D-05, D-06
- Screens: launch items list, request detail, approval detail
- Prototype: launch items list
- Stack (on top of DL-01):
  1. Every column opens the request or approval; the main-event request's Type cell (sharp tag + blue external-link icon) opens its flow: quick setup to create or resume the plan, or the plan dashboard in a new tab
- Notes: in feverzoneclient that flow routing lives today in the row click (`openRecord`, behind `PROJECT_MANAGEMENT_QUICK_SETUP_FROM_IR_FLAG`). It moves to the Type cell; whether the flag still gates it is for OPX to decide. The prototype shows the target behaviour without the flag.

---

## Development ticket (DL-01 and DL-02)

Created as [OPX-3654](https://feverup.atlassian.net/browse/OPX-3654), linked to B2BOPX-6. Text as sent:

- Project: OPX
- Type: Story
- Summary: [FZ] R&A | Redesign the launch items list with the Ignite table
- Links: design ticket [B2BOPX-6](https://feverup.atlassian.net/browse/B2BOPX-6), prototype https://itziarmozochica.github.io/Resquest-approvals/prototype/, decisions in `delivery/decisions.md`

**Motivation.** The launch items list does not use the design system yet, hides how to tell launches apart, and every part of a row behaves differently. Partners and PMs need a clear, consistent table to find and act on their requests and approvals.

**First, before building.** Review the design PRs already open for this redesign ([#19778](https://github.com/Feverup/feverzoneclient/pull/19778), [#19779](https://github.com/Feverup/feverzoneclient/pull/19779), [#19780](https://github.com/Feverup/feverzoneclient/pull/19780), [#19781](https://github.com/Feverup/feverzoneclient/pull/19781), [#19782](https://github.com/Feverup/feverzoneclient/pull/19782), [#19777](https://github.com/Feverup/feverzoneclient/pull/19777)) and decide: approve them (with fixes) or write your own using them as reference.

**Expected output.**
- Requests & Approval pages on a white background.
- Header with breadcrumb and a Create menu (`ignt-breadcrumb`, `ignt-button`, `ignt-menu`).
- The list in the Ignite table, with pagination, search, type and status tags, a City column, and a three-dots row menu (`ignt-table`, `ignt-tag`, `ignt-menu`).
- Filters in a side panel hidden by default; applied filters as removable pills with Clear all.
- A click on any column opens the request or approval.
- In the Type column, the main-event request shows the sharp tag and a blue external-link icon; clicking the cell opens its flow: quick setup to create or resume the plan, or the plan dashboard in a new tab.

**Out of scope.** A main actions column per request or approval type: second iteration, after the PM tests.
