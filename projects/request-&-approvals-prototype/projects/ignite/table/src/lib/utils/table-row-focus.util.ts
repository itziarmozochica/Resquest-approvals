export function focusIgntTableRow(params: { host: HTMLElement; offsets: readonly number[] | undefined; rowIndex: number }): void {
  const index = params.offsets === undefined ? params.rowIndex : params.offsets.at(params.rowIndex);
  if (index === undefined) return;
  const row = params.host.querySelector<HTMLElement>(`[data-ignt-row-index="${index}"]`);
  if (row === null) return;
  if (!row.hasAttribute('tabindex')) {
    row.setAttribute('tabindex', '-1');
    row.addEventListener(
      'blur',
      () => {
        if (row.getAttribute('tabindex') === '-1') row.removeAttribute('tabindex');
      },
      { once: true },
    );
  }
  row.focus();
}
