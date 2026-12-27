/**
 * Modo agencia, fase 4: lo que se guarda y lo que se borra (TAR-39). Una prueba por requisito, RF-129 a RF-136 y
 * RF-139, y la que pide el plan: con el reloj 31 días adelante no queda texto en ninguna colección y las cifras siguen.
 * Las dos cerraduras se prueban por separado: la vista que no devuelve lo vencido antes del barrido, y el barrido.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { avisosEnMemoria, conPlazos, creaAgencia, pideOlvido, validaVocabulario, anotaPreferencia, DIA, VIDA_TEXTO_MS } from '../dist/index.js';
import { circuito, compra, deLaAgencia } from './_ayuda.ts';

const VOCABULARIO = ['sin cebolla', 'salsa aparte', 'entrega a domicilio'];
const QUEJA = 'Esto es una estafa, me cobraron doble';

async function agenciaQueGuarda() {
  const avisos = avisosEnMemoria();
  const x = await circuito({ avisos });
  await deLaAgencia(x.c, x.restaurante, { vocabulario: VOCABULARIO });
  const escribe = async (waId: string, nombre: string, ...textos: string[]) => {
    const cl = x.c.meta.cliente(x.restaurante.canal.phoneNumberId, waId, nombre);
    for (const t of textos) { cl.escribe(t); await x.c.asienta(); }
    return cl;
  };
  const crudo = x.c.almacen.de(x.restaurante.id);
  const volcado = () => JSON.stringify(x.c.almacen.volcado().datos[x.restaurante.id]);
  return { ...x, avisos, escribe, crudo, volcado };
}

test('RF-129 y RF-130: con el reloj 31 días adelante no queda texto en ninguna colección, y las cifras siguen', async () => {
  const x = await agenciaQueGuarda();
  await x.escribe('5222900050001', 'Rosa', 'Hola, ¿qué tienen de comer hoy?', QUEJA);
  await x.escribe('5222900050002', 'Beto', '¿Abren el domingo?');
  x.c.meta.enviaHistorial(x.restaurante.canal.phoneNumberId, [{ waId: '5222900050003', mensajes: [{ de: '5222900050003', texto: 'Les encargué un pastel hace dos meses', hace: 60 * DIA }, { de: '5222900050003', texto: 'Gracias por el pastel de ayer', hace: DIA }] }]);
  await x.c.asienta();
  const cifras = async () => {
    const [mensajes, casos, conversaciones] = await Promise.all([x.crudo.lista('mensajes'), x.crudo.lista('casos'), x.crudo.lista('conversaciones')]);
    return { mensajes: mensajes.length, costo: mensajes.reduce((a, m) => a + (m.costoEstimadoMicros ?? 0), 0), motivos: casos.map((c) => c.motivo), conversaciones: conversaciones.length };
  };
  const antes = await cifras();
  assert.ok(x.volcado().includes('estafa') && x.volcado().includes('pastel de ayer'));
  const vista = conPlazos(x.c.almacen, x.c.reloj).de(x.restaurante.id);
  assert.ok(!JSON.stringify(await vista.lista('historial')).includes('hace dos meses'), 'lo del historial que ya tenía 60 días nunca se ve');

  x.c.reloj.avanza(VIDA_TEXTO_MS + DIA);
  const bandeja = await x.c.vendedor.panel.bandeja(x.restaurante.id);
  assert.ok(!JSON.stringify(bandeja).includes('estafa'), 'antes del barrido, la vista ya no devuelve el texto vencido');
  assert.ok(x.volcado().includes('estafa'), 'el texto sigue guardado hasta que pase el barrido');
  const { barrido } = await x.c.vendedor.tic();
  assert.ok(barrido.textos > 0);
  for (const frase of ['estafa', 'cobraron', 'comer hoy', 'domingo', 'pastel']) assert.ok(!x.volcado().includes(frase), `no queda «${frase}» en ninguna colección`);
  assert.ok((await x.crudo.lista('mensajes')).every((m) => m.resumen === ''));
  assert.deepEqual(await cifras(), antes, 'conteos, costos, motivos y conversaciones siguen');
  assert.deepEqual((await x.c.vendedor.tic()).barrido.textos, 0, 'un segundo barrido no encuentra nada');
});

test('RF-131 y RF-132: la ficha guarda nombre, preferencias de su lista y el último pedido; lo demás no cabe', async () => {
  const x = await agenciaQueGuarda();
  await x.escribe('5222900050004', 'Carla', 'Quiero tacos sin cebolla, soy diabética y mi tarjeta es 4152 3131 0000 1234');
  const { cta } = await compra(x, 'restaurante', '5222900050004', [{ retailerId: 'tacos-pastor', cantidad: 1 }]);
  assert.ok(cta);
  const ficha = await x.crudo.lee('contactos', '5222900050004');
  assert.equal(ficha?.nombre, 'Carla');
  assert.deepEqual(ficha?.preferencias, ['sin cebolla'], 'solo lo que está en la lista del cliente');
  assert.equal(ficha?.ultimo?.tipo, 'pedido');
  const texto = JSON.stringify(ficha);
  for (const prohibido of ['diabét', '4152', 'tarjeta', 'tacos']) assert.ok(!texto.includes(prohibido), `la ficha no lleva «${prohibido}»`);
  assert.deepEqual(Object.keys(ficha!).filter((k) => !['waId', 'nombre', 'creadoEn', 'ultimoMensajeEn', 'avisoPrivacidadEn', 'optIn', 'preferencias', 'ultimo'].includes(k)), [], 'ningún campo fuera de la ficha');
  const r = anotaPreferencia(ficha!, 'soy diabética', VOCABULARIO);
  assert.ok(!r.ok && /no está en el vocabulario/.test(r.error), 'lo que proponga el bot fuera de la lista no se guarda');

  const agencia = creaAgencia({ bsp: {} as never, almacen: x.c.almacen, reloj: x.c.reloj, modelo: { simulado: true }, vigilancia: x.c.vendedor.vigilancia });
  for (const mala of [['sin azúcar', 'diabético'], ['paga con CLABE'], ['tarjeta 4152 3131 0000 1234'], ['menú vegano', 'católico']]) {
    const v = await agencia.registraVocabulario(x.restaurante.id, mala);
    assert.ok(!v.ok && /RF-132/.test(v.error), mala.join());
  }
  assert.ok((await agencia.registraVocabulario(x.restaurante.id, ['sin cebolla', 'para llevar'])).ok);
  assert.equal(validaVocabulario([]), 'el vocabulario necesita al menos una preferencia');
});

test('RF-133: la ficha se borra a los 6 meses sin escribir; la vista la oculta antes del barrido', async () => {
  const x = await agenciaQueGuarda();
  await x.escribe('5222900050005', 'Dora', 'Hola, sin cebolla por favor');
  await x.escribe('5222900050006', 'Eli', 'Hola');
  x.c.reloj.avanza(150 * DIA);
  await x.escribe('5222900050006', 'Eli', 'Sigo aquí, con salsa aparte');
  x.c.reloj.avanza(40 * DIA);
  const vista = conPlazos(x.c.almacen, x.c.reloj).de(x.restaurante.id);
  assert.equal(await vista.lee('contactos', '5222900050005'), undefined, 'a los 190 días, la ficha de Dora ya no se ve');
  assert.ok(await x.crudo.lee('contactos', '5222900050005'), 'aunque el barrido no haya corrido');
  assert.equal((await x.c.vendedor.tic()).barrido.fichas, 1);
  assert.equal(await x.crudo.lee('contactos', '5222900050005'), undefined);
  assert.deepEqual((await x.crudo.lee('contactos', '5222900050006'))?.preferencias, ['salsa aparte'], 'la de Eli, que escribió hace 40 días, sigue');
  await x.escribe('5222900050005', 'Dora', 'Hola de nuevo');
  assert.equal((await x.crudo.lee('contactos', '5222900050005'))?.preferencias, undefined, 'si vuelve, empieza de cero');
});

test('RF-134 y RF-135: el pedido de olvido borra la ficha y el texto de sus mensajes, y se le confirma al cliente', async () => {
  const x = await agenciaQueGuarda();
  const rosa = await x.escribe('5222900050007', 'Rosa', 'Hola, sin cebolla', QUEJA);
  await x.escribe('5222900050008', 'Beto', 'Quiero salsa aparte');
  x.c.meta.duenoContesta(x.restaurante.canal.phoneNumberId, rosa.waId, 'Rosa, ya lo reviso');
  await x.c.asienta();
  rosa.escribe('Por favor olvídame, borra mis datos');
  await x.c.asienta();
  assert.equal(await x.crudo.lee('contactos', rosa.waId), undefined, 'la ficha no está, ni se volvió a guardar');
  const suyos = (await x.crudo.lista('mensajes')).filter((m) => m.waId === rosa.waId && m.direccion === 'entrante');
  assert.ok(suyos.length >= 3 && suyos.every((m) => m.resumen === ''), 'el texto de sus mensajes, también el del pedido de olvido');
  assert.ok((await x.crudo.lista('casos')).every((c) => c.detalle === ''), 'el caso sigue, sin su texto');
  for (const frase of ['estafa', 'olvídame']) assert.ok(!x.volcado().includes(frase), frase);
  assert.match(rosa.ultimo()!.resumen, /borró tus datos/);
  const [aviso] = x.avisos.enviados.filter((a) => a.tipo === 'olvido');
  assert.equal(aviso?.para, 'cliente');
  assert.match(aviso!.texto, /…0007/);
  assert.ok(!aviso!.texto.includes(rosa.waId) && !aviso!.texto.includes('Rosa'), 'la constancia no lleva el número ni el nombre');
  assert.deepEqual((await x.crudo.lee('contactos', '5222900050008'))?.preferencias, ['salsa aparte'], 'lo de otro contacto no se toca');
  for (const si of ['olvídame', 'Olvídenme por favor', 'borra mis datos', 'quiero que eliminen mis datos', 'no guardes mis datos']) assert.equal(pideOlvido(si), true, si);
  for (const no of ['se me olvidó la dirección', 'no se te olvide mi pedido', 'borra el pedido']) assert.equal(pideOlvido(no), false, no);
});

test('RF-136: la ficha de un contacto vive en el bot del cliente donde se creó', async () => {
  const x = await agenciaQueGuarda();
  await deLaAgencia(x.c, x.tienda, { vocabulario: ['envolver para regalo'] });
  await x.escribe('5222900050009', 'Fer', 'Hola, sin cebolla');
  const enTienda = x.c.meta.cliente(x.tienda.canal.phoneNumberId, '5222900050009', 'Fer');
  enTienda.escribe('Lo quiero envolver para regalo, sin cebolla');
  await x.c.asienta();
  assert.deepEqual((await x.crudo.lee('contactos', '5222900050009'))?.preferencias, ['sin cebolla']);
  assert.deepEqual((await x.c.almacen.de(x.tienda.id).lee('contactos', '5222900050009'))?.preferencias, ['envolver para regalo'], 'la tienda no ve la del restaurante, ni guarda lo que no es de su lista');
});

test('RF-139: el primer mensaje de cada conversación dice que contesta el asistente automático del negocio', async () => {
  const x = await agenciaQueGuarda();
  const asistente = /^Te contesta el asistente automático de La Parroquia de Doña Chela\./;
  const cl = await x.escribe('5222900050010', 'Gil', 'Hola');
  assert.match(cl.ultimo()!.resumen, asistente);
  cl.escribe('¿Tienen menú del día?');
  await x.c.asienta();
  assert.doesNotMatch(cl.ultimo()!.resumen, asistente, 'dentro de la misma conversación, no se repite');
  x.c.reloj.avanza(25 * 3_600_000);
  cl.escribe('Hola otra vez');
  await x.c.asienta();
  assert.match(cl.ultimo()!.resumen, asistente, 'con la ventana de 24 h cerrada empieza otra conversación');
  const laboratorio = x.c.meta.cliente(x.tienda.canal.phoneNumberId, '5222900050011', 'Hugo');
  laboratorio.escribe('Hola');
  await x.c.asienta();
  assert.doesNotMatch(laboratorio.ultimo()!.resumen, /asistente automático/, 'la pyme del laboratorio, fuera de la agencia, queda como estaba');
});
