/**
 * El custodio de los tokens (P-02, TAR-29): la app da de alta, envía y da de baja sin tener nunca un token; cada
 * apertura queda registrada; un sobre no abre fuera de su compartimento ni con otra llave; las llaves rotan; el token
 * del usuario de sistema vence a los 60 días; y por HTTP ninguna credencial saca un token. La puerta de prueba
 * (2026-12-29) viene cerrada; abierta, solo la administración siembra, no entra ningún cliente real y lo sembrado vence
 * a las 24 h.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  abre, aleatorioBase64url, almacenEnMemoria, cierra, clienteDelCustodio, compartimentosEnMemoria, creaBsp, creaCustodio, creaTrazabilidad, custodioDelLaboratorio, DIA,
  leeEventoSignup, leeLlavesMaestras, llaveMaestraNueva, manejadorCustodio, relojManual, VIDA_REFERENCIA_CANJE_MS,
  type ClienteGraph, type Compartimentos, type LlavesMaestras,
} from '../dist/index.js';
import { creaMetaBspSimulada } from '../dist/simulador/index.js';
import { restaurante, tienda } from '../dist/laboratorio/index.js';

const INICIO = Date.parse('2026-12-28T18:00:00Z');
const PIN = '246801';
const llaves = (activa = 'v1', extra: Record<string, string> = {}): LlavesMaestras => ({ activa, llaves: { [activa]: llaveMaestraNueva(), ...extra } });

/** Meta simulada, con espía: qué tokens salieron del canje y con qué token se envió cada mensaje. */
function ladoMeta(reloj: () => number) {
  const sim = creaMetaBspSimulada({ reloj });
  const reales: string[] = [];
  const envios: Array<{ token: string; recurso: string; cuerpo: unknown }> = [];
  const graph = (token: string): ClienteGraph => ({
    async enviaMensaje(recurso, cuerpo) { envios.push({ token, recurso, cuerpo }); return { ok: true, wamid: `wamid.${envios.length}` }; },
    async marcaLeido() { return true; },
    async creaQr() { return { ok: false, error: 'sin QR en la prueba' }; },
    async enviaEventos() { return { ok: true, recibidos: 1, traza: 'x' }; },
  });
  const bsp = { ...sim.graph, async canjeaCodigo(code: string) { const r = await sim.graph.canjeaCodigo(code); if (r.ok) reales.push(r.token); return r; } };
  return { sim, reales, envios, meta: { graph, bsp } };
}

function banco(o: { compartimentos?: Compartimentos; ll?: LlavesMaestras; puerta?: boolean } = {}) {
  const reloj = relojManual(INICIO);
  const m = ladoMeta(reloj);
  const ll = o.ll ?? llaves();
  const custodio = creaCustodio({ llaves: ll, meta: m.meta, reloj, ...(o.compartimentos ? { compartimentos: o.compartimentos } : {}), ...(o.puerta ? { puertaDePrueba: true } : {}) });
  const app = custodio.para('app');
  const almacen = almacenEnMemoria();
  const bsp = creaBsp({ graph: app.bsp, boveda: app.boveda, almacen, reloj, modalidad: 'tech_provider', pin: () => PIN });
  return { reloj, ...m, ll, custodio, app, almacen, bsp };
}

async function alta(b: ReturnType<typeof banco>, waba = 'waba_restaurante', pn = 'pn_restaurante') {
  const s = b.sim.signup({ wabaId: waba, businessId: `bm_${waba}`, phoneNumberId: pn, datasetIds: [`ds_${waba}`] });
  return b.bsp.completa({ inquilinoId: `pyme_${waba}`, code: s.code, recibidoEn: s.recibidoEn, evento: leeEventoSignup(s.mensaje)!, perfil: waba.includes('tienda') ? tienda : restaurante, telefonoVisible: '+52 229 100 0001' });
}

test('P-02: el sobre abre solo en su compartimento, con su llave y sin alterar', async () => {
  const ll = llaves();
  const s = await cierra(ll, 'waba:a', 'EAAG-token-de-prueba');
  assert.equal(await abre(ll, 'waba:a', s), 'EAAG-token-de-prueba');
  assert.equal(await abre(ll, 'waba:b', s), undefined, 'copiado a otro compartimento no abre');
  assert.equal(await abre(llaves(), 'waba:a', s), undefined, 'con otra llave no abre');
  const alterado = { ...s, ct: s.ct.slice(0, -4) + (s.ct.endsWith('AAAA') ? 'BBBB' : 'AAAA') };
  assert.equal(await abre(ll, 'waba:a', alterado), undefined, 'alterado no abre');
  assert.ok(!JSON.stringify(s).includes('EAAG'), 'el sobre no deja ver el token');
});

test('P-02: las llaves maestras del entorno se validan y el error nunca trae el valor', () => {
  const buena = llaveMaestraNueva();
  assert.equal(leeLlavesMaestras(JSON.stringify({ activa: 'v1', llaves: { v1: buena } })).activa, 'v1');
  const corta = btoa('dieciseis-bytes!');
  assert.throws(() => leeLlavesMaestras(JSON.stringify({ activa: 'v1', llaves: { v1: corta } })), (e: Error) => /32 bytes/.test(e.message) && !e.message.includes(corta));
  assert.throws(() => leeLlavesMaestras(JSON.stringify({ activa: 'v2', llaves: { v1: buena } })), /activa/);
  assert.throws(() => leeLlavesMaestras('{no es json'), (e: Error) => !e.message.includes('no es json'));
});

test('P-02: un alta completa por el custodio; la app recibe referencias y nunca un token', async () => {
  const b = banco();
  const a = await alta(b);
  assert.ok(!('rechazo' in a) && a.estado === 'falta_metodo_pago', JSON.stringify(a));
  assert.equal(b.reales.length, 1);
  const real = b.reales[0]!;
  const ref = await b.app.boveda.lee('waba_restaurante');
  assert.equal(ref, 'custodio:waba:waba_restaurante');
  const visto = JSON.stringify({ a, ref, altas: await b.bsp.altas(), almacen: b.almacen.volcado(), aperturas: await b.custodio.aperturas() });
  assert.ok(!visto.includes(real), 'el token no aparece en nada de lo que ve la app');
  assert.equal(b.sim.registrado('pn_restaurante'), 'waba_restaurante', 'Meta recibió el token verdadero al registrar');
});

test('P-02: el custodio envía con el token del cliente del número, y lo anota sin el mensaje', async () => {
  const b = banco();
  await alta(b);
  await alta(b, 'waba_tienda', 'pn_tienda');
  const r = await b.app.graph.enviaMensaje('pn_tienda', { messaging_product: 'whatsapp', to: '5212290000000', text: { body: 'Hola, ¿tienen talla M?' } });
  assert.ok(r.ok);
  assert.equal(b.envios.at(-1)?.token, b.reales[1], 'con el token de la tienda, no con el del restaurante');
  assert.equal((await b.app.graph.enviaEventos('ds_waba_tienda', [])).ok, true, 'el dataset quedó asociado en el alta');
  const ajeno = await b.app.graph.enviaMensaje('pn_desconocido', {});
  assert.ok(!ajeno.ok && /no tiene compartimento/.test(ajeno.error));
  const reg = await b.custodio.aperturas();
  const envio = reg.filter((x) => x.operacion === 'envia_mensaje');
  assert.deepEqual(envio.map((x) => [x.compartimento, x.solicitante, x.ok]), [['waba:waba_tienda', 'app', true], ['recurso:pn_desconocido', 'app', false]]);
  assert.ok(!JSON.stringify(reg).includes('talla M') && !reg.some((x) => b.reales.some((t) => JSON.stringify(x).includes(t))), 'ni el mensaje ni el token en el registro');
  assert.deepEqual([...new Set(reg.map((x) => x.operacion))].sort(), ['canjea_codigo', 'envia_eventos', 'envia_mensaje', 'guarda', 'registra', 'suscribe']);
});

test('P-02: la baja revoca el compartimento y el número deja de enviar', async () => {
  const b = banco();
  await alta(b);
  await b.bsp.baja('waba_restaurante', 'el cliente se fue');
  assert.equal(await b.app.boveda.lee('waba_restaurante'), undefined);
  assert.deepEqual(b.sim.suscritas(), [], 'se desuscribió con el token verdadero antes de borrar');
  const r = await b.app.graph.enviaMensaje('pn_restaurante', {});
  assert.ok(!r.ok, 'sin compartimento no hay envío');
  assert.equal((await b.custodio.estado()).compartimentos, 0);
  assert.ok((await b.custodio.aperturas('waba:waba_restaurante')).some((x) => x.operacion === 'revoca'));
});

test('P-02: la referencia del canje vence; la app no puede meter un token ni usar uno en claro', async () => {
  const b = banco();
  const s = b.sim.signup({ wabaId: 'waba_x', businessId: 'bm_x', phoneNumberId: 'pn_x' });
  const canje = await b.app.bsp.canjeaCodigo(s.code);
  assert.ok(canje.ok && canje.token.startsWith('custodio:p:'));
  b.reloj.avanza(VIDA_REFERENCIA_CANJE_MS + 1);
  assert.equal((await b.app.bsp.suscribe('waba_x', canje.token)).ok, false, 'vencida no abre');
  await assert.rejects(b.app.boveda.guarda('waba_x', b.reales[0]!), /no recibe tokens/);
  assert.equal((await b.app.bsp.suscribe('waba_x', b.reales[0]!)).ok, false, 'un token en claro no es una referencia');
});

test('P-02: un sobre copiado al compartimento de otro cliente no abre', async () => {
  const compartimentos = compartimentosEnMemoria();
  const b = banco({ compartimentos });
  await alta(b);
  await alta(b, 'waba_tienda', 'pn_tienda');
  const delRestaurante = await compartimentos.lee('waba:waba_restaurante');
  await compartimentos.guarda('waba:waba_tienda', delRestaurante!);
  const r = await b.app.graph.enviaMensaje('pn_tienda', {});
  assert.ok(!r.ok, 'con el sobre ajeno, la tienda no envía en nombre del restaurante');
});

test('P-02: rotar la llave maestra: se despliega la nueva con la vieja, se recierra y la vieja ya no hace falta', async () => {
  const compartimentos = compartimentosEnMemoria();
  const v1 = llaves('v1');
  const b = banco({ compartimentos, ll: v1 });
  await alta(b);
  const v2: LlavesMaestras = { activa: 'v2', llaves: { ...v1.llaves, v2: llaveMaestraNueva() } };
  const rotando = creaCustodio({ llaves: v2, meta: b.meta, reloj: b.reloj, compartimentos });
  assert.deepEqual(await rotando.recierra(), { recerrados: 1, sinAbrir: [] });
  assert.equal((await compartimentos.lee('waba:waba_restaurante'))?.sobre?.v, 'v2');
  const soloV2 = creaCustodio({ llaves: { activa: 'v2', llaves: { v2: v2.llaves.v2! } }, meta: b.meta, reloj: b.reloj, compartimentos });
  assert.ok((await soloV2.para('app').graph.enviaMensaje('pn_restaurante', {})).ok);
  const soloV1 = creaCustodio({ llaves: v1, meta: b.meta, reloj: b.reloj, compartimentos });
  assert.equal((await soloV1.para('app').graph.enviaMensaje('pn_restaurante', {})).ok, false, 'la vieja sola ya no abre');
});

test('P-02: el token del usuario de sistema vence a los 60 días como mucho, con aviso una semana antes', async () => {
  const reloj = relojManual(INICIO);
  const meta = ladoMeta(reloj).meta;
  assert.throws(() => creaCustodio({ llaves: llaves(), meta, reloj, tokenSistemaVenceEn: INICIO + 90 * DIA }), /60 días/);
  const c = creaCustodio({ llaves: llaves(), meta, reloj, tokenSistemaVenceEn: INICIO + 60 * DIA });
  assert.equal((await c.estado()).tokenSistema?.aviso, false);
  reloj.avanza(54 * DIA);
  assert.deepEqual((await c.estado()).tokenSistema, { venceEn: INICIO + 60 * DIA, dias: 6, aviso: true });
});

function porHttp(o: { puerta?: boolean } = {}) {
  const b = banco(o);
  const credencial = aleatorioBase64url(32);
  const admin = aleatorioBase64url(32);
  const atiende = manejadorCustodio({ custodio: b.custodio, credenciales: { app: credencial }, admin });
  const respuestas: unknown[] = [];
  const fetch = async (url: string, init: { headers: Record<string, string>; body: string }) => {
    const r = await atiende({ ruta: new URL(url).pathname, autorizacion: init.headers.authorization ?? null, cuerpo: JSON.parse(init.body) });
    respuestas.push(r.cuerpo);
    return { status: r.status, json: async () => r.cuerpo };
  };
  const cliente = clienteDelCustodio({ url: 'https://custodio.ejemplo', credencial, fetch });
  const bsp = creaBsp({ graph: cliente.bsp, boveda: cliente.boveda, almacen: b.almacen, reloj: b.reloj, modalidad: 'tech_provider', pin: () => PIN });
  return { ...b, credencial, admin, atiende, respuestas, cliente, bspHttp: bsp };
}

test('P-02 por HTTP: alta, envío y baja desde la app; ninguna respuesta lleva un token', async () => {
  const h = porHttp();
  const s = h.sim.signup({ wabaId: 'waba_http', businessId: 'bm_http', phoneNumberId: 'pn_http' });
  const a = await h.bspHttp.completa({ inquilinoId: 'pyme_http', code: s.code, recibidoEn: s.recibidoEn, evento: leeEventoSignup(s.mensaje)!, perfil: restaurante, telefonoVisible: '' });
  assert.ok(!('rechazo' in a) && a.estado === 'falta_metodo_pago', JSON.stringify(a));
  assert.ok((await h.cliente.graph.enviaMensaje('pn_http', { text: { body: 'hola' } })).ok);
  await h.bspHttp.baja('waba_http', 'prueba');
  assert.equal((await h.cliente.graph.enviaMensaje('pn_http', {})).ok, false);
  assert.ok(!JSON.stringify(h.respuestas).includes(h.reales[0]!), 'el token no viajó a la app');
});

test('P-02 por HTTP: sin credencial, 401; la de la app no administra y la de administración no envía', async () => {
  const h = porHttp();
  assert.equal((await h.atiende({ ruta: '/v1/envia_mensaje', autorizacion: null, cuerpo: {} })).status, 401);
  assert.equal((await h.atiende({ ruta: '/v1/envia_mensaje', autorizacion: `Bearer ${h.credencial.slice(0, -1)}x`, cuerpo: {} })).status, 401);
  assert.equal((await h.atiende({ ruta: '/v1/aperturas', autorizacion: `Bearer ${h.credencial}`, cuerpo: {} })).status, 403);
  assert.equal((await h.atiende({ ruta: '/v1/envia_mensaje', autorizacion: `Bearer ${h.admin}`, cuerpo: { recurso: 'pn' } })).status, 403);
  assert.equal((await h.atiende({ ruta: '/v1/estado', autorizacion: `Bearer ${h.admin}`, cuerpo: {} })).status, 200);
  assert.equal((await h.atiende({ ruta: '/v1/constructor', autorizacion: `Bearer ${h.credencial}`, cuerpo: {} })).status, 404, 'solo operaciones propias, no las del prototipo');
  const g = await h.atiende({ ruta: '/v1/guarda', autorizacion: `Bearer ${h.credencial}`, cuerpo: { wabaId: 'w', referencia: 'EAAG-un-token-en-claro' } });
  assert.equal(g.status, 422);
  assert.throws(() => manejadorCustodio({ custodio: h.custodio, credenciales: { app: 'corta' } }), /32 caracteres/);
});

test('P-02 en el laboratorio: el custodio del proceso siembra los tokens del simulador y el primer envío los espera', async () => {
  const reloj = relojManual(INICIO);
  const m = ladoMeta(reloj);
  const f = custodioDelLaboratorio({ tokens: { pn_lab: 'token-del-simulador' }, meta: m.meta, reloj });
  assert.ok((await f.graph.enviaMensaje('pn_lab', { text: { body: 'hola' } })).ok, 'sin esperar a la siembra, este envío fallaba');
  assert.equal(m.envios[0]?.token, 'token-del-simulador');
  assert.equal(await f.boveda.lee('pn_lab'), undefined, 'lo sembrado no se lee como WABA');
});

test('P-02, condición 2 de la AISIA: el seudónimo lo calcula el custodio con su llave; la app no puede recalcularlo', async () => {
  const reloj = relojManual(INICIO);
  const meta = ladoMeta(reloj).meta;
  const c = creaCustodio({ llaves: llaves(), llaveSeudonimos: llaveMaestraNueva(), meta, reloj });
  const f = c.para('app');
  const uno = await f.seudonimo('pyme_a', '5212290000001');
  assert.match(uno, /^cliente:[0-9a-f]{8}$/);
  assert.equal(await f.seudonimo('pyme_a', '5212290000001'), uno, 'estable dentro del cliente');
  assert.notEqual(await f.seudonimo('pyme_b', '5212290000001'), uno, 'otro cliente, otro seudónimo (RF-137)');
  const otraLlave = creaCustodio({ llaves: llaves(), llaveSeudonimos: llaveMaestraNueva(), meta, reloj });
  assert.notEqual(await otraLlave.para('app').seudonimo('pyme_a', '5212290000001'), uno, 'sin la llave no se recalcula');
  await assert.rejects(creaCustodio({ llaves: llaves(), meta, reloj }).para('app').seudonimo('pyme_a', '1'), /llave de los seudónimos/);
  const reg = await c.aperturas('seudonimos:pyme_a');
  assert.equal(reg.length, 2);
  assert.ok(!JSON.stringify(await c.aperturas()).includes('5212290000001'), 'el registro no guarda el teléfono');
});

test('P-02: la cadena espera el seudónimo del custodio sin perder el orden, y sin custodio no anota el teléfono', async () => {
  const guardados: Array<{ seq: number; actor: string; ref: string }> = [];
  let suelta: (s: string) => void = () => undefined;
  const lento = new Promise<string>((r) => { suelta = r; });
  const traza = creaTrazabilidad({ eslabones: async () => [], guarda: async (e) => { guardados.push({ seq: e.seq, actor: e.actor, ref: e.ref }); }, llaveHuella: 'llave-de-huellas-prueba', reloj: () => INICIO, seudonimo: () => lento });
  const a = traza.registra('pyme_a', 'MENSAJE_ENTRANTE', 'wamid.1', {}, {}, traza.seudonimo('pyme_a', '5212290000001'));
  const b = traza.registra('pyme_a', 'MENSAJE_SALIENTE', 'wamid.2', {}, {}, 'bot');
  suelta('cliente:abcd1234');
  await Promise.all([a, b]);
  assert.deepEqual(guardados, [{ seq: 1, actor: 'cliente:abcd1234', ref: 'wamid.1' }, { seq: 2, actor: 'bot', ref: 'wamid.2' }]);
  const caida = creaTrazabilidad({ eslabones: async () => [], guarda: async (e) => { guardados.push({ seq: e.seq, actor: e.actor, ref: e.ref }); }, llaveHuella: 'llave-de-huellas-prueba', reloj: () => INICIO, seudonimo: async () => { throw new Error('el custodio no responde'); } });
  await caida.registra('pyme_b', 'MENSAJE_ENTRANTE', 'wamid.3', {}, {}, caida.seudonimo('pyme_b', '5212290000001'));
  assert.equal(guardados.at(-1)?.actor, 'cliente:sin-seudonimo');
});

const TEMPORAL = 'EAAG-temporal-del-numero-de-prueba';

test('P-02, puerta de prueba: cerrada por omisión; abierta, solo la administración siembra y el custodio envía con ese token', async () => {
  const cerrada = porHttp();
  const como = (h: ReturnType<typeof porHttp>, quien: string, op: string, cuerpo: unknown) => h.atiende({ ruta: `/v1/${op}`, autorizacion: `Bearer ${quien}`, cuerpo });
  const siembra = { wabaId: 'waba_prueba', phoneNumberId: 'pn_prueba', token: TEMPORAL };
  const r0 = await como(cerrada, cerrada.admin, 'siembra_prueba', siembra);
  assert.equal(r0.status, 422);
  assert.match(JSON.stringify(r0.cuerpo), /cerrada/);
  const h = porHttp({ puerta: true });
  assert.equal((await como(h, h.credencial, 'siembra_prueba', siembra)).status, 403, 'la app no siembra');
  const r = await como(h, h.admin, 'siembra_prueba', siembra);
  assert.equal(r.status, 200);
  assert.deepEqual(r.cuerpo, { valor: { compartimento: 'prueba:waba_prueba', venceEn: INICIO + DIA } });
  assert.ok((await h.cliente.graph.enviaMensaje('pn_prueba', { text: { body: 'hola' } })).ok);
  assert.equal(h.envios.at(-1)?.token, TEMPORAL, 'Meta recibe el token sembrado');
  assert.deepEqual((await como(h, h.admin, 'estado', {})).cuerpo, { valor: { compartimentos: 0, puertaDePrueba: true, pruebas: 1 } });
  const lista = (await h.custodio.aperturas()).map((a) => [a.operacion, a.solicitante]);
  assert.deepEqual(lista, [['siembra_prueba', 'admin'], ['envia_mensaje', 'app']]);
  assert.match(JSON.stringify((await como(h, h.admin, 'siembra_prueba', siembra)).cuerpo), /ya hay un token de prueba/);
  assert.match(JSON.stringify((await como(h, h.admin, 'siembra_prueba', { ...siembra, wabaId: 'otra' })).cuerpo), /otro compartimento/);
  assert.match(JSON.stringify((await como(h, h.admin, 'siembra_prueba', { ...siembra, wabaId: 'otra', token: 'custodio:p:x' })).cuerpo), /referencia/);
  assert.ok(!JSON.stringify(h.respuestas).includes(TEMPORAL), 'ninguna respuesta a la app lleva el token');
  assert.deepEqual((await como(h, h.admin, 'retira_prueba', { wabaId: 'waba_prueba' })).cuerpo, { valor: true });
  assert.equal((await h.cliente.graph.enviaMensaje('pn_prueba', {})).ok, false, 'retirado, ya no envía');
  assert.deepEqual((await h.custodio.estado()), { compartimentos: 0, puertaDePrueba: true });
});

test('P-02, puerta de prueba: abierta no entra ningún cliente real, y con uno guardado no se usa', async () => {
  const h = porHttp({ puerta: true });
  const a = await alta(h, 'waba_real', 'pn_real');
  assert.ok('rechazo' in a || a.estado !== 'falta_metodo_pago', 'el alta no termina');
  assert.equal(h.reales.length, 0, 'ni siquiera se le pidió el token a Meta');
  await assert.rejects(h.app.boveda.guarda('waba_real', 'custodio:p:algo'), /puerta de prueba/);
  assert.equal((await h.custodio.estado()).compartimentos, 0);
  const comp = compartimentosEnMemoria();
  const real = banco({ compartimentos: comp });
  assert.ok(!('rechazo' in (await alta(real))));
  const conPuerta = creaCustodio({ llaves: real.ll, meta: real.meta, reloj: real.reloj, compartimentos: comp, puertaDePrueba: true });
  await assert.rejects(conPuerta.siembraDePrueba('admin', 'waba_p', 'pn_p', TEMPORAL), /cliente real/);
});

test('P-02, puerta de prueba: lo sembrado vence a las 24 h, como el token temporal de Meta', async () => {
  const b = banco({ puerta: true });
  await b.custodio.siembraDePrueba('admin', 'waba_p', 'pn_p', TEMPORAL);
  b.reloj.avanza(DIA - 1);
  assert.ok((await b.app.graph.enviaMensaje('pn_p', {})).ok);
  b.reloj.avanza(2);
  assert.equal((await b.app.graph.enviaMensaje('pn_p', {})).ok, false, 'vencido, no envía');
  await b.custodio.siembraDePrueba('admin', 'waba_p', 'pn_p', 'EAAG-otro-temporal');
  assert.ok((await b.app.graph.enviaMensaje('pn_p', {})).ok, 'vencido el anterior, se siembra otro');
});
