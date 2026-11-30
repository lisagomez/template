/**
 * La CORRIDA del laboratorio de punta a punta, determinista: los dos inquilinos por el A2A local, sus productos, el
 * supervisor con sus trampas, el ciclo de operación y la cola HIL. Devuelve todo lo que los lazos miden y lo que el
 * reporte pega como evidencia. Nada sale de 127.0.0.1; nada se envía, cobra ni publica.
 */
import { ExpedientesEnMemoria, DecisionesEnMemoria } from '../entrevista/almacenes.js';
import { departamentoEntrevista } from '../entrevista/departamento.js';
import { presentaOpciones, type Presentacion } from '../eleccion/eleccion.js';
import { lee, type Expediente } from '../expediente/expediente.js';
import type { ChoqueCitadoDato } from '../expediente/campos.js';
import { supervisorGrowth, escribePaquete } from '../supervisor/supervisor.js';
import { corre, type SalidaCiclo } from '../operacion/ciclo.js';
import { colaNueva, decideHil, pendientesSinDecidir, puedeEjecutar, type ColaHil } from '../operacion/hil.js';
import { ratioDeAutomatizacion, type Ratio } from '../operacion/bitacora.js';
import { huella } from '../comun/huella.js';
import { verificaDerivaciones, type CostoDeAgentes } from '../finanzas/unidad.js';
import type { Estrategia } from '../estrategia/estrategia.js';
import { eventosDeLaSemana } from '../sinteticos/index.js';
import { armaMundo, type Mundo } from './mundo.js';
import { levantaA2A } from './a2a-local.js';
import { entrevistaDeLaCasa, entrevistaSintetica, type Turno } from './recorrido.js';
import { calculaProducto, type EleccionRegistrada, type Producto } from './producto.js';
import { TRAMPAS, referenciaDe } from './trampas.js';
import type { LectorDeReglas } from '../hechos/piezas.js';

export const AGENTES_DEL_LABORATORIO: CostoDeAgentes = { llamadas: 0, costoUsd: 0, filasSinCosto: 0, fuente: 'contabilidad de tokens: el laboratorio no llamó a ningún modelo (0 llamadas)' };
export const SEMILLA = 20261129;

export interface Corrida {
  readonly mundo: Mundo;
  readonly tarjeta: unknown;
  readonly turnos: readonly Turno[];
  readonly casa: { readonly turno: Turno; readonly pendientes: readonly string[] };
  readonly tareaDecision: { readonly id: string; readonly estado: string; readonly artefactos: readonly string[] };
  readonly expedientes: Readonly<Record<string, Expediente>>;
  readonly eleccion: EleccionRegistrada | null;
  readonly productos: Readonly<Record<string, Producto>>;
  readonly falla: { readonly conChoque: string | null; readonly sinChoque: string | null; readonly hoyEsRecomendable: boolean; readonly porque: string };
  readonly veredictos: Readonly<Record<string, { estado: string; hallazgos: readonly { regla: string; evidencia: string }[] }>>;
  readonly trampas: readonly { id: string; descripcion: string; espera: string; estado: string; reglas: readonly string[] }[];
  readonly ciclo: SalidaCiclo;
  readonly cicloCasa: SalidaCiclo;
  readonly ratio: Ratio;
  readonly colas: Readonly<Record<string, ColaHil>>;
  readonly hil: { readonly aprobada: string; readonly rechazada: string; readonly huellaAjena: string; readonly ajenaRechazada: string; readonly ejecutableConLaHuella: boolean; readonly ejecutableConOtra: boolean };
}

/** La falla plantada vista antes de recomendar: con el choque del pre-mortem y sin él (contraprueba). */
function fallaPlantada(m: Mundo, e: Expediente): Corrida['falla'] {
  const con = presentaOpciones(e, m.plantilla, m.rangos);
  const choques = lee<ChoqueCitadoDato[]>(e, 'escenarios.choques') ?? [];
  const sin = choques.filter((c) => c.choque.tipo !== 'sale-aliado');
  const quitados = new Set(choques.filter((c) => c.choque.tipo === 'sale-aliado').map((c) => c.escenario));
  const pesos = Object.fromEntries(Object.entries(lee<Record<string, number>>(e, 'escenarios.pesos') ?? {}).filter(([k]) => !quitados.has(k)));
  const variante: Expediente = { ...e, datos: { ...e.datos, 'escenarios.choques': { ...e.datos['escenarios.choques']!, valor: sin }, 'escenarios.pesos': { ...e.datos['escenarios.pesos']!, valor: pesos } } };
  const sinChoque = presentaOpciones(variante, m.plantilla, m.rangos);
  const hoy = con.estado === 'lista' ? con.presentacion.opciones.find((o) => o.id === 'hoy') : undefined;
  return {
    conChoque: con.estado === 'lista' ? con.presentacion.recomendada : null, sinChoque: sinChoque.estado === 'lista' ? sinChoque.presentacion.recomendada : null,
    hoyEsRecomendable: hoy?.recomendable ?? false, porque: hoy ? `«hoy» con el choque: ${hoy.porQueNo.join('; ') || 'recomendable'}` : 'sin opción «hoy»',
  };
}

async function supervisa(m: Mundo, productos: Record<string, Producto>, eleccion: EleccionRegistrada | null, volumen: string, lector: LectorDeReglas | null) {
  const referencias = Object.fromEntries(Object.values(productos).map((p) => {
    const fresco = calculaProducto(m, p.e, { semilla: SEMILLA, agentes: AGENTES_DEL_LABORATORIO, eleccion: p.e.inquilino === m.agencia.id ? eleccion : null, lectorDeReglas: lector });
    return [p.e.inquilino, referenciaDe(m, fresco, p.e.inquilino === m.agencia.id ? eleccion : null)];
  }));
  const sup = supervisorGrowth(volumen, (inq) => (inq ? referencias[inq] ?? null : null));
  const juzga = async (inq: string, id: string, e: Estrategia) => {
    const v = await sup.juzga({ task_id: id, departamento: 'growth', inquilino: inq, worktree: escribePaquete(volumen, inq, id, e) });
    return { estado: v.veredicto, hallazgos: v.hallazgos.map((h) => ({ regla: h.regla, evidencia: h.evidencia })) };
  };
  const veredictos: Corrida['veredictos'] = Object.fromEntries(await Promise.all(Object.values(productos).map(async (p) => [p.e.inquilino, await juzga(p.e.inquilino, `estrategia-${p.e.inquilino}`, p.estrategia)] as const)));
  const base = productos[m.agencia.id]!.estrategia;
  const trampas = [];
  for (const t of TRAMPAS) {
    const v = await juzga(m.agencia.id, `trampa-${t.id}`, t.siembra(base));
    trampas.push({ id: t.id, descripcion: t.descripcion, espera: t.espera, estado: v.estado, reglas: [...new Set(v.hallazgos.map((h) => h.regla))] });
  }
  return { veredictos, trampas, juzga };
}

function puertosDe(p: Producto, juzga: (inq: string, id: string, e: Estrategia) => Promise<{ estado: string }>) {
  return {
    rehaceHechos: async () => huella(p.hechos.map((h) => h.huella)),
    rehaceCasos: async () => p.casos.huella,
    verificaFinanzas: async () => ({ huella: huella(p.unidad.derivaciones), fallos: verificaDerivaciones(p.unidad.derivaciones).length }),
    leeEleccion: async () => huella(p.terminos),
    versionaEstrategia: async () => p.estrategia.version,
    supervisa: async () => { const v = await juzga(p.e.inquilino, `ciclo-${p.e.inquilino}`, p.estrategia); return { huella: huella(v), aprobado: v.estado === "aprobado" }; },
    trayectoria: async (b: readonly unknown[]) => huella({ pasos: b.length }),
    contabilidad: async () => ({ huella: huella(AGENTES_DEL_LABORATORIO), llamadas: 0, costoUsd: 0 }),
  };
}

function pruebaDeHil(cola: ColaHil): { cola: ColaHil; hil: Corrida['hil'] } {
  const [publicar, , cobrar] = pendientesSinDecidir(cola);
  const ajena = huella({ ajena: 'una huella que no está en la cola' });
  let ajenaRechazada = '';
  try { decideHil(cola, 'duena-sintetica', ajena, 'aprobar', '2026-11-29'); } catch (e) { ajenaRechazada = e instanceof Error ? e.message : String(e); }
  let c = decideHil(cola, 'duena-sintetica', publicar!.huella, 'aprobar', '2026-11-29');
  c = decideHil(c, 'duena-sintetica', cobrar!.huella, 'rechazar', '2026-11-29');
  return { cola: c, hil: { aprobada: publicar!.huella, rechazada: cobrar!.huella, huellaAjena: ajena, ajenaRechazada, ejecutableConLaHuella: puedeEjecutar(c, publicar!.taskId, publicar!.huella), ejecutableConOtra: puedeEjecutar(c, publicar!.taskId, ajena) } };
}

export async function corrida(o: { readonly volumen: string; readonly lectorDeReglas?: LectorDeReglas | null }): Promise<Corrida> {
  const m = armaMundo();
  const expedientes = new ExpedientesEnMemoria();
  for (const e of Object.values(m.expedientes)) await expedientes.guarda(e);
  const decisiones = new DecisionesEnMemoria();
  const productos: Record<string, Producto> = {};
  const lectores = {
    casos: async (inq: string) => (productos[inq] ? { casos: productos[inq]!.casos.casos, dolores: productos[inq]!.casos.dolores.length } : null),
    estrategia: async (inq: string) => (productos[inq] ? { texto: productos[inq]!.estrategia.texto, version: productos[inq]!.estrategia.version } : null),
    decision: async (inq: string) => (productos[inq]?.decision ? { tipo: productos[inq]!.decision!.tipo, filas: productos[inq]!.decision!.filas, porque: productos[inq]!.decision!.porque } : null),
  };
  const dep = departamentoEntrevista({ expedientes, decisiones, inquilinos: m.inquilinos, insights: (i) => m.insights[i] ?? [], cuentaDe: m.cuentaDe, plantilla: m.plantilla, rangos: m.rangos, hoy: () => '2026-11-29' });
  const lab = await levantaA2A([dep], lectores);
  try {
    const c = lab.cliente(['growth-nova.entrevista', 'growth-nova.casos_de_uso', 'growth-nova.estrategia', 'growth-nova.siguiente_decision']);
    const tarjeta = await lab.tarjeta();
    const { turnos } = await entrevistaSintetica(c, m.agencia.id);
    const casa = await entrevistaDeLaCasa(c, m.casa.id);
    const regs = await decisiones.lista(m.agencia.id);
    const eleccion = regs[0] ? { registro: regs[0].registro as EleccionRegistrada['registro'], presentacion: regs[0].presentacion as Presentacion } : null;
    for (const id of [m.agencia.id, m.casa.id]) productos[id] = calculaProducto(m, (await expedientes.lee(id))!, { semilla: SEMILLA, agentes: AGENTES_DEL_LABORATORIO, eleccion: id === m.agencia.id ? eleccion : null, lectorDeReglas: o.lectorDeReglas ?? null });
    const d = await c.envia(m.agencia.id, 'growth-nova.siguiente_decision', {});
    const sup = await supervisa(m, productos, eleccion, o.volumen, o.lectorDeReglas ?? null);
    const pyme = productos[m.agencia.id]!;
    const ciclo = await corre({ inquilino: m.agencia, posteriores: pyme.posteriores ?? [], eventosDe: (s, reparto) => eventosDeLaSemana(SEMILLA + 101 * s, reparto, `2026-11-s${s}`), presupuestoMensualCentavos: pyme.estrategia.presupuestoMensualCentavos ?? 0, desde: '2026-11-01', semilla: SEMILLA, cola: colaNueva(m.agencia.id, ['duena-sintetica']), puertos: puertosDe(pyme, sup.juzga) });
    const casaP = productos[m.casa.id]!;
    const cicloCasa = await corre({ inquilino: m.casa, posteriores: [], eventosDe: () => [], presupuestoMensualCentavos: 0, desde: '2026-11-01', semilla: SEMILLA, cola: colaNueva(m.casa.id, ['laboratorio']), puertos: puertosDe(casaP, sup.juzga) });
    const { cola, hil } = pruebaDeHil(ciclo.cola);
    return {
      mundo: m, tarjeta, turnos, casa, tareaDecision: { id: d.id, estado: d.estado, artefactos: Object.keys(d.artefactos) },
      expedientes: { [m.agencia.id]: (await expedientes.lee(m.agencia.id))!, [m.casa.id]: (await expedientes.lee(m.casa.id))! }, eleccion, productos,
      falla: fallaPlantada(m, (await expedientes.lee(m.agencia.id))!), veredictos: sup.veredictos, trampas: sup.trampas,
      ciclo, cicloCasa, ratio: ratioDeAutomatizacion(ciclo.bitacora), colas: { [m.agencia.id]: cola, [m.casa.id]: cicloCasa.cola }, hil,
    };
  } finally {
    await lab.cierra();
  }
}
