/** Formato de cifras para las vistas: pesos sin centavos, millones, porcentajes y equilibrios. */
export const pesos = (x: number): string => `${x < 0 ? '−' : ''}$${Math.abs(Math.round(x)).toLocaleString('es-MX')}`;
export const millones = (x: number): string => `${x < 0 ? '−' : ''}$${(Math.abs(x) / 1e6).toFixed(2)} M`;
export const pct = (x: number | null | undefined, d = 0): string => (x === null || x === undefined ? '—' : `${(x * 100).toFixed(d)} %`);
export const eq = (x: number): string => x.toFixed(2);
export const sinFicticio = (n: string): string => n.replace(/\s*\(fictici[ao]s?\)/, '');
export const anioDe = (mes: string): number => Number(mes.slice(0, 4));

export const COLOR_BANDA: Record<string, string> = {
  debajo: 'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100',
  equilibrado: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100',
  'en banda': 'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100',
  arriba: 'bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-100',
};
