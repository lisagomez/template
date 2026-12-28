/**
 * Modo agencia, fase 3: los traspasos los contesta el cliente desde su teléfono (TAR-38). Una prueba por requisito, de
 * RF-108 a RF-111, y las cuentas del horario con zona, que hasta esta fase eran un desfase fijo de −6 h.
 * El caso que pide el plan: un traspaso a las 3 a. m. dice a qué hora contestan, y sale un solo recordatorio, ninguno
 * si el dueño ya contestó.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosEnMemoria, cuandoAbre, dentroDeHorario, minutosDentro, siguienteApertura, validaHorario, type FranjaAtencion } from '../dist/index.js';
import { circuito, deLaAgencia, HORARIO_DIARIO } from './_ayuda.ts';

const CDMX = 'America/Mexico_City';
const DIARIO = HORARIO_DIARIO;
const LUNES_A_SABADO: FranjaAtencion[] = [{ dias: [1, 2, 3, 4, 5, 6], abre: '10:00', cierra: '19:00' }];
/** El martes 6 de octubre de 2026 a esa hora de la Ciudad de México (UTC−6, sin horario de verano). */
const martes = (hhmm: string) => Date.parse(`2026-10-06T${hhmm}:00-06:00`);
const MIN = 60_000;

/** El circuito empieza el lunes a las 12:00 de la Ciudad de México: dentro del horario de todos los clientes de aquí. */
async function agenciaConTraspasos(horario: FranjaAtencion[] = DIARIO, zona = CDMX) {
  const avisos = avisosEnMemoria();
  const x = await circuito({ avisos });
  await deLaAgencia(x.c, x.restaurante, { horario, zona });
  const traspaso = async (waId: string, nombre: string, texto = 'Quiero hablar con una persona') => {
    const cl = x.c.meta.cliente(x.restaurante.canal.phoneNumberId, waId, nombre);
    cl.escribe(texto);
    await x.c.asienta();
    return cl;
  };
  const casos = () => x.c.almacen.de(x.restaurante.id).lista('casos');
  return { ...x, avisos, traspaso, casos };
}

test('RF-108: el traspaso va al cliente y nunca a la agencia: ni su panel lo toma ni contesta, y el eco del dueño sí lo toma', async () => {
  const x = await agenciaConTraspasos();
  const cl = await x.traspaso('5222900040001', 'Rosa');
  const [caso] = await x.casos();
  assert.equal(caso?.estado, 'abierto');
  const conv = (await x.c.almacen.de(x.restaurante.id).lista('conversaciones'))[0]!;
  assert.equal(conv.estado, 'humano', 'el bot se calla en ese chat');
  assert.deepEqual(x.avisos.enviados.filter((a) => a.tipo === 'traspaso').map((a) => a.para), ['cliente'], 'el aviso va al cliente, no a la agencia');
  const tomar = await x.c.vendedor.panel.tomaCaso(x.restaurante.id, caso!.id);
  assert.equal(tomar.estado, 'TASK_STATE_REJECTED');
  assert.match(tomar.motivo ?? '', /RF-108/);
  const contestar = await x.c.vendedor.panel.responde(x.restaurante.id, conv.id, 'Soy de la agencia');
  assert.ok(!contestar.ok && /RF-108/.test(contestar.error));
  x.c.meta.duenoContesta(x.restaurante.canal.phoneNumberId, cl.waId, '¡Hola Rosa! Aquí Doña Chela, dime.');
  await x.c.asienta();
  const tomado = await x.c.almacen.de(x.restaurante.id).lee('casos', caso!.id);
  assert.deepEqual([tomado?.estado, tomado?.tomadoPor], ['tomado', 'eco'], 'contestar desde la app es tomar el caso');
});

test('RF-109: el cliente se entera fuera del chat, con el motivo y una referencia al contacto, sin texto de la conversación', async () => {
  const x = await agenciaConTraspasos();
  await x.traspaso('5222900040002', 'Rosa', 'Esto es una estafa, me cobraron doble el pedido');
  const [aviso] = x.avisos.enviados.filter((a) => a.tipo === 'traspaso');
  assert.ok(aviso, 'hubo aviso');
  assert.equal(aviso.para, 'cliente');
  assert.match(aviso.texto, /^Rosa \(…0002\) tiene una queja\./);
  assert.match(aviso.texto, /app de WhatsApp Business/);
  for (const prohibido of ['estafa', 'cobraron', '5222900040002']) assert.ok(!aviso.texto.includes(prohibido), `el aviso no lleva «${prohibido}»`);
  assert.ok((await x.casos())[0]?.avisadoEn, 'el caso dice cuándo se avisó');
});

test('RF-110: fuera del horario, quien escribe sabe a qué hora le contestan; dentro, no se le dice nada de eso', async () => {
  const x = await agenciaConTraspasos(DIARIO);
  x.c.reloj.fija(martes('03:00'));
  const madrugada = await x.traspaso('5222900040003', 'Beto');
  assert.match(madrugada.ultimo()!.resumen, /fuera de horario: te contestan hoy a partir de las 9:00\./);
  x.c.reloj.fija(martes('12:00'));
  const mediodia = await x.traspaso('5222900040004', 'Carla');
  assert.doesNotMatch(mediodia.ultimo()!.resumen, /fuera de horario/);

  const sabado = await agenciaConTraspasos(LUNES_A_SABADO);
  sabado.c.reloj.fija(Date.parse('2026-10-10T20:00:00-06:00'));
  assert.match((await sabado.traspaso('5222900040005', 'Dora')).ultimo()!.resumen, /te contestan el lunes a partir de las 10:00\./);

  // La zona es la del cliente: a las 9:30 de la Ciudad de México, en Tijuana son las 8:30 y todavía no abren.
  const tijuana = await agenciaConTraspasos(DIARIO, 'America/Tijuana');
  tijuana.c.reloj.fija(martes('09:30'));
  assert.match((await tijuana.traspaso('5222900040006', 'Eva')).ultimo()!.resumen, /te contestan hoy a partir de las 9:00\./);
});

test('RF-111: a los 15 minutos de horario sin respuesta sale un recordatorio, uno solo, y ninguno si el dueño contestó', async () => {
  const x = await agenciaConTraspasos(DIARIO);
  const recordatorios = () => x.avisos.enviados.filter((a) => a.tipo === 'recordatorio_traspaso').length;
  const en = async (t: number) => { x.c.reloj.fija(t); return (await x.c.vendedor.tic()).recordatorios; };

  x.c.reloj.fija(martes('10:00'));
  await x.traspaso('5222900040007', 'Fer');
  const contesta = await x.traspaso('5222900040008', 'Gil');
  await en(martes('10:05'));
  x.c.meta.duenoContesta(x.restaurante.canal.phoneNumberId, contesta.waId, 'Aquí estoy, Gil');
  await x.c.asienta();
  assert.equal(await en(martes('10:14')), 0);
  assert.equal(await en(martes('10:15')), 1, 'a los 15 minutos, el de Fer; el de Gil no, porque el dueño ya contestó');
  assert.equal(await en(martes('10:40')), 0, 'una sola vez');
  assert.equal(recordatorios(), 1);
  assert.match(x.avisos.enviados.find((a) => a.tipo === 'recordatorio_traspaso')!.texto, /Fer \(…0007\)/);

  // Al cierre: de 20:55 a 21:00 van 5 minutos; los otros 10 corren al abrir, a las 9:00 del día siguiente.
  x.c.reloj.fija(martes('20:55'));
  await x.traspaso('5222900040009', 'Hugo');
  assert.equal(await en(martes('21:30')), 0);
  assert.equal(await en(Date.parse('2026-10-07T09:09:00-06:00')), 0);
  assert.equal(await en(Date.parse('2026-10-07T09:10:00-06:00')), 1);
});

test('el horario con zona: dentro, siguiente apertura, minutos dentro y lo que no se acepta', () => {
  assert.equal(dentroDeHorario(CDMX, DIARIO, martes('08:59')), false);
  assert.equal(dentroDeHorario(CDMX, DIARIO, martes('09:00')), true);
  assert.equal(dentroDeHorario(CDMX, DIARIO, martes('21:00')), false, 'el cierre ya es fuera');
  assert.equal(siguienteApertura(CDMX, DIARIO, martes('03:00')), martes('09:00'));
  assert.equal(siguienteApertura(CDMX, DIARIO, martes('22:00')), Date.parse('2026-10-07T09:00:00-06:00'));
  assert.equal(minutosDentro(CDMX, DIARIO, martes('20:50'), Date.parse('2026-10-07T09:20:00-06:00')), 30);
  assert.equal(minutosDentro(CDMX, DIARIO, martes('10:00'), martes('10:00') + 15 * MIN), 15);
  // Tijuana cambia de horario el 1 de noviembre de 2026: el cálculo sigue a la zona, no a un desfase fijo.
  assert.equal(siguienteApertura('America/Tijuana', DIARIO, Date.parse('2026-11-01T03:00:00-08:00')), Date.parse('2026-11-01T09:00:00-08:00'));
  assert.equal(cuandoAbre(CDMX, LUNES_A_SABADO, Date.parse('2026-10-10T20:00:00-06:00')), 'el lunes a partir de las 10:00');
  assert.match(validaHorario('Mexico/Veracruz', DIARIO) ?? '', /zona horaria desconocida/);
  assert.match(validaHorario(CDMX, [{ dias: [5], abre: '20:00', cierra: '02:00' }]) ?? '', /no cruza la medianoche/);
  assert.match(validaHorario(CDMX, [{ dias: [7], abre: '09:00', cierra: '10:00' }]) ?? '', /de 0 \(domingo\) a 6/);
  assert.equal(validaHorario(CDMX, LUNES_A_SABADO), null);
});
