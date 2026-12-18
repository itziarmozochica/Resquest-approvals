import { InjectionToken, type Signal } from '@angular/core';

export interface IgntTabsTranslations {
  more: string;
}

export const TABS_DEFAULT_TRANSLATIONS: IgntTabsTranslations = {
  more: 'More',
};

export const IGNT_TABS_TRANSLATIONS = new InjectionToken<Signal<Partial<IgntTabsTranslations>>>('IGNT_TABS_TRANSLATIONS');
