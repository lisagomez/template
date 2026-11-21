/**
 * El informe de RF-36 y su recálculo (lazo `l-trazable`).
 *
 * Cada cifra sale del registro por clip, del libro de gasto y de las calificaciones reveladas, por la
 * regla sellada. `recalcula` vuelve a derivarlo todo de esas fuentes y compara campo por campo con el
 * informe guardado: una cifra que no da lo mismo, o un campo que no sale de las fuentes, se señala. La
 * que no se puede recalcular no entra al informe.
 */
import type { FilaGasto } from '../../trio/dist/index.js';
import type { ArchivoMotores } from './escenas.js';
import { cifrasDe, gastoNoAtribuible, sumaONull } from './medicion.js';
import type { Recomendacion } from './regla.js';
import type { Leido } from './registro.js';
import type { Revelado } from './revela.js';
import type { ReglaSellada } from './sello.js';
import { TOPE_USD } from './tope.js';

export interface EntradaInforme {
  readonly config: ArchivoMotores;
  readonly leido: Leido;
  readonly filas: readonly FilaGasto[];
  readonly revelado: Pick<Revelado, 'porMotor' | 'noCiegas'>;
  readonly regla: ReglaSellada;
  readonly huellaCorrespondencia: string;
}

/** RF-35: escenas horizontales con los tres motores cerrados (válidos o fallidos tras su reintento). */
export function horizontalesCompletas(l: Leido, motores: readonly string[]): { completas: number; tope: boolean } {
  const escenas = [...new Set(l.cierres.filter((c) => c.toma.formato === 'h').map((c) => c.toma.escena))];
  const completas = escenas.filter((e) => motores.every((m) => l.cierres.some((c) => c.toma.escena === e && c.toma.formato === 'h' && c.toma.motor === m && c.cierre !== 'tope'))).length;
  return { completas, tope: l.cierres.some((c) => c.cierre === 'tope') };
}

function filaMotor(e: EntradaInforme, id: string, refCal: number | null) {
  const def = e.config.motores.find((m) => m.id === id)!;
  const abierto = def.clase === 'abierto';
  const c = cifrasDe(id, abierto, e.leido, e.filas);
  const rev = e.revelado.porMotor.get(id);
  const cal = rev?.calificacion ?? null;
  const noCabe = e.leido.intentos.filter((i) => i.toma.motor === id && /out of memory|no cabe|OOM/i.test(i.motivo ?? '')).length;
  return {
    motor: id, nombre: def.nombre, abierto, licencia: def.licencia.nombre, calificacion: cal,
    distancia: abierto && cal !== null && refCal !== null ? Math.round((refCal - cal) * 1e6) / 1e6 : null,
    usdPorMinuto: c.usdPorMinuto, segundosPorMinuto: c.segundosPorMinuto, usd: c.usd, intentosSinCosto: c.intentosSinCosto,
    origenesCosto: c.origenesCosto, intentados: c.intentados, fallidos: c.fallidos, proporcionFallidos: c.proporcionFallidos,
    clipsValidos: c.clipsValidos, minutosValidos: c.minutosValidos, vramMaxMb: c.vramMaxMb, noCabe, fps: c.fps, resoluciones: c.resoluciones,
    sinFotogramaClave: c.sinFotogramaClave, publicaria: rev?.publicaria ?? null,
  };
}

/**
 * El gasto separado por su origen. Una estimación o una tarifa nunca se suman a «cobrado»: lo cobrado es solo lo que
 * vino de la facturación (`cobrado`, `prorrateo_de_lo_cobrado`). Sin origen declarado, la fila va a «sin origen».
 */
export function porOrigen(filas: EntradaInforme['filas']): { origen: string; usd: number | null; filas: number }[] {
  const origenes = [...new Set(filas.map((f) => f.origen ?? 'sin origen'))].sort();
  return origenes.map((o) => {
    const de = filas.filter((f) => (f.origen ?? 'sin origen') === o);
    return { origen: o, usd: sumaONull(de.map((f) => f.costoUsd)), filas: de.length };
  });
}

export function armaInforme(e: EntradaInforme) {
  const ids = e.config.motores.map((m) => m.id);
  const ref = e.config.motores.find((m) => m.clase === 'referencia')!;
  const refCal = e.revelado.porMotor.get(ref.id)?.calificacion ?? null;
  const motores = ids.map((id) => filaMotor(e, id, refCal));
  const h = horizontalesCompletas(e.leido, ids);
  const recomendacion: Recomendacion = e.regla.aplicaRegla({
    motores: motores.map((m) => ({ id: m.motor, abierto: m.abierto, calificacion: m.calificacion, costoPorMinutoUsd: m.usdPorMinuto })),
    horizontalesCompletas: h.completas, detenidaPorTope: h.tope,
  });
  const total = sumaONull(e.filas.map((f) => f.costoUsd));
  return {
    version: 1 as const,
    regla: { huella: e.regla.huella },
    correspondencia: e.huellaCorrespondencia,
    motores,
    recomendacion,
    tomas: { horizontalesCompletas: h.completas, detenidaPorTope: h.tope },
    gasto: {
      totalUsd: total, conocidoUsd: Math.round(e.filas.reduce((n, f) => n + (f.costoUsd ?? 0), 0) * 1e6) / 1e6,
      filasSinCosto: e.filas.filter((f) => f.costoUsd === null).length, noAtribuible: gastoNoAtribuible(e.filas),
      topeUsd: TOPE_USD, excedidoUsd: total !== null && total > TOPE_USD ? Math.round((total - TOPE_USD) * 1e6) / 1e6 : null,
      porOrigen: porOrigen(e.filas),
    },
    alcance: {
      evaluadorUnico: true,
      escenasNoCiegas: e.revelado.noCiegas,
      nota: 'Una sola persona calificó (decisión del laboratorio, 2026-11-18): no es un consenso. Los clips se presentaron como salieron, con sus fps.',
    },
  };
}
export type Informe = ReturnType<typeof armaInforme>;

/** Vuelve a calcular todo desde las fuentes y dice dónde no da lo mismo. Vacío = cada cifra se recalcula. */
export function recalcula(guardado: unknown, e: EntradaInforme): string[] {
  const diferencias: string[] = [];
  const compara = (a: unknown, b: unknown, ruta: string): void => {
    if (a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
      const claves = new Set([...Object.keys(a as object), ...Object.keys(b as object)]);
      for (const k of claves) {
        if (!(k in (b as object))) { diferencias.push(`${ruta}.${k}: no sale del registro ni del libro`); continue; }
        compara((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${ruta}.${k}`);
      }
      return;
    }
    if (JSON.stringify(a) !== JSON.stringify(b)) diferencias.push(`${ruta}: el informe dice ${JSON.stringify(a)}, recalculado da ${JSON.stringify(b)}`);
  };
  compara(guardado, JSON.parse(JSON.stringify(armaInforme(e))), 'informe');
  return diferencias;
}

const usd = (n: number | null) => (n === null ? 'desconocido' : `US$${n.toFixed(4)}`);
const num = (n: number | null, d = 2) => (n === null ? 'desconocido' : n.toFixed(d));

/** El informe en español, para el laboratorio. Las cifras son las del JSON, sin redondeo propio fuera de la vista. */
export function informeEnTexto(i: Informe): string {
  const filas = i.motores.map((m) => `| ${m.nombre} | ${num(m.calificacion)} | ${num(m.distancia)} | ${usd(m.usdPorMinuto)} | ${num(m.segundosPorMinuto, 1)} s | ${m.fallidos}/${m.intentados} | ${m.vramMaxMb ?? 'n/a'} | ${m.fps.join(', ') || 'n/a'} | ${m.licencia} |`);
  return [
    '# Informe RF-36 — prueba de motores de video (spec 018)',
    '',
    '| Motor | Calificación | Distancia a la referencia | Costo por minuto terminado | Tiempo por minuto | Fallidos/intentados | VRAM máx. (MB) | fps | Licencia |',
    '|---|---|---|---|---|---|---|---|---|',
    ...filas,
    '',
    `**Recomendación (regla sellada ${i.regla.huella.slice(0, 19)}…):** ${i.recomendacion.tipo}${i.recomendacion.tipo === 'adoptar' ? ` ${i.recomendacion.motor}` : ''}. ${i.recomendacion.razon}.`,
    '',
    `**Gasto final:** ${usd(i.gasto.totalUsd)} de US$${i.gasto.topeUsd}${i.gasto.totalUsd === null ? ` (conocido ${usd(i.gasto.conocidoUsd)}; ${i.gasto.filasSinCosto} asientos sin costo)` : ''}${i.gasto.excedidoUsd !== null ? `, excedido por ${usd(i.gasto.excedidoUsd)}` : ''}.`,
    `**Gasto por origen:** ${i.gasto.porOrigen.map((g) => `${g.origen} ${usd(g.usd)} (${g.filas})`).join('; ')}. Solo «cobrado» y «prorrateo_de_lo_cobrado» vienen de la facturación.`,
    `**Tomas:** ${i.tomas.horizontalesCompletas} de 10 escenas horizontales completas${i.tomas.detenidaPorTope ? '; la prueba se detuvo por el tope' : ''}.`,
    `**Alcance:** ${i.alcance.nota}${i.alcance.escenasNoCiegas.length ? ` Escenas no ciegas por marca de agua: ${i.alcance.escenasNoCiegas.join(', ')}.` : ''}`,
    '',
  ].join('\n');
}
