/**
 * Propone (PRP-025, fase 2): (lecturas, órdenes abiertas, catálogo) → la entrega de propuestas. Función pura y con
 * semilla: las propuestas no se guardan, se derivan, y aprobar re-deriva y busca la huella pedida.
 *
 * El orden de las cosas:
 *  1. cada tipo con sus umbrales fijados corre su regla; los que no, salen en `noEvaluados` con el motivo;
 *  2. lo que ya tiene una orden abierta no se vuelve a proponer, y cada orden abierta sale con su seguimiento (fase 6):
 *     si se ve aplicada en el export y qué dio frente a su regla;
 *  3. la regla de coherencia corre después de todas: gana la que protege. Una propuesta que manda presupuesto a un
 *     anuncio cansado, o a su conjunto, espera a que se renueve; una que pausa lo que otra manda probar, también;
 *  4. de lo que alcanza y se aprueba, k por semana en el orden del catálogo (pregunta 5); lo demás espera;
 *  5. si nada se puede aprobar, «seguir midiendo»: el sistema no empuja a actuar cada semana.
 *
 * Cada propuesta lleva su huella (con la del catálogo dentro) y un id corto «P-» de hexadecimal, el más corto que no
 * choca dentro de la entrega.
 */
import type { ValorVerificado } from '../../../crecimiento-demostrado/dist/index.js';
import { huella } from '../comun/huella.js';
import { huellaDelCatalogo, sinCalibrar, TIPOS_DE_PROPUESTA, TIPOS_NO_APROBABLES, type Catalogo, type TipoDePropuesta } from './catalogo.js';
import { Cifras } from './cifras.js';
import { ventanaDe } from './medidas.js';
import { REGLAS, revisaCon, type Candidata, type LecturasDelCerebro } from './reglas.js';
import { ALCANCE_PROPUESTAS, esquemaEntregaDePropuestas, LECTURAS, type EntregaDePropuestas, type NombreDeLectura, type Propuesta } from './salida.js';
import { sigue } from './seguimiento.js';

/** Una orden vigente y sin anular, como la lee el cerebro de su contenido guardado (`ordenAbiertaDe`). */
export interface OrdenAbierta {
  readonly orden: string;
  readonly id: string;
  readonly tipo: TipoDePropuesta;
  readonly objeto: string;
  readonly propuesta: string;
  readonly cambios: Propuesta['cambios'];
  readonly refutacion: NonNullable<Propuesta['refutacion']>;
}
export interface Previas { readonly ordenesAbiertas: readonly OrdenAbierta[] }
export const SIN_PREVIAS: Previas = { ordenesAbiertas: [] };

export interface OpcionesDePropuesta {
  readonly semilla?: number;
  readonly muestras?: number;
  /** Solo para la contraprueba: sin la regla de coherencia, el caso del prototipo vuelve a salir. */
  readonly coherencia?: boolean;
}

export interface Propuestas {
  readonly entrega: EntregaDePropuestas;
  /** Por huella de propuesta y por id de orden seguida, los valores exactos que se escribieron en sus textos: los usa el supervisor. */
  readonly permitidos: ReadonlyMap<string, readonly ValorVerificado[]>;
}

export const SIN_UMBRAL = 'sin umbral medido: lo fija el laboratorio al ver la calibración contra la verdad plantada (fase 3)';
const FALTA: Readonly<Record<NombreDeLectura, string>> = {
  semanas: 'el export semanal por anuncio', clinica: 'el registro de la clínica con su margen', embudo: 'el embudo semanal por campaña',
  componentes: 'el desglose por componente', prueba_ab: 'los resultados de una prueba A/B',
};

interface Ubicada { readonly c: Candidata; semaforo: Propuesta['semaforo']; espera: string | null }

/** La huella de cada lectura, como la cita la entrega: la vista del laboratorio (fase 7) comprueba con ella de dónde sale cada cifra. */
export function huellasDe(l: LecturasDelCerebro): Record<NombreDeLectura, string | null> {
  const h = (x: unknown) => (x == null ? null : huella(x));
  return { clinica: h(l.clinica), semanas: h(l.semanas), embudo: l.embudo ? huella({ embudo: l.embudo, cuadra: l.embudoCuadra }) : null, componentes: h(l.componentes), prueba_ab: h(l.pruebaAB) };
}

/** La regla de coherencia: por qué espera una candidata que choca con otra que protege, o null si no choca. */
function choque(c: Candidata, todas: readonly Candidata[], conjuntoDe: ReadonlyMap<string, string>): string | null {
  const cansados = new Set(todas.filter((x) => x.tipo === 'renovar_anuncio').flatMap((x) => x.objetos.cansado.flatMap((a) => [a, conjuntoDe.get(a) ?? a])));
  const probados = new Set(todas.filter((x) => x.tipo === 'lanzar_prueba_ab').flatMap((x) => x.objetos.prueba));
  const cansado = c.objetos.recibe.find((id) => cansados.has(id));
  if (cansado) return `Manda presupuesto a ${cansado}, que esta entrega marca como cansado (renovar_anuncio): primero se renueva.`;
  const probado = c.objetos.pausa.find((id) => probados.has(id));
  if (probado) return `Pausa ${probado}, que otra propuesta de esta entrega manda probar (lanzar_prueba_ab).`;
  return null;
}

function seguirMidiendo(l: LecturasDelCerebro, huellas: Record<NombreDeLectura, string | null>, noEvaluados: readonly { tipo: TipoDePropuesta }[], revisa: string): Candidata {
  const faltan = (['semanas', 'clinica', 'embudo'] as const).filter((n) => !huellas[n]).map((n) => FALTA[n]);
  const sin = [...new Set(noEvaluados.map((x) => x.tipo))];
  return {
    tipo: 'seguir_midiendo', objeto: { nivel: 'cuenta', id: 'cuenta' },
    motivo: `Ninguna propuesta que se aprueba alcanza su regla esta semana.${sin.length ? ` No se evaluaron: ${sin.join(', ')}.` : ''}`,
    accion: `Seguir midiendo: con el export de la semana del ${revisa} se rehace todo.${faltan.length ? ` Hace falta ${faltan.join(', ')}.` : ''}`,
    cambios: [], objetos: { recibe: [], pausa: [], prueba: [], cansado: [] }, sostienen: LECTURAS.filter((n) => huellas[n] != null),
    efecto: null, seguridad: null, banderas: [], refutacion: null, cifras: new Cifras(),
  };
}

/** Lo que espera, lo que se vigila y lo que se puede aprobar, con la k del catálogo. */
function ubica(candidatas: readonly Candidata[], cat: Catalogo, conjuntoDe: ReadonlyMap<string, string>, coherencia: boolean): Ubicada[] {
  const u: Ubicada[] = candidatas.map((c) => {
    const espera = coherencia && !TIPOS_NO_APROBABLES.includes(c.tipo) ? choque(c, candidatas, conjuntoDe) : null;
    if (espera) return { c, semaforo: 'esperar', espera };
    return { c, semaforo: TIPOS_NO_APROBABLES.includes(c.tipo) ? 'vigilar' : 'actuar', espera: null };
  });
  const valor = (x: Ubicada) => x.c.efecto?.rango[1] ?? 0;
  const orden = (a: Ubicada, b: Ubicada) => cat.tipos[a.c.tipo].orden - cat.tipos[b.c.tipo].orden || valor(b) - valor(a) || a.c.objeto.id.localeCompare(b.c.objeto.id);
  u.filter((x) => x.semaforo === 'actuar').sort(orden).slice(cat.k).forEach((x) => {
    x.semaforo = 'esperar';
    x.espera = `Alcanza su regla, pero esta semana ya hay ${x.c.cifras.numero('k del catálogo', cat.k)} propuestas para aprobar: queda para la siguiente.`;
  });
  const rango = { actuar: 0, vigilar: 1, esperar: 2 } as const;
  return u.sort((a, b) => rango[a.semaforo] - rango[b.semaforo] || orden(a, b));
}

/** El id corto: los primeros 4 hex de la huella, o más si dos chocan dentro de la entrega. */
function idsCortos(huellas: readonly string[]): string[] {
  const hex = huellas.map((h) => h.replace(/^sha256:/, ''));
  for (let n = 4; n <= 16; n++) {
    const ids = hex.map((h) => `P-${h.slice(0, n)}`);
    if (new Set(ids).size === ids.length) return ids;
  }
  throw new Error('dos propuestas con la misma huella');
}

export function proponeConCifras(l: LecturasDelCerebro, cat: Catalogo, previas: Previas = SIN_PREVIAS, op: OpcionesDePropuesta = {}): Propuestas {
  const o = { semilla: op.semilla ?? 1, muestras: op.muestras ?? 4000 };
  const v = ventanaDe(l.hasta, cat.metodo.ventanaSemanas), revisa = revisaCon(l.hasta);
  const huellas = huellasDe(l), huellaCat = huellaDelCatalogo(cat);
  const noEvaluados: { tipo: TipoDePropuesta; motivo: string }[] = [];
  const candidatas: Candidata[] = [];
  const sinUmbral = new Set(sinCalibrar(cat));
  for (const tipo of TIPOS_DE_PROPUESTA) {
    if (tipo === 'seguir_midiendo') continue;
    if (sinUmbral.has(tipo)) { noEvaluados.push({ tipo, motivo: SIN_UMBRAL }); continue; }
    const r = REGLAS[tipo]({ l, cat, v, o, revisa });
    if (typeof r === 'string') noEvaluados.push({ tipo, motivo: r });
    else candidatas.push(...r);
  }
  const abierta = (c: Candidata) => previas.ordenesAbiertas.some((x) => x.tipo === c.tipo && x.objeto === c.objeto.id);
  const seguidas = [...previas.ordenesAbiertas].sort((a, b) => a.orden.localeCompare(b.orden)).map((x) => sigue(x, l, o, cat.metodo.nivelDelSeguimiento));
  const vivas = candidatas.filter((c) => !abierta(c));
  const conjuntoDe = new Map((l.semanas ?? []).map((s) => [s.anuncio, s.conjunto]));
  let ubicadas = ubica(vivas, cat, conjuntoDe, op.coherencia !== false);
  if (!ubicadas.some((x) => x.semaforo === 'actuar')) {
    ubicadas = [...ubicadas, { c: seguirMidiendo(l, huellas, noEvaluados, revisa), semaforo: 'esperar', espera: 'Nada que se aprueba alcanza su regla todavía: no se empuja a actuar cada semana.' }];
  }
  const cuerpos = ubicadas.map(({ c, semaforo, espera }) => ({
    tipo: c.tipo, semana: l.hasta, semaforo, objeto: c.objeto, motivo: c.motivo, accion: c.accion, cambios: c.cambios, objetos: c.objetos,
    sostienen: c.sostienen.filter((n) => huellas[n] != null).map((n) => ({ lectura: n, huella: huellas[n]! })),
    efecto: c.efecto, seguridad: c.seguridad, banderas: c.banderas, refutacion: c.refutacion, espera,
  }));
  const hs = cuerpos.map((p) => huella({ ...p, catalogo: huellaCat }));
  const ids = idsCortos(hs);
  const entrega = {
    tipo: 'propuestas', semana: l.hasta, catalogo: { version: cat.version, huella: huellaCat }, lecturas: huellas,
    propuestas: cuerpos.map((p, i) => ({ id: ids[i]!, huella: hs[i]!, ...p })), seguimiento: seguidas.map((x) => x.seguimiento), noEvaluados, alcance: ALCANCE_PROPUESTAS,
  };
  const r = esquemaEntregaDePropuestas.safeParse(entrega);
  if (!r.success) throw new Error(`la entrega de propuestas no pasa su esquema: ${r.error.issues.map((i) => `${i.path.join('.') || 'raíz'}: ${i.message}`).join('; ')}`);
  const permitidos = new Map<string, readonly ValorVerificado[]>([
    ...hs.map((h, i) => [h, ubicadas[i]!.c.cifras.permitidos] as const), ...seguidas.map((x) => [x.seguimiento.orden, x.cifras.permitidos] as const),
  ]);
  return { entrega: r.data, permitidos };
}

/** La entrega de propuestas de esas lecturas con ese catálogo. */
export const propone = (l: LecturasDelCerebro, cat: Catalogo, previas: Previas = SIN_PREVIAS, op: OpcionesDePropuesta = {}): EntregaDePropuestas =>
  proponeConCifras(l, cat, previas, op).entrega;
