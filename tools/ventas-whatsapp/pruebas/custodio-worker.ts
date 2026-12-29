/**
 * El custodio en su Worker de Cloudflare (P-02, TAR-29), probado SIN cuenta y sin Miniflare: el mismo `worker.mjs` que
 * se despliega, con Durable Objects de prueba y un Meta de prueba detrás de `fetch`. Lo que persigue: el alta y el envío
 * pasan por el Worker con el token verdadero hacia Meta, ningún cajón guarda un token legible, ninguna respuesta a la
 * app lo lleva, y sin sus secretos (o con un token de sistema sin fecha, o de más de 60 días) no arranca. La puerta de
 * prueba solo se abre con `CUSTODIO_PUERTA_PRUEBA=1`, la variable con que se despliega para la prueba.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aleatorioBase64url, almacenEnMemoria, clienteDelCustodio, creaBsp, DIA, leeEventoSignup, llaveMaestraNueva, relojManual } from '../dist/index.js';
import { creaMetaBspSimulada } from '../dist/simulador/index.js';
import { restaurante } from '../dist/laboratorio/index.js';
// El Worker es JavaScript del borde: se prueba el mismo archivo que se despliega.
import custodioWorker, { Custodia } from '../custodio/worker.mjs';

type Cajon = Map<string, unknown>;

function durables() {
  const cajones = new Map<string, Cajon>();
  const jurisdicciones: string[] = [];
  const storage = (m: Cajon) => ({
    get: async (k: string) => structuredClone(m.get(k)),
    put: async (k: string, v: unknown) => { m.set(k, structuredClone(v)); },
    delete: async (k: string) => m.delete(k),
    deleteAll: async () => m.clear(),
    list: async ({ prefix }: { prefix: string }) => new Map([...m].filter(([k]) => k.startsWith(prefix)).sort(([a], [b]) => a.localeCompare(b))),
  });
  const ns = {
    idFromName: (n: string) => n,
    get: (n: string) => {
      if (!cajones.has(n)) cajones.set(n, new Map());
      const obj = new Custodia({ storage: storage(cajones.get(n)!) });
      return { fetch: (url: string, init: RequestInit) => obj.fetch(new Request(url, init)) };
    },
    jurisdiction: (j: string) => { jurisdicciones.push(j); return ns; },
  };
  return { ns, cajones, jurisdicciones };
}

/** Meta detrás de `fetch`: canjea cualquier código por un token propio y anota con qué token llega cada llamada. */
function metaDePrueba() {
  const llamadas: Array<{ metodo: string; url: string; autorizacion: string | null }> = [];
  const real = (code: string) => `EAAG-real-${code.slice(0, 12)}`;
  const responde = async (entrada: string | URL | Request, init?: RequestInit) => {
    const url = String(entrada);
    const metodo = init?.method ?? 'GET';
    const autorizacion = new Headers(init?.headers).get('authorization');
    llamadas.push({ metodo, url, autorizacion });
    const u = new URL(url);
    if (u.pathname.endsWith('/oauth/access_token')) return Response.json({ access_token: real(u.searchParams.get('code') ?? '') });
    if (u.pathname.endsWith('/messages')) return Response.json({ messages: [{ id: `wamid.${llamadas.length}` }] });
    return Response.json({ success: true });
  };
  return { llamadas, real, responde };
}

function banco(extra: Record<string, unknown> = {}) {
  const d = durables();
  const meta = metaDePrueba();
  const credencial = aleatorioBase64url(32);
  const admin = aleatorioBase64url(32);
  const env: Record<string, unknown> = {
    CUSTODIO_LLAVES: JSON.stringify({ activa: 'v1', llaves: { v1: llaveMaestraNueva() } }), CUSTODIO_LLAVE_SEUDONIMOS: llaveMaestraNueva(), CUSTODIO_CREDENCIAL_APP: credencial, CUSTODIO_CREDENCIAL_ADMIN: admin,
    META_APP_ID: '1234567890', META_APP_SECRET: 'secreto-de-la-app-de-prueba', GRAPH_URL: 'https://graph.facebook.com', CUSTODIA: d.ns, CUSTODIA_JURISDICCION: 'us', ...extra,
  };
  const respuestas: unknown[] = [];
  const alWorker = async (url: string, init: { method: string; headers: Record<string, string>; body: string }) => {
    const r = await custodioWorker.fetch(new Request(url, init), env);
    const cuerpo = await r.json();
    respuestas.push(cuerpo);
    return { status: r.status, json: async () => cuerpo };
  };
  const cliente = clienteDelCustodio({ url: 'https://custodio.ejemplo', credencial, fetch: alWorker });
  return { ...d, meta, env, credencial, admin, respuestas, cliente, alWorker };
}

async function conMeta<T>(m: ReturnType<typeof metaDePrueba>, f: () => Promise<T>): Promise<T> {
  const previo = globalThis.fetch;
  globalThis.fetch = m.responde as typeof fetch;
  try { return await f(); } finally { globalThis.fetch = previo; }
}

test('P-02 en el Worker: alta, envío y baja; Meta recibe el token verdadero y ni los cajones ni la app lo ven', async () => {
  const b = banco();
  await conMeta(b.meta, async () => {
    const reloj = relojManual(Date.now());
    const sim = creaMetaBspSimulada({ reloj });
    const bsp = creaBsp({ graph: b.cliente.bsp, boveda: b.cliente.boveda, almacen: almacenEnMemoria(), reloj, modalidad: 'tech_provider', pin: () => '246801' });
    const s = sim.signup({ wabaId: 'waba_w', businessId: 'bm_w', phoneNumberId: 'pn_w' });
    const a = await bsp.completa({ inquilinoId: 'pyme_w', code: s.code, recibidoEn: s.recibidoEn, evento: leeEventoSignup(s.mensaje)!, perfil: restaurante, telefonoVisible: '' });
    assert.ok(!('rechazo' in a) && a.estado === 'falta_metodo_pago', JSON.stringify(a));
    const real = b.meta.real(s.code);
    assert.ok((await b.cliente.graph.enviaMensaje('pn_w', { text: { body: 'hola' } })).ok);
    const envio = b.meta.llamadas.find((l) => l.url.endsWith('/pn_w/messages'));
    assert.equal(envio?.autorizacion, `Bearer ${real}`, 'el Worker envía con el token del cliente');
    assert.ok(b.cajones.has('c:waba:waba_w'), 'un cajón por compartimento');
    assert.deepEqual([...new Set(b.jurisdicciones)], ['us']);
    const guardado = JSON.stringify([...b.cajones].map(([n, m]) => [n, [...m]]));
    assert.ok(!guardado.includes(real) && !guardado.includes('hola'), 'ningún cajón guarda el token ni el mensaje legibles');
    await bsp.baja('waba_w', 'prueba');
    const desus = b.meta.llamadas.find((l) => l.metodo === 'DELETE');
    assert.equal(desus?.autorizacion, `Bearer ${real}`, 'se desuscribe con el token antes de borrarlo');
    assert.equal(b.cajones.get('c:waba:waba_w')?.size, 0, 'la baja vacía el cajón');
    assert.equal((await b.cliente.graph.enviaMensaje('pn_w', {})).ok, false);
    const vistas = JSON.stringify(b.respuestas);
    assert.ok(!vistas.includes(real) && !vistas.includes('secreto-de-la-app'), 'ninguna respuesta a la app lleva el token ni el secreto');
  });
});

test('P-02 en el Worker: el registro de aperturas lo lee la administración, no la app', async () => {
  const b = banco();
  await conMeta(b.meta, async () => {
    const canje = await b.cliente.bsp.canjeaCodigo('codigo-de-prueba-1');
    assert.ok(canje.ok);
    const pide = (credencial: string, op: string) => b.alWorker(`https://custodio.ejemplo/v1/${op}`, { method: 'POST', headers: { authorization: `Bearer ${credencial}` }, body: '{}' });
    assert.equal((await pide(b.credencial, 'aperturas')).status, 403);
    const r = await pide(b.admin, 'aperturas');
    const lista = (await r.json() as { valor: Array<{ operacion: string; solicitante: string }> }).valor;
    assert.deepEqual(lista.map((x) => [x.operacion, x.solicitante]), [['canjea_codigo', 'app']]);
  });
});

test('P-02 en el Worker: la credencial de la app rota sin cortar: mientras dura, valen la vieja y la siguiente', async () => {
  const siguiente = aleatorioBase64url(32);
  const b = banco({ CUSTODIO_CREDENCIAL_APP_SIGUIENTE: siguiente });
  await conMeta(b.meta, async () => {
    const nueva = clienteDelCustodio({ url: 'https://custodio.ejemplo', credencial: siguiente, fetch: b.alWorker });
    assert.ok((await nueva.bsp.canjeaCodigo('codigo-rota')).ok);
    assert.ok((await b.cliente.bsp.canjeaCodigo('codigo-vieja')).ok);
    const sinSiguiente = clienteDelCustodio({ url: 'https://custodio.ejemplo', credencial: siguiente, fetch: banco().alWorker });
    assert.equal((await sinSiguiente.bsp.canjeaCodigo('codigo-x')).ok, false, 'quitada del Worker, ya no entra');
  });
});

test('P-02 en el Worker: sin sus secretos, con un token de sistema sin fecha o de más de 60 días, no arranca', async () => {
  const llama = async (env: Record<string, unknown>) => {
    const r = await custodioWorker.fetch(new Request('https://custodio.ejemplo/v1/estado', { method: 'POST', body: '{}' }), env);
    return { status: r.status, cuerpo: JSON.stringify(await r.json()) };
  };
  const b = banco();
  const sinLlaves = await llama({ ...b.env, CUSTODIO_LLAVES: undefined });
  assert.equal(sinLlaves.status, 503);
  assert.match(sinLlaves.cuerpo, /CUSTODIO_LLAVES/);
  assert.match((await llama({ ...b.env, CUSTODIO_LLAVE_SEUDONIMOS: undefined })).cuerpo, /CUSTODIO_LLAVE_SEUDONIMOS/, 'sin la llave de los seudónimos tampoco');
  const sinFecha = await llama({ ...b.env, META_TOKEN_SISTEMA: 'EAAG-token-de-sistema' });
  assert.equal(sinFecha.status, 503);
  assert.ok(!sinFecha.cuerpo.includes('EAAG-token-de-sistema'), 'el error no trae el valor');
  const largo = await llama({ ...b.env, META_TOKEN_SISTEMA: 'EAAG-token-de-sistema', META_TOKEN_SISTEMA_VENCE: new Date(Date.now() + 90 * DIA).toISOString() });
  assert.equal(largo.status, 503);
  assert.match(largo.cuerpo, /60 días/);
  const corta = await llama({ ...b.env, CUSTODIO_CREDENCIAL_APP: 'corta' });
  assert.equal(corta.status, 503);
  const r = await custodioWorker.fetch(new Request('https://custodio.ejemplo/v1/estado'), b.env);
  assert.equal(r.status, 404, 'solo POST');
});

test('P-02: el alta por HTTP contra Meta canjea con el secreto de la app y registra con el token del cliente', async () => {
  const b = banco();
  await conMeta(b.meta, async () => {
    const canje = await b.cliente.bsp.canjeaCodigo('codigo-2');
    assert.ok(canje.ok && canje.token.startsWith('custodio:p:'));
    const c = new URL(b.meta.llamadas[0]!.url);
    assert.deepEqual([c.pathname, c.searchParams.get('client_id'), c.searchParams.get('code')], ['/v24.0/oauth/access_token', '1234567890', 'codigo-2']);
    assert.equal(c.searchParams.get('client_secret'), 'secreto-de-la-app-de-prueba');
    assert.equal((await b.cliente.bsp.registra('pn_2', '246801', canje.token)).ok, true);
    assert.equal(b.meta.llamadas.at(-1)?.autorizacion, `Bearer ${b.meta.real('codigo-2')}`);
    assert.equal((await b.cliente.bsp.comparteCredito('linea', 'waba_2', 'USD')).ok, false, 'sin token de sistema no se comparte crédito');
  });
});

test('P-02 en el Worker: la puerta de prueba se abre solo con CUSTODIO_PUERTA_PRUEBA=1; abierta, envía con el token sembrado', async () => {
  const temporal = 'EAAG-temporal-del-numero-de-prueba';
  const siembra = (b: ReturnType<typeof banco>) => b.alWorker('https://custodio.ejemplo/v1/siembra_prueba', { method: 'POST', headers: { authorization: `Bearer ${b.admin}` }, body: JSON.stringify({ wabaId: 'waba_t', phoneNumberId: 'pn_t', token: temporal }) });
  for (const valor of [undefined, '0', 'true']) {
    const r = await siembra(banco(valor === undefined ? {} : { CUSTODIO_PUERTA_PRUEBA: valor }));
    assert.equal(r.status, 422, `con ${String(valor)} sigue cerrada`);
  }
  const b = banco({ CUSTODIO_PUERTA_PRUEBA: '1' });
  await conMeta(b.meta, async () => {
    assert.equal((await siembra(b)).status, 200);
    assert.ok((await b.cliente.graph.enviaMensaje('pn_t', { text: { body: 'hola' } })).ok);
    assert.equal(b.meta.llamadas.find((l) => l.url.endsWith('/pn_t/messages'))?.autorizacion, `Bearer ${temporal}`);
    const canje = await b.cliente.bsp.canjeaCodigo('codigo-real');
    assert.ok(!canje.ok && /puerta de prueba/.test(canje.error), 'abierta, no entra ningún cliente real');
    assert.ok(!b.meta.llamadas.some((l) => l.url.includes('oauth/access_token')), 'ni se le pide el token a Meta');
    const guardado = JSON.stringify([...b.cajones].map(([n, m]) => [n, [...m]]));
    assert.ok(!guardado.includes(temporal), 'ningún cajón guarda el token legible');
    assert.ok(b.cajones.has('c:prueba:waba_t'));
    const r = await b.alWorker('https://custodio.ejemplo/v1/retira_prueba', { method: 'POST', headers: { authorization: `Bearer ${b.admin}` }, body: JSON.stringify({ wabaId: 'waba_t' }) });
    assert.equal(r.status, 200);
    assert.equal(b.cajones.get('c:prueba:waba_t')?.size, 0, 'retirar vacía el cajón');
    assert.ok(![...(b.cajones.get('indice')?.keys() ?? [])].includes('r:pn_t'), 'y el número deja de apuntar a él en el índice');
    assert.ok(!JSON.stringify(b.respuestas).includes(temporal), 'ninguna respuesta lleva el token');
  });
});
