# Decisions

States: `open` (being discussed), `closed` (validated, ready to deliver), `in progress` (PR open in feverzoneclient), `shipped` (merged), `superseded by D-xx`.

When a decision answers someone's proposal without adopting it, record the answer in the decision itself (`Answer to <who>'s proposal`), with the reason and what happens to the idea next.

Template:

```
## D-xx · <Short title>
- State: open | closed | in progress | shipped | superseded by D-xx
- Screens: <screen>, <screen>
- Decision: <what, in one or two sentences>
- Why: <reason or feedback that drove it>
- Validated: <who>, <date>
- Prototype: <link or route>
- Ignite: <ignt-* components used> | gap: <what is missing>
- Delivery: DL-xx
- To confirm: <open points, only while the decision is open>
```

---

## D-01 · White page background
- State: in progress
- Screens: every Requests & Approval page
- Decision: Requests & Approval pages sit on a white background.
- Why: Release 2 proposal, aligned with the new list design.
- Validated: Jon, 27 Nov 2026
- Prototype: Release 2
- Ignite: none (layout style only)
- Delivery: DL-01

## D-02 · Header with breadcrumb and Create menu
- State: in progress
- Screens: launch items list
- Decision: The list header carries a breadcrumb and a Create button that opens a menu (information request, approval…).
- Why: Release 2 proposal.
- Validated: Jon, 27 Nov 2026
- Prototype: Release 2
- Ignite: `ignt-breadcrumb`, `ignt-button`, `ignt-menu`, `ignt-menu-item`
- Delivery: DL-01

## D-03 · Ignite table with type and status tags, row menu
- State: in progress
- Screens: launch items list, change history
- Decision: The list is an Ignite table with pagination and search. Type and status show as outline tags. Row actions live in a three-dots menu (Create event, Duplicate, Remove).
- Why: Release 2 proposal.
- Validated: Jon, 27 Nov 2026
- Prototype: Release 2
- Ignite: `ignt-table`, `ignt-table-column`, `ignt-tag`, `ignt-button` (tertiary, icon only), `ignt-menu`, `ignt-menu-item`
- Delivery: DL-01

## D-04 · Filters in a side panel, applied filters as pills
- State: in progress
- Screens: launch items list
- Decision: Filters move to a side panel hidden by default. The applied ones show as removable pills above the table, with Clear all.
- Why: Release 2 proposal. Jon: with filters hidden it must stay clear what the tracker shows (pending, completed…); the pills answer that.
- Validated: Jon, 27 Nov 2026
- Prototype: Release 2 and later (#9)
- Ignite: `ignt-dialog-header`, `ignt-dialog-content`, `ignt-dialog-footer`, `ignt-pill-button` (status), `ignt-typeahead`, `ignt-form-field`, `ignt-input-field`; pills through the `ignt-table` filter bar (`filterConfig`, `filterPillRemoved`, `filterClearAll`)
- Delivery: DL-01

## D-05 · Every column click opens the request or the approval
- State: closed
- Screens: launch items list, request detail, approval detail
- Decision: A click on any column of a row opens that request or approval. No "Open the request" item in the three-dots menu.
- Why: consistency across columns: the whole row behaves the same way, so there is a single rule to learn and no column hides a different action.
- Answer to Jon's Release 2 proposal: Jon suggested making the row take you to the action asked of you and moving "Open the request" to the three-dots menu, for PMs. We do not do it in this iteration: every column opens the request or approval, for consistency between columns. A column of main actions, depending on what each request or approval needs (Create event, Upload content, Validate…), is suggested for a second iteration, to be decided after the tests with PMs. Its input is the list of every action type (image, Siteflow, URL, Zipflow…), agreed as pending in the OPX weekly of 30 Nov 2026.
- Decided: Itziar, 2 Dec 2026, from the OPX weekly of 30 Nov 2026 ([notes](https://notes.granola.ai/d/not_bhelqksxcjxuas))
- Prototype: launch items list, row click
- Ignite: `ignt-table` (`interactiveRows`, `rowInteraction`)
- Delivery: DL-02

## D-06 · Request type tag with an open-in-new-tab icon
- State: closed
- Screens: launch items list
- Decision: In the Type column, the main-event request shows the design system's sharp tag plus a blue external-link icon. Clicking that cell opens the flow the request is at, not the request:
  - No plan yet: quick setup, to create it.
  - Plan created but not set up: quick setup, to resume it.
  - Plan set up: the plan dashboard, in a new tab.
  - If the user lacks the permission for that flow: the request detail.
  The icon is the cue that this cell goes somewhere other than the request. No per-row blue buttons.
- Why: tied to D-05: every other column opens the request, so the flow needs one explicit entry point, and this cell is it. Jon's per-type blue buttons wait for the main actions column of the second iteration.
- Decided: Itziar, 2 Dec 2026
- Prototype: launch items list, Type column
- Ignite: `ignt-tag` (sentiment `sharp`, variant `outline`), `ignt-icon` (`external-link`, blue). Ignite has no interactive tag, so the cell is wrapped in a native `<button>`.
- Delivery: DL-02

## D-07 · City column in the launch items list
- State: in progress
- Screens: launch items list
- Decision: Add a column with the launch's city, truncated with its full value on hover.
- Why: Jon's Release 2 feedback: many launches share a name and are told apart by city.
- Validated: Jon, 27 Nov 2026
- Prototype: launch items list, City column
- Ignite: `ignt-table-column`
- Delivery: DL-01 (it shipped with the Ignite table, #19780)
