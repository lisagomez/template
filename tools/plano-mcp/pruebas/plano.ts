/**
 * `plano` de verdad (spec 016, fase 8): el servidor MCP y el CLI como procesos aparte, contra un laboratorio en proceso
 * (`_laboratorio.ts`). Lo que se prueba:
 *   · RF-58: por MCP y por CLI, un agente ve sus páginas, genera desde un brief, lee, ajusta, comenta, pide la revisión y
 *     pide un video de su negocio; lo que hace lleva su nombre (RF-17);
 *   · aprobar, publicar y entregar un video no están entre las herramientas, y pedirlos a mano con la credencial se
 *     rechaza y queda en la bitácora (RF-60);
 *   · RF-61: lo de otro negocio no existe para él; RF-62: revocada, lo siguiente se rechaza; RF-63: todo queda;
 *   · la credencial no se imprime nunca, y sin TLS solo va a esta máquina.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { createInterface } from 'node:readline';
import { join } from 'node:path';
import { configuracionDe } from '../src/cliente.ts';
import { HERRAMIENTAS } from '../src/herramientas.ts';
import { entradaDe } from '../src/cli.ts';
import { A, ANA, B, BETO, CIRO, levantaLaboratorio, type Laboratorio } from './_laboratorio.ts';

const CLI = join(import.meta.dirname, '../src/cli.ts');

interface Bitacora { bitacora: { accion: string; resultado: string; nombre: string }[] }
/** La bitácora de los agentes como la ve alguien del negocio sin ningún permiso (BETO en A, CIRO en B). */
const bitacoraDe = async (l: Laboratorio, inquilino = A) => ((await (await l.persona(inquilino === A ? BETO : CIRO, 'GET', `/api/agentes/${inquilino}`)).json()) as Bitacora).bitacora;

/** El servidor MCP por stdio, con su credencial en el entorno: se le habla como un cliente MCP. */
function servidorMcp(app: string, credencial: string) {
  const p: ChildProcessWithoutNullStreams = spawn(process.execPath, [CLI, 'mcp'], { env: { NODE_ENV: 'test', PATH: process.env.PATH ?? '', PLANO_URL: app, PLANO_CREDENCIAL: credencial }, stdio: 'pipe' });
  const esperando = new Map<number, (r: unknown) => void>();
  let errores = '';
  p.stderr.on('data', (d: Buffer) => { errores += d.toString(); });
  createInterface({ input: p.stdout }).on('line', (l) => {
    const r = JSON.parse(l) as { id: number };
    esperando.get(r.id)?.(r);
    esperando.delete(r.id);
  });
  let id = 0;
  const pide = <T>(method: string, params: unknown = {}) => new Promise<T>((ok) => {
    id += 1;
    esperando.set(id, ok as (r: unknown) => void);
    p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  });
  const llama = async (name: string, args: Record<string, unknown> = {}) => {
    const r = await pide<{ result: { content: { text: string }[]; isError?: boolean } }>('tools/call', { name, arguments: args });
    const t = r.result.content[0]!.text;
    return { error: r.result.isError === true, texto: t, datos: (() => { try { return JSON.parse(t) as Record<string, unknown>; } catch { return null; } })() };
  };
  return { pide, llama, notifica: (method: string) => { p.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method })}\n`); }, errores: () => errores, cierra: () => { p.stdin.end(); p.kill(); } };
}

/** El CLI como otro proceso. Asíncrono: la galería de la prueba corre en este mismo proceso y no se puede detener. */
function plano(app: string, credencial: string | null, ...args: string[]) {
  return new Promise<{ codigo: number | null; salida: string; errores: string; datos: Record<string, unknown> | null }>((ok) => {
    const p = spawn(process.execPath, [CLI, ...args], { env: { NODE_ENV: 'test', PATH: process.env.PATH ?? '', PLANO_URL: app, ...(credencial ? { PLANO_CREDENCIAL: credencial } : {}) }, stdio: 'pipe' });
    let salida = '';
    let errores = '';
    p.stdout.on('data', (d: Buffer) => { salida += d.toString(); });
    p.stderr.on('data', (d: Buffer) => { errores += d.toString(); });
    p.on('close', (codigo: number | null) => { ok({ codigo, salida, errores, datos: (() => { try { return JSON.parse(salida) as Record<string, unknown>; } catch { return null; } })() }); });
  });
}

test('las herramientas: lo que un agente puede, y ni aprobar, ni publicar, ni entregar un video', () => {
  assert.deepEqual(HERRAMIENTAS.map((h) => h.nombre), [
    'plano_paginas', 'plano_genera', 'plano_pedido', 'plano_contesta', 'plano_pagina', 'plano_ajusta', 'plano_reescribe', 'plano_compara',
    'plano_comenta', 'plano_revisa', 'plano_pide_video', 'plano_videos',
  ]);
  for (const h of HERRAMIENTAS) assert.doesNotMatch(h.nombre, /aprueba|publica|entrega|descarga|contacto|credencial|permiso/, h.nombre);
  const ajusta = HERRAMIENTAS.find((h) => h.comando === 'ajusta')!;
  assert.deepEqual(entradaDe(ajusta, ['id-1', '--base', '2', '--ruta', 'bloques.0.titular', '--texto=Hola = mundo']), { pagina: 'id-1', base: '2', ruta: 'bloques.0.titular', texto: 'Hola = mundo' });
  const genera = HERRAMIENTAS.find((h) => h.comando === 'genera')!;
  assert.deepEqual(entradaDe(genera, ['--nichos', 'a', '--nichos', 'b', '--madre', '--etapas', 'compara']), { nichos: ['a', 'b'], madre: true, etapas: ['compara'] });
});

test('la credencial viene del entorno, no se repite en ningún error y sin TLS solo va a esta máquina', () => {
  const secreto = `plano_ag_${'x'.repeat(43)}`;
  assert.deepEqual(configuracionDe({ PLANO_CREDENCIAL: secreto }), { url: 'http://localhost:3000', credencial: secreto });
  assert.equal(configuracionDe({ PLANO_CREDENCIAL: secreto, PLANO_URL: 'https://plano.ejemplo.mx/algo' }).url, 'https://plano.ejemplo.mx');
  const falla = (env: Record<string, string>) => { try { configuracionDe(env); return ''; } catch (e) { return (e as Error).message; } };
  assert.match(falla({}), /PLANO_CREDENCIAL/);
  assert.match(falla({ PLANO_CREDENCIAL: 'otra-cosa-secreta' }), /forma/);
  assert.doesNotMatch(falla({ PLANO_CREDENCIAL: 'otra-cosa-secreta' }), /otra-cosa-secreta/);
  assert.match(falla({ PLANO_CREDENCIAL: secreto, PLANO_URL: 'http://plano.ejemplo.mx' }), /https/);
  assert.match(falla({ PLANO_CREDENCIAL: secreto, PLANO_URL: 'https://yo:clave@plano.ejemplo.mx' }), /usuario/);
});

test('por MCP: el agente trabaja en su negocio de punta a punta y lo de otro negocio no existe para él', async () => {
  const l = await levantaLaboratorio();
  const { secreto } = await l.credencial(A, 'Hermes');
  const m = servidorMcp(l.app, secreto);
  try {
    const ini = await m.pide<{ result: { protocolVersion: string; serverInfo: { name: string }; capabilities: { tools: unknown } } }>('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'prueba', version: '1' } });
    assert.deepEqual([ini.result.protocolVersion, ini.result.serverInfo.name, Boolean(ini.result.capabilities.tools)], ['2025-06-18', 'plano', true]);
    m.notifica('notifications/initialized');
    const lista = await m.pide<{ result: { tools: { name: string; inputSchema: { type: string } }[] } }>('tools/list');
    assert.equal(lista.result.tools.length, HERRAMIENTAS.length);
    assert.ok(lista.result.tools.every((t) => t.inputSchema.type === 'object'));

    const paginas = await m.llama('plano_paginas');
    assert.equal((paginas.datos?.negocio as { slug: string }).slug, A, 'solo su negocio');
    assert.deepEqual((paginas.datos?.paginas as { pagina: string }[]).map((p) => p.pagina), [l.deA]);

    const pedido = await m.llama('plano_genera', { nichos: ['comedores-de-oficina'], etapas: ['descubre'] });
    assert.equal(pedido.error, false, pedido.texto);
    assert.equal(l.pedidos.length, 1, 'el brief llega al Orquestador');

    const v1 = await m.llama('plano_pagina', { pagina: l.deA });
    assert.equal(v1.datos?.version, 1);
    const titular = (v1.datos?.textos as { bloque: number; campo: string; ruta: string }[]).find((t) => t.bloque === 0 && t.campo === 'titular')!;
    const v2 = await m.llama('plano_ajusta', { pagina: l.deA, base: 1, ruta: titular.ruta, texto: 'Comida de oficina, resuelta antes del mediodía' });
    assert.equal(v2.error, false, v2.texto);
    assert.deepEqual([v2.datos?.version, (v2.datos?.historial as { agente: string }[])[0]?.agente], [2, 'Hermes'], 'RF-17');
    const otraVez = await m.llama('plano_ajusta', { pagina: l.deA, base: 1, ruta: titular.ruta, texto: 'Pisaría lo de otro' });
    assert.ok(otraVez.error && /409/.test(otraVez.texto), `sobre una versión vieja no pisa nada: ${otraVez.texto}`);
    const c = await m.llama('plano_comenta', { pagina: l.deA, bloque: 0, texto: '¿Va el horario en el titular?' });
    assert.deepEqual((c.datos?.comentarios as { de: string }[]).map((x) => x.de), ['el agente Hermes']);
    const revisada = await m.llama('plano_revisa', { pagina: l.deA });
    assert.equal(revisada.error, false, revisada.texto);
    assert.equal((revisada.datos?.revision as { version: number }).version, 2, 'el Supervisor juzgó la versión actual');
    assert.equal(revisada.datos?.aprobada, false, 'revisar no es aprobar');
    const video = await m.llama('plano_pide_video', { pagina: l.deA });
    assert.equal(video.error, false, video.texto);
    assert.equal(l.videos.length, 1, 'el encargo llega al trío del video');
    const videos = await m.llama('plano_videos', { pagina: l.deA });
    assert.equal((videos.datos?.encargos as unknown[]).length, 1);

    // RF-61: lo de otro negocio no existe; una entrada inválida se dice sin llegar a Plano.
    const ajena = await m.llama('plano_pagina', { pagina: l.deB });
    assert.ok(ajena.error && /404/.test(ajena.texto), ajena.texto);
    const mala = await m.llama('plano_ajusta', { pagina: 'no-es-un-id', base: 1, ruta: 'x', texto: 'y' });
    assert.ok(mala.error && /^Entrada de plano_ajusta: pagina/.test(mala.texto), mala.texto);
    const inexistente = await m.llama('plano_aprueba', { pagina: l.deA });
    assert.ok(inexistente.error && /No existe la herramienta/.test(inexistente.texto));

    const b = await bitacoraDe(l);
    assert.deepEqual(b.map((x) => x.accion).reverse(), ['lista', 'lista', 'genera', 'lee', 'ajusta', 'ajusta', 'comenta', 'pide-revision', 'pide-video', 'lee-videos', 'lee']);
    assert.equal(b[0]!.resultado, 'rechazada (404)');
    assert.ok(!m.errores().includes(secreto), 'la credencial no sale ni por la salida de errores');
  } finally { m.cierra(); await l.cierra(); }
});

test('por CLI: lo mismo, con su salida y su código; la ayuda no ofrece aprobar ni publicar', async () => {
  const l = await levantaLaboratorio();
  const { secreto } = await l.credencial(A, 'CLI del laboratorio');
  try {
    const ayuda = await plano(l.app, null, 'ayuda');
    assert.equal(ayuda.codigo, 0);
    for (const h of HERRAMIENTAS) assert.match(ayuda.salida, new RegExp(`^  ${h.comando}\\b`, 'm'));
    assert.doesNotMatch(ayuda.salida, /^ {2}(aprueba|publica|entrega)/m);
    assert.equal((await plano(l.app, null, 'paginas')).codigo, 2, 'sin credencial no sale nada');
    assert.equal((await plano(l.app, secreto, 'aprueba', l.deA)).codigo, 2, 'no existe el comando');

    const p = await plano(l.app, secreto, 'paginas');
    assert.equal(p.codigo, 0, p.errores);
    assert.equal((p.datos?.negocio as { slug: string }).slug, A);
    const v1 = await plano(l.app, secreto, 'pagina', l.deA);
    const titular = (v1.datos?.textos as { bloque: number; campo: string; ruta: string }[]).find((t) => t.bloque === 0 && t.campo === 'titular')!;
    const v2 = await plano(l.app, secreto, 'ajusta', l.deA, '--base', '1', '--ruta', titular.ruta, '--texto', 'Comida para tu equipo, a tiempo');
    assert.equal(v2.codigo, 0, v2.errores);
    assert.equal(v2.datos?.version, 2);
    const c = await plano(l.app, secreto, 'comenta', l.deA, 'Revisa el tono del cierre', '--bloque', '0');
    assert.equal(c.codigo, 0, c.errores);
    assert.equal((await plano(l.app, secreto, 'revisa', l.deA)).codigo, 0);
    assert.equal((await plano(l.app, secreto, 'video', l.deA)).codigo, 0);
    const ajena = await plano(l.app, secreto, 'pagina', l.deB);
    assert.deepEqual([ajena.codigo, /404/.test(ajena.errores)], [1, true], ajena.errores);
    assert.equal((await plano(l.app, secreto, 'ajusta', l.deA, '--base', 'dos')).codigo, 2, 'entrada inválida');
    for (const r of [p, v1, v2, c, ajena]) assert.ok(!r.salida.includes(secreto) && !r.errores.includes(secreto), 'la credencial no se imprime');
    const b = await bitacoraDe(l);
    assert.ok(b.every((x) => x.nombre === 'CLI del laboratorio'));
    assert.deepEqual(b.map((x) => x.accion).reverse(), ['lista', 'lista', 'lee', 'lista', 'ajusta', 'lista', 'comenta', 'lista', 'pide-revision', 'lista', 'pide-video', 'lista', 'lee']);
  } finally { await l.cierra(); }
});

test('aprobar, publicar y entregar un video, pedidos a mano con la credencial: se rechazan y quedan; revocada, nada más pasa', async () => {
  const l = await levantaLaboratorio();
  const { id, secreto } = await l.credencial(A, 'Hermes');
  try {
    const ruta = `/api/landing-pages/editor/${A}/${l.deA}`;
    const intentos: [string, string, unknown?][] = [
      ['POST', `${ruta}/aprobacion`, { version: 1 }],
      ['POST', `/api/landing-pages/publicacion/${A}/${l.deA}`, {}],
      ['GET', `/api/landing-pages/videos/${A}/${l.deA}/video-comedores-v1-00000001/final-9x16.mp4`],
    ];
    for (const [metodo, r, cuerpo] of intentos) {
      const x = await l.conCredencial(secreto, metodo, r, cuerpo);
      assert.equal(x.status, 403, `${metodo} ${r}`);
    }
    assert.equal((await l.conCredencial('plano_ag_inventada', 'GET', '/api/landing-pages')).status, 401, 'algo que no es una credencial');
    const b = await bitacoraDe(l);
    assert.deepEqual(b.map((x) => [x.accion, x.resultado.slice(0, 15)]).reverse(), [['aprueba', 'rechazada (403)'], ['publica', 'rechazada (403)'], ['entrega-video', 'rechazada (403)']]);

    // RF-62: la revoca alguien del negocio con permiso de aprobar; desde ese momento, ni MCP ni CLI.
    assert.equal((await l.persona(ANA, 'POST', `/api/agentes/${A}`, { accion: 'revoca', credencial: id })).status, 200);
    const m = servidorMcp(l.app, secreto);
    try {
      const r = await m.llama('plano_paginas');
      assert.ok(r.error && /401/.test(r.texto) && /revocó/.test(r.texto), r.texto);
    } finally { m.cierra(); }
    const cli = await plano(l.app, secreto, 'paginas');
    assert.deepEqual([cli.codigo, /revocó/.test(cli.errores)], [1, true]);
    const tras = await bitacoraDe(l);
    assert.deepEqual(tras.slice(0, 2).map((x) => x.resultado), ['rechazada (401): la credencial está revocada', 'rechazada (401): la credencial está revocada']);
    assert.equal((await bitacoraDe(l, B)).length, 0, 'nada de esto en el otro negocio');
  } finally { await l.cierra(); }
});
