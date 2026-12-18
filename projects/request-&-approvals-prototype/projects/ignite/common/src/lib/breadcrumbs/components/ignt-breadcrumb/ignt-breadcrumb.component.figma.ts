import figma, { html } from '@figma/code-connect/html';

// `show1stLevel`/`show2ndLevel`/`show3rdLevel`/`currentPage`/`maxVisibleItems` are Figma-only
// mockup toggles for simulating collapsed/partial trails. The Code Connect html parser only
// accepts bare figma.* intrinsic calls as template placeholders (no custom functions, no
// conditional/string-join logic), so per-level array gating can't be expressed here — the
// example always renders the full 4-item trail, matching the component's most common usage.
figma.connect('https://www.figma.com/design/xMyqJcdKJ8xoEUBdMQJ38y/ignt.components?node-id=35-4799', {
  props: {
    // `contrast` on IgntBreadcrumbComponent has no `booleanAttribute` transform (unlike Button's
    // and Alert's boolean inputs), so it needs an explicit boolean *expression* inside the
    // property binding — hence string literals here rather than raw JS booleans, so the
    // rendered example is `[contrast]="true"`/`[contrast]="false"`, not a bare `[contrast]`.
    contrast: figma.enum('contrast', {
      False: 'false',
      True: 'true',
    }),
    label1st: figma.string('label1st'),
    label2nd: figma.string('label2nd'),
    label3rd: figma.string('label3rd'),
    labelCurrentPage: figma.string('labelCurrentPage'),
  },
  example: ({ contrast, label1st, label2nd, label3rd, labelCurrentPage }) =>
    html`<ignt-breadcrumb
      [items]="[{ label: '${label1st}', routerLink: '/', type: 'router' }, { label: '${label2nd}', routerLink: '/', type: 'router' }, { label: '${label3rd}', routerLink: '/', type: 'router' }, { label: '${labelCurrentPage}', type: 'label' }]"
      [contrast]="${contrast}"
    ></ignt-breadcrumb>`,
  imports: ["import { IgntBreadcrumbComponent } from '@ignite/common/breadcrumbs'"],
});
