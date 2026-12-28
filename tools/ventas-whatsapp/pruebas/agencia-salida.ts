/**
 * Modo agencia, fase 7: la salida de un cliente (TAR-42, RF-142 y RF-143). Lo que pide el plan: tras la salida no queda
 * nada del cliente salvo la constancia, y los casos comunes siguen. Más el orden de los pasos, quién los puede dar y la
 * constancia firmada.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign, verify } from 'node:crypto';
import { canonico, constanciasEnMemoria, creaAgencia, creaSalida, DIA, sha256, verificaConstancia, type ArchivoSalida, type ConstanciaBorrado } from '../dist/index.js';
import { agenciaConLaboratorio, CASO_QUEJA } from './_ayuda.ts';

const llaves = generateKeyPairSync('ed25519');
const firmar = (c: Omit<ConstanciaBorrado, 'firma'>) => sign(null, Buffer.from(canonico(c)), llaves.privateKey).toString('base64');
const verificaFirma = (c: Omit<ConstanciaBorrado, 'firma'>, f: string) => verify(null, Buffer.from(canonico(c)), llaves.publicKey, Buffer.from(f, 'base64'));
const ROSA = '5222900080201';

async function agenciaConSalida(o: Parameters<typeof agenciaConLaboratorio>[0] = {}) {
  const x = await agenciaConLaboratorio(o);
  const constancias = constanciasEnMemoria();
  const bajas: string[] = [];
  const salida = creaSalida({
    almacen: x.c.almacen, personal: x.personal, traza: x.c.vendedor.trazabilidad, reloj: x.c.reloj, constancias, firmar, avisos: x.avisos,
    bsp: { async baja(wabaId) { bajas.push(wabaId); } },
  });
  return { ...x, salida, constancias, bajas };
}

/** El restaurante con algo de todo: una ficha, conversaciones, un caso, un informe del mes y un caso común. */
async function conHistoria(x: Awaited<ReturnType<typeof agenciaConSalida>>) {
  await x.escribe('restaurante', ROSA, 'Rosa', 'Hola, ¿qué tienen?', 'Esto es una estafa, quiero mi reembolso');
  assert.ok((await x.lab.proponeComun('beto', CASO_QUEJA)).ok);
  x.c.reloj.fija(Date.parse('2026-11-01T12:00:00Z'));
  await x.c.vendedor.tic();
}

test('RF-142 y RF-143: tras la salida no queda nada del cliente salvo la constancia, y los casos comunes siguen', async () => {
  const x = await agenciaConSalida();
  await conHistoria(x);
  const id = x.restaurante.id;
  const comunes = (await x.comunes.lista()).length;
  const tienda = JSON.stringify(x.c.almacen.volcado().datos[x.tienda.id]);

  assert.deepEqual(await x.salida.pideBaja('ana', id), { ok: true, valor: { en: x.c.reloj() } });
  assert.deepEqual(x.bajas, [x.restaurante.canal.wabaId], 'la agencia suelta el canal ante Meta');
  const archivo = await x.salida.archivo('ana', id);
  assert.ok(archivo.ok);
  assert.equal(archivo.valor.huella, sha256(archivo.valor.contenido));
  const a = JSON.parse(archivo.valor.contenido) as ArchivoSalida;
  assert.deepEqual(a.fichas.map((f) => f.waId), [ROSA], 'sus fichas');
  assert.deepEqual(a.cifras.informes.map((i) => i.mes), ['2026-10'], 'y sus cifras');
  assert.ok(a.cifras.porVersion.length > 0);

  const c = await x.salida.confirmaEntrega('beto', id, archivo.valor.huella);
  assert.ok(c.ok, JSON.stringify(c));
  const volcado = x.c.almacen.volcado();
  assert.equal(await x.c.almacen.inquilino(id), undefined);
  assert.ok(!(id in volcado.datos) && !(id in volcado.inquilinos) && !volcado.vistos.some((k) => k.startsWith(`${id}:`)));
  const todo = JSON.stringify(volcado);
  for (const rastro of [x.restaurante.nombre, x.restaurante.dueno.nombre, ROSA, 'estafa']) assert.ok(!todo.includes(rastro), `queda «${rastro}»`);
  assert.equal(JSON.stringify(volcado.datos[x.tienda.id]), tienda, 'el otro cliente no se toca');
  assert.equal((await x.comunes.lista()).length, comunes, 'los casos comunes no son suyos');
  assert.deepEqual((await x.constancias.todas()).map((k) => k.cliente), [id]);
  assert.deepEqual(await x.revision.conversaciones('ana', id), { ok: false, error: 'no existe' });
});

test('RF-143: la constancia va firmada, sin datos personales, y dice quién pidió, quién entregó y qué se borró', async () => {
  const x = await agenciaConSalida();
  await conHistoria(x);
  const id = x.restaurante.id;
  assert.ok((await x.salida.pideBaja('ana', id)).ok);
  const archivo = await x.salida.archivo('ana', id);
  assert.ok(archivo.ok);
  const r = await x.salida.confirmaEntrega('beto', id, archivo.valor.huella);
  assert.ok(r.ok);
  const c = r.valor;
  assert.ok(verificaConstancia(c, verificaFirma), 'firma Ed25519 de la plataforma');
  assert.ok(!verificaConstancia({ ...c, borrado: { ...c.borrado, mensajes: 0 } }, verificaFirma), 'tocarla rompe la firma');
  assert.deepEqual([c.pidio, c.entrego, c.archivo, c.entregadoA], ['ana', 'beto', archivo.valor.huella, 'quien firmó el contrato de encargado']);
  assert.equal(c.contrato, sha256(id), 'la huella del contrato que registró `deLaAgencia`');
  assert.ok(c.cadena.integra && c.cadena.eslabones > 0 && /^[0-9a-f]{64}$/.test(c.cadena.cabeza ?? ''));
  assert.ok((c.borrado.mensajes ?? 0) > 0 && (c.borrado.contactos ?? 0) === 1 && (c.borrado.informes ?? 0) === 1 && (c.borrado.cadena ?? 0) === c.cadena.eslabones);
  const texto = JSON.stringify(c);
  for (const rastro of [x.restaurante.nombre, x.restaurante.dueno.nombre, ROSA, x.restaurante.canal.telefonoVisible]) assert.ok(!texto.includes(rastro), `la constancia lleva «${rastro}»`);
});

test('RF-142: la baja calla al bot, no deja encenderlo otra vez y el cliente se entera', async () => {
  const x = await agenciaConSalida();
  const id = x.restaurante.id;
  assert.ok((await x.salida.pideBaja('ana', id)).ok);
  assert.deepEqual(await x.salida.pideBaja('beto', id), { ok: false, error: 'la baja ya está registrada' });
  const cl = await x.escribe('restaurante', ROSA, 'Rosa', 'Hola, ¿siguen abiertos?');
  assert.equal(cl.recibidos.length, 0, 'el bot ya no contesta');
  const agencia = creaAgencia({ bsp: {} as never, almacen: x.c.almacen, reloj: x.c.reloj, modelo: { simulado: true }, vigilancia: x.c.vendedor.vigilancia });
  const r = await agencia.enciende(id, 'Ana, de la agencia');
  assert.ok(!r.ok && 'faltan' in r && r.faltan.some((f) => f.requisito === 'baja'));
  const aviso = x.avisos.enviados.find((a) => a.tipo === 'baja' && a.para === 'cliente');
  assert.ok(aviso && aviso.inquilinoId === id && /se quedan contigo/.test(aviso.texto));
});

test('RF-142 y RF-143: los pasos van en orden, el archivo entregado es el generado, y solo los da quien tiene asignado al cliente', async () => {
  const x = await agenciaConSalida({ asignaciones: (r, t) => ({ ana: [r], beto: [t] }) });
  const id = x.restaurante.id;
  await x.escribe('restaurante', ROSA, 'Rosa', 'Hola, ¿qué tienen?');
  assert.deepEqual(await x.salida.pideBaja('beto', id), { ok: false, error: 'no existe' }, 'sin asignación, el cliente no existe (O10)');
  assert.deepEqual(await x.salida.archivo('ana', id), { ok: false, error: 'el archivo de salida solo se genera con la baja registrada' });
  assert.ok((await x.salida.pideBaja('ana', id)).ok);
  assert.deepEqual(await x.salida.confirmaEntrega('ana', id, 'a'.repeat(64)), { ok: false, error: 'primero se genera el archivo de salida' });
  const archivo = await x.salida.archivo('ana', id);
  assert.ok(archivo.ok);
  assert.deepEqual(await x.salida.confirmaEntrega('ana', id, 'a'.repeat(64)), { ok: false, error: 'esa no es la huella del archivo generado' });
  await x.escribe('restaurante', '5222900080202', 'Paco', 'Buenas tardes');
  assert.deepEqual(await x.salida.confirmaEntrega('ana', id, archivo.valor.huella), { ok: false, error: 'los datos cambiaron desde que se generó el archivo: genera otro y entrega ese' });
  assert.ok(await x.c.almacen.inquilino(id), 'nada se borró');
  const otro = await x.salida.archivo('ana', id);
  assert.ok(otro.ok && (JSON.parse(otro.valor.contenido) as ArchivoSalida).fichas.length === 2);
  assert.ok((await x.salida.confirmaEntrega('ana', id, otro.valor.huella)).ok);
  assert.deepEqual(await x.salida.confirmaEntrega('ana', id, otro.valor.huella), { ok: false, error: 'no existe' }, 'el borrado no se repite');
});

test('RF-143: después del borrado, un mensaje al número del cliente no deja nada y la cadena empieza de cero si el id volviera', async () => {
  const x = await agenciaConSalida();
  const id = x.restaurante.id;
  await x.escribe('restaurante', ROSA, 'Rosa', 'Hola');
  assert.ok((await x.salida.pideBaja('ana', id)).ok);
  const archivo = await x.salida.archivo('ana', id);
  assert.ok(archivo.ok && (await x.salida.confirmaEntrega('ana', id, archivo.valor.huella)).ok);
  const cl = await x.escribe('restaurante', '5222900080203', 'Luz', '¿Hay alguien?');
  assert.equal(cl.recibidos.length, 0);
  assert.ok(!JSON.stringify(x.c.almacen.volcado()).includes('5222900080203'), 'el número ya no lleva a ningún cliente');
  await x.c.almacen.guardaInquilino(x.restaurante);
  await x.c.vendedor.trazabilidad!.registra(id, 'CANAL', 'prueba', {}, {}, 'sistema');
  assert.deepEqual(await x.c.vendedor.trazabilidad!.verifica(id), { ok: true, n: 1, cabeza: (await x.c.almacen.de(id).lista('cadena'))[0]!.hash });
});

test('RF-142: el archivo lleva las fichas vigentes; una que ya venció no se entrega, porque ya no existe (RF-133)', async () => {
  const x = await agenciaConSalida();
  const id = x.restaurante.id;
  await x.escribe('restaurante', ROSA, 'Rosa', 'Hola, ¿qué tienen?');
  x.c.reloj.avanza(200 * DIA);
  await x.escribe('restaurante', '5222900080204', 'Paco', 'Buenas tardes');
  assert.ok((await x.salida.pideBaja('ana', id)).ok);
  const archivo = await x.salida.archivo('ana', id);
  assert.ok(archivo.ok);
  assert.deepEqual((JSON.parse(archivo.valor.contenido) as ArchivoSalida).fichas.map((f) => f.waId), ['5222900080204']);
});
