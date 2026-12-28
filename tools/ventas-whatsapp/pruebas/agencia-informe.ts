/**
 * Modo agencia, fase 7: el informe del mes (TAR-42, RF-140 y RF-147). Al cerrar el mes de facturación el `tic` manda a
 * cada cliente cuántos mensajes salieron en su nombre y cuánto cobrará Meta, con lo no verificado marcado, una sola vez y
 * sin texto de conversaciones.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calculaInforme, limitesDelMes, mesDeFacturacion, TARJETA_LABORATORIO, type Mensaje } from '../dist/index.js';
import { agenciaConLaboratorio, circuito } from './_ayuda.ts';

const NOVIEMBRE = Date.parse('2026-11-01T12:00:00Z');
const FAQ_SIN_CIFRAS = { id: 'terraza', pregunta: 'Terraza', respuesta: 'Tenemos terraza con vista al malecón.', claves: ['terraza'] };

test('RF-140: al cerrar el mes, el tic manda a cada cliente su informe, una sola vez y sin texto de conversaciones', async () => {
  const x = await agenciaConLaboratorio();
  await x.escribe('restaurante', '5222900070001', 'Rosa', 'Hola, ¿qué tienen?', 'quiero tacos al pastor');
  await x.escribe('tienda', '5222800070002', 'Luis', '¿Cuánto cuesta la guayabera de lino?');
  assert.equal((await x.c.vendedor.tic()).informes, 0, 'el mes no ha cerrado');
  x.c.reloj.fija(NOVIEMBRE);
  assert.equal((await x.c.vendedor.tic()).informes, 2, 'uno por cliente');
  assert.equal((await x.c.vendedor.tic()).informes, 0, 'el mismo mes no sale dos veces');

  const datos = x.c.almacen.de(x.restaurante.id);
  const inf = await datos.lee('informes', '2026-10');
  const salientes = (await datos.lista('mensajes')).filter((m) => m.direccion === 'saliente');
  assert.ok(inf && salientes.length > 0);
  assert.equal(inf.enviados, salientes.length);
  assert.equal(inf.gratis.cupo + inf.gratis.atencion + inf.gratis.anuncio + inf.cobrados, inf.enviados, 'cada mensaje cae en un solo lugar');
  assert.equal(inf.conPrecioDeMeta, salientes.length, 'el simulador manda el precio en el webhook de estado');
  assert.ok(inf.gratis.cupo > 0 && inf.noVerificado.some((r) => /cupo/.test(r)), 'los del cupo los cuenta este sistema, y lo dice');

  const avisos = x.avisos.enviados.filter((a) => a.tipo === 'informe_mes' && a.inquilinoId === x.restaurante.id);
  assert.deepEqual(avisos.map((a) => a.para), ['cliente', 'agencia']);
  assert.match(avisos[0]!.texto, /Informe de octubre de 2026 de .*: se enviaron \d+ mensajes .* del cupo de 1,000 al mes/);
  for (const prohibido of ['5222900070001', 'Rosa', 'tacos al pastor', 'qué tienen']) assert.ok(!avisos[0]!.texto.includes(prohibido), prohibido);
});

test('RF-140: un mes sin contrato no lleva informe, y uno sin mensajes lo lleva en ceros', async () => {
  const x = await agenciaConLaboratorio();
  x.c.reloj.fija(Date.parse('2026-12-02T12:00:00Z'));
  assert.equal((await x.c.vendedor.tic()).informes, 4, 'octubre y noviembre de los dos clientes; septiembre no: el contrato es de octubre');
  const nov = await x.c.almacen.de(x.tienda.id).lee('informes', '2026-11');
  assert.ok(nov && nov.enviados === 0 && nov.costoMicros === 0 && nov.noVerificado.length === 0);
  assert.equal(await x.c.almacen.de(x.tienda.id).lee('informes', '2026-09'), undefined);
});

/** Un mensaje saliente del mes, con lo que haga falta encima. */
const saliente = (n: number, instante: number, extra: Partial<Mensaje>): Mensaje => ({
  wamid: `wamid.prueba${n}`, conversacionId: 'conv_prueba', waId: '5222900070009', direccion: 'saliente', autor: 'agente', tipo: 'texto',
  resumen: '', instante, categoria: 'service', ...extra,
});

test('RF-140: cada cifra que depende de algo no verificado lo dice, y con todo verificado no queda ninguna marca', async () => {
  const x = await circuito();
  const datos = x.c.almacen.de(x.restaurante.id);
  const t = Date.parse('2026-10-20T18:00:00Z');
  const precioMeta = (billable: boolean, tipo: string, categoria = 'utility') => ({ billable, modelo: 'PMP', tipo, categoria });
  const mensajes = [
    // Al enviar se estimó gratis y Meta lo cobró: manda lo que dice Meta.
    saliente(1, t, { categoria: 'utility', precio: precioMeta(true, 'regular'), costoMicros: 8_500, costoEstimadoMicros: 0, tipoPrecio: 'free_customer_service' }),
    saliente(2, t, { categoria: 'utility', costoEstimadoMicros: 8_500, tipoPrecio: 'regular' }),
    saliente(3, t, { costoEstimadoMicros: 0, tipoPrecio: 'free_entry_point' }),
    saliente(4, t, { costoEstimadoMicros: 0, tipoPrecio: 'free_customer_service', usaCupo: true }),
    saliente(5, Date.parse('2026-11-01T07:00:00Z'), { costoEstimadoMicros: 8_500 }),
    { ...saliente(6, t, {}), direccion: 'entrante' as const, autor: 'cliente' as const },
  ];
  for (const m of mensajes) await datos.guarda('mensajes', m.wamid, m);
  const inf = await calculaInforme(datos, '2026-10', TARJETA_LABORATORIO, t);
  assert.deepEqual([inf.enviados, inf.cobrados, inf.costoMicros, inf.gratis], [4, 2, 17_000, { cupo: 1, atencion: 0, anuncio: 1 }], 'noviembre y lo que entra no cuentan');
  assert.equal(inf.noVerificado.length, 4, inf.noVerificado.join(' | '));
  for (const r of [/tarjeta mx-2026-10-laboratorio/, /3 mensajes no traen/, /ventana gratis por anuncio/, /cupo/]) assert.ok(inf.noVerificado.some((x) => r.test(x)), String(r));

  const verificada = { ...TARJETA_LABORATORIO, verificada: true };
  for (const m of mensajes.slice(1, 4)) await datos.guarda('mensajes', m.wamid, { ...m, precio: precioMeta((m.costoEstimadoMicros ?? 0) > 0, m.tipoPrecio!), costoMicros: m.costoEstimadoMicros ?? 0 });
  const sinCupo: Mensaje = { ...mensajes[3]!, precio: precioMeta(false, 'free_customer_service', 'service'), costoMicros: 0 };
  delete sinCupo.usaCupo;
  await datos.guarda('mensajes', sinCupo.wamid, sinCupo);
  assert.deepEqual((await calculaInforme(datos, '2026-10', verificada, t)).noVerificado, [], 'con la tarjeta verificada y el precio de Meta en todos');
});

test('RF-140: el mes es el de facturación de Meta, con su desfase', () => {
  const { desde, hasta } = limitesDelMes('2026-12', TARJETA_LABORATORIO);
  assert.equal(new Date(desde).toISOString(), '2026-12-01T06:00:00.000Z');
  assert.equal(new Date(hasta).toISOString(), '2027-01-01T06:00:00.000Z');
  assert.equal(mesDeFacturacion(desde - 1, TARJETA_LABORATORIO), '2026-11');
  assert.equal(mesDeFacturacion(hasta - 1, TARJETA_LABORATORIO), '2026-12');
});

test('RF-147: el informe del mes lleva los ajustes encendidos ese mes, y no los del siguiente', async () => {
  const x = await agenciaConLaboratorio();
  const ajuste = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'pregunta_frecuente', faq: FAQ_SIN_CIFRAS });
  assert.ok(ajuste.ok && (await x.aprobacion.aprueba('ana', x.restaurante.id, ajuste.valor.id)).ok);
  x.c.reloj.fija(NOVIEMBRE);
  const otro = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'pregunta_frecuente', faq: { ...FAQ_SIN_CIFRAS, id: 'musica', pregunta: 'Música', respuesta: 'Hay trova los viernes.', claves: ['musica'] } });
  assert.ok(otro.ok && (await x.aprobacion.aprueba('ana', x.restaurante.id, otro.valor.id)).ok);
  await x.c.vendedor.tic();
  const oct = await x.c.almacen.de(x.restaurante.id).lee('informes', '2026-10');
  assert.deepEqual(oct?.ajustes.map((a) => a.diferencias.map((d) => d.campo)), [['faqs.terraza']]);
  const texto = x.avisos.enviados.find((a) => a.tipo === 'informe_mes' && a.inquilinoId === x.restaurante.id)!.texto;
  assert.match(texto, /Ajustes encendidos este mes: faqs\.terraza\./);
  assert.match(x.avisos.enviados.find((a) => a.tipo === 'informe_mes' && a.inquilinoId === x.tienda.id)!.texto, /no se encendió ningún ajuste/);
});
