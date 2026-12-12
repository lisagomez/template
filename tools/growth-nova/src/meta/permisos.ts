/**
 * PRP-026, fase 2: lo que el token puede, frente a lo declarado. Al conectar, lo concedido tiene que ser EXACTAMENTE lo
 * declarado (más `public_profile`, que Meta agrega siempre: ver `IMPLICITOS_DE_META`) y la única cuenta que alcanza el
 * token, la declarada. Si sobra algo, no conecta, y dice cuántos sobran sin
 * nombrarlos: el nombre de otra cuenta es de alguien más.
 *
 * El único permiso que se puede declarar es `ads_read`. La pregunta 2 del PRP aceptaba `ads_management` solo si la
 * sandbox lo exigía para generar su token; la fase 4 midió que no (2026-12-12: el token con solo `ads_read` conectó y
 * trajo), y el laboratorio lo quitó (H10 del revisor fresco). Un token con `ads_management` concedido no conecta: sobra.
 * La lectura sigue cerrada además por código (GET a rutas cerradas).
 */
export const PERMISOS_DECLARABLES = ['ads_read'] as const;

/**
 * Lo que Meta concede a todo token sin que se marque ni se pueda quitar: `public_profile`. Medido en la fase 4 con el
 * depurador de tokens de Meta (2026-12-12): un token de usuario del sistema generado con solo `ads_read` trae
 * `ads_read, public_profile`, y el panel no lo ofrece en la lista. Solo deja leer el id y el nombre del propio usuario
 * del sistema: ni anuncios ni datos de nadie. Es la única excepción, con nombre, aprobada por el laboratorio: no se
 * declara, no cuenta como permiso de más y no sustituye a uno declarado. Cualquier otro de más sigue sin conectar.
 */
export const IMPLICITOS_DE_META = ['public_profile'] as const;
const esImplicito = (x: string): boolean => (IMPLICITOS_DE_META as readonly string[]).includes(x);
export type PermisoDeclarable = (typeof PERMISOS_DECLARABLES)[number];
export const PERMISOS_POR_OMISION: readonly PermisoDeclarable[] = ['ads_read'];

const esDeclarable = (x: string): x is PermisoDeclarable => (PERMISOS_DECLARABLES as readonly string[]).includes(x);

/** Los permisos de `--permisos a,b`, ordenados y sin repetir; `null` si alguno no se puede declarar. */
export function permisosDeclarados(texto: string | null): PermisoDeclarable[] | null {
  if (texto == null) return [...PERMISOS_POR_OMISION];
  const xs = [...new Set(texto.split(',').map((x) => x.trim()).filter(Boolean))].sort();
  return xs.length && xs.every(esDeclarable) ? (xs as PermisoDeclarable[]) : null;
}

export interface Comparacion {
  readonly exactos: boolean;
  readonly sobranPermisos: number;
  readonly faltanPermisos: number;
  readonly cuentas: number;
  readonly laDeclarada: boolean;
  readonly ok: boolean;
}

export function compara(declarados: readonly string[], concedidos: readonly string[], cuenta: string, alcanzadas: readonly string[]): Comparacion {
  const d = new Set(declarados), c = new Set(concedidos.filter((x) => !esImplicito(x)));
  const sobranPermisos = [...c].filter((x) => !d.has(x)).length, faltanPermisos = [...d].filter((x) => !c.has(x)).length;
  const exactos = sobranPermisos === 0 && faltanPermisos === 0;
  const cuentas = new Set(alcanzadas).size, laDeclarada = alcanzadas.includes(cuenta);
  return { exactos, sobranPermisos, faltanPermisos, cuentas, laDeclarada, ok: exactos && cuentas === 1 && laDeclarada };
}

/** La comparación en pantalla: conteos, nunca nombres de permisos de más ni ids de otras cuentas. */
export function textoDeComparacion(x: Comparacion): string {
  const permisos = x.exactos ? 'exactos' : [x.sobranPermisos ? `sobran ${x.sobranPermisos}` : '', x.faltanPermisos ? `faltan ${x.faltanPermisos}` : ''].filter(Boolean).join(', ');
  const cuentas = `${x.cuentas}${x.laDeclarada ? '' : ', ninguna es la declarada'}`;
  return `permisos: ${permisos} · cuentas: ${cuentas}`;
}
