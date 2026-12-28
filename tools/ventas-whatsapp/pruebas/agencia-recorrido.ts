/**
 * Modo agencia, fase 8: el recorrido de punta a punta de la spec (TAR-43, criterios de finalización). Una agencia
 * sintética con dos clientes sintéticos, y un contacto que escribe a los dos. Los pasos van en el orden de la spec y
 * comparten el estado: alta, conversación, traspaso al teléfono del cliente, corrección, caso, un cambio que pasa los
 * casos y se enciende con aprobación, el informe del mes, el borrado a los 30 días con el reloj desplazado, el olvido a
 * pedido y la salida del cliente con su constancia.
 * Todo entra por `creaModoAgencia`, lo mismo que arma la app. La ventana de Embedded Signup del alta tiene su prueba
 * en `agencia-alta.ts`; aquí el alta empieza donde la deja `bsp.recibe`: un cliente de la agencia sin nada registrado.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign, verify } from 'node:crypto';
import {
  avisosEnMemoria, canonico, comunesEnMemoria, constanciasEnMemoria, creaModoAgencia, DIA, diceAsistente, idsSecuenciales, llaveDeHuellas,
  modeloSimulado, personalEnMemoria, verificaConstancia, type ConstanciaBorrado,
} from '../dist/index.js';
import { circuito } from './_ayuda.ts';

const huella = (s: string) => createHash('sha256').update(s).digest('hex');
const llaves = generateKeyPairSync('ed25519');
const firmar = (c: Omit<ConstanciaBorrado, 'firma'>) => sign(null, Buffer.from(canonico(c)), llaves.privateKey).toString('base64');
const verificaFirma = (c: Omit<ConstanciaBorrado, 'firma'>, f: string) => verify(null, Buffer.from(canonico(c)), llaves.publicKey, Buffer.from(f, 'base64'));
const LUCIA = '5222900077701';
const NOMBRA = { asistenteIA: true, revisionAgencia: true, fichaPorContacto: true };
const HORARIO = [{ dias: [0, 1, 2, 3, 4, 5, 6], abre: '09:00', cierra: '21:00' }];
const FAQ_UBICACION = { id: 'ubicacion', pregunta: 'Ubicación', respuesta: 'Estamos frente al malecón, junto al faro.', claves: ['ubicacion', 'direccion', 'donde'] };

test('recorrido de punta a punta: una agencia, dos clientes y un contacto que escribe a los dos', async (t) => {
  const avisos = avisosEnMemoria();
  const x = await circuito({ avisos });
  const [R, T] = [x.restaurante.id, x.tienda.id];
  const bajas: string[] = [];
  const constancias = constanciasEnMemoria();
  const comunes = comunesEnMemoria();
  const modo = creaModoAgencia({
    almacen: x.c.almacen, personal: personalEnMemoria({ ana: [R, T], beto: [R, T], ciro: [T] }), traza: x.c.vendedor.trazabilidad, reloj: x.c.reloj,
    ids: idsSecuenciales('rec'), comunes, llaveHuellas: llaveDeHuellas(x.c.secretos.app), modelo: modeloSimulado(), vigilancia: x.c.vendedor.vigilancia,
    bsp: { async baja(w: string) { bajas.push(w); return undefined; } } as never, constancias, firmar, avisos,
  });
  const datos = (id: string) => x.c.almacen.de(id);
  const lucia = (id: string) => x.c.meta.cliente((id === R ? x.restaurante : x.tienda).canal.phoneNumberId, LUCIA, 'Lucía');
  const escribe = async (id: string, texto: string) => { const cl = lucia(id); cl.escribe(texto); await x.c.asienta(); return cl; };
  const conversacion = async (id: string) => (await datos(id).lista('conversaciones')).find((c) => c.waId === LUCIA)!;

  await t.test('1. alta: sin contrato, aviso y horario no enciende y dice qué falta; con ellos, enciende', async () => {
    for (const i of [x.restaurante, x.tienda]) {
      // Lo que deja `bsp.recibe` tras la ventana de Meta: un cliente de la agencia con coexistencia y nada registrado.
      await x.c.almacen.guardaInquilino({ ...i, canal: { ...i.canal, coexistencia: true }, agencia: { metodoPago: false } });
      const r = await modo.agencia.enciende(i.id, 'ana');
      assert.ok(!r.ok && 'faltan' in r);
      assert.deepEqual(r.faltan.map((f) => f.requisito), ['contrato', 'aviso_privacidad', 'horario']);
      assert.ok((await modo.agencia.registraContrato(i.id, { por: 'ana', huella: huella(`contrato ${i.id}`) })).ok);
      assert.ok((await modo.agencia.registraAvisoPrivacidad(i.id, { por: 'ana', huella: huella(`aviso ${i.id}`) }, NOMBRA)).ok);
      assert.ok((await modo.agencia.registraHorario(i.id, 'America/Mexico_City', HORARIO)).ok);
      assert.deepEqual(await modo.agencia.enciende(i.id, 'ana'), { ok: true });
    }
  });

  await t.test('2. conversación: Lucía escribe a los dos, y cada cliente la ve con su propio id', async () => {
    for (const id of [R, T]) {
      const cl = await escribe(id, 'Hola, ¿qué tienen?');
      const nombre = (id === R ? x.restaurante : x.tienda).nombre;
      assert.ok(cl.recibidos.some((r) => r.resumen.includes(diceAsistente(nombre))), 'avisa que contesta un asistente (RF-139)');
    }
    const [cr, ct] = [await conversacion(R), await conversacion(T)];
    assert.notEqual(cr.id, ct.id, 'la misma persona no se enlaza entre clientes (RF-137)');
  });

  await t.test('3. traspaso: la queja pasa al teléfono del cliente, y el aviso no lleva la conversación', async () => {
    const cl = await escribe(R, 'Esto es una estafa, quiero mi reembolso');
    assert.match(cl.ultimo()!.resumen, /Doña Chela/);
    const aviso = avisos.enviados.find((a) => a.tipo === 'traspaso' && a.inquilinoId === R);
    assert.ok(aviso && !aviso.texto.includes('estafa') && !aviso.texto.includes(LUCIA));
    x.c.meta.duenoContesta(x.restaurante.canal.phoneNumberId, LUCIA, 'Hola Lucía, aquí Doña Chela. Lo arreglo.');
    await x.c.asienta();
    assert.equal((await datos(R).lista('casos')).find((c) => c.motivo === 'queja')?.estado, 'tomado', 'el eco del dueño toma el caso');
  });

  let candidata = '';
  await t.test('4. corrección: ana abre la conversación, marca la respuesta y propone una versión candidata', async () => {
    const conv = await conversacion(R);
    const abierta = await modo.revision.abre('ana', R, conv.id);
    assert.ok(abierta.ok);
    const delBot = abierta.valor.mensajes.find((m) => m.autor === 'agente')!;
    assert.ok((await modo.revision.marca('ana', R, delBot.wamid, 'no_entendio')).ok);
    const v = await modo.revision.corrige('ana', R, { tipo: 'pregunta_frecuente', faq: FAQ_UBICACION });
    assert.ok(v.ok);
    candidata = v.valor.id;
    assert.deepEqual(await modo.revision.abre('ciro', R, conv.id), { ok: false, error: 'no existe' }, 'ciro no tiene asignado el restaurante');
  });

  await t.test('5. caso: sale de la conversación sin datos de Lucía, con confirmación, y se queda en su cliente', async () => {
    const conv = await conversacion(R);
    const d = await modo.lab.desidentifica('ana', R, conv.id);
    assert.ok(d.ok);
    const caso = { id: 'queja-reembolso', titulo: 'Una queja con reembolso pasa al dueño', turnos: d.valor.turnos.slice(-1), espera: [{ tipo: 'traspasa', motivo: 'queja' }] };
    assert.ok((await modo.lab.guardaCaso('ana', R, caso, { deConversacion: conv.id, confirmo: true })).ok);
    const casos = await modo.lab.casos('beto', T);
    assert.ok(casos.ok && casos.valor.delCliente.length === 0, 'el caso del restaurante no está en la tienda');
  });

  await t.test('6. un cambio que pasa los casos se enciende con la aprobación que pide su tipo, y el bot contesta con él', async () => {
    const p = await modo.aprobacion.pendientes('beto', R);
    assert.ok(p.ok);
    assert.deepEqual(p.valor.map((c) => c.cambio), [candidata]);
    const pantalla = await modo.aprobacion.revisa('beto', R, candidata);
    assert.ok(pantalla.ok && pantalla.valor.corrida?.pasa && pantalla.valor.tipos.join() === 'ajuste');
    assert.deepEqual(await modo.aprobacion.aprueba('beto', R, candidata), { ok: true, valor: { encendido: true, faltan: [] } });
    // Lucía ya habla con Doña Chela desde la app; quien pregunta ahora es otro contacto.
    const pepe = x.c.meta.cliente(x.restaurante.canal.phoneNumberId, '5222900077702', 'Pepe');
    pepe.escribe('¿Dónde están?');
    await x.c.asienta();
    assert.match(pepe.ultimo()!.resumen, /junto al faro/);
    const despues = await modo.aprobacion.pendientes('beto', R);
    assert.ok(despues.ok && despues.valor.length === 0);
  });

  await t.test('7. informe del mes: al cerrar octubre, cada cliente recibe el suyo, con lo no verificado marcado', async () => {
    x.c.reloj.fija(Date.parse('2026-11-01T12:00:00Z'));
    assert.equal((await x.c.vendedor.tic()).informes, 2);
    const inf = await modo.revision.informes('ana', R);
    assert.ok(inf.ok && inf.valor[0]?.mes === '2026-10' && inf.valor[0].enviados > 0 && inf.valor[0].ajustes.length === 1);
    assert.ok(inf.valor[0].noVerificado.length > 0);
  });

  await t.test('8. borrado: con el reloj 31 días adelante no queda texto de Lucía en ningún cliente, y las cifras siguen', async () => {
    const mensajes = async () => (await datos(R).lista('mensajes')).length + (await datos(T).lista('mensajes')).length;
    const antes = await mensajes();
    x.c.reloj.avanza(31 * DIA);
    await x.c.vendedor.tic();
    // El caso del laboratorio se queda: salió sin datos de Lucía y con la confirmación de ana (RF-123), y no vence.
    for (const [id, cols] of Object.entries(x.c.almacen.volcado().datos)) {
      const todo = JSON.stringify({ ...cols, casosBot: undefined });
      for (const texto of ['estafa', 'qué tienen', 'Dónde están', 'Lo arreglo']) assert.ok(!todo.includes(texto), `queda «${texto}» en ${id}`);
    }
    assert.equal(await mensajes(), antes);
  });

  await t.test('9. olvido: Lucía pide a la tienda que la olvide; la tienda la olvida y el restaurante no se entera', async () => {
    assert.ok(await datos(T).lee('contactos', LUCIA));
    const cl = await escribe(T, 'Olvídame, por favor');
    assert.match(cl.ultimo()!.resumen, /borró tus datos/);
    assert.equal(await datos(T).lee('contactos', LUCIA), undefined);
    assert.ok(await datos(R).lee('contactos', LUCIA), 'las fichas de cada cliente nunca se juntan');
  });

  await t.test('10. salida: el restaurante deja la agencia; recibe su archivo, se borra y queda la constancia firmada', async () => {
    const tienda = JSON.stringify(x.c.almacen.volcado().datos[T]);
    assert.ok((await modo.salida.pideBaja('ana', R)).ok);
    assert.deepEqual(bajas, [x.restaurante.canal.wabaId]);
    const archivo = await modo.salida.archivo('ana', R);
    assert.ok(archivo.ok && archivo.valor.contenido.includes(LUCIA), 'sus fichas van en el archivo');
    const c = await modo.salida.confirmaEntrega('beto', R, archivo.valor.huella);
    assert.ok(c.ok && verificaConstancia(c.valor, verificaFirma));
    assert.equal(await x.c.almacen.inquilino(R), undefined);
    const todo = JSON.stringify(x.c.almacen.volcado());
    for (const rastro of [x.restaurante.nombre, 'Doña Chela']) assert.ok(!todo.includes(rastro), `queda «${rastro}»`);
    assert.equal(JSON.stringify(x.c.almacen.volcado().datos[T]), tienda, 'la tienda sigue como estaba');
    assert.ok(!JSON.stringify(c.valor).includes(LUCIA) && !JSON.stringify(c.valor).includes(x.restaurante.nombre));
  });
});

test('recorrido: sin llave de firma la salida no borra, porque no habría constancia', async () => {
  const x = await circuito();
  const R = x.restaurante.id;
  await x.c.almacen.guardaInquilino({ ...x.restaurante, agencia: { metodoPago: false } });
  const modo = creaModoAgencia({
    almacen: x.c.almacen, personal: personalEnMemoria({ ana: [R] }), traza: x.c.vendedor.trazabilidad, reloj: x.c.reloj, ids: idsSecuenciales('sf'),
    comunes: comunesEnMemoria(), llaveHuellas: llaveDeHuellas(x.c.secretos.app), modelo: modeloSimulado(), vigilancia: x.c.vendedor.vigilancia,
    bsp: { async baja() { return undefined; } } as never, constancias: constanciasEnMemoria(), firmar: null,
  });
  assert.ok((await modo.salida.pideBaja('ana', R)).ok);
  const archivo = await modo.salida.archivo('ana', R);
  assert.ok(archivo.ok);
  assert.match((await modo.salida.confirmaEntrega('ana', R, archivo.valor.huella) as { error: string }).error, /sin llave de firma/);
  assert.ok(await x.c.almacen.inquilino(R), 'nada se borró');
});
