# ra-handoff-doc

Handoff docs of the **Requests & Approval** prototype (`../request-&-approvals-prototype`), in the same shell as the Calendar handoff (`../gc-calendar-handoff-docs`).
Four pages, most still empty: **Home**, **Gap review**, **Impact**, **Versions**.

| Page | File | State |
| --- | --- | --- |
| Home | `index.html` | Title, link to the prototype and What's new (read from `versions.html`). The screen map is a placeholder until the prototype is captured |
| Gap review | `gap.html` | Empty: no features to review yet |
| Impact | `impact.html` | Empty skeleton (question, numbers, next reads). No login, no data |
| Iteration | `iteration.html` | Which production iteration (1st, 2nd, 3rd) each part of the prototype ships in, marked in the prototype (see below) |
| Versions | `versions.html` | Releases 1 to 5 |

## Run it

The handoff and the prototype run on their own ports; "Open prototype" (top right of every page) goes to the prototype on `localhost:6400`.

```bash
# this handoff, static, no build
cd "projects/ra-handoff-doc" && python3 -m http.server 6500     # http://localhost:6500/

# the prototype (its own folder, see its README)
cd "projects/request-&-approvals-prototype" && pnpm exec ng serve --configuration localStaging --port 6400
```

Off localhost the button goes to the prototype's folder on GitHub. When the docs are deployed together with the prototype (docs under `/handoff/`), it goes to `../`, the prototype on the same site.

## How it works

- `docs.js` is the shared shell (top bar, menu, search, section tabs, footer). The single list of pages and their sections is `PAGES` near the top; every `<section class="panel" id="…">` of a page must be listed there, and the other way round.
- `docs.css` is the style. `fever-zone-logo.js` and `Assets/*logo*` come from the Calendar handoff: do not edit them.
- To add a release, add a `<section class="panel" id="r2">` above `r1` in `versions.html`, add `['r2', 'Release 2']` first in the `versions` entry of `PAGES`, and run `node --check docs.js`. The Home's What's new follows the first release by itself.
- To add a page: copy `gap.html`, change its `data-page`, add the page to `PAGES` and to `MENU_GROUPS`.

## Differences from the Calendar handoff

- Impact has no login and no server code (`middleware.js`, `api/` and the Impact report were not copied).
- No hand-off (Jira) buttons yet: there are no features. `JIRA` in `docs.js` has the key `OPX` as a guess and no project id **(unverified)**: set both before adding features.
- No captures (`Assets/shots`) and no live prototype frames yet.
- Everything is written in English.

## Deploy

Deployed together with the prototype at `/handoff/` (see the prototype's `docs/06-iterating-and-deploying.md`). On its own, any static host works.

## Release feedback

Feedback is left **in the prototype**: the "View as" dock has a **Feedback** button. Click it, click any part of any screen, write the comment and save. Each comment is tagged with the current release (`DESIGN_FEEDBACK_RELEASE` in the prototype's `src/app/shared/design-shortcuts/design-feedback.service.ts`, bump it with each release) and the screen it was left on.

Every release on `versions.html` ends with a **Feedback** list of its comments: the checkbox marks one as done, and "on …" opens the prototype on that screen and points at the element.

- Comments are stored in a Google Sheet through `feedback/apps-script.gs`, an Apps Script web app: one tab per release ("Release 4"…), with Date, Person, Where (links to the screen), Image (a capture of what was pointed at, saved in the Drive folder "R&A prototype feedback"), Comment and a Done checkbox that stays in sync with the handoff. Setup steps are at the top of that file; its URL (ends in `/exec`) goes in `feedback-config.js` here and in `DESIGN_FEEDBACK_ENDPOINT` in the prototype.
- With no URL, comments stay in the browser that wrote them (localStorage). On GitHub Pages the prototype and the handoff share the site, so the same browser sees them in the Versions page.
- Anyone with the link can add and tick comments: there is no login. The web app URL is public in this repo.

## Iteration

Same tool as the feedback, second button of the "View as" dock: **Iteration**. Click a part of any screen, pick the iteration in **Ships in** (1st, 2nd or 3rd; 1st by default), say why and save. Picks are listed on `iteration.html`, one section per iteration, grouped by screen, with a checkbox to mark them as agreed.

- They are stored in their own spreadsheet ("Iteration", id `1f-mj_c5YQM4MQq9bSreEVpl_PNgCXep9rqk8YpgwbNo`) through `iteration/apps-script.gs`: one tab per iteration ("Iteration 1"…), captures in the Drive folder **R&A iterations**. Setup steps are at the top of that file.
- Its web app URL goes in `feedback-config.js` (`RA_ITERATION_ENDPOINT`) and in `DESIGN_ITERATION_ENDPOINT` in the prototype's `design-feedback.service.ts`. With no URL, picks stay in the browser that made them.
