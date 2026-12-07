#!/usr/bin/env node
/**
 * El p95 de punta a punta del análisis de anuncios (PRP-024, fase 6), con sintéticos del tamaño que fijó el laboratorio
 * (`tamanos.ts`). Dos mediciones:
 *
 *  - **En caliente**: un proceso con la base abierta y el agente arriba. Tras un calentamiento que no cuenta, n pedidos
 *    por skill en turnos (componentes, prueba A/B, conciliación, otra vez). El cliente mide de `envia` a la vista
 *    completada; el desglose por etapa sale de la traza de cada pedido (fase 5), y un árbol incompleto tumba la corrida.
 *  - **En frío**: `anuncios-pide` como lo corre el laboratorio, un proceso nuevo por pedido (Node, PGlite, colector,
 *    agente, un pedido y cierre), con su memoria residente máxima.
 *
 * Las propuestas (PRP-025) van en las dos, sobre la clínica sintética de la semilla 1 en un workspace ficticio, con sus
 * tres lotes cargados por el CLI (fase 5).
 *
 * Todo en 127.0.0.1 y en un GROWTH_NOVA_HOME temporal fuera del repo, que se borra al terminar. La evidencia lleva
 * tiempos, tamaños, versiones y la máquina; ni una cifra del análisis.
 *
 *   node tools/growth-nova/evidencia/p95-anuncios.ts [--n 40] [--calentamiento 5] [--frio 10] [--salida <archivo>]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { availableParallelism, cpus, loadavg, platform, release, tmpdir, totalmem } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CODIGO_DE_PROPUESTAS, CONTRATO_GROWTH_NOVA, hogarDe, huellaDelCodigo, preparaHogar, SKILL_PROPUESTAS, SPANS_ANUNCIOS, TIPO_DE_SKILL, TIPO_SPAN, type Hogar } from '../dist/index.js';
import { abreBase } from '../dist/pglite/index.js';
import { levantaA2A } from '../dist/laboratorio/a2a-local.js';
import { levantaTrazas } from '../dist/laboratorio/trazas-locales.js';
import { inquilinosDe } from '../dist/laboratorio/anuncios-cli.js';
import { ACCION_LEAD, ACCION_MENSAJE, ACCION_PLANTADA, clinicaPlantada, MARGEN_CLINICA, META_ASISTENCIA_CLINICA } from '../dist/sinteticos/index.js';
import { leeSpans } from '../../plataforma/dist/obs/index.js';
import { decima, duracionDe, ETAPAS, ETAPAS_PROPUESTAS, etapasDe, METODO_PERCENTIL, resume, type Etapa, type Resumen } from './medida.ts';
import { componentesDeTamano, conciliacionDeTamano, pruebaABDeTamano, TAMANOS } from './tamanos.ts';

const PAQUETE = fileURLToPath(new URL('../', import.meta.url));
const REPO = fileURLToPath(new URL('../../../', import.meta.url));
const CLI = join(PAQUETE, 'dist/laboratorio/anuncios-cli.js');
const TIPOS = ['componentes', 'prueba_ab', 'conciliacion'] as const;
type Tipo = (typeof TIPOS)[number];
const SKILL = Object.fromEntries(Object.entries(TIPO_DE_SKILL).map(([s, t]) => [t, s])) as Record<Tipo, string>;
const ESPACIO = 'ws-p95';
/** Las propuestas solo abren un workspace ficticio (PRP-025): una clínica sintética de la misma agencia. */
const CLINICA = { agencia: 'agencia-p95', espacio: 'ws-p95-clinica' } as const;
const PIDE = SPANS_ANUNCIOS.comando('anuncios-pide');

const opcion = (nombre: string): string | undefined => { const i = process.argv.indexOf(`--${nombre}`); return i >= 0 ? process.argv[i + 1] : undefined; };
const entero = (nombre: string, omision: number): number => {
  const v = Number(opcion(nombre) ?? omision);
  if (!Number.isInteger(v) || v < 1) throw new Error(`--${nombre} es un entero positivo`);
  return v;
};
const N = entero('n', 40);
const CALIENTA = entero('calentamiento', 5);
const FRIO = entero('frio', 10);
const SALIDA = opcion('salida') ?? join(PAQUETE, 'evidencia/p95-anuncios.json');

/** Al salir, el proceso del CLI escribe en stderr su memoria residente máxima (KB, de `process.resourceUsage`). */
const SONDA_RSS = `data:text/javascript,${encodeURIComponent("import { writeSync } from 'node:fs'; process.on('exit', () => writeSync(2, '\\nrss-max-kb=' + process.resourceUsage().maxRSS + '\\n'));")}`;

interface Corrida { readonly ms: number; readonly salida: string; readonly rssMb: number }

/** Un comando del CLI en un proceso nuevo, como lo corre el laboratorio. Su salida no trae cifras del cliente. */
async function correCli(h: Hogar, args: readonly string[], esperado = 0): Promise<Corrida> {
  const t0 = performance.now();
  const r = await new Promise<{ codigo: number | null; salida: string; error: string }>((ok, no) => {
    const p = spawn(process.execPath, ['--import', SONDA_RSS, CLI, ...args], { env: { ...process.env, GROWTH_NOVA_HOME: h.raiz }, stdio: ['ignore', 'pipe', 'pipe'] });
    let salida = '';
    let error = '';
    p.stdout.on('data', (d: Buffer) => { salida += d.toString(); });
    p.stderr.on('data', (d: Buffer) => { error += d.toString(); });
    p.once('error', no);
    p.once('close', (codigo) => ok({ codigo, salida, error }));
  });
  const ms = performance.now() - t0;
  const kb = /rss-max-kb=(\d+)/.exec(r.error)?.[1];
  if (r.codigo !== esperado || !kb) throw new Error(`${args[0]} salió con ${r.codigo}: ${r.salida.trim()}`);
  return { ms, salida: r.salida, rssMb: Number(kb) / 1024 };
}

/** Un workspace real de una agencia sintética, como en las pruebas del CLI. */
function mundo(h: Hogar): void {
  preparaHogar(h);
  const ficticio = JSON.parse(readFileSync(join(PAQUETE, 'datos/inquilinos/agencia-lumbre.json'), 'utf8')) as Record<string, unknown>;
  const real = { ...ficticio, id: ESPACIO, agencia: 'agencia-p95', ficticio: false, cliente: { id: 'cl-p95', nombre: 'Cliente sintético', ficticio: false } };
  writeFileSync(join(h.inquilinos, `${ESPACIO}.json`), JSON.stringify(real));
  writeFileSync(join(h.inquilinos, `${CLINICA.espacio}.json`), JSON.stringify({ ...ficticio, id: CLINICA.espacio, agencia: CLINICA.agencia }));
}

/** La clínica sintética (semilla 1): sus cuatro archivos, cargados con el CLI en tres lotes, y su tamaño. */
async function cargaClinica(h: Hogar, dir: string) {
  const c = clinicaPlantada({ semilla: 1 });
  const archivo = (nombre: string, x: unknown) => { const p = join(dir, nombre); writeFileSync(p, JSON.stringify(x)); return p; };
  const f = { semanal: archivo('semanal.json', c.semanal), diario: archivo('diario.json', c.diario), registro: archivo('registro.json', c.registro), embudo: archivo('embudo.json', { ...c.embudo, metaAsistencia: META_ASISTENCIA_CLINICA }) };
  const acciones = ['--accion', ACCION_LEAD, '--accion', ACCION_MENSAJE, '--ausente-es-cero'];
  const propios = {
    semanas: ['--insights', f.semanal, ...acciones],
    clinica: ['--insights', f.diario, '--registro', f.registro, ...acciones, '--etapa-meta', 'contacto', '--etapa-registro', 'paciente_nuevo', '--margen', String(MARGEN_CLINICA), '--base', 'sobre lo cobrado, sin IVA'],
    embudo: ['--embudo', f.embudo],
  } as const;
  const lotes: string[] = [];
  const carga = {} as Record<keyof typeof propios, { ms: number; rssMb: number }>;
  for (const t of ['semanas', 'clinica', 'embudo'] as const) {
    const r = await correCli(h, ['anuncios-carga', '--inquilino', CLINICA.espacio, '--tipo', t, ...propios[t], '--plazo-dias', '30', '--persona', 'laboratorio']);
    lotes.push(/lote-[0-9a-f-]{36}/.exec(r.salida)![0]);
    carga[t] = { ms: decima(r.ms), rssMb: decima(r.rssMb) };
  }
  const tamano = {
    anuncios: new Set(c.semanal.data.map((x) => x.ad_id)).size, semanas: new Set(c.semanal.data.map((x) => x.date_start)).size,
    campanas: new Set(c.semanal.data.map((x) => x.campaign_id)).size, filasSemanales: c.semanal.data.length, filasDiarias: c.diario.data.length,
    ventas: c.registro.ventas.length, filasDelEmbudo: c.embudo.filas.length,
    bytes: Object.values(f).reduce((n, p) => n + readFileSync(p).byteLength, 0),
  };
  return { lotes, carga, tamano };
}

/**
 * El primer comando en un GROWTH_NOVA_HOME nuevo crea la base (el initdb de PGlite), y eso pesa más que cualquier
 * lote: se mide aparte, con un `verifica` de una entrega que no existe, para que la carga mida solo el lote.
 */
async function creaBase(h: Hogar): Promise<{ ms: number; rssMb: number }> {
  const r = await correCli(h, ['anuncios-verifica', '--inquilino', ESPACIO, '--entrega', 'entrega-que-no-existe'], 1);
  if (!/no existe/.test(r.salida)) throw new Error(`crear la base: ${r.salida.trim()}`);
  return { ms: decima(r.ms), rssMb: decima(r.rssMb) };
}

/** Los tres lotes, cargados con el CLI sobre la base ya creada. Cada carga es una sola medición, no un percentil. */
async function cargaLotes(h: Hogar, dir: string) {
  const archivo = (nombre: string, x: unknown) => { const p = join(dir, nombre); const t = JSON.stringify(x); writeFileSync(p, t); return { p, bytes: Buffer.byteLength(t) }; };
  const c = componentesDeTamano(TAMANOS.componentes);
  const ab = pruebaABDeTamano(TAMANOS.prueba_ab);
  const v = conciliacionDeTamano(TAMANOS.conciliacion);
  const [fc, fab, fv, fr] = [archivo('componentes.json', c), archivo('prueba-ab.json', ab), archivo('meta.json', v.insights), archivo('ventas.json', v.registro)];
  const propios: Record<Tipo, string[]> = {
    componentes: ['--insights', fc.p, '--dimension', 'title_asset'],
    prueba_ab: ['--insights', fab.p],
    conciliacion: ['--insights', fv.p, '--registro', fr.p, '--margen', '0.37', '--base', 'sin IVA'],
  };
  const lote = {} as Record<Tipo, string>;
  const carga = {} as Record<Tipo, { ms: number; rssMb: number }>;
  for (const t of TIPOS) {
    const r = await correCli(h, ['anuncios-carga', '--inquilino', ESPACIO, '--tipo', t, ...propios[t], '--accion', ACCION_PLANTADA, '--ausente-es-cero', '--plazo-dias', '30', '--persona', 'laboratorio']);
    lote[t] = /lote-[0-9a-f-]{36}/.exec(r.salida)![0];
    carga[t] = { ms: decima(r.ms), rssMb: decima(r.rssMb) };
  }
  const tamanos = {
    componentes: { ...TAMANOS.componentes, filas: c.data.length, bytes: fc.bytes },
    prueba_ab: { ...TAMANOS.prueba_ab, filas: ab.insights.data.length, bytes: fab.bytes },
    conciliacion: { ...TAMANOS.conciliacion, filas: v.insights.data.length, ventas: v.registro.ventas.length, bytes: fv.bytes + fr.bytes },
  };
  return { lote, carga, tamanos };
}

/** Las cuatro skills, en turnos: las tres del análisis y las propuestas. */
type EnCaliente = Tipo | 'propuestas';
const EN_CALIENTE: readonly EnCaliente[] = [...TIPOS, 'propuestas'];

interface Frio { readonly proceso: number[]; readonly rssMb: number[]; readonly trazas: string[] }

async function enFrio(h: Hogar, lote: Record<Tipo, string>, clinica: readonly string[]): Promise<Record<EnCaliente, Frio>> {
  const r = Object.fromEntries(EN_CALIENTE.map((t): [EnCaliente, Frio] => [t, { proceso: [], rssMb: [], trazas: [] }])) as Record<EnCaliente, Frio>;
  const pedido = (t: EnCaliente) => (t === 'propuestas'
    ? ['anuncios-pide', '--inquilino', CLINICA.espacio, '--skill', 'propuestas', '--lotes', clinica.join(',')]
    : ['anuncios-pide', '--inquilino', ESPACIO, '--skill', t, '--lote', lote[t]]);
  for (let i = 0; i < FRIO; i++) {
    for (const t of EN_CALIENTE) {
      const c = await correCli(h, pedido(t));
      const traza = /traza:\s+([0-9a-f]{32})/.exec(c.salida)?.[1];
      if (!traza) throw new Error(`anuncios-pide no dio su traza: ${c.salida.trim()}`);
      r[t].proceso.push(c.ms);
      r[t].rssMb.push(c.rssMb);
      r[t].trazas.push(traza);
    }
  }
  return r;
}

interface Muestra { readonly cliente: number; readonly traza: string }

async function enCaliente(h: Hogar, lote: Record<Tipo, string>, clinica: readonly string[]) {
  const trazas = await levantaTrazas(join(h.raiz, 'trazas-caliente'));
  const base = await abreBase(h.base);
  const sinLectores = { casos: async () => null, estrategia: async () => null, decision: async () => null };
  const lab = await levantaA2A([], sinLectores, { lotes: base.almacen, inquilinos: inquilinosDe(h), propuestas: base.almacen, solo: true }, trazas.agente);
  const muestras = Object.fromEntries(EN_CALIENTE.map((t) => [t, [] as Muestra[]])) as Record<EnCaliente, Muestra[]>;
  // Cada pedido: quién lo pide, a qué skill y con qué entrada.
  type Pedido = { espacio: string; skill: string; datos: Record<string, unknown> };
  const pedido: Record<EnCaliente, Pedido> = {
    ...(Object.fromEntries(TIPOS.map((t): [Tipo, Pedido] => [t, { espacio: ESPACIO, skill: SKILL[t], datos: { lote: lote[t] } }])) as Record<Tipo, Pedido>),
    propuestas: { espacio: CLINICA.espacio, skill: SKILL_PROPUESTAS, datos: { lotes: [...clinica] } },
  };
  try {
    // Un cliente por skill, como el del CLI; el `traceparent` de cada pedido entra por su fetch.
    let cabeceras: Record<string, string> = {};
    const f: typeof fetch = (e, init) => { const c = new Headers(init?.headers); for (const [k, x] of Object.entries(cabeceras)) c.set(k, x); return fetch(e, { ...init, headers: c }); };
    const clientes = Object.fromEntries(EN_CALIENTE.map((t) => [t, lab.cliente([pedido[t].skill], f)])) as Record<EnCaliente, ReturnType<typeof lab.cliente>>;
    for (let i = 0; i < CALIENTA + N; i++) {
      for (const t of EN_CALIENTE) {
        await trazas.cli.span(PIDE, { 't25.comando': 'anuncios-pide' }, async (c, s) => {
          cabeceras = c;
          const t0 = performance.now();
          const v = await clientes[t].envia(pedido[t].espacio, pedido[t].skill, pedido[t].datos);
          const ms = performance.now() - t0;
          if (v.estado !== 'completada') throw new Error(`${pedido[t].skill}: ${v.estado}`);
          if (i >= CALIENTA) muestras[t].push({ cliente: ms, traza: s.traceId });
        }, { tipo: TIPO_SPAN.cliente });
      }
    }
  } finally {
    await lab.cierra();
    await base.cierra();
    await trazas.cierra();
  }
  return { muestras, descartados: trazas.descartados(), archivo: trazas.archivo, rssMb: process.resourceUsage().maxRSS / 1024 };
}

const porEtapa = <E extends Etapa>(filas: readonly Record<E, number>[], etapas: readonly E[]): Record<E, Resumen> => Object.fromEntries(etapas.map((e) => [e, resume(filas.map((f) => f[e]))])) as Record<E, Resumen>;

/** El cliente frente a las etapas: un pedido en que el cliente tarda menos que `invoke_agent` es un reloj roto. */
function caliente(spans: Parameters<typeof etapasDe>[0], muestras: readonly Muestra[], etapas: readonly Etapa[] = ETAPAS) {
  const filas = muestras.map((m) => ({ cliente: m.cliente, ...etapasDe(spans, m.traza, etapas) })) as (Record<Etapa, number> & { cliente: number })[];
  const r = { cliente: resume(filas.map((f) => f.cliente)), ...porEtapa(filas, etapas) } as { cliente: Resumen } & Partial<Record<Etapa, Resumen>>;
  const violaciones = filas.filter((f) => f.cliente < f.agente).length;
  if (violaciones || r.cliente.p95! < r.agente!.p95!) throw new Error(`inconsistente: el cliente tarda menos que invoke_agent en ${violaciones} pedidos`);
  return r;
}

function frio(spans: Parameters<typeof etapasDe>[0], f: Frio, etapas: readonly Etapa[] = ETAPAS) {
  const raices = spans.filter((s) => s.name === PIDE && f.trazas.includes(s.traceId));
  const fuera = raices.filter((s) => s.attributes.find((a) => a.key === 't25.descartados')?.value.intValue !== '0');
  if (raices.length !== f.trazas.length || fuera.length) throw new Error(`en frío: ${raices.length} raíces para ${f.trazas.length} pedidos, ${fuera.length} con descartados`);
  return {
    proceso: resume(f.proceso), comando: resume(f.trazas.map((id) => duracionDe(spans, id, PIDE))),
    ...porEtapa(f.trazas.map((id) => etapasDe(spans, id, etapas)), etapas), rssMb: resume(f.rssMb),
  };
}

const versionDe = (paquete: string): string => (JSON.parse(readFileSync(join(REPO, 'node_modules', paquete, 'package.json'), 'utf8')) as { version: string }).version;

function maquina() {
  const permitidas = platform() === 'linux' ? (/Cpus_allowed_list:\s*(\S+)/.exec(readFileSync('/proc/self/status', 'utf8'))?.[1] ?? null) : null;
  return { cpu: cpus()[0]?.model ?? null, hilos: availableParallelism(), cpusPermitidas: permitidas, memoriaGb: decima(totalmem() / 2 ** 30), sistema: `${platform()} ${release()}`, carga1m: decima(loadavg()[0]!) };
}

const METODO = {
  percentil: METODO_PERCENTIL,
  caliente: `un proceso con la base abierta y el agente arriba en 127.0.0.1; ${CALIENTA} pedidos por skill de calentamiento que no cuentan y ${N} que sí, en turnos: componentes, prueba A/B, conciliación, propuestas, otra vez`,
  propuestas: 'la skill de propuestas (PRP-025) sobre la clínica sintética de la semilla 1 en un workspace ficticio, sin órdenes abiertas: sus tres lotes (semanal por anuncio, clínica y embudo) se cargan con el CLI (fase 5), y se mide en caliente y en frío (anuncios-pide --skill propuestas --lotes). Sus etapas: leeLote = SELECT gn_lotes (los tres lotes en una consulta), leeOrdenes = SELECT gn_ordenes, propone, supervisa (re-ejecuta y juzga) y anota',
  cliente: 'de la llamada `envia` del cliente A2A a la vista completada (performance.now del proceso)',
  etapas: 'la duración de cada span del árbol de la fase 5 (reloj monotónico): agente = invoke_agent, herramienta = execute_tool, leeLote = SELECT gn_lotes, analiza, anota = INSERT gn_entregas',
  frio: `anuncios-pide como lo corre el laboratorio, un proceso nuevo por pedido, ${FRIO} por skill en turnos; proceso = del spawn a la salida, comando = el span raíz del CLI (abre la base, levanta el agente, pide y cierra). La caché de disco del sistema está caliente`,
  memoria: 'memoria residente máxima (maxRSS de process.resourceUsage), en MB: la de cada proceso del CLI y la del proceso de la medición en caliente',
  carga: 'una sola medición de cada una: creaLaBase es el primer comando en un GROWTH_NOVA_HOME nuevo (el initdb de PGlite); carga, cada lote con el CLI sobre la base ya creada',
};

const celda = (r: Resumen) => `${r.p50} / ${r.p95} / ${r.max}`;

const home = mkdtempSync(join(tmpdir(), 'gn-p95-'));
const archivos = mkdtempSync(join(tmpdir(), 'gn-p95-cliente-'));
try {
  const h = hogarDe(home, REPO);
  mundo(h);
  const antes = maquina();
  const base = await creaBase(h);
  const { lote, carga, tamanos } = await cargaLotes(h, archivos);
  const clinica = await cargaClinica(h, archivos);
  const crudoFrio = await enFrio(h, lote, clinica.lotes);
  const c = await enCaliente(h, lote, clinica.lotes);
  if (c.descartados !== 0) throw new Error(`en caliente se descartaron ${c.descartados} atributos`);
  const [spansCaliente, spansFrio] = [leeSpans(c.archivo), leeSpans(join(h.trazas, 'anuncios.jsonl'))];
  const porSkill = <T>(f: (t: Tipo) => T) => Object.fromEntries(TIPOS.map((t) => [SKILL[t], f(t)])) as Record<string, T>;
  const porSkillFrio: Record<string, ReturnType<typeof frio>> = { ...porSkill((t) => frio(spansFrio, crudoFrio[t])), [SKILL_PROPUESTAS]: frio(spansFrio, crudoFrio.propuestas, ETAPAS_PROPUESTAS) };
  const porSkillCaliente: Record<string, ReturnType<typeof caliente>> = { ...porSkill((t) => caliente(spansCaliente, c.muestras[t])), [SKILL_PROPUESTAS]: caliente(spansCaliente, c.muestras.propuestas, ETAPAS_PROPUESTAS) };
  const evidencia = {
    medido: new Date().toISOString(),
    maquina: { ...antes, carga1mAlTerminar: decima(loadavg()[0]!) },
    versiones: { node: process.version, pglite: versionDe('@electric-sql/pglite'), a2a: versionDe('@a2a-js/sdk'), growthNova: CONTRATO_GROWTH_NOVA.version, huellaCodigo: huellaDelCodigo(), huellaCodigoPropuestas: huellaDelCodigo(CODIGO_DE_PROPUESTAS) },
    metodo: METODO,
    tamanos: { ...porSkill((t) => tamanos[t]), [SKILL_PROPUESTAS]: clinica.tamano },
    creaLaBase: base,
    carga: { ...porSkill((t) => carga[t]), [SKILL_PROPUESTAS]: clinica.carga },
    caliente: { calentamiento: CALIENTA, porSkill: porSkillCaliente, rssMaxMb: decima(c.rssMb) },
    frio: { porSkill: porSkillFrio },
  };
  writeFileSync(SALIDA, `${JSON.stringify(evidencia, null, 2)}\n`);
  console.log(`Evidencia: ${SALIDA}\n\nms, p50 / p95 / máx (n = ${N} en caliente, ${FRIO} en frío)\n`);
  console.log('| Skill | Cliente, en caliente | invoke_agent | analiza o propone | Proceso, en frío | RSS máx en frío (MB) |\n|---|---|---|---|---|---|');
  for (const t of TIPOS) {
    const k = evidencia.caliente.porSkill[SKILL[t]]!;
    const f = evidencia.frio.porSkill[SKILL[t]]!;
    console.log(`| ${t} | ${celda(k.cliente)} | ${celda(k.agente!)} | ${celda(k.analiza!)} | ${celda(f.proceso)} | ${f.rssMb.max} |`);
  }
  const k = evidencia.caliente.porSkill[SKILL_PROPUESTAS]!;
  const f = evidencia.frio.porSkill[SKILL_PROPUESTAS]!;
  console.log(`| propuestas | ${celda(k.cliente)} | ${celda(k.agente!)} | ${celda(k.propone!)} (supervisa ${celda(k.supervisa!)}) | ${celda(f.proceso)} | ${f.rssMb.max} |`);
  console.log(`\nCarga de la clínica (ms): ${Object.entries(clinica.carga).map(([t, x]) => `${t} ${x.ms}`).join(', ')}`);
} finally {
  rmSync(home, { recursive: true, force: true });
  rmSync(archivos, { recursive: true, force: true });
}
