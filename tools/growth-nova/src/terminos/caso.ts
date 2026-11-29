/**
 * El caso del Estratega 360 DERIVADO del expediente (fase 7). Cada valor viene del expediente (con su campo) o va en la
 * lista de supuestos con su origen: la plantilla de un caso del laboratorio del Estratega (citada con ruta y huella)
 * o «supuesto del motor». Nada se inventa sin decirlo. El caso pasa `validaCaso` del Estratega, que no se toca.
 *
 * Unidades: el expediente va en centavos; el Estratega, en pesos. La conversión es /100 y se dice.
 */
import { validaCaso, type CasoEntrada, type Caso } from '../../../estratega-360/dist/index.js';
import { lee, type Expediente } from '../expediente/expediente.js';
import type { CanalObservado, ChoqueCitadoDato, Eslabon, EslabonFuturo, PlanDeVida, SegmentoDeclarado } from '../expediente/campos.js';

export interface Supuesto { readonly donde: string; readonly valor: unknown; readonly origen: string }
export interface DelExpediente { readonly donde: string; readonly campo: string }

export interface PlantillaDeSupuestos {
  readonly ruta: string;
  readonly huella: string;
  readonly politica: CasoEntrada['politica'];
  readonly semilla: number;
}

export type DerivacionDelCaso =
  | { readonly estado: 'derivado'; readonly caso: Caso; readonly supuestos: readonly Supuesto[]; readonly delExpediente: readonly DelExpediente[]; readonly problemas: readonly [] }
  | { readonly estado: 'falta'; readonly faltan: readonly string[] }
  | { readonly estado: 'invalido'; readonly problemas: readonly string[]; readonly supuestos: readonly Supuesto[] };

const EXIGIDOS = ['nicho.segmentos', 'red.eslabones', 'plan.objetivos', 'finanzas.caja', 'finanzas.margenBruto', 'adquisicion.canales', 'escenarios.choques'] as const;
export const HORIZONTE_MESES = 36;

export const masMeses = (mes: string, n: number): string => {
  const [a, m] = mes.split('-').map(Number) as [number, number];
  const t = a * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`;
};
const pesos = (c: number) => Math.round(c) / 100;

/** La curva de cobranza desde los días de cobro: a k = días/30 meses, repartida entre el mes entero de antes y el de después. */
export function curvaDeCobro(dias: number): number[] {
  const k = dias / 30;
  const piso = Math.floor(k);
  const frac = Math.round((k - piso) * 1000) / 1000;
  const curva = Array.from({ length: piso + (frac > 0 ? 2 : 1) }, () => 0);
  curva[piso] = 1 - frac;
  if (frac > 0) curva[piso + 1] = frac;
  return curva;
}

const TIPO_PAGADOR = { cliente: 'cliente', empresa: 'empresa', distribuidor: 'distribuidor' } as const;

function lineaDe(s: SegmentoDeclarado, canales: readonly CanalObservado[], inicio: string, margen: number, sup: Supuesto[]): CasoEntrada['lineas'][number] {
  const suyos = canales.filter((c) => c.segmento === s.id);
  const leads = suyos.reduce((a, c) => a + c.leads, 0);
  const clientes = suyos.reduce((a, c) => a + c.clientes, 0);
  const gasto = suyos.reduce((a, c) => a + c.gastoCentavos, 0);
  if (!suyos.length) sup.push({ donde: `lineas.lin-${s.id}.leads0/conv/cac`, valor: 0, origen: 'supuesto: ningún canal declarado le llega a este segmento (lo origina su aliado o nadie lo midió)' });
  sup.push({ donde: `lineas.lin-${s.id}.crec`, valor: 0, origen: 'supuesto del motor: prospectos planos; el crecimiento lo prueban los experimentos, no se asume' });
  sup.push({ donde: `lineas.lin-${s.id}.mercado`, valor: s.activos * 10 + 10, origen: 'supuesto del motor: mercado alcanzable = 10 × activos (sin dato de tamaño del nicho)' });
  return {
    id: `lin-${s.id}`, segmento: s.id, nombre: s.nombre, lanz: inicio, activos0: s.activos,
    leads0: Math.round((leads / 3) * 100) / 100, crec: 0,
    // conversión observada con el prior de Jeffreys (Beta(½, ½)): la media posterior, no la razón cruda.
    conv: Math.round(((clientes + 0.5) / (leads + 1)) * 10_000) / 10_000,
    mercado: s.activos * 10 + 10, churn: s.activos ? Math.min(1, Math.round((s.bajasMes / s.activos) * 10_000) / 10_000) : 0,
    cac: clientes ? pesos(Math.round(gasto / clientes)) : 0, shareAliado: s.aliado ? 1 : 0,
    monetizacion: [{ id: 'mensual', nombre: `Mensualidad de ${s.nombre}`.slice(0, 400), modalidad: 'suscripcion', recurrencia: 'mensual', precio: pesos(s.ticketMensualCentavos), pagador: `pag-${s.id}`, costoVarPct: Math.round((1 - margen) * 10_000) / 10_000 }],
  };
}

function parteDe(x: Eslabon | EslabonFuturo, corte: string, segs: readonly SegmentoDeclarado[], sup: Supuesto[]): CasoEntrada['partes'][number] {
  const alt = x.alternativaMensualCentavos;
  if (alt === null) sup.push({ donde: `partes.${x.id}.tarifa`, valor: 0, origen: 'supuesto: sin lo que ganaría en otra parte, su tiempo se valúa en 0 y su piso queda desconocido' });
  // El motor lee `tarifa` como el valor de un mes de tiempo completo (180 h) y lo multiplica por horasMes/180
  // (`terminos/lectura.ts`); la alternativa es por SUS horas, así que se normaliza: tarifa = alternativa × 180 / horas.
  const tarifa = alt === null || x.horasMes <= 0 ? 0 : Math.round((pesos(alt) * 180) / x.horasMes);
  const base = {
    id: x.id, nombre: x.nombre.slice(0, 400), tipo: x.tipo, rol: x.rol.slice(0, 400), libro: 'opco', horasMes: x.horasMes, tarifa,
    efectivo: pesos(x.aportaCapitalCentavos), arriesgaCapital: x.aportaCapitalCentavos > 0, enLaMesa: x.enLaMesa,
    ...(alt !== null && x.fuenteAlternativa ? { alternativa: { mensual: pesos(alt), fuente: x.fuenteAlternativa.slice(0, 400) } } : {}),
    ...('desdeMes' in x ? { desde: masMeses(corte, x.desdeMes) } : {}),
  };
  if (x.tipo === 'socio_interno') return { ...base, retrib: [pesos(x.recibeMensualCentavos ?? 0)] };
  if (x.tipo === 'aliado_vertical') return { ...base, segmento: x.segmento ?? segs.find((s) => s.aliado === x.id)?.id };
  return { ...base, fee: pesos(x.recibeMensualCentavos ?? 0) };
}

function escenariosDe(choques: readonly ChoqueCitadoDato[], corte: string): CasoEntrada['escenarios'] {
  const esc: CasoEntrada['escenarios'] = { base: { crec: 1, churn: 1, precio: 1, conv: 1, choques: [] } };
  for (const c of choques) {
    const previo = esc[c.escenario] ?? { crec: 1, churn: 1, precio: 1, conv: 1, choques: [] };
    esc[c.escenario] = { ...previo, choques: [...(previo.choques ?? []), { id: c.id, mes: masMeses(corte, c.mesesDespuesDelCorte), motivo: c.cita.slice(0, 400), ...c.choque }] };
  }
  return esc;
}

export function derivaCaso(e: Expediente, p: PlantillaDeSupuestos): DerivacionDelCaso {
  const faltan = EXIGIDOS.filter((x) => lee(e, x) === null);
  if (faltan.length || !e.corte) return { estado: 'falta', faltan: e.corte ? faltan : [...faltan, 'corte (el último mes con datos)'] };
  const corte = e.corte;
  const segs = lee<SegmentoDeclarado[]>(e, 'nicho.segmentos')!;
  const canales = lee<CanalObservado[]>(e, 'adquisicion.canales')!;
  const red = lee<Eslabon[]>(e, 'red.eslabones')!;
  const futuros = lee<EslabonFuturo[]>(e, 'escenarios.eslabonesFuturos') ?? [];
  const plan = lee<PlanDeVida[]>(e, 'plan.objetivos')!;
  const margen = lee<number>(e, 'finanzas.margenBruto')!;
  const sup: Supuesto[] = [
    { donde: 'politica', valor: '(objeto completo)', origen: `plantilla del laboratorio del Estratega: ${p.ruta} (${p.huella})` },
    { donde: 'semilla', valor: p.semilla, origen: `plantilla del laboratorio del Estratega: ${p.ruta}` },
    { donde: 'inicio/fin', valor: `${corte}..${masMeses(corte, HORIZONTE_MESES)}`, origen: `supuesto del motor: horizonte de ${HORIZONTE_MESES} meses desde el corte` },
    { donde: 'entidades.OP', valor: 'opco SAS que traslada IVA', origen: 'supuesto del motor: una sola sociedad operativa' },
    { donde: 'libros.opco.salida', valor: 'ebitda12 × 5', origen: 'supuesto del motor: múltiplo de salida de la plantilla' },
    { donde: 'areas/asignaciones', valor: 'un área única con las horas declaradas', origen: 'supuesto del motor: sin desglose de horas por área' },
    { donde: 'giro', valor: null, origen: 'sin giro en el catálogo firmado: los rangos de las palancas son «supuesto del motor»' },
  ];
  const partes = [...red, ...futuros].map((x) => parteDe(x, corte, segs, sup));
  const lineas = segs.map((s) => lineaDe(s, canales, corte, margen, sup));
  const caso: CasoEntrada = {
    caso: 1, id: e.cliente.id, nombre: e.cliente.nombre.slice(0, 400), ficticio: true, moneda: 'MXN', descripcion: (lee<string>(e, 'identidad.giro') ?? e.cliente.nombre).slice(0, 400),
    semilla: p.semilla, inicio: corte, corte, fin: masMeses(corte, HORIZONTE_MESES), politica: p.politica,
    escenarios: escenariosDe(lee<ChoqueCitadoDato[]>(e, 'escenarios.choques')!, corte),
    fases: [{ id: 'F0', nombre: 'Operación', umbralMrr: 0 }],
    entidades: [{ id: 'OP', nombre: e.cliente.nombre.slice(0, 400), tipo: 'opco', rol: 'Vende y entrega', responsabilidad: 'Responde ante sus clientes por lo que entrega', figura: 'sas', iva: 'traslada' }],
    libros: [{ id: 'opco', nombre: 'Operación', entidad: 'OP', principal: true, saldosIniciales: { caja: pesos(lee<number>(e, 'finanzas.caja')!) }, salida: { base: 'ebitda12', multiplo: 5 } }],
    segmentos: segs.map((s) => {
      const aliado = s.aliado ? red.find((x) => x.id === s.aliado) : undefined;
      const ingreso = s.activos * s.ticketMensualCentavos;
      return { id: s.id, nombre: s.nombre.slice(0, 400), libro: 'opco', entidad: 'OP', aliado: s.aliado, revShare: aliado && ingreso ? Math.round(((aliado.recibeMensualCentavos ?? 0) / ingreso) * 10_000) / 10_000 : 0 };
    }),
    pagadores: segs.map((s) => ({ id: `pag-${s.id}`, nombre: `${s.nombre} (a ${s.diasDeCobro} días)`.slice(0, 400), tipo: TIPO_PAGADOR[s.pagador], curva: curvaDeCobro(s.diasDeCobro) })),
    lineas, partes,
    planVida: plan.map((x) => ({ id: x.parte, objetivoHoy: pesos(x.objetivoHoyCentavos), objetivo3a: pesos(x.objetivo3aCentavos), patrimonio10a: pesos(x.patrimonio10aCentavos), salidaAnios: x.salidaAnios, riesgo: x.riesgo, prioridad: x.prioridad, dedicacion: x.dedicacion, nota: 'De la entrevista de descubrimiento (campo plan.objetivos).' })),
    areas: [{ id: 'operacion', nombre: 'Operación y ventas', base: partes.reduce((a, x) => a + x.horasMes, 0), por100Clientes: 0, por10Nuevos: 0 }],
    asignaciones: partes.map((x) => [x.id, 'operacion', x.horasMes, x.id === 'C1' ? 'A' : 'R'] as [string, string, number, 'R' | 'A' | 'C' | 'I']),
    gastos: [{ id: 'fijos', concepto: 'Gasto fijo mensual de la hoja de costos', libro: 'opco', monto: pesos(lee<number>(e, 'finanzas.gastoFijoMensual') ?? 0), categoria: 'general' }],
    equipo: [], capex: [], aportaciones: [], ronda: null, intercompania: [], registros: [],
    nova: {
      ofertas: [{ id: 'K1', nombre: (lee<string>(e, 'negocio.solucion') ?? 'oferta sin declarar').slice(0, 400), tipo: 'producto', modulos: 'lo que declara negocio.solucion', reuso: 0.5 }],
      vehiculos: [{ id: 'V1', nombre: (lee<string>(e, 'negocio.destino') ?? 'vehículo sin declarar').slice(0, 400), comisionCanal: 0 }],
      canales: canales.map((c) => ({ id: c.canal, nombre: c.nombre.slice(0, 400) })),
      lineaOferta: lineas.map((l) => [l.id, 'K1', 1, 'V1'] as [string, string, number, string]),
      lineaCanal: Object.fromEntries(lineas.map((l) => {
        const suyos = canales.filter((c) => `lin-${c.segmento}` === l.id);
        const total = suyos.reduce((a, c) => a + c.leads, 0);
        return [l.id, Object.fromEntries(suyos.map((c) => [c.canal, total ? Math.round((c.leads / total) * 10_000) / 10_000 : 0]))];
      })),
    },
    propuestaReferencia: null,
  };
  if (lee(e, 'finanzas.gastoFijoMensual') === null) sup.push({ donde: 'gastos.fijos', valor: 0, origen: 'supuesto: sin hoja de costos, el gasto fijo va en 0 y se dice' });
  const delExpediente: DelExpediente[] = [...EXIGIDOS, 'escenarios.eslabonesFuturos', 'finanzas.gastoFijoMensual', 'identidad.giro', 'negocio.solucion', 'negocio.destino'].map((campo) => ({ donde: campo, campo }));
  const v = validaCaso(caso);
  return v.ok ? { estado: 'derivado', caso: v.caso, supuestos: sup, delExpediente, problemas: [] } : { estado: 'invalido', problemas: v.problemas, supuestos: sup };
}
