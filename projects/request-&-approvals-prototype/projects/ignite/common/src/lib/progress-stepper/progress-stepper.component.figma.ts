import figma, { html } from '@figma/code-connect/html';

// Figma models the stepper as a single *rendered* step: `title`/`description` hold the current
// step's copy and `steps` is a slot holding the track dots, whereas the component derives both
// the track and the header from its `items` array. The Code Connect html parser only accepts
// bare figma.* intrinsic calls as template placeholders (no conditionals, no array joins — same
// limitation documented in ignt-breadcrumb.component.figma.ts), so the example builds a
// single-entry `items` array from the Figma copy and the consumer appends the remaining steps.
//
// Figma's `title` intentionally maps to the item's `label`: design keeps the `title`/`description`
// pair because it reads better for designers, while the code keeps `label`, which is the
// higher-usage name in the Components Properties Glossary. Do not "fix" either side to match the
// other — the rename lives here on purpose.
//
// Intentionally unmapped Figma properties:
// - `device` — the component swaps layout from CSS breakpoints, not from an input, so there is
//   no prop to bind the variant to.
// - `stepNumber` — Figma stores the flattened mobile string ("Step 1 of 4"); the component takes
//   a `stepCountLabel` template with `{{current}}`/`{{total}}` placeholders, so copying the
//   literal across would silently drop the interpolation.
// - `steps` — the track dots are rendered from `items`, they are not projected content.
//
// `Progress Stepper / Track Dot` and `Progress Stepper / Step Number Badge` are deliberately left
// unconnected: both are internal to IgntProgressStepperComponent and are not exported from
// `@ignite/common/progress-stepper`, so a snippet for them would name a component consumers cannot import.
figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/ignt.components?node-id=2444-12268', {
  props: {
    title: figma.string('title'),
    description: figma.string('description'),
    // Mapped to strings rather than left as a raw boolean: the html parser renders a `true`
    // boolean as a bare attribute and a `false` one as nothing at all, and since this input
    // defaults to `true`, dropping the attribute would flip the snippet's meaning. Emitting
    // `[showStepTrack]="false"` keeps both states explicit (same reason as
    // ignt-breadcrumb.component.figma.ts's `contrast`).
    showStepTrack: figma.boolean('showStepTrack', { true: 'true', false: 'false' }),
    body: figma.children('body'),
  },
  example: ({ title, description, showStepTrack, body }) =>
    html`<ignt-progress-stepper
      [items]="[{ id: 'step-1', label: '${title}', description: '${description}' }]"
      [(currentIndex)]="currentIndex"
      [showStepTrack]="${showStepTrack}"
    >
      ${body}
    </ignt-progress-stepper>`,
  imports: ["import { IgntProgressStepperComponent } from '@ignite/common/progress-stepper'"],
});
