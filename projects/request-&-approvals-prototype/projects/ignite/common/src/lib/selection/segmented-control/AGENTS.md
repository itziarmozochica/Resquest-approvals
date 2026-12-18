# Segmented Control (`ignt-segmented-control`)

**Parent:** [../../../../../AGENTS.md](../../../../../AGENTS.md)

## What Lives Here

| Path                                                     | Role                                                                                |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `segmented-control.component.*`                          | The radio group: selection, keyboard, gliding indicator, the mobile More segment    |
| `components/segment/`                                    | One option (`ignt-segment`), content-projected by the consumer                      |
| `utils/segment-overflow.util.ts`                         | Pure plan of which segments move into More, from measured widths                    |
| `directives/segmented-control-translations.directive.ts` | Merges `IGNT_SEGMENTED_CONTROL_TRANSLATIONS` (`moreLabel`) over the English default |
| `_segment-control.scss`                                  | Look shared by a segment button and the More button                                 |

## Overflow Into More

The More segment exists only under the mobile breakpoint (`IgntMediaQueriesService.isMobile`). On desktop the
control renders exactly what it rendered before B2BS-2553: no More in the DOM, segments grow and shrink as before.

On mobile, a breakpoint cannot know label lengths or translations, so the control measures:

- **Natural widths stay measurable.** Segments never grow on mobile (`ignt-segment--collapsible`), so a segment's
  width plus the part of its label clipped by an ellipsis is its natural width. A segment moved into More is not
  removed: it is taken out of the flow with `visibility: hidden` (`ignt-segment--overflowed`), so it keeps its
  natural width, leaves the accessibility tree and the Tab sequence, and can be measured again. More does the same
  while every segment fits (`ignt-segmented-control__more--measured`), so its own width is known before it shows.
- **Available width comes from the parent.** The host hugs its content (`inline-flex`), so in overflow its own width
  is the width of what it shows. The space it may take is its parent's content box, the box `max-inline-size: 100%`
  resolves against. A host squeezed by flex siblings is not detected and falls back to the ellipsis.
- **The plan is stable.** Natural widths and the available width do not depend on the plan, so re-measuring after
  applying it gives the same plan and the `ResizeObserver` cannot loop.
- **Measuring is not per tap.** The widths are read once and cached: again only when the segments, their labels or
  icons, or the breakpoint change, or when the `ResizeObserver` reports a size change. A new selection re-plans
  from the cached widths, so a tap reads no layout for the plan.
- **The selected segment is always in the row.** Segments are kept in their order from the first one, stopping at
  the first that does not fit, after reserving More and one gap.

## Icons Only On Mobile

`hideLabelsOnMobile` applies under the same breakpoint as More (`areLabelsHidden` in the context). A segment with an
icon then hides its label visually (`ignt-segment__label--hidden`, clipped, out of the flex flow) but keeps it in the
DOM, so it stays the text of its More menu item. The button also carries the label as `aria-label` and as an
`igntTooltip` shown on hover and focus, because an icon alone can be read more than one way; both are off while the
label is visible. An icon-only button is never narrower than `--fv-size-touch-target-recommended`. A segment without
an icon keeps its label, so no segment is left without a visible name. Its natural width is its button width, since
there is no clipped label to add, so the overflow plan fits segments by their icon width first.

`hideLabels` turns the same icon-only mode on at every breakpoint, for a control whose icons read clearly on their
own (chart and table views). It hides labels the same way, with the same `aria-label`, tooltip and minimum width.

## Size

`size` follows the Button scale. `small` makes the whole control as tall as a small Button (`--fv-size-md`): the
segment height is that minus the host padding and border. Like the small Button, each small segment keeps a touch
target of `--fv-size-touch-target-recommended` through a `::before`, grown only in the block axis so it never overlaps
the next segment. An icon-only segment keeps its `--fv-size-touch-target-recommended` width in both sizes, so its
target stays square. Segments read the size from the context (`ignt-segment--small`), since the control cannot style
inside them.

## Invariants

- Selecting from the menu goes through `select()`, the same path as a click, so `value` and `valueChange` behave
  the same. Focus then moves to the selected segment after the next render.
- While the selected value is still in More (the render between a menu pick and the new plan), the indicator is not
  measured, so it glides from the old segment to the new one once the plan is applied.
- A re-plan caused by a resize places the indicator without gliding.
- Arrow keys and the Tab stop skip segments in More; More is the next Tab stop after the group.
