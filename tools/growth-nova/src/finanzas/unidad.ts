/**
 * Unit economics por combinación NOVA (segmento × canal), en CENTAVOS enteros y fracciones exactas. Cada cifra es
 * una DERIVACIÓN con fórmula de un vocabulario cerrado, sus insumos (con la huella de su fuente) y su valor; el
 * verificador la RE-EJECUTA y rechaza la que no cierra al centavo (lazo L7). Los redondeos se dicen: división entera
 * hacia abajo.
 *
 * El costo de agentes sale de la contabilidad de tokens: `null` es «no medido» y nunca se suma como cero.
 */
import type { CanalObservado, Eslabon, SegmentoDeclarado } from '../expediente/campos.js';
import { lee, type Expediente } from '../expediente/expediente.js';

export type Formula = 'producto-piso' | 'cociente-piso' | 'suma' | 'resta' | 'fraccion' | 'copia';

export interface Insumo { readonly nombre: string; readonly valor: number; readonly fuente: string }

export interface Derivacion {
  readonly id: string;
  readonly cifra: string;
  readonly formula: Formula;
  readonly insumos: readonly Insumo[];
  /** Centavos (entero) o, en una fracción, num/den. */
  readonly unidad: 'centavos' | 'meses' | 'razon' | 'proporcion';
  readonly valor: { readonly num: number; readonly den: number } | null;
  /** Por qué no hay valor (p. ej. «churn 0: la vida no se mide»). */
  readonly noMedido: string | null;
}

/** Re-ejecuta la fórmula con enteros (BigInt): el valor declarado tiene que salir igual. */
export function recalcula(d: Derivacion): { readonly num: number; readonly den: number } | null {
  const v = d.insumos.map((i) => i.valor);
  const B = (x: number) => BigInt(Math.round(x * 1_000_000));
  switch (d.formula) {
    case 'copia': return { num: v[0]!, den: 1 };
    case 'suma': return { num: v.reduce((a, b) => a + b, 0), den: 1 };
    case 'resta': return { num: v[0]! - v.slice(1).reduce((a, b) => a + b, 0), den: 1 };
    case 'producto-piso': return { num: Number((B(v[0]!) * B(v[1]!)) / BigInt(1_000_000_000_000)), den: 1 };
    case 'cociente-piso': return v[1] ? { num: Math.floor(v[0]! / v[1]!), den: 1 } : null;
    case 'fraccion': return v[1] ? { num: v[0]!, den: v[1]! } : null;
  }
}

export function verificaDerivaciones(ds: readonly Derivacion[]): { readonly id: string; readonly motivo: string }[] {
  const fallos: { id: string; motivo: string }[] = [];
  for (const d of ds) {
    if (d.insumos.some((i) => !i.fuente)) fallos.push({ id: d.id, motivo: 'un insumo sin fuente' });
    if (d.valor === null) { if (!d.noMedido) fallos.push({ id: d.id, motivo: 'sin valor y sin decir por qué' }); continue; }
    if (d.unidad === 'centavos' && (d.valor.den !== 1 || !Number.isInteger(d.valor.num))) fallos.push({ id: d.id, motivo: 'centavos no enteros' });
    const r = recalcula(d);
    if (!r || r.num * d.valor.den !== d.valor.num * r.den) fallos.push({ id: d.id, motivo: `no cierra: declara ${d.valor.num}/${d.valor.den}, la fórmula da ${r ? `${r.num}/${r.den}` : 'nada'}` });
  }
  return fallos;
}

const der = (id: string, cifra: string, formula: Formula, unidad: Derivacion['unidad'], insumos: Insumo[], noMedido: string | null = null): Derivacion => {
  const borrador: Derivacion = { id, cifra, formula, unidad, insumos, valor: null, noMedido };
  return noMedido ? borrador : { ...borrador, valor: recalcula(borrador) };
};

export interface CostoDeAgentes { readonly llamadas: number; readonly costoUsd: number | null; readonly filasSinCosto: number; readonly fuente: string }

export interface UnitEconomics { readonly derivaciones: readonly Derivacion[]; readonly porSegmento: Readonly<Record<string, Readonly<Record<string, string>>>> }

/** El unit economics del inquilino. `revShare` por segmento: el de la opción escogida, o el que declara la red hoy. */
export function unitEconomics(e: Expediente, revShare: Readonly<Record<string, number>>, agentes: CostoDeAgentes): UnitEconomics {
  const segs = lee<SegmentoDeclarado[]>(e, 'nicho.segmentos') ?? [];
  const canales = lee<CanalObservado[]>(e, 'adquisicion.canales') ?? [];
  const margen = lee<number>(e, 'finanzas.margenBruto');
  const f = (campo: string) => `expediente:${campo}`;
  const ds: Derivacion[] = [];
  const porSegmento: Record<string, Record<string, string>> = {};
  for (const s of segs) {
    const p = (x: string) => `${s.id}.${x}`;
    const ids: Record<string, string> = {};
    const rs = revShare[s.id] ?? 0;
    const contrib = margen === null
      ? der(p('contribucion'), `contribución mensual por cliente de ${s.nombre}`, 'producto-piso', 'centavos', [], 'falta el margen bruto')
      : der(p('contribucion'), `contribución mensual por cliente de ${s.nombre}`, 'producto-piso', 'centavos', [{ nombre: 'ticket', valor: s.ticketMensualCentavos, fuente: f('nicho.segmentos') }, { nombre: 'margen bruto − rev share', valor: Math.round((margen - rs) * 10_000) / 10_000, fuente: `${f('finanzas.margenBruto')} − términos de la red (${rs})` }]);
    ds.push(contrib); ids.contribucion = contrib.id;
    const churn = der(p('churn'), `bajas mensuales de ${s.nombre}`, 'fraccion', 'proporcion', [{ nombre: 'bajas del mes', valor: s.bajasMes, fuente: f('nicho.segmentos') }, { nombre: 'activos', valor: s.activos, fuente: f('nicho.segmentos') }], s.activos ? null : 'sin clientes activos');
    ds.push(churn); ids.churn = churn.id;
    const vida = s.bajasMes === 0 || !contrib.valor
      ? der(p('ltv'), `LTV de ${s.nombre}`, 'producto-piso', 'centavos', [], s.bajasMes === 0 ? 'sin bajas observadas en el mes: la vida esperada no se mide (no es infinita)' : 'sin contribución medida')
      : der(p('ltv'), `LTV de ${s.nombre} (contribución × activos ÷ bajas)`, 'cociente-piso', 'centavos', [{ nombre: 'contribución × activos', valor: contrib.valor.num * s.activos, fuente: `${contrib.id} × ${f('nicho.segmentos')}` }, { nombre: 'bajas del mes', valor: s.bajasMes, fuente: f('nicho.segmentos') }]);
    ds.push(vida); ids.ltv = vida.id;
    const suyos = canales.filter((c) => c.segmento === s.id);
    const gasto = suyos.reduce((a, c) => a + c.gastoCentavos, 0);
    const nuevos = suyos.reduce((a, c) => a + c.clientes, 0);
    const cac = der(p('cac'), `CAC de ${s.nombre} (90 días)`, 'cociente-piso', 'centavos', [{ nombre: 'gasto de sus canales', valor: gasto, fuente: f('adquisicion.canales') }, { nombre: 'clientes nuevos', valor: nuevos, fuente: f('adquisicion.canales') }], nuevos ? null : 'ningún cliente nuevo medido por canal en este segmento');
    ds.push(cac); ids.cac = cac.id;
    if (cac.valor && contrib.valor && contrib.valor.num > 0) {
      const payback = der(p('payback'), `meses para recuperar el CAC de ${s.nombre}`, 'fraccion', 'meses', [{ nombre: 'CAC', valor: cac.valor.num, fuente: cac.id }, { nombre: 'contribución mensual', valor: contrib.valor.num, fuente: contrib.id }]);
      ds.push(payback); ids.payback = payback.id;
    }
    if (cac.valor && vida.valor) {
      const razon = der(p('ltv-cac'), `LTV ÷ CAC de ${s.nombre}`, 'fraccion', 'razon', [{ nombre: 'LTV', valor: vida.valor.num, fuente: vida.id }, { nombre: 'CAC', valor: cac.valor.num, fuente: cac.id }]);
      ds.push(razon); ids.ltvCac = razon.id;
    }
    porSegmento[s.id] = ids;
  }
  ds.push(...cuentasDelNegocio(e, segs, margen, agentes));
  return { derivaciones: ds, porSegmento };
}

function cuentasDelNegocio(e: Expediente, segs: readonly SegmentoDeclarado[], margen: number | null, agentes: CostoDeAgentes): Derivacion[] {
  const ingreso = lee<number>(e, 'finanzas.ingresosMensuales');
  const fijo = lee<number>(e, 'finanzas.gastoFijoMensual');
  const caja = lee<number>(e, 'finanzas.caja');
  const fees = (lee<Eslabon[]>(e, 'red.eslabones') ?? []).filter((x) => x.tipo !== 'socio_interno').reduce((a, x) => a + (x.recibeMensualCentavos ?? 0), 0);
  const ds: Derivacion[] = [];
  const bruto = ingreso === null || margen === null
    ? der('negocio.margen', 'margen bruto mensual', 'producto-piso', 'centavos', [], 'faltan los ingresos o el margen')
    : der('negocio.margen', 'margen bruto mensual', 'producto-piso', 'centavos', [{ nombre: 'ingreso mensual', valor: ingreso, fuente: 'expediente:finanzas.ingresosMensuales' }, { nombre: 'margen bruto', valor: margen, fuente: 'expediente:finanzas.margenBruto' }]);
  ds.push(bruto);
  const agentesCentavos = agentes.costoUsd === null ? null : Math.round(agentes.costoUsd * 100);
  ds.push(agentesCentavos === null
    ? der('negocio.agentes', 'costo de agentes del mes (USD en centavos)', 'copia', 'centavos', [], `no medido: ${agentes.filasSinCosto} llamada(s) sin datos de uso (${agentes.fuente}); null no es cero`)
    : der('negocio.agentes', 'costo de agentes del mes (USD en centavos)', 'copia', 'centavos', [{ nombre: `costo medido de ${agentes.llamadas} llamada(s)`, valor: agentesCentavos, fuente: agentes.fuente }]));
  if (fijo !== null && bruto.valor) {
    const neto = der('negocio.resultado', 'margen bruto − gasto fijo − pagos a la red', 'resta', 'centavos', [{ nombre: 'margen bruto', valor: bruto.valor.num, fuente: 'negocio.margen' }, { nombre: 'gasto fijo', valor: fijo, fuente: 'expediente:finanzas.gastoFijoMensual' }, { nombre: 'pagos fijos a la red', valor: fees, fuente: 'expediente:red.eslabones' }]);
    ds.push(neto);
    if (caja !== null && neto.valor && neto.valor.num < 0) ds.push(der('negocio.runway', 'meses de caja al ritmo de quema', 'fraccion', 'meses', [{ nombre: 'caja', valor: caja, fuente: 'expediente:finanzas.caja' }, { nombre: 'quema mensual', valor: -neto.valor.num, fuente: 'negocio.resultado' }]));
    else ds.push(der('negocio.runway', 'meses de caja al ritmo de quema', 'fraccion', 'meses', [], caja === null ? 'falta la caja' : 'el negocio no quema caja al mes: el runway no aplica'));
  }
  void segs;
  return ds;
}
