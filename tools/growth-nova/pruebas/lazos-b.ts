/**
 * Lazos L14–L26 del grafo, cada uno con su contraprueba. El verificador del analista se importa tal cual desde
 * `scripts/analista-producto/verifica-evidencia.mjs` (L21): no hay una copia en growth-nova.
 */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { test } from 'node:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { lazo, fallosDe, laCorrida } from './_comun.ts';
import {
  anota, CapturaRepetida, casosDeUso, verificaCasos, derivaCaso, lee, departamentoEntrevista, ExpedientesEnMemoria, DecisionesEnMemoria, huellaTexto, skillsA2A,
  presentaOpciones, registraLaEleccion, InquilinoDesconocido, CONTRATO_GROWTH_NOVA, type Expediente, type ChoqueCitadoDato, type Eslabon,
} from '../dist/index.js';
import { armaMundo, levantaA2A, FALLA_PLANTADA, type Turno } from '../dist/laboratorio/index.js';
import { ejecutaCli } from '../dist/cli.js';
import { ejecutaAnuncios } from '../dist/laboratorio/anuncios-cli.js';
import { verifica } from '../../../scripts/analista-producto/verifica-evidencia.mjs';
import { revisaFirmas } from '../../../scripts/lib/firmas.mjs';

const REPO = fileURLToPath(new URL('../../../', import.meta.url));
const lee_ = (r: string) => (existsSync(`${REPO}${r}`) ? readFileSync(`${REPO}${r}`, 'utf8') : '');

async function aislado(registro: (id: string) => unknown): Promise<string[]> {
  const m = armaMundo();
  const expedientes = new ExpedientesEnMemoria();
  for (const e of Object.values(m.expedientes)) await expedientes.guarda(e);
  const dep = departamentoEntrevista({ expedientes, decisiones: new DecisionesEnMemoria(), inquilinos: m.inquilinos, insights: (i) => m.insights[i] ?? [], cuentaDe: m.cuentaDe, plantilla: m.plantilla, rangos: m.rangos, hoy: () => '2026-11-29' });
  const lab = await levantaA2A([dep], { casos: async () => null, estrategia: async () => null, decision: async () => null });
  try {
    const c = lab.cliente(['growth-nova.entrevista']);
    const deLaCasa = await c.envia('turno-25', 'growth-nova.entrevista', {});
    let cruzada = 'leyó';
    try { await c.lee('agencia-lumbre', deLaCasa.id); } catch { cruzada = 'no existe'; }
    let responde = 'respondió';
    try { await c.envia('agencia-lumbre', 'growth-nova.entrevista', { respuesta: { texto: 'intrusa' } }, { taskId: deLaCasa.id, contextId: deLaCasa.contextId }); } catch { responde = 'no existe'; }
    let desconocido = 'devolvió una marca';
    try { registro('inquilino-que-no-existe'); } catch (e) { desconocido = e instanceof InquilinoDesconocido ? 'lanza' : 'otro error'; }
    const corrida = await laCorrida();
    const t25 = corrida.productos['turno-25']!.estrategia.texto;
    const pyme = corrida.productos['agencia-lumbre']!.estrategia.texto;
    return fallosDe([cruzada === 'no existe', 'un inquilino leyó la tarea de otro'], [responde === 'no existe', 'un inquilino respondió en la tarea de otro'], [desconocido === 'lanza', 'un inquilino sin registrar recibe una marca'], [!/Lumbre|Tostadora/.test(t25), 'Turno 25 ve la marca o el cliente de la agencia'], [!/Turno 25/.test(pyme), 'la agencia ve la marca de Turno 25']);
  } finally { await lab.cierra(); }
}
lazo('L14', 'aislamiento de inquilinos', () => aislado((id) => armaMundo().inquilinos.de(id)), () => aislado(() => armaMundo().casa));

/**
 * Todo comando que el `--help` anuncia lo reconoce el CLI que lo corre: el principal, o el del laboratorio para el
 * análisis de anuncios (que el principal remite). Documentado y nunca ejecutado es una afirmación.
 */
async function comandosDelCli(comandos: readonly string[]): Promise<string[]> {
  const faltan: string[] = [];
  for (const c of comandos) {
    const reconocido = c.startsWith('anuncios-') ? (await ejecutaAnuncios([c])) !== null : !/comando desconocido/.test(ejecutaCli([c, '--inquilino', 'sin-cola']).salida);
    if (!reconocido) faltan.push(`el --help anuncia «${c}» y el CLI no lo tiene`);
  }
  return faltan;
}
const anunciados = () => CONTRATO_GROWTH_NOVA.herramientas.flatMap((h) => (h.cli.comando ? [h.cli.comando] : []));

function contrato(skillsTarjeta: readonly string[], turnos: readonly Turno[], estadoDecision: string): string[] {
  const delContrato = skillsA2A().map((s) => s.id).sort();
  const pkg = JSON.parse(lee_('tools/growth-nova/package.json')) as { peerDependencies: Record<string, string> };
  const raiz = JSON.parse(lee_('package.json')) as { dependencies: Record<string, string> };
  return fallosDe([JSON.stringify([...skillsTarjeta].sort()) === JSON.stringify(delContrato), `la Agent Card no es la del contrato: ${skillsTarjeta.join(',')}`],
    [pkg.peerDependencies['@a2a-js/sdk'] === '1.3.0' && raiz.dependencies['@a2a-js/sdk'] === '1.3.0', 'el SDK de A2A no está pineado'],
    [new Set(turnos.map((t) => t.taskId)).size === 1, 'la entrevista cambió de tarea'], [turnos.slice(0, -1).every((t) => t.estado === 'espera') && turnos.at(-1)!.estado === 'completada', 'la entrevista no pasó por INPUT_REQUIRED hasta cerrar'],
    [estadoDecision === 'completada', 'la Task de la siguiente decisión no se completó'], [CONTRATO_GROWTH_NOVA.herramientas.find((h) => h.nombre === 'aprueba_hil')?.superficies?.length === 0, 'aprobar es alcanzable por A2A o MCP']);
}
lazo('L15', 'contrato A2A', async () => { const c = await laCorrida(); return [...contrato((c.tarjeta as { skills: { id: string }[] }).skills.map((s) => s.id), c.turnos, c.tareaDecision.estado), ...(await comandosDelCli(anunciados()))]; },
  async () => { const c = await laCorrida(); return [...contrato([...(c.tarjeta as { skills: { id: string }[] }).skills.map((s) => s.id), 'growth-nova.escrita_a_mano'], c.turnos, c.tareaDecision.estado), ...(await comandosDelCli([...anunciados(), 'casos', 'anuncios-exporta']))]; });

test('L15, la parte del CLI por sí sola: un comando anunciado que ningún CLI tiene se ve, en los dos CLI', async () => {
  assert.deepEqual(await comandosDelCli(anunciados()), []);
  assert.deepEqual(await comandosDelCli(['casos', 'anuncios-exporta']), ['el --help anuncia «casos» y el CLI no lo tiene', 'el --help anuncia «anuncios-exporta» y el CLI no lo tiene']);
});

const productizable = (indice: string, manifiesto: string, inventario: string) => fallosDe([/\| Growth NOVA \|/.test(indice), 'sin fila en el índice de productos'], [manifiesto.includes('"slug": "growth-nova"'), 'sin manifiesto en productos/'], [inventario.includes('"TPL-growth-nova"'), 'sin activo en el inventario']);
lazo('L16', 'productizable de verdad (la prueba completa es verifica:productos e inventario en el validate)', () => productizable(lee_('BUSINESS_LOGIC.md'), lee_('productos/growth-nova.json'), lee_('inventario/activos.json')), () => productizable('', lee_('productos/growth-nova.json'), lee_('inventario/activos.json')));

/**
 * L17: el agente no firma. Cada control (C4 con su C3 dentro, y C1) está como propuesta sin firmar en
 * `docs/goals/growth-nova-propuestas/` o firmado en su registro POR UNA PERSONA: la AISIA con «Firmada por: <nombre>» y
 * la entrada de la bitácora firmada según `revisaFirmas`, la misma función que usa la gobernanza.
 */
function noFirma(bitacora: string, aisia: string, propuestas: readonly string[]): string[] {
  const sinFirmar = (que: RegExp) => propuestas.some((p) => que.test(p) && /sin firmar/i.test(p));
  const aisiaFirmada = /^Firmada por: (?!pendiente)\S+/m.test(aisia) && /## 2 bis\. Con atacante/.test(aisia);
  const r = revisaFirmas(bitacora) as { sinFirma: string[]; casillaVacia: string[] } | null;
  const entradas = bitacora.split(/^### /m).filter((e) => /^\S+ — growth-nova:/.test(e));
  return fallosDe(
    [aisiaFirmada || (sinFirmar(/AISIA/) && sinFirmar(/C3/)), 'la AISIA y su C3 no están ni sin firmar ni firmados por una persona'],
    [entradas.length > 0 || sinFirmar(/CDC/), 'el CDC de las reglas no está ni sin firmar ni en la bitácora'],
    [!(r?.sinFirma ?? []).some((t) => t.includes('growth-nova')) && !(r?.casillaVacia ?? []).some((t) => t.includes('growth-nova')), 'una entrada de growth-nova en la bitácora sin firma o con una casilla vacía'],
  );
}
const propuestas = () => { const d = `${REPO}docs/goals/growth-nova-propuestas`; return existsSync(d) ? readdirSync(d).filter((f) => f.endsWith('.md')).map((f) => readFileSync(`${d}/${f}`, 'utf8')) : []; };
const BITACORA = '.claude/gobernanza/BITACORA-CDC.md';
const AISIA = '.claude/gobernanza/AISIA-growth-nova.md';
lazo('L17', 'el agente no firma', () => noFirma(lee_(BITACORA), lee_(AISIA), propuestas()),
  () => noFirma(`${lee_(BITACORA)}\n### 2026-11-29 — growth-nova: una entrada que escribió el agente\n\n- **Gate aplicado**:\n  - aprobación humana ☐.\n- **Aprobado por**: pendiente\n`, lee_(AISIA).replace(/^Firmada por: \S+/m, 'Firmada por: pendiente'), []));

function unaCaptura(turnos: readonly Turno[], inicial: Expediente, e: Expediente): string[] {
  const preguntados = turnos.map((t) => t.hueco).filter((h): h is string => !!h);
  let repetida = false;
  try { anota(e, 'identidad.nombre', 'otro', 'otro', { tipo: 'fuente', ruta: 'x', huella: huellaTexto('x'), afirma: 'x' }); } catch (x) { repetida = x instanceof CapturaRepetida; }
  const d = derivaCaso({ ...e, datos: {} }, armaMundo().plantilla);
  return fallosDe([new Set(preguntados).size === preguntados.length, 'se preguntó dos veces lo mismo'], [preguntados.every((h) => !inicial.datos[h]), 'se preguntó algo que el inventario ya tenía'],
    [repetida, 'un campo se pudo capturar dos veces'], [d.estado === 'falta', 'el caso del Estratega no leyó solo del expediente']);
}
lazo('L18', 'un cliente, una captura', async () => { const c = await laCorrida(); return unaCaptura(c.turnos, c.mundo.expedientes['agencia-lumbre']!, c.expedientes['agencia-lumbre']!); },
  async () => { const c = await laCorrida(); return unaCaptura([...c.turnos, { ...c.turnos[0]!, hueco: 'identidad.nombre' }], c.mundo.expedientes['agencia-lumbre']!, c.expedientes['agencia-lumbre']!); });

function delHueco(turnos: readonly Turno[], huecosAlAbrir: number): string[] {
  const preguntas = turnos.filter((t) => t.hueco);
  const mal = preguntas.filter((t, i) => i > 0 && t.pendientes !== preguntas[i - 1]!.pendientes - 1).map((t) => `${t.hueco}: no cierra un hueco`);
  return [...mal, ...fallosDe([preguntas.length <= huecosAlAbrir, `${preguntas.length} preguntas para ${huecosAlAbrir} huecos`], [new Set(preguntas.map((t) => t.hueco)).size === preguntas.length, 'una pregunta repetida'])];
}
lazo('L19', 'la pregunta sale del hueco', async () => { const c = await laCorrida(); return [...delHueco(c.turnos, c.turnos[0]!.pendientes), ...fallosDe([c.casa.turno.estado === 'espera' && c.casa.pendientes.includes('finanzas.ingresosMensuales'), 'la entrevista de Turno 25 no quedó abierta con sus ingresos pendientes'])]; },
  async () => { const c = await laCorrida(); return delHueco([...c.turnos.slice(0, 3), c.turnos[1]!, ...c.turnos.slice(3)], c.turnos[0]!.pendientes); });

async function palabraNoSale(fuga: boolean): Promise<string[]> {
  const m = armaMundo();
  const expedientes = new ExpedientesEnMemoria();
  for (const e of Object.values(m.expedientes)) await expedientes.guarda(e);
  const vistos: string[] = [];
  const dep = departamentoEntrevista({ expedientes, decisiones: new DecisionesEnMemoria(), inquilinos: m.inquilinos, insights: () => [], cuentaDe: m.cuentaDe, plantilla: m.plantilla, rangos: null, hoy: () => '2026-11-29', redactor: async (x) => { vistos.push(JSON.stringify(x)); return `pregunta redactada de ${x.campo}`; } });
  const literal = 'Una frase literal de la dueña que no debe llegar al modelo';
  const s0 = { id: 's1', inquilino: 'agencia-lumbre', departamento: 'entrevista', fase: 'nueva', pregunta: null, vista_previa: null, datos: {}, tareas: [], rechazo: null };
  const p1 = await dep.avanza(s0, {});
  if (p1.tipo !== 'pregunta') return ['no abrió con una pregunta'];
  await dep.avanza({ ...s0, fase: 'pregunta', pregunta: p1.pregunta, datos: p1.datos }, { respuesta: { texto: literal } });
  const visto = fuga ? [...vistos, literal] : vistos;
  return fallosDe([!visto.some((v) => v.includes(literal)), 'el redactor vio el literal de una respuesta'], [vistos.length > 0 && vistos.every((v) => !/"texto"/.test(v)), 'el redactor recibió textos del cliente']);
}
lazo('L20', 'la palabra del cliente no sale', () => palabraNoSale(false), () => palabraNoSale(true));

function casoConCita(c: Awaited<ReturnType<typeof laCorrida>>, textos?: Record<string, string>): string[] {
  const casos = c.productos['agencia-lumbre']!.casos;
  const v = verificaCasos(textos ? { ...casos, textos } : casos, verifica as never);
  const otra = casosDeUso(c.expedientes['agencia-lumbre']!, c.mundo.insights['agencia-lumbre']!, c.mundo.cuentaDe('agencia-lumbre'));
  const conDolor = c.turnos.find((t, i) => c.turnos[i - 1]?.hueco === 'negocio.dolor');
  const sinDolor = c.turnos.find((t, i) => c.turnos[i - 1]?.hueco === 'negocio.flujo');
  return [...v.fallos.map((f) => `${f.codigo}: ${f.detalle}`), ...fallosDe([otra.huella === casos.huella, 'mismo expediente, otros casos'], [(conDolor?.cambioDeCasos?.nuevos.length ?? 0) > 0, 'una respuesta con dolor nuevo no movió los casos'], [sinDolor?.cambioDeCasos?.iguales === true, 'una respuesta sin dolor movió los casos'])];
}
lazo('L21', 'caso de uso con cita del cliente', async () => casoConCita(await laCorrida()), async () => { const c = await laCorrida(); const t = c.productos['agencia-lumbre']!.casos.textos; return casoConCita(c, Object.fromEntries(Object.keys(t).map((k) => [k, 'otro texto que no es la cita']))); });

function delExpediente(e: Expediente, casa: Expediente, original: Expediente = e): string[] {
  const m = armaMundo();
  const d = derivaCaso(e, m.plantilla);
  const dc = derivaCaso(casa, m.plantilla);
  if (d.estado !== 'derivado') return [`el caso no se deriva: ${d.estado}`];
  const premortem = e.datos['escenarios.premortem']?.texto ?? '';
  const motivos = Object.values(d.caso.escenarios).flatMap((x) => x.choques.map((c) => c.motivo));
  return fallosDe([d.caso.libros[0]!.saldosIniciales.caja === lee<number>(original, 'finanzas.caja')! / 100, 'la caja del caso no es la del expediente'], [d.supuestos.length > 0 && d.supuestos.every((s) => !!s.origen), 'un supuesto sin origen'],
    [motivos.every((x) => premortem.includes(x)), 'un choque que no sale del pre-mortem'], [dc.estado === 'falta', 'Turno 25 tiene caso sin sus datos (inventado)']);
}
lazo('L22', 'el caso del Estratega sale del expediente', async () => { const c = await laCorrida(); return delExpediente(c.expedientes['agencia-lumbre']!, c.expedientes['turno-25']!); },
  async () => { const c = await laCorrida(); const e = c.expedientes['agencia-lumbre']!; return delExpediente({ ...e, datos: { ...e.datos, 'finanzas.caja': { ...e.datos['finanzas.caja']!, valor: 1 } } }, c.expedientes['turno-25']!, e); });

function bocaDelCliente(e: Expediente, casa: Expediente): string[] {
  const pm = e.datos['escenarios.premortem']?.texto ?? '';
  const choques = lee<ChoqueCitadoDato[]>(e, 'escenarios.choques') ?? [];
  const pesos = lee<Record<string, number>>(e, 'escenarios.pesos') ?? {};
  const escenarios = ['base', ...new Set(choques.map((c) => c.escenario))];
  const futuros = lee<Eslabon[]>(e, 'escenarios.eslabonesFuturos') ?? [];
  return [...choques.filter((c) => !pm.includes(c.cita) || huellaTexto(c.cita) !== c.huellaCita).map((c) => `${c.id}: no cita al pre-mortem`), ...fallosDe([JSON.stringify(Object.keys(pesos).sort()) === JSON.stringify(escenarios.sort()), 'un peso que no se dio o un escenario sin su peso'],
    [futuros.every((f) => (f.alternativaMensualCentavos === null) === (f.fuenteAlternativa === null)), 'un eslabón futuro con alternativa sin fuente'], [lee(casa, 'escenarios.pesos') === null && lee(casa, 'escenarios.topeCaja') === null, 'los pesos o el tope de Turno 25 no quedaron ausentes'])];
}
lazo('L23', 'el choque sale de la boca del cliente', async () => { const c = await laCorrida(); return bocaDelCliente(c.expedientes['agencia-lumbre']!, c.expedientes['turno-25']!); },
  async () => { const c = await laCorrida(); const e = c.expedientes['agencia-lumbre']!; const ch = lee<ChoqueCitadoDato[]>(e, 'escenarios.choques')!; return bocaDelCliente({ ...e, datos: { ...e.datos, 'escenarios.choques': { ...e.datos['escenarios.choques']!, valor: [...ch, { ...ch[0]!, id: 'pm9', cita: 'Un choque que nadie dijo.' }] } } }, c.expedientes['turno-25']!); });

// L24 es del goal de Growth NOVA: su trabajo usa el Estratega como está y no lo toca. Una rama que no toca
// tools/growth-nova no es ese goal, y los cambios del Estratega los mide su propia suite (RNF-7 a RNF-10). Sin este corte,
// L24 ponía en rojo a cualquier rama que tocara el Estratega: el 2027-01-01, la que arregla la guarda de RNF-7.
const estrategaIntacto = (cambios: readonly string[]) => (cambios.some((c) => c.startsWith('tools/growth-nova/'))
  ? cambios.filter((c) => c.startsWith('tools/estratega-360/')).map((c) => `el goal tocó el Estratega: ${c}`)
  : []);
function cambiosDeLaRama(): string[] {
  const git = (a: string[]) => execFileSync('git', a, { cwd: REPO, encoding: 'utf8' });
  const base = git(['merge-base', 'HEAD', 'origin/main']).trim();
  return git(['diff', '--name-only', base, '--', 'tools/estratega-360', 'tools/growth-nova']).split('\n').filter(Boolean);
}
lazo('L24', 'la enmienda del Estratega, medida (su suite corre en prueba:tools; aquí: el goal no la toca)', () => estrategaIntacto(cambiosDeLaRama()), () => estrategaIntacto(['tools/growth-nova/src/expediente.ts', 'tools/estratega-360/src/estrategia/en-escenarios.ts']));

const fallaVista = (f: Awaited<ReturnType<typeof laCorrida>>['falla']) => fallosDe([f.conChoque !== null && f.conChoque !== 'hoy', `con el revendedor que se va en el mes ${FALLA_PLANTADA.mesesDespuesDelCorte} se recomienda la que solo mira el base`], [f.sinChoque === 'hoy', 'sin ese choque, la recomendación no vuelve a la del base'], [!f.hoyEsRecomendable && f.porque.length > 0, 'la estrategia no dice por qué']);
lazo('L25', 'la falla plantada se ve antes de recomendar', async () => fallaVista((await laCorrida()).falla), async () => fallaVista({ ...(await laCorrida()).falla, conChoque: 'hoy' }));

async function noElige(c: Awaited<ReturnType<typeof laCorrida>>, marcadaRecomendable: boolean): Promise<string[]> {
  const t = c.turnos.find((x) => /Escoja una/.test(x.pregunta));
  const p = c.eleccion!.presentacion;
  const opciones = marcadaRecomendable ? p.opciones.map((o) => ({ ...o, recomendable: true })) : p.opciones;
  const e = c.expedientes['agencia-lumbre']!;
  const sinPesos = presentaOpciones({ ...e, datos: Object.fromEntries(Object.entries(e.datos).filter(([k]) => k !== 'escenarios.pesos')) }, armaMundo().plantilla, null);
  const red = lee<Eslabon[]>(e, 'red.eslabones')!.map((x) => (x.id === 'A1' ? { ...x, alternativaMensualCentavos: null, fuenteAlternativa: null } : x));
  const pisoDesconocido = presentaOpciones({ ...e, datos: { ...e.datos, 'red.eslabones': { ...e.datos['red.eslabones']!, valor: red } } }, armaMundo().plantilla, null);
  let sinCita = false;
  try { registraLaEleccion(p, 'robusta', '  ', 'x', '2026-11-29'); } catch { sinCita = true; }
  return fallosDe([t?.estado === 'espera' && p.opciones.length >= 2 && p.opciones.length <= 3, 'la tarea no esperó con 2 o 3 opciones'], [!!c.eleccion!.registro.cita, 'la elección sin cita textual'],
    [opciones.filter((o) => o.marcas.length > 0).every((o) => !o.recomendable), 'una opción bajo el piso de un eslabón fuera de la mesa es recomendable'],
    [sinPesos.estado === 'lista' && (sinPesos.presentacion.recomendada === null || /domina/.test(sinPesos.presentacion.porque)), 'sin pesos se recomendó algo que no domina'],
    [pisoDesconocido.estado === 'lista' && pisoDesconocido.presentacion.recomendada === null, 'con un piso desconocido se recomendó algo'], [sinCita, 'se registró una elección sin cita']);
}
lazo('L26', 'el agente no elige y nadie fuera de la mesa paga', async () => noElige(await laCorrida(), false), async () => noElige(await laCorrida(), true));
