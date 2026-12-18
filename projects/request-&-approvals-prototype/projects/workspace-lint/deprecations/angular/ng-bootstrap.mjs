export const ngBootstrapRuleIds = [
  'no-ngbootstrap-accordion',
  'no-ngbootstrap-tooltip',
  'no-ngbootstrap-popover',
  'no-ngbootstrap-datepicker',
  'no-ngbootstrap-timepicker',
  'no-ngbootstrap-typeahead',
  'no-ngbootstrap-toast',
  'no-ngbootstrap',
];

export const getNgBootstrapRuleDefinitions = deprecationsSeverity => ({
  'fz/no-ngbootstrap-accordion': [
    deprecationsSeverity,
    {
      paths: [
        {
          name: '@ng-bootstrap/ng-bootstrap',
          importNames: [
            'NgbAccordionModule',
            'NgbAccordionDirective',
            'NgbAccordionItem',
            'NgbAccordionHeader',
            'NgbAccordionCollapse',
            'NgbAccordionButton',
            'NgbAccordionBody',
          ],
          message:
            '⛔ NgbAccordion must be migrated. Use "Expansion Panel" from Ignite Design System → https://design-components.fevertools.com/index.html?path=/docs/components-containment-expansion-panel--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
  'fz/no-ngbootstrap-tooltip': [
    deprecationsSeverity,
    {
      paths: [
        {
          name: '@ng-bootstrap/ng-bootstrap',
          importNames: ['NgbTooltip', 'NgbTooltipConfig', 'NgbTooltipModule'],
          message:
            '⛔ NgbTooltip must be migrated. Use "[igntTooltip]" from Ignite Design System → https://design-components.fevertools.com/index.html?path=/docs/components-communication-tooltip--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
  'fz/no-ngbootstrap-popover': [
    deprecationsSeverity,
    {
      paths: [
        {
          name: '@ng-bootstrap/ng-bootstrap',
          importNames: ['NgbPopover', 'NgbPopoverConfig', 'NgbPopoverModule'],
          message: '⚠️ NgbPopover should be migrated. Contact the Platform team to ask for alternatives and guidance.',
        },
      ],
    },
  ],
  'fz/no-ngbootstrap-datepicker': [
    deprecationsSeverity,
    {
      paths: [
        {
          name: '@ng-bootstrap/ng-bootstrap',
          importNames: ['NgbDatepicker', 'NgbDatepickerModule', 'NgbInputDatepicker', 'NgbDateStruct', 'NgbDate', 'NgbCalendar'],
          message: '⚠️ NgbDatepicker should be migrated. Contact the Platform team to ask for alternatives and guidance.',
        },
      ],
    },
  ],
  'fz/no-ngbootstrap-timepicker': [
    deprecationsSeverity,
    {
      paths: [
        {
          name: '@ng-bootstrap/ng-bootstrap',
          importNames: ['NgbTimepicker', 'NgbTimepickerModule', 'NgbTimeStruct'],
          message: '⚠️ NgbTimepicker should be migrated. Contact the Platform team to ask for alternatives and guidance.',
        },
      ],
    },
  ],
  'fz/no-ngbootstrap-typeahead': [
    deprecationsSeverity,
    {
      paths: [
        {
          name: '@ng-bootstrap/ng-bootstrap',
          importNames: ['NgbTypeahead', 'NgbTypeaheadModule', 'NgbHighlight'],
          message: '⚠️ NgbTypeahead should be migrated. Contact the Platform team to ask for alternatives and guidance.',
        },
      ],
    },
  ],
  'fz/no-ngbootstrap-toast': [
    deprecationsSeverity,
    {
      paths: [
        {
          name: '@ng-bootstrap/ng-bootstrap',
          importNames: ['NgbToastModule'],
          message: '⚠️ NgbToast should be migrated. Contact the Platform team to ask for alternatives and guidance.',
        },
      ],
    },
  ],
  'fz/no-ngbootstrap': [
    deprecationsSeverity,
    {
      patterns: [
        {
          group: ['@ng-bootstrap/**'],
          message:
            "⛔ @ng-bootstrap's usage is forbidden. Please, use native HTML, the Ignite Design System, or Angular CDK. Contact the Platform team for guidance if needed.",
        },
      ],
    },
  ],
});
