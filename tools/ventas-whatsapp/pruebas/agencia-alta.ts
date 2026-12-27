/**
 * Modo agencia, fase 2: el alta del cliente y el encendido de su bot (TAR-37). Una prueba por requisito, de RF-97 a
 * RF-107, y la que pide el plan: un cliente sin contrato no enciende y dice qué le falta.
 * El alta entra por donde entra un cliente: la liga de la agencia, la ventana de Meta simulada y `bsp.recibe`. Lo que
 * pasa con el bot encendido (cupo, falta de pago, pausa) entra por el circuito del laboratorio.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import {
  almacenEnMemoria, avisosEnMemoria, bovedaEnMemoria, creaAgencia, creaBsp, creaVigilancia, relojManual,
  DIA, LIMITE_ALTAS_META, TARJETA_LABORATORIO, type Constancia,
} from '../dist/index.js';
import { creaMetaBspSimulada } from '../dist/simulador/index.js';
import { restaurante } from '../dist/laboratorio/index.js';
import { circuito, compra, deLaAgencia } from './_ayuda.ts';

const INICIO = Date.parse('2026-10-05T18:00:00Z');
const META = 'https://www.facebook.com';
const huella = (documento: string) => createHash('sha256').update(documento).digest('hex');
const ANA = 'Ana, de la agencia';
const NOMBRA = { asistenteIA: true, revisionAgencia: true, fichaPorContacto: true };
const CDMX = 'America/Mexico_City';
const HORARIO = [{ dias: [1, 2, 3, 4, 5, 6], abre: '09:00', cierra: '20:00' }];

/** Una agencia sobre un BSP que opera a otros como Solution Partner: así se ve que la modalidad es por cliente. */
function agencia(o: { modelo?: { simulado: boolean }; compromiso?: Constancia } = {}) {
  const reloj = relojManual(INICIO);
  const meta = creaMetaBspSimulada({ reloj });
  let canjes = 0;
  const graph = { ...meta.graph, canjeaCodigo: async (code: string) => { canjes++; return meta.graph.canjeaCodigo(code); } };
  const almacen = almacenEnMemoria();
  const bsp = creaBsp({
    graph, boveda: bovedaEnMemoria(), almacen, reloj, modalidad: 'solution_partner', lineaCredito: { id: 'linea_lab', monedaPreferida: 'USD' },
    pin: () => '246801', secretoLigas: 'secreto-de-ligas-de-la-agencia', limiteAltas: LIMITE_ALTAS_META, portafolioAgencia: 'bm_agencia',
  });
  const avisos = avisosEnMemoria();
  const vigilancia = creaVigilancia({ almacen, reloj, tarjeta: TARJETA_LABORATORIO, avisos });
  const ag = creaAgencia({ bsp, almacen, reloj, modelo: o.modelo ?? { simulado: true }, vigilancia, ...(o.compromiso ? { compromisoNoEntrenar: o.compromiso } : {}) });
  /** El alta de un cliente por el camino de la agencia: su liga, la ventana de Meta y lo que manda nuestra página. */
  async function alta(id: string, giro = 'restaurante', s: { businessId?: string; phoneNumberId?: string; wabaId?: string; coexistencia?: boolean } = {}) {
    const l = await ag.solicitaAlta(id, giro);
    if (!l.ok) return { rechazo: l.error };
    const v = meta.signup({ wabaId: `waba_${id}`, businessId: `bm_${id}`, phoneNumberId: `pn_${id}`, coexistencia: true, ...s });
    return bsp.recibe({ liga: l.valor.liga, code: v.code, origen: META, mensaje: v.mensaje, perfil: restaurante, telefonoVisible: '+52 229 100 0001' });
  }
  const listo = async (id: string) => {
    assert.ok((await ag.registraContrato(id, { por: ANA, huella: huella(`contrato ${id}`) })).ok);
    assert.ok((await ag.registraAvisoPrivacidad(id, { por: ANA, huella: huella(`aviso ${id}`) }, NOMBRA)).ok);
    assert.ok((await ag.registraHorario(id, CDMX, HORARIO)).ok);
  };
  return { reloj, meta, bsp, almacen, avisos, ag, alta, listo, canjes: () => canjes };
}

const rechazo = (r: unknown) => (r && typeof r === 'object' && 'rechazo' in r ? String((r as { rechazo: string }).rechazo) : '');

test('RF-97: cada cliente con su portafolio, su cuenta y su número; ni el de la agencia ni el de otro, ni uno del pool', async () => {
  const x = agencia();
  assert.equal(rechazo(await x.alta('cli_a')), '');
  const antes = x.canjes();
  assert.match(rechazo(await x.alta('cli_b', 'tienda', { businessId: 'bm_cli_a' })), /portafolio ya es de otro cliente/);
  assert.match(rechazo(await x.alta('cli_c', 'tienda', { businessId: 'bm_agencia' })), /portafolio de la agencia/);
  assert.match(rechazo(await x.alta('cli_d', 'tienda', { phoneNumberId: 'pn_cli_a' })), /número ya es de otro cliente/);
  assert.match(rechazo(await x.alta('cli_e', 'tienda', { wabaId: 'waba_cli_a' })), /otra pyme/);
  assert.equal(x.canjes(), antes, 'ningún rechazo llegó a canjear el código');
  const l = await x.ag.solicitaAlta('cli_f', 'tienda');
  assert.ok(l.ok);
  const pool = await x.bsp.reservaNumero(l.valor.liga, 'renta');
  assert.ok(!pool.ok && /no sale del pool/.test(pool.error));
});

test('RF-98: el cliente de la agencia es Tech Provider aunque el BSP opere a otros como Solution Partner; su tarjeta no lo enciende', async () => {
  const x = agencia();
  const a = await x.alta('cli_a');
  assert.ok(!('rechazo' in a));
  assert.equal(a.modalidad, 'tech_provider');
  assert.ok(!a.pasos.some((p) => p.paso === 'compartir_credito'), 'no se comparte la línea de crédito: Meta le cobra al cliente');
  assert.equal(a.estado, 'falta_metodo_pago');
  const v = x.meta.signup({ wabaId: 'waba_pyme', businessId: 'bm_pyme', phoneNumberId: 'pn_pyme' });
  const otra = await x.bsp.recibe({ liga: x.bsp.ligaDeAlta('pyme_x'), code: v.code, origen: META, mensaje: v.mensaje, perfil: restaurante, telefonoVisible: '' });
  assert.ok(!('rechazo' in otra) && otra.modalidad === 'solution_partner' && otra.pasos.some((p) => p.paso === 'compartir_credito'), 'la pyme fuera de la agencia sigue con la modalidad del BSP');
  await x.bsp.confirmaMetodoPago(a.wabaId);
  const i = await x.almacen.inquilino('cli_a');
  assert.equal(i?.agencia?.metodoPago, true);
  assert.equal(i?.estado, 'pausado', 'poner la tarjeta no enciende el bot: eso lo decide la lista de requisitos');
});

test('RF-99: salud, finanzas y alcohol no se dan de alta, y un giro fuera de la lista tampoco', async () => {
  const x = agencia();
  for (const giro of ['salud', 'finanzas', 'alcohol']) {
    const r = await x.ag.solicitaAlta(`cli_${giro}`, giro);
    assert.ok(!r.ok && r.error.includes(giro) && /RF-99/.test(r.error), giro);
  }
  const libre = await x.ag.solicitaAlta('cli_clinica', 'clínica');
  assert.ok(!libre.ok && /no reconocido/.test(libre.error), 'un texto libre no esquiva la lista');
  assert.deepEqual(await x.bsp.altas(), [], 'sin liga no hay alta');
});

test('RF-100: sin la app de WhatsApp Business en coexistencia no enciende, y dice que los traspasos no tendrían dónde contestarse', async () => {
  const x = agencia();
  await x.alta('cli_a', 'restaurante', { coexistencia: false });
  await x.listo('cli_a');
  const r = await x.ag.enciende('cli_a', ANA);
  assert.ok(!r.ok && 'faltan' in r);
  assert.deepEqual(r.faltan.map((f) => f.requisito), ['coexistencia']);
  assert.match(r.faltan[0]!.motivo, /los traspasos no tendrían dónde contestarse/);
});

test('RF-101: un cliente sin contrato no enciende y dice qué le falta; con el contrato, enciende', async () => {
  const x = agencia();
  await x.alta('cli_a');
  assert.ok((await x.ag.registraAvisoPrivacidad('cli_a', { por: ANA, huella: huella('aviso') }, NOMBRA)).ok);
  assert.ok((await x.ag.registraHorario('cli_a', CDMX, HORARIO)).ok);
  const r = await x.ag.enciende('cli_a', ANA);
  assert.ok(!r.ok && 'faltan' in r);
  assert.deepEqual(r.faltan.map((f) => f.requisito), ['contrato']);
  const i = await x.almacen.inquilino('cli_a');
  assert.equal(i?.estado, 'pausado');
  assert.match(i?.motivoPausa ?? '', /contrato de encargado/, 'el cliente dice qué le falta');
  const mala = await x.ag.registraContrato('cli_a', { por: ANA, huella: 'contrato.pdf' });
  assert.ok(!mala.ok && /SHA-256/.test(mala.error), 'se guarda la huella, nunca el documento');
  assert.ok((await x.ag.registraContrato('cli_a', { por: ANA, huella: huella('contrato') })).ok);
  assert.deepEqual(await x.ag.enciende('cli_a', ANA), { ok: true });
  const encendido = await x.almacen.inquilino('cli_a');
  assert.equal(encendido?.estado, 'activo');
  assert.equal(encendido?.agencia?.encendido?.por, ANA);
  assert.equal(encendido?.agencia?.contrato?.huella, huella('contrato'));
});

test('RF-102: el aviso de privacidad se registra solo si nombra al asistente con IA, la revisión de la agencia y la ficha', async () => {
  const x = agencia();
  await x.alta('cli_a');
  const r = await x.ag.registraAvisoPrivacidad('cli_a', { por: ANA, huella: huella('aviso') }, { ...NOMBRA, fichaPorContacto: false });
  assert.ok(!r.ok && /fichaPorContacto/.test(r.error));
  assert.ok((await x.ag.registraContrato('cli_a', { por: ANA, huella: huella('contrato') })).ok);
  assert.ok((await x.ag.registraHorario('cli_a', CDMX, HORARIO)).ok);
  const e = await x.ag.enciende('cli_a', ANA);
  assert.ok(!e.ok && 'faltan' in e && e.faltan.map((f) => f.requisito).join() === 'aviso_privacidad');
});

test('RF-157: sin el horario de atención declarado, con su zona, el bot no enciende', async () => {
  const x = agencia();
  await x.alta('cli_a');
  assert.ok((await x.ag.registraContrato('cli_a', { por: ANA, huella: huella('contrato') })).ok);
  assert.ok((await x.ag.registraAvisoPrivacidad('cli_a', { por: ANA, huella: huella('aviso') }, NOMBRA)).ok);
  const r = await x.ag.enciende('cli_a', ANA);
  assert.ok(!r.ok && 'faltan' in r);
  assert.deepEqual(r.faltan.map((f) => f.requisito), ['horario']);
  assert.match((await x.almacen.inquilino('cli_a'))?.motivoPausa ?? '', /horario de atención/, 'dice qué le falta');
  const mala = await x.ag.registraHorario('cli_a', 'Mexico/Veracruz', HORARIO);
  assert.ok(!mala.ok && /zona horaria desconocida/.test(mala.error));
  assert.ok((await x.ag.registraHorario('cli_a', 'America/Tijuana', HORARIO)).ok);
  assert.equal((await x.almacen.inquilino('cli_a'))?.zonaHoraria, 'America/Tijuana', 'la zona del horario pasa a ser la del cliente');
  assert.deepEqual(await x.ag.enciende('cli_a', ANA), { ok: true });
});

test('RF-103: con el modelo real, ningún bot enciende sin el compromiso de no entrenar del proveedor', async () => {
  const sin = agencia({ modelo: { simulado: false } });
  await sin.alta('cli_a');
  await sin.listo('cli_a');
  const r = await sin.ag.enciende('cli_a', ANA);
  assert.ok(!r.ok && 'faltan' in r && r.faltan.map((f) => f.requisito).join() === 'compromiso_no_entrenar');
  const con = agencia({ modelo: { simulado: false }, compromiso: { por: 'el laboratorio', en: INICIO, huella: huella('compromiso del proveedor') } });
  await con.alta('cli_a');
  await con.listo('cli_a');
  assert.deepEqual(await con.ag.enciende('cli_a', ANA), { ok: true });
});

test('RF-104: con 10 altas en 7 días móviles no se intenta otra (ni se canjea el código) y se dice cuándo se libera el lugar', async () => {
  const x = agencia();
  for (let n = 0; n < 10; n++) { assert.equal(rechazo(await x.alta(`cli_${n}`)), '', `alta ${n}`); x.reloj.avanza(3_600_000); }
  const r = await x.ag.solicitaAlta('cli_10', 'tienda');
  const libera = new Date(INICIO + 7 * DIA).toISOString();
  assert.ok(!r.ok && r.error.includes(libera), r.ok ? '' : r.error);
  const v = x.meta.signup({ wabaId: 'waba_cli_10', businessId: 'bm_cli_10', phoneNumberId: 'pn_cli_10', coexistencia: true });
  const directo = await x.bsp.recibe({ liga: x.bsp.ligaDeAlta('cli_10', { agencia: true }), code: v.code, origen: META, mensaje: v.mensaje, perfil: restaurante, telefonoVisible: '' });
  assert.match(rechazo(directo), /RF-104/);
  assert.equal(x.canjes(), 10, 'la undécima no llegó a canjear el código');
  assert.deepEqual(await x.bsp.lugaresDeAlta(), { libres: 0, siguienteEn: INICIO + 7 * DIA });
  x.reloj.avanza(INICIO + 7 * DIA - x.reloj());
  assert.equal((await x.bsp.lugaresDeAlta()).libres, 1, 'a los 7 días de la primera se libera un lugar');
  assert.ok((await x.ag.solicitaAlta('cli_10', 'tienda')).ok);
});

/** Mensajes de servicio que el bot ya mandó este mes (para no escribir 800 en la prueba). */
async function yaEnvio(c: Awaited<ReturnType<typeof circuito>>['c'], inquilinoId: string, cuantos: number) {
  const datos = c.almacen.de(inquilinoId);
  for (let n = 0; n < cuantos; n++) {
    await datos.guarda('mensajes', `wamid.previo.${n}`, { wamid: `wamid.previo.${n}`, conversacionId: 'conv_previa', waId: '5222900000000', direccion: 'saliente', autor: 'agente', tipo: 'texto', resumen: '', instante: c.reloj(), costoEstimadoMicros: 0, categoria: 'service' });
  }
}

test('RF-105: sin método de pago, al 80 % del cupo se avisa al cliente y a la agencia, una vez al mes; con método de pago, no', async () => {
  const avisos = avisosEnMemoria();
  const { c, restaurante: r, tienda: t } = await circuito({ avisos });
  await deLaAgencia(c, r, { metodoPago: false });
  await deLaAgencia(c, t, { metodoPago: true });
  for (const i of [r, t]) await yaEnvio(c, i.id, 795);
  for (const i of [r, t]) {
    const cl = c.meta.cliente(i.canal.phoneNumberId, '5222900011111', 'Rosa');
    for (const texto of ['Hola', '¿Qué venden?', '¿A qué hora abren?', 'Gracias', 'Hola otra vez', '¿Tienen envío?']) { cl.escribe(texto); await c.asienta(); }
  }
  const cupo = avisos.enviados.filter((a) => a.tipo === 'cupo_80');
  assert.deepEqual(cupo.map((a) => `${a.para}:${a.inquilinoId}`), [`cliente:${r.id}`, `agencia:${r.id}`], 'solo el cliente sin método de pago, y un aviso por destino');
  assert.match(cupo[0]!.texto, /lleva 800 de 1000/);
  assert.ok(!cupo[0]!.texto.includes('5222900011111'), 'el aviso no lleva el teléfono de quien escribe');
});

test('RF-106: si Meta deja de entregar por falta de pago, el bot se pausa y no sale nada más, llegue el rechazo en la respuesta o por webhook', async () => {
  const avisos = avisosEnMemoria();
  const { c, restaurante: r, tienda: t } = await circuito({ avisos });
  for (const [i, via] of [[r, 'respuesta'], [t, 'webhook']] as const) {
    await deLaAgencia(c, i, { metodoPago: false });
    c.meta.metodoPago(i.canal.phoneNumberId, via);
    c.meta.gastaCupo(i.canal.phoneNumberId, 1_000);
    const cl = c.meta.cliente(i.canal.phoneNumberId, '5222900022222', 'Luis');
    const cuenta = () => c.meta.registro.filter((e) => e.tipo === 'rechazo' && e.detalle.includes('131042')).length;
    const antes = cuenta();
    cl.escribe('Hola');
    await c.asienta();
    const primerTurno = cuenta() - antes;
    assert.ok(primerTurno >= 1, `${via}: Meta rechazó por falta de pago`);
    // Por respuesta se sabe al instante y no sale nada más del mismo turno; por webhook se sabe después.
    if (via === 'respuesta') assert.equal(primerTurno, 1, 'tras el rechazo no sale el resto del turno');
    for (const texto of ['¿Siguen ahí?', '¿Hola?']) { cl.escribe(texto); await c.asienta(); }
    assert.equal(cuenta() - antes, primerTurno, `${via}: ni reintento ni mensaje siguiente`);
    const pausado = await c.almacen.inquilino(i.id);
    assert.equal(pausado?.estado, 'pausado', via);
    assert.equal(pausado?.agencia?.pausa?.motivo, 'falta_de_pago', via);
    assert.equal(cl.ultimo(), undefined, `${via}: al cliente no le llegó nada`);
  }
});

test('RF-106: con la pausa por falta de pago tampoco sale lo que no es respuesta, como el aviso de un pago que llega después', async () => {
  const x = await circuito();
  const { c, tienda: t } = x;
  await deLaAgencia(c, t, { metodoPago: false });
  const { cl, cta } = await compra(x, 'tienda', '5222800030001', [{ retailerId: 'aretes-filigrana', cantidad: 1 }]);
  c.meta.metodoPago(t.canal.phoneNumberId, 'respuesta');
  c.meta.gastaCupo(t.canal.phoneNumberId, 1_000);
  cl.escribe('¿Ya quedó?');
  await c.asienta();
  assert.equal((await c.almacen.inquilino(t.id))?.agencia?.pausa?.motivo, 'falta_de_pago');
  const cuenta = () => c.meta.registro.filter((e) => e.tipo === 'rechazo' && e.detalle.includes('131042')).length;
  const antes = cuenta();
  await c.procesador.paga(c.procesador.ligaDeUrl((cta.mensaje as { url: string }).url)!.id);
  await c.asienta();
  assert.equal(cuenta(), antes, 'el aviso del pago no se intentó');
  const bitacora = await c.almacen.de(t.id).lista('bitacora');
  assert.ok(bitacora.some((b) => b.tipo === 'sin_envio' && /RF-106/.test(b.detalle)));
});

test('RF-107: cuando se pausa el bot de un cliente, se le avisa que conteste desde su teléfono', async () => {
  const x = agencia();
  await x.alta('cli_a');
  await x.listo('cli_a');
  assert.deepEqual(await x.ag.enciende('cli_a', ANA), { ok: true });
  assert.ok((await x.ag.pausa('cli_a', ANA, 'el cliente pidió revisar sus precios')).ok);
  const i = await x.almacen.inquilino('cli_a');
  assert.equal(i?.estado, 'pausado');
  const pausa = x.avisos.enviados.filter((a) => a.tipo === 'pausa');
  assert.deepEqual(pausa.map((a) => a.para), ['cliente', 'agencia']);
  assert.match(pausa[0]!.texto, /contesta a tus clientes desde la app de WhatsApp Business de tu teléfono/);
  assert.deepEqual(await x.ag.enciende('cli_a', ANA), { ok: true }, 'se vuelve a encender a mano, con los requisitos revisados otra vez');
  assert.equal((await x.ag.pausa('pyme_que_no_es_de_la_agencia', ANA, 'x')).ok, false);
});
