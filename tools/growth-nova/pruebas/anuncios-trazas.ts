/**
 * PRP-024, fase 5: las trazas del análisis de anuncios. Un pedido por el CLI deja el árbol entero (el comando →
 * `invoke_agent` → `execute_tool` → lee el lote, analiza y anota), cada span con su padre; las claves están en la lista
 * cerrada, la traza dice 0 descartados y el canario no aparece en el JSONL.
 *
 * Las contrapruebas: sin el `traceparent`, el agente queda huérfano (la propagación se comprueba, no se supone), y un
 * atributo `t25.*` con contenido, que la lista blanca de la plataforma deja pasar, pone la comprobación en rojo.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { leeSpans, servidorColector, trazador, type Guardado, type Obs } from '../../plataforma/dist/obs/index.js';
import { CLAVES_ANUNCIOS, SKILLS_ANUNCIOS, SPANS_ANUNCIOS, registroConReales } from '../dist/index.js';
import { levantaA2A } from '../dist/laboratorio/a2a-local.js';
import { levantaTrazas } from '../dist/laboratorio/trazas-locales.js';
import { ACCION_PLANTADA } from '../dist/sinteticos/index.js';
import { A, CANARIO, MARGEN, VENTA_CANARIA, cargaDos, conInquilino, mundo } from './_anuncios.ts';

/** Lo esperado: [nombre, nombre del padre (null = raíz), servicio]. */
type Esperado = readonly (readonly [string, string | null, string])[];

const valor = (s: Guardado, k: string): unknown => { const v = s.attributes.find((a) => a.key === k)?.value; return v ? Object.values(v)[0] : undefined; };

/** Cada span esperado está una vez en la traza, con su padre y su servicio. Un huérfano o un padre equivocado, en rojo. */
function fallosDelArbol(spans: readonly Guardado[], traceId: string, esperado: Esperado): string[] {
  const de = spans.filter((s) => s.traceId === traceId);
  const porId = new Map(de.map((s) => [s.spanId, s]));
  return esperado.flatMap(([nombre, padre, servicio]) => {
    const hallados = de.filter((s) => s.name === nombre);
    if (hallados.length !== 1) return [`${nombre}: ${hallados.length} en la traza`];
    const s = hallados[0]!;
    const suPadre = s.parentSpanId ? (porId.get(s.parentSpanId)?.name ?? '(fuera de la traza)') : null;
    return [...(suPadre === padre ? [] : [`${nombre}: cuelga de ${suPadre ?? 'nada'}, no de ${padre ?? 'nada'}`]), ...(s.servicio === servicio ? [] : [`${nombre}: lo emitió ${s.servicio}`])];
  });
}

const CERRADA: ReadonlySet<string> = new Set(CLAVES_ANUNCIOS);

/** Claves fuera de la lista cerrada, descartes y canarios en el archivo crudo. */
function fallosDeContenido(spans: readonly Guardado[], texto: string, descartados: number, canarios: readonly string[]): string[] {
  const fuera = [...new Set(spans.flatMap((s) => s.attributes.map((a) => a.key)).filter((k) => !CERRADA.has(k)))];
  return [...fuera.map((k) => `clave fuera de la lista cerrada: ${k}`), ...(descartados ? [`${descartados} descartados`] : []), ...canarios.filter((c) => texto.includes(c)).map((c) => `el canario ${c.slice(0, 12)} está en el JSONL`)];
}

const descartadosDe = (spans: readonly Guardado[]) => spans.reduce((n, s) => n + Number(valor(s, 't25.descartados') ?? 0), 0);

const CLI = 'growth-nova-cli';
const AGENTE = 'growth-nova-agente';
const arbolDelPedido = (skill: string): Esperado => [
  [SPANS_ANUNCIOS.comando('anuncios-pide'), null, CLI],
  [SPANS_ANUNCIOS.tarjeta, SPANS_ANUNCIOS.comando('anuncios-pide'), AGENTE],
  [SPANS_ANUNCIOS.agente, SPANS_ANUNCIOS.comando('anuncios-pide'), AGENTE],
  [SPANS_ANUNCIOS.herramienta(skill), SPANS_ANUNCIOS.agente, AGENTE],
  [SPANS_ANUNCIOS.leeLote, SPANS_ANUNCIOS.herramienta(skill), AGENTE],
  [SPANS_ANUNCIOS.analiza, SPANS_ANUNCIOS.herramienta(skill), AGENTE],
  [SPANS_ANUNCIOS.anota, SPANS_ANUNCIOS.herramienta(skill), AGENTE],
];

test('un pedido por el CLI: el árbol entero con su padre, claves en la lista cerrada, 0 descartados y sin el canario', async () => {
  const m = mundo();
  try {
    await conInquilino(m);
    const l = await cargaDos(m);
    const pide = (await m.corre('anuncios-pide', '--inquilino', A.espacio, '--skill', 'conciliacion', '--lote', l.conciliacion))!;
    assert.equal(pide.codigo, 0, pide.salida);
    const traza = /traza: +([0-9a-f]{32})$/m.exec(pide.salida)![1]!;
    assert.deepEqual(readdirSync(m.h.trazas), ['anuncios.jsonl'], 'las trazas viven en GROWTH_NOVA_HOME/trazas');
    const archivo = join(m.h.trazas, 'anuncios.jsonl');
    const spans = leeSpans(archivo);
    assert.deepEqual(fallosDelArbol(spans, traza, arbolDelPedido(SKILLS_ANUNCIOS[2])), []);
    const raiz = spans.find((s) => s.traceId === traza && !s.parentSpanId)!;
    assert.equal(valor(raiz, 't25.tenant'), A.espacio);
    assert.ok(spans.some((s) => s.name === SPANS_ANUNCIOS.herramienta(SKILLS_ANUNCIOS[2]) && valor(s, 't25.estado') === 'completada'));
    const comandos = spans.filter((s) => !s.parentSpanId).map((s) => valor(s, 't25.comando'));
    assert.deepEqual(comandos, ['anuncios-verifica', 'anuncios-carga', 'anuncios-carga', 'anuncios-pide'], 'cada comando deja su raíz');
    const texto = readFileSync(archivo, 'utf8');
    assert.deepEqual(fallosDeContenido(spans, texto, descartadosDe(spans), [CANARIO, String(VENTA_CANARIA), MARGEN]), []);
  } finally { m.limpia(); }
});

test('el código de un error apunta a una traza que existe, en rojo y sin el detalle', async () => {
  const m = mundo();
  try {
    await conInquilino(m);
    const r = (await m.corre('anuncios-carga', '--inquilino', A.espacio, '--tipo', 'conciliacion', '--insights', m.f.insights, '--registro', m.f.insights,
      '--accion', ACCION_PLANTADA, '--margen', MARGEN, '--base', 'sin IVA', '--plazo-dias', '30', '--persona', 'laboratorio'))!;
    assert.equal(r.codigo, 1, r.salida);
    const traza = /traza ([0-9a-f]{32})/.exec(r.salida)![1]!;
    const raiz = leeSpans(join(m.h.trazas, 'anuncios.jsonl')).find((s) => s.traceId === traza && !s.parentSpanId);
    assert.ok(raiz, 'la traza del error no está en el archivo');
    assert.equal(raiz.status.code, 2);
    assert.ok(typeof valor(raiz, 'error.type') === 'string');
  } finally { m.limpia(); }
});

/** Un agente sin lotes (todo «no existe»): basta para ver de quién cuelga `invoke_agent`. */
async function pedidoSuelto(cli: Obs, agente: Obs, conCabecera: boolean): Promise<string> {
  const dir = new URL('../datos/inquilinos/', import.meta.url);
  const delRepo = readdirSync(dir).filter((n) => n.endsWith('.json')).map((n) => JSON.parse(readFileSync(new URL(n, dir), 'utf8')) as { id: string });
  const lotes = { lee: async () => null, anota: async () => {} };
  const sinLectores = { casos: async () => null, estrategia: async () => null, decision: async () => null };
  let raiz = '';
  await cli.span(SPANS_ANUNCIOS.comando('anuncios-pide'), {}, async (cabeceras, s) => {
    raiz = s.traceId;
    const lab = await levantaA2A([], sinLectores, { lotes, inquilinos: registroConReales(delRepo, []), solo: true }, agente);
    const f: typeof fetch = (e, i) => { const c = new Headers(i?.headers); for (const [k, v] of Object.entries(cabeceras)) c.set(k, v); return fetch(e, { ...i, headers: c }); };
    try { await lab.cliente([SKILLS_ANUNCIOS[0]], conCabecera ? f : undefined).envia(delRepo[0]!.id, SKILLS_ANUNCIOS[0], { lote: 'lote-x' }); } finally { await lab.cierra(); }
  });
  return raiz;
}

const arbolSuelto: Esperado = [
  [SPANS_ANUNCIOS.agente, SPANS_ANUNCIOS.comando('anuncios-pide'), AGENTE],
  [SPANS_ANUNCIOS.herramienta(SKILLS_ANUNCIOS[0]), SPANS_ANUNCIOS.agente, AGENTE],
];

test('la propagación se comprueba: sin el traceparent el agente queda huérfano (contraprueba); con un trazador compartido, el árbol mentiría', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gn-trazas-'));
  try {
    const t = await levantaTrazas(dir);
    assert.match(t.url, /^http:\/\/127\.0\.0\.1:\d+$/, 'el colector escucha solo en loopback');
    const con = await pedidoSuelto(t.cli, t.agente, true);
    const sin = await pedidoSuelto(t.cli, t.agente, false);
    await t.cierra();
    const spans = leeSpans(t.archivo);
    assert.deepEqual(fallosDelArbol(spans, con, arbolSuelto), []);
    assert.ok(fallosDelArbol(spans, sin, arbolSuelto).length > 0, 'sin la cabecera el árbol salió entero: la prueba no vigila la propagación');
    // Por qué dos trazadores: con uno solo, el contexto del proceso une al agente con el CLI aunque la cabecera no viaje.
    const u = await levantaTrazas(dir);
    const compartido = await pedidoSuelto(u.cli, u.cli, false);
    await u.cierra();
    const mentira = fallosDelArbol(leeSpans(u.archivo), compartido, arbolSuelto.map(([n, p]) => [n, p, CLI] as const));
    assert.deepEqual(mentira, [], 'si esto cambia, un trazador compartido ya no taparía la falta de cabecera');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

test('la lista cerrada: un t25.* con contenido se tira y se cuenta; sin ella llega al JSONL (contraprueba en rojo)', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'gn-trazas-'));
  try {
    const t = await levantaTrazas(dir);
    await t.cli.span(SPANS_ANUNCIOS.analiza, { 't25.cliente': CANARIO, 't25.tenant': A.espacio }, async () => null);
    await t.cierra();
    const acotada = leeSpans(t.archivo);
    const conLista = fallosDeContenido(acotada, readFileSync(t.archivo, 'utf8'), t.descartados(), [CANARIO]);
    assert.deepEqual(conLista, ['1 descartados'], 'la lista cerrada lo tira, y el descarte se ve');
    assert.equal(acotada[0]!.attributes.find((a) => a.key === 't25.tenant')?.value.stringValue, A.espacio);
    // Sin la lista cerrada, el trazador de la plataforma lo deja pasar (su lista blanca admite ^t25\.).
    const archivo = join(dir, 'crudo.jsonl');
    const secreto = 'x'.repeat(24);
    const colector = servidorColector({ archivo, secreto });
    await new Promise<void>((ok) => colector.listen(0, '127.0.0.1', () => ok()));
    const crudo = trazador({ servicio: CLI, colector: `http://127.0.0.1:${(colector.address() as { port: number }).port}`, secreto });
    await crudo.span(SPANS_ANUNCIOS.analiza, { 't25.cliente': CANARIO }, async () => null);
    await crudo.vacia();
    await new Promise<void>((ok) => { colector.close(() => ok()); colector.closeAllConnections(); });
    const sinLista = fallosDeContenido(leeSpans(archivo), readFileSync(archivo, 'utf8'), crudo.descartados(), [CANARIO]);
    assert.equal(sinLista.length, 2, `sin la lista cerrada la comprobación no se puso en rojo: ${sinLista.join(' | ')}`);
  } finally { rmSync(dir, { recursive: true, force: true }); }
});

/** Las direcciones locales de los sockets en LISTEN de ese puerto, leídas de la tabla del kernel (Linux). */
function escuchanEn(puerto: number): string[] {
  const hex = puerto.toString(16).toUpperCase().padStart(4, '0');
  return ['/proc/net/tcp', '/proc/net/tcp6'].filter(existsSync).flatMap((f) => readFileSync(f, 'utf8').split('\n').slice(1))
    .map((l) => l.trim().split(/\s+/)).filter((c) => c[3] === '0A' && c[1]?.endsWith(`:${hex}`)).map((c) => c[1]!.split(':')[0]!);
}

test('nada escucha fuera de 127.0.0.1: el colector y el agente, leídos del socket y no de la URL que arman', { skip: !existsSync('/proc/net/tcp') && 'sin /proc/net/tcp (no es Linux)' }, async () => {
  // Antes se comparaba la URL, que se arma con el literal: escuchar en 0.0.0.0 la dejaba igual (revisor fresco, S18 y S19).
  const dir = mkdtempSync(join(tmpdir(), 'gn-loopback-'));
  const t = await levantaTrazas(dir);
  const sinLectores = { casos: async () => null, estrategia: async () => null, decision: async () => null };
  const lab = await levantaA2A([], sinLectores, undefined, t.agente);
  try {
    for (const [quien, url] of [['el colector', t.url], ['el agente', lab.url]] as const) {
      const enSocket = escuchanEn(Number(new URL(url).port));
      assert.ok(enSocket.length > 0, `${quien}: no se halló su socket en LISTEN`);
      assert.deepEqual([...new Set(enSocket)], ['0100007F'], `${quien} escucha en ${enSocket.join(', ')}, no solo en 127.0.0.1`);
    }
  } finally { await lab.cierra(); await t.cierra(); rmSync(dir, { recursive: true, force: true }); }
});
