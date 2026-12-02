# Delivery: from prototype to feverzoneclient

The prototype is where the redesign is explored. This folder is where its outcomes are recorded and handed to `feverzoneclient`. Code is never copied from the prototype: only decisions, screenshots and prototype links travel.

| File | What it holds |
| --- | --- |
| [`decisions.md`](decisions.md) | One entry per closed design decision, with the screens it touches |
| [`deliveries.md`](deliveries.md) | Packages of decisions handed to development together, and the PR stack each one becomes |
| [`delivery-log.md`](delivery-log.md) | What has shipped: delivery, ticket, PRs, dates, state |

## Words

| Word | Meaning |
| --- | --- |
| **Release** | An iteration of the prototype, shown in the handoff's Versions page (Release 1, Release 2…). It is about design, not code |
| **Decision** (`D-xx`) | A closed design choice, validated by someone. It can touch several screens |
| **Delivery** (`DL-xx`) | A set of decisions implemented in `feverzoneclient` together, as one Jira ticket and one stack of PRs |

## Workflow

1. **Explore** in the prototype and publish it. Review it as a Release with Jon, Asier and the PMs.
2. **Close the decision** in `decisions.md`: what, why, who validated it, the screens and the prototype link. If Ignite lacks something, mark it as an Ignite gap and decide it apart (Ignite → legacy → new component, with a warning).
3. **Ask OPX about the design PRs, from the start.** When Itziar has opened PRs for a delivery, the OPX developers review them first and say whether they approve them or prefer to write their own. Nothing else is built until they answer (see `deliveries.md`).
4. **Group decisions into a delivery** in `deliveries.md` when they are ready to build. Plan the stack by layer, not by decision:
   1. Shared first: components, styles, models used by more than one screen.
   2. Then one PR per screen, or per group of small screens, each on top of the previous one.
5. **Implement in `feverzoneclient`**: one worktree per delivery, branches `feature/<TICKET>_<slug>-<n>-<step>`, PR titles `<TICKET> - <Imperative sentence>` (for example `OPX-3416 - Show the city column in the pending actions table`). Requests & Approval work belongs to the OPX team: its tickets and its reviewers.
   Hand the agent the delivery block, the decisions it lists and their screenshots, never the prototype code. It proposes the stack first; implementation starts once it is validated.
6. **Log it** in `delivery-log.md` when the PRs merge, and mark the decisions as shipped. If implementation changed a decision, update the decision first and, when it matters, the prototype.

## Rules

- The decision file is the source of truth. When the prototype and `decisions.md` disagree, `decisions.md` wins.
- A decision is never deleted: it is marked `superseded by D-xx`.
- Keep entries short. An agent reads one delivery and its decisions, not the whole history.
