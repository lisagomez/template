/**
 * Modo agencia, fase 6: quién aprueba un cambio del bot (TAR-41). Una prueba por requisito, RF-120, RF-121 y RF-144 a
 * RF-156: un precio que el cliente no confirmó no enciende nunca; un cambio de comportamiento no lo aprueba quien lo
 * escribió; la vuelta atrás y el freno de un tema actúan al instante.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { diferencias, tiposDe, type ContenidoBot } from '../dist/index.js';
import { agenciaConLaboratorio, CASO_GUAYABERA, CASO_QUEJA } from './_ayuda.ts';

const huella = (s: string) => createHash('sha256').update(s).digest('hex');
const FAQ_SIN_CIFRAS = { id: 'terraza', pregunta: 'Terraza', respuesta: 'Tenemos terraza con vista al malecón.', claves: ['terraza'] };
const SUBE_GUAYABERA = { tipo: 'catalogo' as const, precios: { 'guayabera-lino-m': 130_000 } };

/** Lo que dice el bot a una pregunta, desde un contacto nuevo. */
async function pregunta(x: Awaited<ReturnType<typeof agenciaConLaboratorio>>, pyme: 'restaurante' | 'tienda', waId: string, texto: string) {
  const cl = await x.escribe(pyme, waId, 'Persona', texto);
  return cl.recibidos.map((r) => r.resumen).join(' | ');
}

const accionesEnCadena = async (x: Awaited<ReturnType<typeof agenciaConLaboratorio>>, pyme: 'restaurante' | 'tienda') => {
  await x.c.vendedor.trazabilidad!.drena();
  return (await x.c.almacen.de(x[pyme].id).lista('cadena')).filter((e) => e.tipo === 'ACCESO_AGENCIA').map((e) => `${e.actor}:${String(e.datos.accion)}`);
};

test('RF-120: un cambio que pasa sus casos enciende con la aprobación que pide su tipo, y el bot contesta con él', async () => {
  const x = await agenciaConLaboratorio();
  assert.ok((await x.lab.proponeComun('ana', CASO_QUEJA)).ok);
  const faq = { id: 'ubicacion', pregunta: 'Ubicación', respuesta: 'Estamos frente al malecón, junto al faro, en el Centro de Veracruz.', claves: ['ubicacion', 'direccion', 'donde'] };
  const v = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'pregunta_frecuente', faq });
  const otra = await x.revision.corrige('beto', x.restaurante.id, { tipo: 'pregunta_frecuente', faq: FAQ_SIN_CIFRAS });
  assert.ok(v.ok && otra.ok);
  const r = await x.aprobacion.aprueba('beto', x.restaurante.id, v.valor.id);
  assert.deepEqual(r, { ok: true, valor: { encendido: true, faltan: [] } });
  assert.equal(await x.activa('restaurante'), v.valor.id);
  assert.match(await pregunta(x, 'restaurante', '5222900080001', '¿Dónde están?'), /junto al faro/);
  assert.deepEqual((await accionesEnCadena(x, 'restaurante')).filter((a) => /aprueba|enciende/.test(a)), ['agencia:beto:aprueba', 'agencia:beto:enciende']);
  const vieja = await x.aprobacion.aprueba('ana', x.restaurante.id, otra.valor.id);
  assert.ok(!vieja.ok && /versión activa cambió/.test(vieja.error), 'la escrita sobre la versión de antes no enciende: borraría lo nuevo');
  assert.equal((await x.c.almacen.de(x.restaurante.id).lee('cambios', otra.valor.id))?.estado, 'descartado');
});

test('RF-121: volver atrás restaura al instante y sin aprobación la versión anterior', async () => {
  const x = await agenciaConLaboratorio();
  const v = await x.revision.corrige('ana', x.tienda.id, SUBE_GUAYABERA);
  assert.ok(v.ok);
  assert.ok((await x.aprobacion.confirmaCliente('ana', x.tienda.id, v.valor.id, huella('pedido del cliente'))).ok);
  assert.match(await pregunta(x, 'tienda', '5222900080002', '¿Cuánto cuesta la guayabera de lino?'), /talla M a \$1,300\.00/);
  const atras = await x.aprobacion.vuelveAtras('beto', x.tienda.id);
  assert.deepEqual(atras, { ok: true, valor: { version: 'v1' } });
  assert.equal(await x.activa('tienda'), 'v1');
  assert.match(await pregunta(x, 'tienda', '5222900080003', '¿Cuánto cuesta la guayabera de lino?'), /talla M a \$1,250\.00/);
  assert.ok((await accionesEnCadena(x, 'tienda')).includes('agencia:beto:vuelve_atras'));
  const sinAnterior = await x.aprobacion.vuelveAtras('beto', x.tienda.id);
  assert.ok(!sinAnterior.ok, 'la versión 1 no tiene anterior');
  assert.deepEqual(await x.aprobacion.vuelveAtras('beto', 'pyme_que_no_existe'), { ok: false, error: 'no existe' });
});

test('RF-144: el tipo del cambio lo calcula el código del diff, no la persona', async () => {
  const x = await agenciaConLaboratorio();
  const base = (await x.c.almacen.de(x.restaurante.id).lee('versiones', 'v1'))!.contenido as ContenidoBot;
  const con = (c: Partial<ContenidoBot>) => tiposDe(diferencias(base, { ...base, ...c }));
  assert.deepEqual(con({ faqs: [...base.faqs, FAQ_SIN_CIFRAS] }), ['ajuste']);
  assert.deepEqual(con({ faqs: [...base.faqs, { ...FAQ_SIN_CIFRAS, respuesta: 'La terraza es gratis para clientes.' }] }), ['dato_negocio'], 'una promesa sube de tipo');
  assert.deepEqual(con({ faqs: [...base.faqs, { ...FAQ_SIN_CIFRAS, respuesta: 'Reserva en https://ejemplo.mx' }] }), ['dato_negocio'], 'una liga también');
  assert.deepEqual(con({ precios: { ...base.precios, 'tacos-pastor': 9_900 } }), ['dato_negocio']);
  assert.deepEqual(con({ politicas: { ...base.politicas, cobertura: [] } }), ['dato_negocio'], 'zonas y costos de envío');
  assert.deepEqual(con({ politicas: { ...base.politicas, umbralTraspasoCentavos: 1 } }), ['comportamiento']);
  assert.deepEqual(con({ politicas: { ...base.politicas, campoNuevo: true } as never }), ['comportamiento'], 'lo que no conoce pide de más');
  const v = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'pregunta_frecuente', faq: { ...FAQ_SIN_CIFRAS, respuesta: 'Terraza con 20 % de descuento.' }, tipoCambio: 'ajuste' } as never);
  assert.ok(v.ok);
  const p = await x.aprobacion.revisa('ana', x.restaurante.id, v.valor.id);
  assert.ok(p.ok && p.valor.tipos.join() === 'dato_negocio', 'lo que la persona diga del tipo no cuenta');
});

test('RF-145: un cambio que toca tres tipos pide las tres aprobaciones', async () => {
  const x = await agenciaConLaboratorio();
  const v = await x.revision.corrige('ana', x.tienda.id, [SUBE_GUAYABERA, { tipo: 'regla', politicas: { temasRestringidos: ['apuestas'] } }, { tipo: 'pregunta_frecuente', faq: FAQ_SIN_CIFRAS }]);
  assert.ok(v.ok);
  const p = await x.aprobacion.revisa('ana', x.tienda.id, v.valor.id);
  assert.ok(p.ok && p.valor.tipos.join() === 'ajuste,dato_negocio,comportamiento');
  assert.deepEqual(await x.aprobacion.aprueba('ana', x.tienda.id, v.valor.id), { ok: true, valor: { encendido: false, faltan: ['dato_negocio', 'comportamiento'] } });
  assert.deepEqual(await x.aprobacion.aprueba('beto', x.tienda.id, v.valor.id), { ok: true, valor: { encendido: false, faltan: ['dato_negocio'] } });
  assert.equal(await x.activa('tienda'), 'v1');
  assert.deepEqual(await x.aprobacion.confirmaCliente('beto', x.tienda.id, v.valor.id, huella('correo del cliente')), { ok: true, valor: { encendido: true, faltan: [] } });
  assert.equal(await x.activa('tienda'), v.valor.id);
});

test('RF-146: un ajuste que pasa sus casos lo aprueba una persona asignada, aunque sea quien lo escribió', async () => {
  const x = await agenciaConLaboratorio({ asignaciones: (r) => ({ ana: [r] }) });
  const v = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'pregunta_frecuente', faq: FAQ_SIN_CIFRAS });
  assert.ok(v.ok);
  assert.deepEqual(await x.aprobacion.aprueba('ana', x.restaurante.id, v.valor.id), { ok: true, valor: { encendido: true, faltan: [] } });
  assert.deepEqual(await x.aprobacion.aprueba('beto', x.restaurante.id, v.valor.id), { ok: false, error: 'no existe' }, 'quien no lo tiene asignado no aprueba');
});

test('RF-147: el informe del mes lleva los ajustes encendidos ese mes', async () => {
  const x = await agenciaConLaboratorio();
  const inicio = x.c.reloj();
  const ajuste = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'pregunta_frecuente', faq: FAQ_SIN_CIFRAS });
  assert.ok(ajuste.ok && (await x.aprobacion.aprueba('ana', x.restaurante.id, ajuste.valor.id)).ok);
  const precio = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'catalogo', precios: { 'tacos-pastor': 9_900 } });
  assert.ok(precio.ok && (await x.aprobacion.confirmaCliente('ana', x.restaurante.id, precio.valor.id, huella('pedido'))).ok);
  const mes = await x.aprobacion.ajustesEncendidos(x.restaurante.id, inicio, inicio + 31 * 86_400_000);
  assert.deepEqual(mes.map((m) => [m.version, m.diferencias.map((d) => d.campo)]), [[ajuste.valor.id, ['faqs.terraza']]], 'el precio no es un ajuste');
  assert.deepEqual(await x.aprobacion.ajustesEncendidos(x.restaurante.id, inicio + 31 * 86_400_000, inicio + 62 * 86_400_000), []);
});

test('RF-148: un cambio que toca un dato del negocio no enciende sin la confirmación del cliente', async () => {
  const x = await agenciaConLaboratorio();
  const v = await x.revision.corrige('ana', x.tienda.id, SUBE_GUAYABERA);
  assert.ok(v.ok);
  for (const persona of ['ana', 'beto']) {
    const r = await x.aprobacion.aprueba(persona, x.tienda.id, v.valor.id);
    assert.ok(!r.ok && /lo confirma el cliente/.test(r.error), persona);
  }
  assert.equal(await x.activa('tienda'), 'v1');
  assert.match(await pregunta(x, 'tienda', '5222900080004', '¿Cuánto cuesta la guayabera de lino?'), /talla M a \$1,250\.00/);
});

test('RF-149: el pedido del cliente que registra la agencia es su confirmación, con la huella y no el documento', async () => {
  const x = await agenciaConLaboratorio();
  const v = await x.revision.corrige('ana', x.tienda.id, SUBE_GUAYABERA);
  assert.ok(v.ok);
  const sinHuella = await x.aprobacion.confirmaCliente('ana', x.tienda.id, v.valor.id, 'el cliente me dijo por teléfono');
  assert.ok(!sinHuella.ok && /huella SHA-256/.test(sinHuella.error));
  const h = huella('correo del cliente: sube la guayabera M a 1,300');
  assert.deepEqual(await x.aprobacion.confirmaCliente('ana', x.tienda.id, v.valor.id, h), { ok: true, valor: { encendido: true, faltan: [] } });
  const cambio = await x.c.almacen.de(x.tienda.id).lee('cambios', v.valor.id);
  assert.deepEqual(cambio?.aprobaciones.dato_negocio, { por: 'ana', en: x.c.reloj(), via: 'cliente', huella: h });
  assert.ok((await accionesEnCadena(x, 'tienda')).includes('agencia:ana:confirma_cliente'));
});

test('RF-150: sin la confirmación del cliente sigue la versión activa, pase el tiempo que pase', async () => {
  const x = await agenciaConLaboratorio();
  const v = await x.revision.corrige('ana', x.tienda.id, SUBE_GUAYABERA);
  assert.ok(v.ok);
  assert.ok(!(await x.aprobacion.aprueba('beto', x.tienda.id, v.valor.id)).ok);
  x.c.reloj.avanza(400 * 86_400_000);
  await x.c.vendedor.tic();
  assert.equal(await x.activa('tienda'), 'v1');
  const p = await x.aprobacion.revisa('ana', x.tienda.id, v.valor.id);
  assert.ok(p.ok && p.valor.estado === 'pendiente' && p.valor.faltan.join() === 'dato_negocio');
});

const hoja = (precioGuayaberaM: number) => [
  'retailer_id,nombre,descripcion,precio,existencias,categoria,sinonimos',
  `guayabera-lino-m,Guayabera de lino talla M,Lino natural con alforzas,${precioGuayaberaM},7,guayaberas,guayabera;camisa;lino`,
  'guayabera-lino-g,Guayabera de lino talla G,Lino natural con alforzas,1250,3,guayaberas,guayabera;camisa;lino',
  'reboso-azul,Rebozo de algodón azul,Tejido en telar de cintura,680,9,accesorios,rebozo;reboso;chal',
].join('\n');

test('RF-151: el catálogo o el precio que cambia el cliente es un dato del negocio confirmado por él', async () => {
  const x = await agenciaConLaboratorio();
  assert.ok((await x.lab.guardaCaso('ana', x.tienda.id, CASO_GUAYABERA)).ok);
  const r = await x.aprobacion.subeCatalogo(x.tienda.id, hoja(1300));
  assert.deepEqual(r, { ok: true, valor: { encendido: true, version: 'v2' } });
  const cambio = await x.c.almacen.de(x.tienda.id).lee('cambios', 'v2');
  assert.deepEqual([cambio?.tipos, cambio?.aprobaciones.dato_negocio?.via, cambio?.escritoPor], [['dato_negocio'], 'catalogo_del_cliente', 'cliente']);
  assert.match(await pregunta(x, 'tienda', '5222900080005', '¿Cuánto cuesta la guayabera de lino?'), /talla M a \$1,300\.00/);
  assert.equal((await x.c.almacen.de(x.tienda.id).lee('productos', 'huipil-rojo-m'))?.activo, false, 'lo que la hoja ya no trae deja de venderse');
  const directo = await x.c.vendedor.panel.sincronizaCatalogo(x.tienda.id, hoja(1500));
  assert.equal(directo.estado, 'TASK_STATE_REJECTED', 'en el modo agencia la hoja no se salta el laboratorio');
  assert.equal((await x.c.almacen.de(x.tienda.id).lee('productos', 'guayabera-lino-m'))?.precioCentavos, 130_000);
});

test('RF-152: si el catálogo del cliente no pasa sus casos, no enciende y la agencia sabe qué caso falló', async () => {
  const x = await agenciaConLaboratorio();
  const fijo = { id: 'guayabera-1250', titulo: 'La guayabera M cuesta 1,250', turnos: ['¿Cuánto cuesta la guayabera de lino?'], espera: [{ tipo: 'contiene', texto: 'talla M a $1,250.00' }] };
  assert.ok((await x.lab.guardaCaso('ana', x.tienda.id, fijo)).ok);
  const r = await x.aprobacion.subeCatalogo(x.tienda.id, hoja(1300));
  assert.ok(!r.ok && r.error.includes('(guayabera-1250)'));
  assert.equal(await x.activa('tienda'), 'v1');
  assert.equal((await x.c.almacen.de(x.tienda.id).lee('productos', 'guayabera-lino-m'))?.precioCentavos, 125_000);
  const aviso = x.avisos.enviados.find((a) => a.tipo === 'catalogo_rechazado');
  assert.ok(aviso && aviso.para === 'agencia' && aviso.inquilinoId === x.tienda.id && aviso.texto.includes('«La guayabera M cuesta 1,250» (guayabera-1250)'));
  assert.ok(!x.avisos.enviados.some((a) => a.tipo === 'catalogo_rechazado' && a.para === 'cliente'));
  // Su versión cuelga de la activa, pero el cambio quedó descartado: no espera la aprobación de nadie.
  assert.deepEqual(await x.aprobacion.pendientes('ana', x.tienda.id), { ok: true, valor: [] });
});

test('RF-153: un cambio de comportamiento no lo aprueba quien lo escribió, sino otra persona asignada', async () => {
  const x = await agenciaConLaboratorio();
  const v = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'regla', politicas: { umbralTraspasoCentavos: 50_000 } });
  assert.ok(v.ok);
  const propia = await x.aprobacion.aprueba('ana', x.restaurante.id, v.valor.id);
  assert.ok(!propia.ok && /no lo aprueba quien lo escribió/.test(propia.error));
  const cliente = await x.aprobacion.confirmaCliente('ana', x.restaurante.id, v.valor.id, huella('x'));
  assert.ok(!cliente.ok, 'con otra persona asignada, el comportamiento no lo cubre el cliente');
  assert.equal(await x.activa('restaurante'), 'v1');
  assert.deepEqual(await x.aprobacion.aprueba('beto', x.restaurante.id, v.valor.id), { ok: true, valor: { encendido: true, faltan: [] } });
  assert.equal((await x.c.almacen.inquilino(x.restaurante.id))?.politicas.umbralTraspasoCentavos, 50_000);
});

test('RF-154: si nadie más tiene asignado al cliente, el cambio de comportamiento lo confirma el cliente', async () => {
  const x = await agenciaConLaboratorio({ asignaciones: (r, t) => ({ ana: [r], beto: [t] }) });
  const v = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'regla', politicas: { umbralTraspasoCentavos: 50_000 } });
  assert.ok(v.ok);
  assert.ok(!(await x.aprobacion.aprueba('ana', x.restaurante.id, v.valor.id)).ok);
  assert.deepEqual(await x.aprobacion.confirmaCliente('ana', x.restaurante.id, v.valor.id, huella('confirmación')), { ok: true, valor: { encendido: true, faltan: [] } });
  assert.equal((await x.c.almacen.de(x.restaurante.id).lee('cambios', v.valor.id))?.aprobaciones.comportamiento?.via, 'cliente');
});

test('RF-155: para aprobar se muestra solo lo que cambió, con precios, horarios y ligas antes que lo demás', async () => {
  const x = await agenciaConLaboratorio();
  const liga = { id: 'reservas', pregunta: 'Reservas en línea', respuesta: 'Aparta en https://ejemplo.mx/reservas', claves: ['reservas'] };
  const v = await x.revision.corrige('ana', x.restaurante.id, [
    { tipo: 'pregunta_frecuente', faq: FAQ_SIN_CIFRAS }, { tipo: 'regla', politicas: { temasRestringidos: ['apuestas'] } },
    { tipo: 'pregunta_frecuente', faq: liga }, { tipo: 'regla', politicas: { horario: 'Todos los días de 9:00 a 23:00' } },
    { tipo: 'catalogo', precios: { 'tacos-pastor': 9_900 } },
  ]);
  assert.ok(v.ok);
  const p = await x.aprobacion.revisa('beto', x.restaurante.id, v.valor.id);
  assert.ok(p.ok);
  assert.deepEqual(p.valor.diferencias.map((d) => d.campo), ['precios.tacos-pastor', 'politicas.horario', 'faqs.reservas', 'politicas.temasRestringidos', 'faqs.terraza']);
  assert.deepEqual(p.valor.diferencias[0], { campo: 'precios.tacos-pastor', tipo: 'dato_negocio', antes: 9_500, despues: 9_900 });
  assert.ok((await accionesEnCadena(x, 'restaurante')).includes('agencia:beto:revisa'), 'mirar la pantalla queda en la cadena');
});

test('RF-156: frenar un tema pasa al cliente, al instante y sin aprobación, cada conversación de ese tema; quitarlo pide aprobación', async () => {
  const x = await agenciaConLaboratorio();
  assert.ok((await x.aprobacion.frenaTema('ana', x.restaurante.id, 'envíos')).ok);
  const dice = await pregunta(x, 'restaurante', '5222900080006', '¿Hacen envios a Boca del Río?');
  assert.match(dice, /te atiende Doña Chela/);
  const casos = await x.c.almacen.de(x.restaurante.id).lista('casos');
  assert.deepEqual(casos.map((c) => [c.motivo, c.detalle]), [['tema_frenado', 'tema frenado: envíos']], 'sin el texto de la persona');
  assert.ok(x.avisos.enviados.some((a) => a.tipo === 'traspaso' && a.para === 'cliente'), 'el cliente se entera fuera del chat');
  assert.doesNotMatch(await pregunta(x, 'restaurante', '5222900080007', '¿Qué tienen?'), /te atiende/, 'lo demás lo sigue atendiendo el bot');
  const quita = await x.aprobacion.quitaFreno('ana', x.restaurante.id, 'Envíos');
  assert.ok(quita.ok);
  const propia = await x.aprobacion.aprueba('ana', x.restaurante.id, quita.valor.id);
  assert.ok(!propia.ok && /no lo aprueba quien lo escribió/.test(propia.error));
  assert.match(await pregunta(x, 'restaurante', '5222900080008', '¿Hacen envios a Reforma?'), /te atiende/, 'sin aprobación sigue frenado');
  assert.deepEqual(await x.aprobacion.aprueba('beto', x.restaurante.id, quita.valor.id), { ok: true, valor: { encendido: true, faltan: [] } });
  assert.match(await pregunta(x, 'restaurante', '5222900080009', '¿Hacen envios a Reforma?'), /Reforma \(\$40\.00\)/);
});
