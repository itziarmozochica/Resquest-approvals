export const angularCdkRuleIds = ['no-angular-cdk-dialog'];

export const getAngularCdkRuleDefinitions = deprecationsSeverity => ({
  'fz/no-angular-cdk-dialog': [
    deprecationsSeverity,
    {
      paths: [
        {
          name: '@angular/cdk/dialog',
          message:
            '⛔ Angular CDK Dialog must be migrated. Use "Dialog" from Ignite Design System → https://design-components.fevertools.com/?path=/docs/components-containment-dialog-modal--docs. Contact the Platform team for guidance if needed.',
        },
      ],
    },
  ],
});
