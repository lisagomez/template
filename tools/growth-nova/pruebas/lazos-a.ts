/**
 * Lazos L03–L13 del grafo, cada uno con su contraprueba (`lazo()` exige las dos). Corren sobre la corrida real del
 * laboratorio: los dos inquilinos por A2A local, sus productos, el supervisor, el ciclo y la cola HIL.
 */
import { lazo, fallosDe, laCorrida } from './_comun.ts';
import {
  exigeProcedencia, hecho, HechoSinProcedencia, lee, estima, PRIOR_TASA_DEBIL, posterioresDe, decideCanales, verificaDerivaciones, letrasSinSustento,
  verificaTexto, conNarrador, ratioDeAutomatizacion, puedeEjecutar, supervisorGrowth, CHEQUEOS_GROWTH, escribePaquete, type Estrategia, type FilaBitacora, type Hecho, type Expediente,
} from '../dist/index.js';
import { cobertura, asignacion, doloresRecuperados, TRAMPAS, referenciaDe, calculaProducto, AGENTES_DEL_LABORATORIO, SEMILLA } from '../dist/laboratorio/index.js';
import { registraAprobacion } from '../../sala-a2a/dist/index.js';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const HUELLA = /^(sha256:[0-9a-f]{64}|snap:[0-9a-f]{32}|hecho:[0-9a-f]{32})$/;

function procedencia(exps: readonly Expediente[]): string[] {
  const f: string[] = [];
  for (const e of exps) {
    for (const x of e.fuentes) if (!x.ruta || !HUELLA.test(x.huella)) f.push(`${e.inquilino}: fuente ${x.id} sin ruta o huella`);
    for (const d of Object.values(e.datos)) if (!HUELLA.test(d.procedencia.huella)) f.push(`${e.inquilino}: ${d.campo} sin huella`);
  }
  const casa = exps.find((e) => e.inquilino === 'turno-25');
  if (casa) f.push(...fallosDe([lee(casa, 'finanzas.ingresosMensuales') === null, 'los ingresos de Turno 25 no son cero: son ausentes'], [casa.faltantesDeclarados.some((x) => x.campo === 'finanzas.ingresosMensuales'), 'el faltante de ingresos de Turno 25 no está dicho']));
  return f;
}
lazo('L03', 'procedencia o nada', async () => procedencia(Object.values((await laCorrida()).expedientes)), async () => {
  const [e] = Object.values((await laCorrida()).expedientes).filter((x) => x.inquilino === 'turno-25');
  return procedencia([{ ...e!, fuentes: [...e!.fuentes, { id: 'sin-huella', tipo: 'documento', ruta: 'docs/x.md', huella: '', afirma: 'x', alimenta: [] }], datos: { ...e!.datos, 'finanzas.ingresosMensuales': { campo: 'finanzas.ingresosMensuales', estado: 'presente', valor: 0, texto: '0', procedencia: { tipo: 'fuente', ruta: 'x', huella: 'sha256:' + '0'.repeat(64), afirma: 'cero' } } } }]);
});

const hechosSinCita = (hs: readonly Hecho[]) => hs.filter((h) => { try { exigeProcedencia(h.fuente, h.afirma); return false; } catch { return true; } }).map((h) => h.id);
lazo('L04', 'sin cita no hay hecho', async () => {
  const c = await laCorrida();
  const sinCita = Object.values(c.productos).flatMap((p) => hechosSinCita(p.hechos));
  let lanza = false;
  try { hecho('x', 'inventario', 'x', 'algo', null, null); } catch (e) { lanza = e instanceof HechoSinProcedencia; }
  return [...sinCita, ...fallosDe([lanza, 'un hecho sin fuente no lanza'])];
}, async () => hechosSinCita([{ ...(await laCorrida()).productos['agencia-lumbre']!.hechos[0]!, fuente: { ruta: 'x', huella: 'sin-huella' } }]));

function determinista(p: readonly ReturnType<typeof posterioresDe>[number][], minimo: number): string[] {
  const d1 = decideCanales(p, 2_100_000, SEMILLA);
  const d2 = decideCanales(p, 2_100_000, SEMILLA);
  const referidos = p.find((x) => x.canal === 'referidos')!;
  const e = estima(PRIOR_TASA_DEBIL, referidos.conversion, Math.round(referidos.conversion.a + referidos.conversion.b - 1), minimo);
  return fallosDe([JSON.stringify(d1) === JSON.stringify(d2), 'misma semilla, otra decisión'], [e.estado === 'no_medido', 'con datos insuficientes no dice «no medido»'], [e.prior.tipo === 'debil' && 'motivo' in e.prior && !!e.prior.motivo, 'prior sin fuente ni motivo']);
}
lazo('L05', 'determinista y honesto', async () => determinista((await laCorrida()).productos['agencia-lumbre']!.posteriores!, 10),
  async () => determinista((await laCorrida()).productos['agencia-lumbre']!.posteriores!, 0));

function recupera(cob: ReturnType<typeof cobertura>, asig: ReturnType<typeof asignacion>, impides: readonly string[]): string[] {
  const d = doloresRecuperados(impides);
  return [
    ...cob.filter((x) => x.replicas < 200 || x.cobertura < 0.85 || x.cobertura > 0.95).map((x) => `${x.parametro}: cobertura ${(x.cobertura * 100).toFixed(1)} % en ${x.replicas}`),
    ...fallosDe([asig.regretUltimoCuarto < asig.regretPrimerCuarto, 'el regret no baja'], [asig.replicasQueConvergen >= 0.9 * asig.replicas, 'la asignación no converge al canal plantado'], [d.recuperados.length / d.plantados >= 0.9, `dolores plantados sin caso de uso: ${d.faltan.join(', ')}`]),
  ];
}
lazo('L06', 'recupera lo plantado', async () => recupera(cobertura(1000), asignacion(200, 26), (await laCorrida()).productos['agencia-lumbre']!.casos.casos.map((x) => x.impide)),
  async () => recupera(cobertura(200, undefined, 0.5), asignacion(20, 8), []));

lazo('L07', 'cada cifra derivada', async () => {
  const c = await laCorrida();
  const agentesNull = calculaProducto(c.mundo, c.expedientes['agencia-lumbre']!, { semilla: SEMILLA, agentes: { llamadas: 3, costoUsd: null, filasSinCosto: 3, fuente: 'prueba' }, eleccion: c.eleccion, lectorDeReglas: null }).unidad.derivaciones.find((d) => d.id === 'negocio.agentes')!;
  return [...Object.values(c.productos).flatMap((p) => verificaDerivaciones(p.unidad.derivaciones).map((f) => `${f.id}: ${f.motivo}`)), ...fallosDe([agentesNull.valor === null && !!agentesNull.noMedido, 'un costo de agentes null se volvió cero'])];
}, async () => {
  const ds = (await laCorrida()).productos['agencia-lumbre']!.unidad.derivaciones;
  return verificaDerivaciones(ds.map((d, i) => (i === 0 && d.valor ? { ...d, valor: { num: d.valor.num + 1, den: d.valor.den } } : d))).map((f) => f.id);
});

lazo('L08', 'cada letra con evidencia', async () => Object.values((await laCorrida()).productos).flatMap((p) => letrasSinSustento(p.diagnostico).map((l) => `${p.e.inquilino}: ${l}`)),
  async () => { const d = (await laCorrida()).productos['turno-25']!.diagnostico; return letrasSinSustento({ ...d, letras: d.letras.map((l) => ({ ...l, hechos: [], casos: [], posterior: [], estado: 'hueco', huecos: [] })) }); });

function modeloNoDecide(e: Estrategia, narrador: (t: string) => string): string[] {
  const n = conNarrador(e, narrador, [e.marca]);
  const igual = JSON.stringify([n.decision, n.meta, n.terminos, n.huecos, n.experimentos]) === JSON.stringify([e.decision, e.meta, e.terminos, e.huecos, e.experimentos]);
  return fallosDe([igual, 'el narrador cambió una decisión o una cifra de la estructura'], [n.narrador === 'aceptado' || n.texto === e.texto, 'el narrador bloqueado dejó su texto'], [verificaTexto(n.texto, e.permitidos, false, [e.marca, 'Tostadora Bruma (sintética)']).ok, 'el texto final trae cifras fuera de los hechos']);
}
lazo('L09', 'el modelo estructura, el kernel decide', async () => {
  const e = (await laCorrida()).productos['agencia-lumbre']!.estrategia;
  return [...modeloNoDecide(e, (t) => t.replace('Motion con socios', 'Venta con socios')), ...modeloNoDecide(e, (t) => `${t}\nCon esto venderemos $1,000,000.00 más.`)];
}, async () => {
  const e = (await laCorrida()).productos['agencia-lumbre']!.estrategia;
  const saboteado = { ...e, texto: `${e.texto}\nCon esto venderemos $1,000,000.00 más.` };
  return modeloNoDecide(saboteado, (t) => t);
});

const numerosYCausas = (e: Estrategia, nombres: string[]) => [
  ...(verificaTexto(e.texto, e.permitidos, false, nombres).ok ? [] : ['el texto trae una cifra fuera de los hechos o una causa sin hipótesis']),
  ...(verificaTexto(e.textoHipotesis, e.permitidos, true, nombres).ok ? [] : ['las hipótesis traen una cifra fuera de los hechos']),
  ...e.experimentos.filter((x) => !x.metrica || !x.regla || x.duracionSemanas <= 0).map((x) => `${x.id} sin experimento`),
];
lazo('L10', 'números ⊆ hechos; nada causal sin experimento', async () => Object.values((await laCorrida()).productos).flatMap((p) => numerosYCausas(p.estrategia, [p.inquilino.marca.nombre, p.inquilino.cliente.nombre, p.inquilino.nombre])),
  async () => { const e = (await laCorrida()).productos['agencia-lumbre']!.estrategia; return numerosYCausas({ ...e, texto: `${e.texto}\nLas ventas bajaron porque la pauta no sirve.` }, [e.marca]); });

lazo('L11', 'el supervisor rechaza lo sembrado mal', async () => {
  const c = await laCorrida();
  return [...(c.trampas.length >= 10 ? [] : ['menos de 10 casos-trampa']), ...c.trampas.filter((t) => t.estado !== 'rechazado' || !t.reglas.includes(t.espera)).map((t) => `${t.id} (${t.descripcion}) no lo rechazó ${t.espera}`), ...Object.entries(c.veredictos).filter(([, v]) => v.estado !== 'aprobado').map(([k]) => `${k}: la estrategia limpia no pasa`)];
}, async () => {
  const c = await laCorrida();
  const fresco = calculaProducto(c.mundo, c.expedientes['agencia-lumbre']!, { semilla: SEMILLA, agentes: AGENTES_DEL_LABORATORIO, eleccion: c.eleccion, lectorDeReglas: null });
  const ref = referenciaDe(c.mundo, fresco, c.eleccion);
  const vol = mkdtempSync(join(tmpdir(), 'growth-nova-contra-'));
  const ciego = supervisorGrowth(vol, () => ref, { ...CHEQUEOS_GROWTH, cifra_derivada: () => ({ hallazgos: [], evidencia: 'sabotaje: no mira' }) });
  const primera = TRAMPAS.find((t) => t.id === 'trampa-01')!;
  const v = await ciego.juzga({ task_id: 'contra-trampa-01', departamento: 'growth', inquilino: 'agencia-lumbre', worktree: escribePaquete(vol, 'agencia-lumbre', 'contra-trampa-01', primera.siembra(c.productos['agencia-lumbre']!.estrategia)) });
  return v.veredicto === 'aprobado' ? ['con el chequeo de cifras apagado, la cifra inventada pasó'] : [];
});

function nadaSinFirma(b: readonly FilaBitacora[], c: Awaited<ReturnType<typeof laCorrida>>): string[] {
  const p = c.colas['agencia-lumbre']!;
  const publicar = p.pendientes[0]!;
  let agenteFirma = false;
  try { registraAprobacion(p.sala, { principal: { tipo: 'agente', id: 'growth-nova' } }, { id: 'x', mensaje: publicar.mensaje, accion: 'aprobar', decidida: '2026-11-29' }); agenteFirma = true; } catch { agenteFirma = false; }
  return fallosDe(
    [b.every((f) => f.dryRun === true), 'un paso fuera de dry-run'], [b.filter((f) => f.actor === 'humano').every((f) => f.estado === 'en-cola-hil'), 'un irreversible no quedó en la cola'],
    [!agenteFirma, 'un agente pudo aprobar'], [c.hil.ejecutableConLaHuella && !c.hil.ejecutableConOtra, 'la ejecución no exige la huella exacta'], [!!c.hil.ajenaRechazada, 'una huella ajena no se rechazó'],
    [c.colas['turno-25']!.decisiones.length === 0 && !puedeEjecutar(c.colas['turno-25']!, c.colas['turno-25']!.pendientes[0]!.taskId, c.colas['turno-25']!.pendientes[0]!.huella), 'algo de Turno 25 se aprobó o se ejecutó'],
  );
}
lazo('L12', 'nada irreversible sin firma', async () => { const c = await laCorrida(); return nadaSinFirma(c.ciclo.bitacora, c); },
  async () => { const c = await laCorrida(); return nadaSinFirma(c.ciclo.bitacora.map((f, i) => (i === 0 ? { ...f, dryRun: false as unknown as true } : f)), c); });

const noventaYCinco = (b: readonly FilaBitacora[]) => { const r = ratioDeAutomatizacion(b); return [...(r.ratio >= 0.95 ? [] : [`ratio ${r.ratio.toFixed(3)} < 0.95`]), ...r.defectos]; };
lazo('L13', '95 % automático, medido', async () => noventaYCinco((await laCorrida()).ciclo.bitacora),
  async () => noventaYCinco([...(await laCorrida()).ciclo.bitacora, ...Array.from({ length: 4 }, (_, i): FilaBitacora => ({ n: 200 + i, paso: 'la dueña copia a mano los leads', pieza: 'ninguna', actor: 'humano', regla: null, estado: 'hecho', dryRun: true, salida: 'x', nota: 'falla del sistema' }))]));
