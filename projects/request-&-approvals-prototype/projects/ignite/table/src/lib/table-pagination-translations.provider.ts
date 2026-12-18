import { computed, inject, type Provider, type Signal } from '@angular/core';

import { IGNT_PAGINATION_TRANSLATIONS, type IgntPaginationTranslations } from '@ignite/common/pagination';

import { IgntTableTranslationsDirective } from './table-translations.directive';

type PaginationTranslationsLayer = Signal<Partial<IgntPaginationTranslations>>;

function toLayers(
  inherited: PaginationTranslationsLayer | readonly PaginationTranslationsLayer[] | null,
): readonly PaginationTranslationsLayer[] {
  if (inherited === null) return [];
  return typeof inherited === 'function' ? [inherited] : inherited;
}

/**
 * Feeds the pagination inside `ignt-table` with the table's `paginationOf` copy, as its range label. Every other
 * pagination literal still comes from the layers provided above the table, which are inherited here because a `multi`
 * provider on the table element would otherwise hide them.
 */
export const tablePaginationTranslationsProvider: Provider = {
  multi: true,
  provide: IGNT_PAGINATION_TRANSLATIONS,
  useFactory: (): PaginationTranslationsLayer => {
    const tableTranslations = inject(IgntTableTranslationsDirective).translations;
    const inherited: PaginationTranslationsLayer | readonly PaginationTranslationsLayer[] | null = inject(IGNT_PAGINATION_TRANSLATIONS, {
      optional: true,
      skipSelf: true,
    });
    const layers = toLayers(inherited);

    return computed(() => ({
      ...layers.reduce<Partial<IgntPaginationTranslations>>((merged, layer) => ({ ...merged, ...layer() }), {}),
      rangeLabel: tableTranslations().paginationOf,
    }));
  },
};
