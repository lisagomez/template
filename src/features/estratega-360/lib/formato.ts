/** Formato de cifras para las vistas: pesos sin centavos, millones, porcentajes y equilibrios. */
export const pesos = (x: number): string => `${x < 0 ? '−' : ''}$${Math.abs(Math.round(x)).toLocaleString('es-MX')}`;
export const millones = (x: number): string => `${x < 0 ? '−' : ''}$${(Math.abs(x) / 1e6).toFixed(2)} M`;
export const pct = (x: number | null | undefined, d = 0): string => (x === null || x === undefined ? '—' : `${(x * 100).toFixed(d)} %`);
export const eq = (x: number): string => x.toFixed(2);
export const sinFicticio = (n: string): string => n.replace(/\s*\(fictici[ao]s?\)/, '');
export const anioDe = (mes: string): number => Number(mes.slice(0, 4));

export const COLOR_BANDA: Record<string, string> = {
  debajo: 'bg-aviso-suave text-aviso-texto',
  equilibrado: 'bg-exito-suave text-exito-texto',
  'en banda': 'bg-exito-suave text-exito-texto',
  arriba: 'bg-info-suave text-info-texto',
};
