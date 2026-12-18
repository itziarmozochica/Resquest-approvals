export const fontawesomeRuleIds = ['no-fontawesome-icon'];

export const getFontawesomeRuleDefinitions = deprecationsSeverity => ({
  'fz/no-fontawesome-icon': [
    deprecationsSeverity,
    {
      paths: [
        {
          name: '@fortawesome/angular-fontawesome',
          importNames: ['FaIconComponent', 'FontAwesomeModule'],
          message:
            '⛔ <fa-icon> must be migrated. Use "<ignt-icon>" from Ignite Design System → https://design-components.fevertools.com/?path=/docs/components-communication-icon--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
});
