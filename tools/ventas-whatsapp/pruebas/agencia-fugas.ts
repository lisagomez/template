/**
 * Modo agencia, fase 1: lo que ya fugaba antes de tener clientes reales (TAR-36).
 *  - RF-138: un modelo espía en el recorrido de punta a punta no ve el teléfono de quien escribe en ninguna petición;
 *  - RF-137: la misma persona lleva un id de conversación y un seudónimo distintos en cada cliente;
 *  - RF-141: una plantilla desconocida, o que no es de utilidad, no sale;
 *  - TAR-26: la guarda de la app no arranca contra `graph.facebook.com.` ni contra un BSP de otro dominio sin la
 *    declaración de C3 y C4;
 *  - el almacén puede borrar.
 * Las pruebas entran por donde entran los consumidores: el circuito, el `dist` y el archivo de la app.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { almacenEnMemoria, esSimuladorLocal, guardaCanalReal, modeloSimulado, revisaPlantilla, sinSuNumero, vistaParaModelo, DIA, PLANTILLAS, SU_NUMERO, type ModeloLenguaje, type PeticionModelo } from '../dist/index.js';
import { restaurante } from '../dist/laboratorio/index.js';
import { circuito, compra } from './_ayuda.ts';

const APAGADO = { enrutador: false, sinSegundaLlamada: false, compacta: false };
const WA = '5212291234567';
/** El número de `WA` con cualquier separador entre sus cifras nacionales. */
const SU_TELEFONO = /2\D{0,3}2\D{0,3}9\D{0,3}1\D{0,3}2\D{0,3}3\D{0,3}4\D{0,3}5\D{0,3}6\D{0,3}7/;

/** El modelo del laboratorio, con un espía que guarda cada petición tal como sale y que sabe pedir. */
function espia(): ModeloLenguaje & { vistas: string[] } {
  const base = modeloSimulado();
  const vistas: string[] = [];
  return {
    ...base, vistas,
    async decide(p) {
      vistas.push(JSON.stringify(p));
      const ultimo = p.mensajes.at(-1);
      if (ultimo?.rol === 'cliente' && /apúntame/i.test(ultimo.texto)) {
        return { ok: true, respuesta: { texto: '', llamadas: [{ herramienta: 'crear_pedido', argumentos: { items: [{ retailerId: 'huachinango', cantidad: 1 }] } }], entendido: true, uso: null } };
      }
      return base.decide(p);
    },
  };
}

test('RF-138: el modelo espía no ve el teléfono de quien escribe, ni lo que tecleó ni el del pedido', async () => {
  const modelo = espia();
  const { c, restaurante: r } = await circuito({ modelo, optimizacion: APAGADO });
  const cl = c.meta.cliente(r.canal.phoneNumberId, WA, 'Beto');
  for (const texto of ['Hola, soy Beto, mi cel es 229 123 4567', 'Apúntame un huachinango; si algo me marcas al +52 1 (229) 123-45-67', '¿Cuánto cuesta el huachinango?']) {
    cl.escribe(texto);
    await c.asienta();
  }
  assert.ok(modelo.vistas.length >= 4, `el recorrido pasó por el modelo (${modelo.vistas.length} peticiones)`);
  const conPedido = modelo.vistas.filter((v) => v.includes('"herramienta":"crear_pedido"') && v.includes('totalCentavos'));
  assert.ok(conPedido.length > 0, 'la segunda llamada llevó el pedido: el camino que fugaba sí se recorrió');
  for (const v of modelo.vistas) {
    assert.doesNotMatch(v, SU_TELEFONO, 'el número de quien escribe no sale al proveedor');
    assert.ok(!v.includes('waId'), 'ningún campo waId sale al proveedor');
  }
  assert.ok(modelo.vistas.some((v) => v.includes(SU_NUMERO)), 'lo que tecleó sale reemplazado, no borrado: el modelo sabe que dio un número');
  const guardados = await c.almacen.de(r.id).lista('mensajes');
  assert.ok(guardados.some((m) => SU_TELEFONO.test(m.resumen)), 'lo guardado no cambia: la vista es solo para el proveedor');
});

test('RF-138: la vista recorta por herramienta y reemplaza el número en cualquier forma', () => {
  const pedido = {
    id: 'ped_1', conversacionId: 'conv_x', waId: WA, items: [{ retailerId: 'huachinango', nombre: 'Huachinango', cantidad: 1, precioCentavos: 24_000 }],
    subtotalCentavos: 24_000, envioCentavos: 3_500, totalCentavos: 27_500, moneda: 'MXN', estado: 'carrito', origenWamid: 'wamid.x',
    entrega: { zona: 'Centro', direccion: 'Calle Ficticia 123', horario: 'ya' }, facturacion: { rfc: 'XAXX010101000' }, creadoEn: 0, notas: [],
  };
  const p: PeticionModelo = {
    sistema: 's', herramientas: [], negocio: { nombre: 'n', giro: 'g', dueno: 'd' },
    mensajes: [
      { rol: 'cliente', texto: 'mi número: 2291234567' },
      { rol: 'herramienta', herramienta: 'crear_pedido', texto: '', datos: pedido },
      { rol: 'herramienta', herramienta: 'herramienta_nueva', texto: '', datos: { secreto: 'x', motivo: 'sin datos' } },
    ],
  };
  const v = vistaParaModelo(p, WA);
  assert.deepEqual(Object.keys(v.mensajes[1]!.datos!).sort(), ['envioCentavos', 'estado', 'id', 'items', 'moneda', 'notas', 'subtotalCentavos', 'totalCentavos']);
  assert.deepEqual(v.mensajes[2]!.datos, { motivo: 'sin datos' }, 'una herramienta sin campos declarados solo deja pasar el motivo');
  assert.equal(v.mensajes[0]!.texto, `mi número: ${SU_NUMERO}`);
  assert.equal(p.mensajes[1]!.datos!['waId'], WA, 'la petición original no se toca');
  for (const forma of ['+52 1 229 123 4567', '(229) 123-45-67', '229.123.4567', '1234567', WA]) assert.equal(sinSuNumero(`es ${forma}.`, WA), `es ${SU_NUMERO}.`, forma);
  assert.equal(sinSuNumero('el de mi hermana es 229 765 4321', WA), 'el de mi hermana es 229 765 4321', 'un número ajeno no se toca');
  assert.equal(sinSuNumero('quiero 2 órdenes', WA), 'quiero 2 órdenes');
});

test('RF-137: la misma persona lleva un id y un seudónimo distintos en cada cliente', async () => {
  const { c, restaurante: r, tienda: t } = await circuito();
  for (const i of [r, t, r]) {
    c.meta.cliente(i.canal.phoneNumberId, WA, 'Beto').escribe('Hola');
    await c.asienta();
  }
  const [convR, convT] = await Promise.all([r, t].map(async (i) => (await c.almacen.de(i.id).lista('conversaciones')).map((x) => x.id)));
  assert.equal(convR!.length, 1, 'en el mismo cliente, la misma conversación');
  assert.notEqual(convR![0], convT![0], 'en otro cliente, otro id');
  await c.vendedor.trazabilidad?.drena();
  const actor = async (id: string) => new Set((await c.almacen.de(id).lista('cadena')).filter((e) => e.tipo === 'MENSAJE_ENTRANTE').map((e) => e.actor));
  const [aR, aT] = [await actor(r.id), await actor(t.id)];
  assert.equal(aR.size, 1);
  assert.equal(aT.size, 1);
  assert.notDeepEqual([...aR], [...aT], 'el seudónimo de la cadena tampoco enlaza a la persona entre clientes');
});

test('RF-141: una plantilla desconocida o que no es de utilidad no sale; la de un pedido de la conversación sí', async () => {
  const almacen = almacenEnMemoria();
  await almacen.guardaInquilino(restaurante({ wabaId: 'w', phoneNumberId: 'pn', telefonoVisible: '', datasetId: 'd', catalogoId: 'c', flows: {} }));
  const datos = almacen.de('pyme_restaurante');
  await datos.guarda('pedidos', 'ped_1', { id: 'ped_1', conversacionId: 'conv_a' } as never);
  const conv = { id: 'conv_a' } as never;
  assert.match(await revisaPlantilla('oferta_del_dia', { pedidoId: 'ped_1' }, conv, datos) ?? '', /desconocida/);
  assert.match(await revisaPlantilla('estado_pedido', undefined, conv, datos) ?? '', /sin pedido ni cita/);
  assert.match(await revisaPlantilla('estado_pedido', { pedidoId: 'ped_otro' }, conv, datos) ?? '', /no es de esta conversación/);
  assert.match(await revisaPlantilla('estado_pedido', { pedidoId: 'ped_1' }, { id: 'conv_b' } as never, datos) ?? '', /no es de esta conversación/);
  assert.equal(await revisaPlantilla('estado_pedido', { pedidoId: 'ped_1' }, conv, datos), null);
});

test('RF-141 por el camino del vendedor: el aviso de pago fuera de la ventana no sale si su plantilla no es de utilidad', async () => {
  const original = PLANTILLAS['estado_pedido']!;
  for (const [cambio, motivo] of [['marketing', /solo envía plantillas de utilidad/], [undefined, /desconocida/]] as const) {
    const x = await circuito();
    const { cl, cta } = await compra(x, 'tienda', '5222800020502', [{ retailerId: 'aretes-filigrana', cantidad: 1 }]);
    x.c.reloj.avanza(2 * DIA);
    if (cambio) PLANTILLAS['estado_pedido'] = cambio; else delete PLANTILLAS['estado_pedido'];
    try {
      await x.c.procesador.paga(x.c.procesador.ligaDeUrl((cta.mensaje as { url: string }).url)!.id);
      await x.c.asienta();
    } finally { PLANTILLAS['estado_pedido'] = original; }
    assert.notEqual(cl.ultimo()!.mensaje.tipo, 'plantilla', 'no llegó ninguna plantilla al cliente');
    const bitacora = await x.c.almacen.de(x.tienda.id).lista('bitacora');
    assert.ok(bitacora.some((b) => b.tipo === 'plantilla_rechazada' && motivo.test(b.detalle)), JSON.stringify(bitacora.map((b) => b.tipo)));
  }
});

test('TAR-26: solo el simulador local arranca sin C3 y C4; un host con punto final o un BSP de otro dominio, no', async () => {
  for (const u of ['http://127.0.0.1:3128', 'http://localhost:3128/', 'http://[::1]:9', 'http://localhost.:3128']) assert.equal(esSimuladorLocal(u), true, u);
  for (const u of ['https://graph.facebook.com', 'https://graph.facebook.com./', 'https://GRAPH.FACEBOOK.COM', 'https://waba-v2.360dialog.io', 'https://api.kapso.ai/meta',
    'http://127.0.0.1.nip.io', 'http://localhost.evil.mx', 'http://10.0.0.5:3128', 'file:///etc/passwd', 'no es url']) {
    assert.equal(esSimuladorLocal(u), false, u);
    assert.ok(guardaCanalReal(u, false), u);
    assert.equal(guardaCanalReal(u, true), null, `con la declaración, ${u} arranca`);
  }
});

test('TAR-26 y P-02 en la app: contra graph.facebook.com. o un BSP no arranca sin la declaración, ni sin el custodio', async () => {
  const base = {
    VENTAS_WA_APP_SECRET: 'a'.repeat(16), VENTAS_WA_VERIFY_TOKEN: 'b'.repeat(16), VENTAS_WA_FLOW_SECRET: 'c'.repeat(16), VENTAS_WA_FLOWS_LLAVE: 'd'.repeat(100),
    VENTAS_WA_TOKENS: '{"pn_1":"token-de-prueba"}', VENTAS_WA_PAGOS_URL: 'http://127.0.0.1:3129', VENTAS_WA_PAGOS_SECRETO: 'e'.repeat(16), VENTAS_WA_PANEL_TOKENS: 'pyme_x:panel-token-de-prueba',
  };
  const previo = { ...process.env };
  let n = 0;
  const custodio = { VENTAS_WA_TOKENS: '{}', VENTAS_WA_CUSTODIO_URL: 'https://custodio.ejemplo', VENTAS_WA_CUSTODIO_CREDENCIAL: 'f'.repeat(32) };
  const corre = async (graph: string, firmados?: '1', extra: Record<string, string> = {}) => {
    for (const k of ['VENTAS_WA_C3_C4_FIRMADOS', 'VENTAS_WA_CUSTODIO_URL', 'VENTAS_WA_CUSTODIO_CREDENCIAL']) delete process.env[k];
    Object.assign(process.env, base, { VENTAS_WA_GRAPH_URL: graph }, firmados ? { VENTAS_WA_C3_C4_FIRMADOS: firmados } : {}, extra);
    // Un módulo nuevo por caso: `configuracion()` guarda el resultado de la primera lectura.
    const m = await import(`../../../src/features/ventas-whatsapp/services/servidor/configuracion.ts?caso=${++n}`) as { configuracion(): { ok: boolean; error?: string } };
    return m.configuracion();
  };
  try {
    assert.equal((await corre('http://127.0.0.1:3128')).ok, true, 'el simulador local arranca');
    for (const u of ['https://graph.facebook.com./v23.0', 'https://waba-v2.360dialog.io']) {
      const r = await corre(u);
      assert.equal(r.ok, false, u);
      assert.match(r.error ?? '', /C3 y C4/);
      const conTokens = await corre(u, '1');
      assert.equal(conTokens.ok, false, `${u} con la declaración pero con tokens en el entorno`);
      assert.match(conTokens.error ?? '', /custodio/);
      assert.match((await corre(u, '1', { VENTAS_WA_TOKENS: '{}' })).error ?? '', /custodio/, 'sin tokens, pero sin custodio');
      assert.match((await corre(u, '1', { ...custodio, VENTAS_WA_CUSTODIO_URL: 'http://custodio.ejemplo' })).error ?? '', /https/);
      assert.match((await corre(u, '1', { ...custodio, VENTAS_WA_TOKENS: base.VENTAS_WA_TOKENS })).error ?? '', /no en el entorno/, 'con custodio, los tokens del entorno sobran');
      assert.equal((await corre(u, '1', custodio)).ok, true, `${u} con la declaración y el custodio`);
    }
    assert.equal((await corre('http://127.0.0.1:3128', undefined, custodio)).ok, true, 'el simulador local también puede usar el custodio');
  } finally {
    for (const k of Object.keys(process.env)) if (!(k in previo)) delete process.env[k];
    Object.assign(process.env, previo);
  }
});

test('el almacén borra: lo borrado no se lee ni se lista, y borrar lo que no está dice false', async () => {
  const almacen = almacenEnMemoria();
  await almacen.guardaInquilino(restaurante({ wabaId: 'w', phoneNumberId: 'pn', telefonoVisible: '', datasetId: 'd', catalogoId: 'c', flows: {} }));
  const datos = almacen.de('pyme_restaurante');
  await datos.guarda('contactos', WA, { waId: WA, creadoEn: 0 });
  assert.equal(await datos.borra('contactos', WA), true);
  assert.equal(await datos.lee('contactos', WA), undefined);
  assert.deepEqual(await datos.lista('contactos'), []);
  assert.equal(await datos.borra('contactos', WA), false);
  assert.equal(JSON.stringify(almacen.volcado()).includes(WA), false, 'tampoco queda en lo que se persiste');
});
