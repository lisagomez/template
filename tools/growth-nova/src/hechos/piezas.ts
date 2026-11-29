/**
 * Las piezas que ya existen, corridas sobre lo que el expediente les da, y normalizadas como hechos con huella:
 *  - crecimiento-demostrado sobre los CFDI: Γ sellado y términos del vocabulario cerrado (`R`, `n`) por mes;
 *  - asesor-ventas sobre las reuniones: cada dolor u objeción con su segmento citado;
 *  - el Oráculo por un puerto (sin `dist`: lo cablea el laboratorio), sobre las políticas.
 * Nada de esto se reimplementa: se importa y se le pone la procedencia que el expediente exige.
 */
import { gammaDesdeFuentes, ejecutaPlan, esquemaPlan, type ModuloXml, type Especificacion } from '../../../crecimiento-demostrado/dist/index.js';
import { analizarReunion, playbookPorTipo } from '../../../asesor-ventas/dist/index.js';
import { anota, fijaCorte, type Expediente } from '../expediente/expediente.js';
import { huella, huellaTexto } from '../comun/huella.js';
import { hecho, type Hecho } from './hecho.js';
import type { PaqueteDeFuentes } from '../inventario/inventario.js';

const mesesDe = (docs: readonly { texto: string }[]): string[] => [...new Set(docs.flatMap((d) => [...d.texto.matchAll(/Fecha="(\d{4}-\d{2})-/g)].map((m) => m[1]!)))].sort();

/**
 * La especificación de crecimiento para el cliente sobre una BASE versionada que da quien llama (sus supuestos SA, la
 * inferencia, la materialidad). El núcleo no la toma de `crecimiento-demostrado/sinteticos`: ese entry point trae la
 * verdad plantada de crecimiento, y el núcleo nunca importa un `sinteticos` (lazo L2, que lo cazó el 2026-11-29).
 */
export function especificacionDe(p: PaqueteDeFuentes, id: string, base: Especificacion): Especificacion {
  const meses = mesesDe(p.cfdi);
  return {
    ...base,
    granularidad: 'mes',
    horizonte: { desde: meses[0]!, hasta: meses.at(-1)! },
    pyme: { id, nombre: p.alta.nombre, giro: p.alta.giro, modelo: 'b2b' },
  };
}

export interface CfdiSellado { readonly gammaHash: string; readonly hechos: readonly Hecho[]; readonly meses: readonly string[]; readonly promedio3m: number }

/** Γ de los CFDI y el ingreso neto de los tres últimos meses (todos los clientes), más el conteo de clientes. */
export function sellaCfdi(inquilino: string, xml: ModuloXml, p: PaqueteDeFuentes, llaveDeSeudonimo: string, idCliente: string, base: Especificacion): CfdiSellado {
  const e = especificacionDe(p, idCliente, base);
  const c = gammaDesdeFuentes(xml, e, { documentos: [...p.cfdi], catalogo: p.catalogo ?? undefined, cancelados: 'uuid' }, { rfcPropio: p.alta.rfcPropio, llaveDeSeudonimo });
  if (!c.ok) throw new Error(`los CFDI no sellan Γ: ${c.violaciones.map((v) => v.invariante).join(', ')}`);
  const meses = mesesDe(p.cfdi).slice(-3) as [string, string, string];
  const R = (desde: string, hasta: string, en: 'desde' | 'hasta') => ({ m: 'R' as const, metrica: 'neto' as const, clase: 'T' as const, desde, hasta, en });
  const plan = esquemaPlan.parse({ pregunta: 'ingreso neto de los últimos tres meses', consultas: [{ tipo: 'terminos', terminos: [
    R(meses[0], meses[1], 'desde'), R(meses[0], meses[1], 'hasta'), R(meses[1], meses[2], 'hasta'),
    { m: 'n', metrica: 'neto', clase: 'U', desde: meses[1], hasta: meses[2] },
  ] }] });
  const r = ejecutaPlan(c.gamma, e, plan);
  const ruta = `crecimiento:Γ ${c.gamma.hash}`;
  const hechos = r.hechos.map((h) => {
    const v = h.valor as { tipo: string; v?: number };
    const valor = v.tipo === 'centavos' ? { tipo: 'centavos' as const, v: v.v! } : { tipo: 'cantidad' as const, v: Number(v.v ?? 0) };
    return hecho(inquilino, 'crecimiento', h.id.replace(/^hecho:/, ''), h.nombre, valor, { ruta, huella: h.id });
  });
  const ingresos = hechos.filter((h) => h.afirma.startsWith('R[neto]')).map((h) => (h.valor as { v: number }).v);
  return { gammaHash: c.gamma.hash, hechos, meses, promedio3m: Math.floor(ingresos.reduce((a, b) => a + b, 0) / ingresos.length) };
}

/** Cierra `finanzas.ingresosMensuales` con el promedio de tres meses de Γ (división entera hacia abajo, dicha). */
export function cierraIngresos(e: Expediente, s: CfdiSellado): Expediente {
  const texto = `promedio de ${s.meses.join(', ')} del ingreso neto en Γ (división entera hacia abajo)`;
  return anota(fijaCorte(e, s.meses.at(-1)!), 'finanzas.ingresosMensuales', texto, s.promedio3m, { tipo: 'fuente', ruta: `crecimiento:Γ ${s.gammaHash}`, huella: huella(s.hechos.map((h) => h.huella)), afirma: texto });
}

export interface InsightCitado { readonly hecho: Hecho; readonly categoria: string; readonly cita: string; readonly hablante: string; readonly reunion: string }

/** El asesor sobre cada reunión: los dolores y las objeciones, con la huella del segmento que los dice. */
export function hechosDeReuniones(inquilino: string, raiz: string, reuniones: PaqueteDeFuentes['reuniones']): InsightCitado[] {
  const salida: InsightCitado[] = [];
  for (const r of reuniones) {
    const a = analizarReunion(r.reunion, r.transcripcion, playbookPorTipo(r.reunion.tipoReunion));
    for (const i of a.insights.filter((x) => x.categoria === 'pain' || x.categoria === 'objecion')) {
      const ev = i.evidencia[0]!;
      const seg = r.transcripcion.segmentos[ev.segmentoIdx]!;
      const ruta = `${raiz}/reuniones/${r.reunion.id}.json#segmento-${ev.segmentoIdx}`;
      const h = hecho(inquilino, 'asesor-ventas', i.id, `${i.categoria} en ${r.reunion.cuenta}: «${seg.texto}»`, { tipo: 'texto', v: seg.texto }, { ruta, huella: huellaTexto(seg.texto), cita: seg.texto });
      salida.push({ hecho: h, categoria: i.categoria, cita: seg.texto, hablante: seg.hablante, reunion: r.reunion.id });
    }
  }
  return salida;
}

/** El puerto del Oráculo: dadas las políticas, sus reglas con cita. Lo cablea el laboratorio con `consultarOraculo`. */
export type LectorDeReglas = (politicas: PaqueteDeFuentes['politicas']) => readonly { codigo: string; veredicto: string; cita: string; origen: string }[];

export function hechosDeReglas(inquilino: string, raiz: string, p: PaqueteDeFuentes, lector: LectorDeReglas | null): Hecho[] {
  if (!lector) return [];
  return lector(p.politicas).map((r) => hecho(inquilino, 'oraculo', r.codigo, `regla ${r.codigo} (${r.veredicto}): ${r.cita}`, { tipo: 'texto', v: r.cita }, { ruta: `${raiz}/politicas/${r.origen}`, huella: huellaTexto(r.cita), cita: r.cita }));
}

/** Cada dato presente de la entrevista, como hecho de la pieza «entrevista» (su huella es la de su procedencia). */
export function hechosDeRespuestas(e: Expediente): Hecho[] {
  return Object.values(e.datos)
    .filter((d) => d.estado === 'presente' && d.procedencia.tipo === 'respuesta')
    .map((d) => hecho(e.inquilino, 'entrevista', d.campo, `${d.campo}: ${d.texto.slice(0, 160)}`, null, { ruta: `entrevista:${(d.procedencia as { taskId: string }).taskId}/${d.campo}`, huella: d.procedencia.huella, cita: d.texto }));
}
