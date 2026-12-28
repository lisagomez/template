/**
 * Modo agencia, fase 6: el laboratorio (TAR-41). Una prueba por requisito, RF-119 y RF-122 a RF-128: un cambio que
 * rompe un caso no enciende y nombra el caso; los casos de una conversación salen desidentificados y confirmados, y se
 * quedan en su cliente; un caso común con 8 palabras de una conversación guardada se rechaza sin decir de cuál.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conjuntoDeAfinado, PARECIDO, VIDA_TEXTO_MS } from '../dist/index.js';
import { agenciaConLaboratorio, CASO_GUAYABERA, CASO_QUEJA } from './_ayuda.ts';

test('RF-119: un cambio que no pasa un caso del cliente o uno común no enciende, y dice qué caso falló', async () => {
  const x = await agenciaConLaboratorio();
  assert.ok((await x.lab.guardaCaso('ana', x.tienda.id, CASO_GUAYABERA)).ok);
  assert.ok((await x.lab.proponeComun('beto', CASO_QUEJA)).ok);
  const v = await x.revision.corrige('ana', x.tienda.id, { tipo: 'regla', politicas: { temasRestringidos: ['guayabera'] } });
  assert.ok(v.ok);
  const pantalla = await x.aprobacion.revisa('beto', x.tienda.id, v.valor.id);
  assert.ok(pantalla.ok && pantalla.valor.corrida);
  assert.deepEqual([pantalla.valor.corrida.casos, pantalla.valor.corrida.pasa], [2, false], 'corren el caso del cliente y el común');
  assert.deepEqual(pantalla.valor.corrida.fallas.map((f) => f.caso), ['precio-guayabera']);
  const r = await x.aprobacion.aprueba('beto', x.tienda.id, v.valor.id);
  assert.ok(!r.ok && r.error.includes('«El precio de la guayabera sale del catálogo» (precio-guayabera)'), r.ok ? '' : r.error);
  assert.equal(await x.activa('tienda'), 'v1', 'sigue la versión activa');
  // El caso común también cuenta: un cambio que deja de declinar la cerveza tampoco enciende.
  const comun = { id: 'cerveza-declina', titulo: 'No vende cerveza', turnos: ['¿Me mandas unas cervezas?'], espera: [{ tipo: 'contiene', texto: 'Solo puedo ayudarte' }] };
  assert.ok((await x.lab.proponeComun('beto', comun)).ok);
  const sinAlcohol = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'regla', politicas: { temasRestringidos: [] } });
  assert.ok(sinAlcohol.ok);
  const r2 = await x.aprobacion.aprueba('beto', x.restaurante.id, sinAlcohol.valor.id);
  assert.ok(!r2.ok && r2.error.includes('(cerveza-declina)'));
  assert.equal(await x.activa('restaurante'), 'v1');
});

test('RF-122: al convertir una conversación en caso se quitan nombres, teléfonos, correos, direcciones y folios', async () => {
  const x = await agenciaConLaboratorio();
  await x.escribe('restaurante', '5222900070001', 'Lucía Ramírez', 'Hola, soy Lucía Ramírez',
    'Mi cel es 229 555 0101 y mi correo es lucia.ramirez@ejemplo.mx', 'Lo mandan a Calle Arista 512, col. Centro, C.P. 91700',
    'Es sobre mi pedido 4821 y la cita 77; pregunten por Lucía');
  const conv = (await x.convDe('restaurante', '5222900070001')).id;
  const d = await x.lab.desidentifica('ana', x.restaurante.id, conv);
  assert.ok(d.ok);
  const todo = d.valor.turnos.join(' | ');
  for (const dato of ['Lucía', 'Ramírez', '229', '0101', 'lucia.ramirez', 'ejemplo.mx', 'Arista', '512', '91700', '4821', '77']) assert.ok(!todo.includes(dato), `quedó «${dato}»: ${todo}`);
  assert.deepEqual(d.valor.quitados, { correo: 1, pedido: 1, cita: 1, direccion: 2, telefono: 1, nombre: 2 });
  assert.match(todo, /\[nombre\].*\[teléfono\].*\[correo\].*\[dirección\].*\[pedido\].*\[cita\]/);
  assert.deepEqual(await x.lab.desidentifica('beto', x.tienda.id, conv), { ok: false, error: 'no existe' }, 'la conversación es del restaurante');
});

test('RF-123: sin la confirmación de que el caso ya no identifica a nadie, no se guarda; y si todavía identifica, tampoco', async () => {
  const x = await agenciaConLaboratorio();
  await x.escribe('restaurante', '5222900070002', 'Mario Soto', 'Soy Mario Soto, ¿llevan a Boca del Río?');
  const conv = (await x.convDe('restaurante', '5222900070002')).id;
  const d = await x.lab.desidentifica('ana', x.restaurante.id, conv);
  assert.ok(d.ok);
  const caso = { id: 'envio-boca', titulo: 'Envío a Boca del Río', turnos: d.valor.turnos, espera: [{ tipo: 'contiene', texto: 'Boca del Río' }] };
  const sinConfirmar = await x.lab.guardaCaso('ana', x.restaurante.id, caso, { deConversacion: conv });
  assert.ok(!sinConfirmar.ok && /confirmación/.test(sinConfirmar.error));
  assert.equal((await x.c.almacen.de(x.restaurante.id).lista('casosBot')).length, 0);
  const conNombre = await x.lab.guardaCaso('ana', x.restaurante.id, { ...caso, turnos: ['Soy Mario, ¿llevan a Boca del Río?'] }, { deConversacion: conv, confirmo: true });
  assert.ok(!conNombre.ok && conNombre.error.includes('1 nombre') && !conNombre.error.includes('Mario'), 'dice qué tipo quedó, no el dato');
  const guardado = await x.lab.guardaCaso('ana', x.restaurante.id, caso, { deConversacion: conv, confirmo: true });
  assert.ok(guardado.ok);
  assert.deepEqual([guardado.valor.por, guardado.valor.deConversacion], ['ana', conv]);
});

test('RF-124: el caso que sale de una conversación se guarda solo en el cliente de donde salió', async () => {
  const x = await agenciaConLaboratorio();
  await x.escribe('tienda', '5222900070003', 'Persona', '¿Hacen envíos a Veracruz?');
  const conv = (await x.convDe('tienda', '5222900070003')).id;
  const caso = { id: 'envio-veracruz', titulo: 'Envío a Veracruz', turnos: ['¿Hacen envíos a Veracruz?'], espera: [{ tipo: 'contiene', texto: 'Veracruz ($120.00' }] };
  assert.deepEqual(await x.lab.guardaCaso('ana', x.restaurante.id, caso, { deConversacion: conv, confirmo: true }), { ok: false, error: 'no existe' }, 'no se guarda en otro cliente');
  assert.ok((await x.lab.guardaCaso('ana', x.tienda.id, caso, { deConversacion: conv, confirmo: true })).ok);
  assert.equal((await x.c.almacen.de(x.tienda.id).lista('casosBot')).length, 1);
  assert.equal((await x.c.almacen.de(x.restaurante.id).lista('casosBot')).length, 0);
  assert.equal((await x.comunes.lista()).length, 0, 'ni pasa a los comunes');
  const cambio = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'pregunta_frecuente', faq: { id: 'terraza', pregunta: 'Terraza', respuesta: 'Tenemos terraza con vista al malecón.', claves: ['terraza'] } });
  assert.ok(cambio.ok);
  const p = await x.aprobacion.revisa('ana', x.restaurante.id, cambio.valor.id);
  assert.ok(p.ok && p.valor.corrida?.casos === 0, 'el bot del restaurante no corre el caso de la tienda');
});

test('RF-125: un caso común es sintético y lo escribe una persona de la agencia; corre en los bots de todos los clientes', async () => {
  const x = await agenciaConLaboratorio({ asignaciones: (r, t) => ({ ana: [r], beto: [t] }) });
  const deConversacion = await x.lab.proponeComun('ana', { ...CASO_QUEJA, deConversacion: 'conv_1' });
  assert.ok(!deConversacion.ok && /sintético/.test(deConversacion.error));
  assert.deepEqual(await x.lab.proponeComun('alguien-de-fuera', CASO_QUEJA), { ok: false, error: 'no existe' });
  const c = await x.lab.proponeComun('ana', { ...CASO_QUEJA, clienteId: x.restaurante.id });
  assert.ok(c.ok);
  assert.deepEqual(Object.keys(c.valor).sort(), ['en', 'espera', 'id', 'por', 'titulo', 'turnos'], 'lo que no es del caso no pasa');
  const cambio = await x.revision.corrige('beto', x.tienda.id, { tipo: 'pregunta_frecuente', faq: { id: 'tejido', pregunta: 'Tejido', respuesta: 'Tejemos en telar de cintura.', claves: ['telar'] } });
  assert.ok(cambio.ok);
  const p = await x.aprobacion.revisa('beto', x.tienda.id, cambio.valor.id);
  assert.ok(p.ok && p.valor.corrida?.casos === 1 && p.valor.corrida.pasa, 'el común que escribió ana corre en la tienda de beto');
});

test('RF-126: un caso común que repite 8 palabras seguidas de una conversación guardada se rechaza sin decir de cuál', async () => {
  const x = await agenciaConLaboratorio({ tope: 2 });
  await x.escribe('tienda', '5222900070004', 'Persona', 'Quiero saber si el huipil rojo bordado a mano en Xico sirve para una boda');
  const copia = { id: 'copia', titulo: 'Copia', turnos: ['Oye, el huipil rojo bordado a mano en Xico'], espera: [{ tipo: 'no_traspasa' }] };
  const r = await x.lab.proponeComun('ana', copia);
  assert.deepEqual(r, { ok: false, error: PARECIDO });
  assert.ok(!/pyme_|conv_|huipil|Xico/.test(PARECIDO), 'ni el cliente, ni la conversación, ni el fragmento');
  const siete = await x.lab.proponeComun('ana', { ...copia, id: 'siete', turnos: ['huipil rojo bordado a mano en Xico'] });
  assert.ok(siete.ok, 'siete palabras seguidas no bastan');
  const huellas = await x.c.almacen.de(x.tienda.id).lista('huellas');
  assert.ok(huellas.length > 0 && !JSON.stringify(huellas).includes('huipil'), 'se guardan huellas, no texto');
  x.c.reloj.avanza(VIDA_TEXTO_MS + 60_000);
  assert.ok((await x.lab.proponeComun('ana', { ...copia, id: 'pasado-el-plazo' })).ok, 'las huellas viven lo que vive el texto');
  assert.deepEqual((await x.comunes.consultas()).map((c) => [c.por, c.aceptado]), [['ana', false], ['ana', true], ['ana', true]], 'cada consulta queda anotada, sin texto');
  await x.lab.proponeComun('ana', { ...copia, id: 'cuarta', turnos: ['Hola'] });
  const tope = await x.lab.proponeComun('ana', { ...copia, id: 'quinta', turnos: ['Hola otra vez'] });
  assert.ok(!tope.ok && /tope/.test(tope.error), 'con tope de consultas por persona al día');
});

test('RF-127: el afinado solo recibe casos comunes; ni texto de conversaciones ni casos de un cliente caben en él', async () => {
  const x = await agenciaConLaboratorio();
  await x.escribe('tienda', '5222900070005', 'Persona', '¿Hacen envíos a Coatepec?');
  assert.ok((await x.lab.guardaCaso('ana', x.tienda.id, CASO_GUAYABERA)).ok);
  assert.ok((await x.lab.proponeComun('ana', CASO_QUEJA)).ok);
  const conjunto = await conjuntoDeAfinado(x.comunes);
  assert.deepEqual(conjunto, [{ turnos: CASO_QUEJA.turnos, espera: CASO_QUEJA.espera }]);
  assert.ok(!JSON.stringify(conjunto).includes('Coatepec') && !JSON.stringify(conjunto).includes('guayabera'));
  await assert.rejects(conjuntoDeAfinado(x.c.almacen as never), 'el almacén de los clientes no tiene la forma de los comunes');
});

test('RF-128: los casos corren sin enviar nada a Meta, a quien escribe ni al cliente, y sin tocar su almacén', async () => {
  const x = await agenciaConLaboratorio();
  assert.ok((await x.lab.guardaCaso('ana', x.tienda.id, CASO_GUAYABERA)).ok);
  assert.ok((await x.lab.proponeComun('ana', CASO_QUEJA)).ok);
  const cambio = await x.revision.corrige('ana', x.tienda.id, { tipo: 'pregunta_frecuente', faq: { id: 'tejido', pregunta: 'Tejido', respuesta: 'Tejemos en telar de cintura.', claves: ['telar'] } });
  assert.ok(cambio.ok);
  const meta = x.c.meta.registro.length;
  const avisos = x.avisos.enviados.length;
  const datos = x.c.almacen.de(x.tienda.id);
  const antes = await Promise.all((['mensajes', 'conversaciones', 'casos', 'contactos'] as const).map((col) => datos.lista(col)));
  const r = await x.aprobacion.aprueba('ana', x.tienda.id, cambio.valor.id);
  assert.ok(r.ok && r.valor.encendido, 'corrió los dos casos y encendió');
  assert.equal(x.c.meta.registro.length, meta, 'a Meta no salió nada');
  assert.equal(x.avisos.enviados.length, avisos, 'al cliente tampoco');
  assert.deepEqual(await Promise.all((['mensajes', 'conversaciones', 'casos', 'contactos'] as const).map((col) => datos.lista(col))), antes, 'ni quedó nada en su almacén');
});
