import { InjectionToken, type Signal } from '@angular/core';

export interface IgntSegmentedControlTranslations {
  moreLabel: string;
}

export const SEGMENTED_CONTROL_DEFAULT_TRANSLATIONS: IgntSegmentedControlTranslations = {
  moreLabel: 'More',
};

export const IGNT_SEGMENTED_CONTROL_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntSegmentedControlTranslations>>>(
  'IGNT_SEGMENTED_CONTROL_TRANSLATIONS',
);
