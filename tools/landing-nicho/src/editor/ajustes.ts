/**
 * El catálogo de ajustes de diseño por tipo de bloque. Fuera de aquí no hay ajuste: un valor que no está en la
 * lista de su tipo se rechaza entero. `acento` no está entre los fondos a propósito: pintar una sección entera
 * con el acento rompe con facilidad reglas duras como la del naranja de Turno 25.
 */
import { ALINEACIONES, ESPACIOS, FONDOS, TAMANOS_TITULAR, esquemaAjustes, type Ajustes, type Bloque } from '../contratos.js';

type Clave = keyof Ajustes;
type Catalogo = Readonly<Partial<Record<Clave, readonly (string | number)[]>>>;

const CON_FONDO: Catalogo = { fondo: FONDOS, espacio: ESPACIOS, alineacion: ALINEACIONES, titular: TAMANOS_TITULAR };

export const AJUSTES_POR_TIPO: Readonly<Record<Bloque['tipo'], Catalogo>> = {
  hero: { alineacion: ALINEACIONES, titular: TAMANOS_TITULAR, espacio: ESPACIOS },
  casos: CON_FONDO,
  objeciones: { ...CON_FONDO, columnas: [1, 2, 3] },
  respaldo: { ...CON_FONDO, columnas: [1, 2] },
  precio: { espacio: ESPACIOS, alineacion: ALINEACIONES },
  oferta: { columnas: [1, 2, 3] },
  indice: CON_FONDO,
  cierre: { espacio: ESPACIOS, titular: TAMANOS_TITULAR },
  /** El tamaño de cada titular y las columnas de cada fila se eligen dentro de la sección libre, no aquí. */
  libre: { fondo: FONDOS, espacio: ESPACIOS, alineacion: ALINEACIONES },
};

export type ResultadoAjustes = { readonly ok: true; readonly ajustes: Ajustes | undefined } | { readonly ok: false; readonly errores: readonly string[] };

/** Valida contra el esquema y contra el catálogo del tipo. Un objeto vacío quita los ajustes. */
export function revisaAjustes(tipo: Bloque['tipo'], entrada: unknown): ResultadoAjustes {
  const r = esquemaAjustes.safeParse(entrada);
  if (!r.success) return { ok: false, errores: r.error.issues.map((x) => `${x.path.join('.') || 'ajustes'}: ${x.message}`) };
  const catalogo = AJUSTES_POR_TIPO[tipo];
  const errores = Object.entries(r.data).flatMap(([clave, valor]) => {
    if (valor === undefined) return [];
    const permitidos = catalogo[clave as Clave];
    if (!permitidos) return [`el bloque ${tipo} no admite el ajuste «${clave}»`];
    return permitidos.includes(valor) ? [] : [`«${String(valor)}» no es un ${clave} del bloque ${tipo}: ${permitidos.join(', ')}`];
  });
  if (errores.length) return { ok: false, errores };
  const limpios = Object.fromEntries(Object.entries(r.data).filter(([, v]) => v !== undefined)) as Ajustes;
  return { ok: true, ajustes: Object.keys(limpios).length ? limpios : undefined };
}
