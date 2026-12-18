import { DOCUMENT } from '@angular/common';
import { inject, InjectionToken, LOCALE_ID } from '@angular/core';

/**
 * Locale Ignite formats dates and numbers with: the browser's language, as the native inputs follow it, or else the
 * app's `LOCALE_ID`. Host apps and stories can override this provider.
 */
export const I18N_LOCALE = new InjectionToken<string>('I18N_LOCALE', {
  providedIn: 'root',
  factory: (): string => inject(DOCUMENT).defaultView?.navigator.language ?? inject(LOCALE_ID),
});
