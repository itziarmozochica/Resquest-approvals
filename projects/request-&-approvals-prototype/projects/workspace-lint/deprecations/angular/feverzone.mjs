export const feverzoneRuleIds = [
  'no-fz-original-icons-module',
  'no-fz-original-centered-dialog',
  'no-fz-original-clipboard-modal',
  'no-fz-original-confirmation-modal',
  'no-fz-original-lateral-slider',
  'no-fz-original-lateral-slider-panel',
  'no-fz-original-message-modal',
  'no-fz-original-message-dialog',
  'no-fz-legacy-tracking',
  'no-fz-original-ignt-pill',
  'no-fz-original-ignt-alert',
  'no-fz-legacy-payment-methods-per-country',
];

const IGNT_PILL_MIGRATION_MESSAGE = `⛔ ignt-pill (legacy) is deprecated. Replace with:
  \`IgntPillComponent\` (dismiss/tag use cases) → https://design-components.fevertools.com/?path=/docs/components-selection-pill--docs
  \`IgntPillButtonComponent\` (selectable filter use cases) → https://design-components.fevertools.com/?path=/docs/components-selection-pill-button--docs
  Both from \`@ignite/common\`.`;

const IGNT_ALERT_MIGRATION_MESSAGE =
  '⛔ ignt-alert (legacy) is deprecated. Replace with `IgntAlertComponent` from `@ignite/common` → https://design-components.fevertools.com/?path=/docs/components-communication-alert--docs.';

export const getFeverzoneRuleDefinitions = deprecationsSeverity => ({
  'fz/no-fz-original-icons-module': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/icons.module', '@fz-original/app/shared/icons/icons.module'],
          message:
            '⛔ This module usage must be removed in favor of using the Ignite Design System standalone component. Use "<ignt-icon>" from Ignite Design System → https://design-components.fevertools.com/?path=/docs/components-communication-icon--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
  'fz/no-fz-original-centered-dialog': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/centered-dialog.component', '@fz-original/app/shared/components/centered-dialog/centered-dialog.component'],
          message:
            '⛔ This component must be migrated. Use "Dialog" from Ignite Design System → https://design-components.fevertools.com/?path=/docs/components-containment-dialog-modal--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
  'fz/no-fz-original-clipboard-modal': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/clipboard-modal.component', '@fz-original/app/shared/components/clipboard-modal/clipboard-modal.component'],
          message:
            '⛔ This component must be migrated. Use "Dialog" from Ignite Design System → https://design-components.fevertools.com/?path=/docs/components-containment-dialog-modal--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
  'fz/no-fz-original-confirmation-modal': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/confirmation-modal.component', '@fz-original/app/shared/components/confirmation-modal/confirmation-modal.component'],
          message:
            '⛔ This component must be migrated. Use "Dialog" from Ignite Design System → https://design-components.fevertools.com/?path=/docs/components-containment-dialog-modal--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
  'fz/no-fz-original-lateral-slider': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/lateral-slider.component', '@fz-original/app/shared/components/lateral-slider/lateral-slider.component'],
          message:
            '⛔ This component must be migrated. Use "Dialog" from Ignite Design System → https://design-components.fevertools.com/?path=/docs/components-containment-dialog-sidepanel--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
  'fz/no-fz-original-lateral-slider-panel': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: [
            '**/lateral-slider-panel.component',
            '@fz-original/app/shared/components/lateral-slider-panel/lateral-slider-panel.component',
          ],
          message:
            '⛔ This component must be migrated. Use "Dialog" from Ignite Design System → https://design-components.fevertools.com/?path=/docs/components-containment-dialog-sidepanel--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
  'fz/no-fz-original-message-modal': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: [
            '**/shared/components/message-modal/message-modal.component',
            '@fz-original/app/shared/components/message-modal/message-modal.component',
          ],
          message:
            '⛔ This component must be migrated. Use "Dialog" from Ignite Design System → https://design-components.fevertools.com/?path=/docs/components-containment-dialog-modal--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
  'fz/no-fz-original-message-dialog': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: [
            '**/shared/components/message-dialog/message-dialog.component',
            '@fz-original/app/shared/components/message-dialog/message-dialog.component',
          ],
          message:
            '⛔ This component must be migrated. Use "Dialog" from Ignite Design System → https://design-components.fevertools.com/?path=/docs/components-containment-dialog-modal--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
  'fz/no-fz-legacy-tracking': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/core/tracking', '**/core/tracking/**', '@fz-original/app/core/tracking', '@fz-original/app/core/tracking/**'],
          message:
            '⛔ Legacy tracking module is frozen. Use `defineEvent` and `mixpanelMapper` from `@fz/fz-tracking` instead. See `.cursor/skills/using-mixpanel-fever/SKILL.md`.',
        },
      ],
    },
  ],
  'fz/no-fz-legacy-payment-methods-per-country': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/purchase/purchase.service', '@fz-original/app/shared/services/purchase/purchase.service'],
          importNames: ['PaymentMethodsPerCountry', 'DelegatedPaymentMethods'],
          message:
            '⛔ Resolve box-office payment methods through BoxOfficePaymentMethodsService (@fz-original/app/modules/box-office/shared/services/payment-methods/box-office-payment-methods.service): `getAvailableMethods` replaces PaymentMethodsPerCountry map and `isDelegatedMethod` replaces DelegatedPaymentMethods.',
        },
      ],
    },
  ],
  'fz/no-fz-original-ignt-pill': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/ignite/legacy/src/components/ignt-pill/**', '@ignite/legacy/components/ignt-pill/**'],
          message: IGNT_PILL_MIGRATION_MESSAGE,
        },
      ],
    },
  ],
  'fz/no-fz-original-ignt-alert': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['**/ignite/legacy/src/components/ignt-alert/**', '@ignite/legacy/components/ignt-alert/**'],
          message: IGNT_ALERT_MIGRATION_MESSAGE,
        },
      ],
    },
  ],
});
