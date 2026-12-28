/**
 * Modo agencia, fase 5: revisar y corregir, cliente por cliente (TAR-40). Una prueba por requisito, RF-112 a RF-118, y
 * la que pide el plan: una persona sin asignación recibe lo mismo que ante un cliente inexistente, y cada respuesta
 * lleva su versión.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { canonico, creaRevision, idsSecuenciales, personalEnMemoria, type Personal } from '../dist/index.js';
import { circuito, deLaAgencia } from './_ayuda.ts';

const QUEJA = 'Esto es una estafa, me cobraron doble';

async function agenciaQueRevisa(o: { tiendaEnAgencia?: boolean; sinCadena?: boolean; personal?: Personal } = {}) {
  const x = await circuito(o.sinCadena ? { sinTrazabilidad: true } : {});
  await deLaAgencia(x.c, x.restaurante);
  if (o.tiendaEnAgencia !== false) await deLaAgencia(x.c, x.tienda);
  const personal = o.personal ?? personalEnMemoria({ ana: [x.restaurante.id], beto: [x.tienda.id] });
  const revision = creaRevision({ almacen: x.c.almacen, personal, traza: x.c.vendedor.trazabilidad, reloj: x.c.reloj, ids: idsSecuenciales('rev') });
  const escribe = async (pyme: 'restaurante' | 'tienda', waId: string, ...textos: string[]) => {
    const cl = x.c.meta.cliente(x[pyme].canal.phoneNumberId, waId, 'Persona');
    for (const t of textos) { cl.escribe(t); await x.c.asienta(); }
    return cl;
  };
  const convDe = async (pyme: 'restaurante' | 'tienda', waId: string) => (await x.c.almacen.de(x[pyme].id).lista('conversaciones')).find((c) => c.waId === waId)!;
  const delBot = async (pyme: 'restaurante' | 'tienda') => (await x.c.almacen.de(x[pyme].id).lista('mensajes')).filter((m) => m.autor === 'agente');
  return { ...x, revision, escribe, convDe, delBot };
}

test('RF-112: quien tiene asignado al cliente ve sus conversaciones; la lista no lleva texto ni teléfono', async () => {
  const x = await agenciaQueRevisa();
  await x.escribe('restaurante', '5222900060001', 'Hola, ¿qué hay de comer?');
  const lista = await x.revision.conversaciones('ana', x.restaurante.id);
  assert.ok(lista.ok && lista.valor.length === 1);
  assert.ok(!JSON.stringify(lista).includes('5222900060001') && !JSON.stringify(lista).includes('comer'));
  const abierta = await x.revision.abre('ana', x.restaurante.id, lista.valor[0]!.id);
  assert.ok(abierta.ok && abierta.valor.mensajes.some((m) => m.resumen.includes('qué hay de comer')), 'al abrirla ve el texto vigente');
  assert.ok(!JSON.stringify(abierta).includes('5222900060001'), 'y no el teléfono de quien escribe');
});

test('RF-113: sin asignación, la respuesta es la misma que ante un cliente que no existe, y por el mismo camino', async () => {
  const lecturas: string[] = [];
  const personal: Personal = {
    async asignados(p) { lecturas.push(`personal:${p}`); return p === 'ana' ? ['pyme_restaurante', 'pyme_tienda'] : ['pyme_tienda']; },
    async asignadasA() { return []; },
  };
  const x = await agenciaQueRevisa({ tiendaEnAgencia: false, personal });
  // El espía va antes de crear la revisión: la vista con plazos toma la lectura del almacén al crearse.
  const inquilino = x.c.almacen.inquilino.bind(x.c.almacen);
  x.c.almacen.inquilino = async (id: string) => { lecturas.push(`inquilino:${id}`); return inquilino(id); };
  const revision = creaRevision({ almacen: x.c.almacen, personal, traza: x.c.vendedor.trazabilidad, reloj: x.c.reloj, ids: idsSecuenciales('rev') });
  await x.escribe('restaurante', '5222900060002', 'Hola');
  const conv = (await x.convDe('restaurante', '5222900060002')).id;
  const [wamid] = (await x.delBot('restaurante')).map((m) => m.wamid);
  const pide = (persona: string, cliente: string) => Promise.all([
    revision.conversaciones(persona, cliente), revision.abre(persona, cliente, conv), revision.marca(persona, cliente, wamid!, 'tono'),
    revision.corrige(persona, cliente, { tipo: 'regla', politicas: { umbralTraspasoCentavos: 100 } }), revision.cifras(persona, cliente),
  ]);
  const ajeno = await pide('beto', x.restaurante.id);
  const inexistente = await pide('beto', 'pyme_que_no_existe');
  const fueraDeAgencia = await pide('ana', x.tienda.id);
  assert.deepEqual(ajeno, inexistente);
  assert.deepEqual(fueraDeAgencia, inexistente, 'un cliente que no es de la agencia tampoco existe para ella');
  assert.ok(ajeno.every((r) => r.ok === false && r.error === 'no existe'));
  lecturas.length = 0;
  await revision.conversaciones('beto', x.restaurante.id);
  await revision.conversaciones('beto', 'pyme_que_no_existe');
  assert.deepEqual(lecturas, ['personal:beto', `inquilino:${x.restaurante.id}`, 'personal:beto', 'inquilino:pyme_que_no_existe'], 'las dos lecturas van siempre: el tiempo tampoco distingue');
  assert.equal((await revision.abre('ana', x.restaurante.id, 'conv_de_otro_cliente')).ok, false);
});

test('RF-114: abrir una conversación queda en la cadena del cliente con quién y cuándo, sin texto; sin cadena no se abre', async () => {
  const x = await agenciaQueRevisa();
  await x.escribe('restaurante', '5222900060003', QUEJA);
  const conv = (await x.convDe('restaurante', '5222900060003')).id;
  x.c.reloj.avanza(5 * 60_000);
  assert.ok((await x.revision.abre('ana', x.restaurante.id, conv)).ok);
  await x.c.vendedor.trazabilidad!.drena();
  const eslabones = (await x.c.almacen.de(x.restaurante.id).lista('cadena')).filter((e) => e.tipo === 'ACCESO_AGENCIA');
  const abrio = eslabones.find((e) => e.datos.accion === 'abre');
  assert.ok(abrio);
  assert.deepEqual([abrio.actor, abrio.ref, abrio.instante], ['agencia:ana', conv, new Date(x.c.reloj()).toISOString()]);
  assert.ok(!JSON.stringify(eslabones).includes('estafa'), 'la cadena guarda la huella, no el texto');
  assert.equal((await x.c.vendedor.trazabilidad!.verifica(x.restaurante.id)).ok, true);
  const sin = await agenciaQueRevisa({ sinCadena: true });
  await sin.escribe('restaurante', '5222900060004', 'Hola');
  assert.deepEqual(await sin.revision.abre('ana', sin.restaurante.id, (await sin.convDe('restaurante', '5222900060004')).id), { ok: false, error: 'no existe' });
});

test('RF-115: una respuesta del bot se marca como mala con un motivo de la lista; nada más se marca', async () => {
  const x = await agenciaQueRevisa();
  await x.escribe('restaurante', '5222900060005', 'Hola');
  const [delBot] = await x.delBot('restaurante');
  const m = await x.revision.marca('ana', x.restaurante.id, delBot!.wamid, 'dato_incorrecto');
  assert.ok(m.ok);
  assert.deepEqual([m.valor.motivo, m.valor.por, m.valor.version], ['dato_incorrecto', 'ana', 'v1']);
  assert.ok(await x.c.almacen.de(x.restaurante.id).lee('marcas', m.valor.id));
  const fuera = await x.revision.marca('ana', x.restaurante.id, delBot!.wamid, 'me cae mal' as never);
  assert.ok(!fuera.ok && /fuera de la lista/.test(fuera.error));
  const entrante = (await x.c.almacen.de(x.restaurante.id).lista('mensajes')).find((y) => y.direccion === 'entrante')!;
  assert.equal((await x.revision.marca('ana', x.restaurante.id, entrante.wamid, 'tono')).ok, false, 'lo que escribió la persona no se marca');
});

test('RF-116: una corrección crea una versión candidata solo en el bot del cliente donde se hizo', async () => {
  const x = await agenciaQueRevisa();
  const antesTienda = await x.c.almacen.de(x.tienda.id).lista('versiones');
  const faq = { id: 'faq-estacionamiento', pregunta: '¿Tienen estacionamiento?', respuesta: 'Sí, enfrente, gratis para clientes.', claves: ['estacionamiento'] };
  const v = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'pregunta_frecuente', faq });
  assert.ok(v.ok);
  assert.deepEqual([v.valor.id, v.valor.anterior], ['v2', 'v1']);
  assert.ok(v.valor.contenido.faqs.some((f) => f.id === 'faq-estacionamiento'));
  assert.equal((await x.c.almacen.inquilino(x.restaurante.id))?.agencia?.version, 'v1', 'la candidata no se enciende sola');
  assert.deepEqual(await x.c.almacen.de(x.tienda.id).lista('versiones'), antesTienda, 'la tienda no se enteró');
  assert.equal((await x.revision.corrige('beto', x.restaurante.id, { tipo: 'pregunta_frecuente', faq })).ok, false);
  const precio = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'catalogo', precios: { 'aretes-filigrana': 100 } });
  assert.ok(!precio.ok && /no son de un producto del catálogo/.test(precio.error), 'un producto de otro cliente no entra');
  const umbral = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'regla', politicas: { umbralTraspasoCentavos: -5 } });
  assert.ok(!umbral.ok);
});

test('RF-117: cada respuesta y cada conversación guardan qué versión del bot contestó; la versión es inmutable y tiene huella', async () => {
  const x = await agenciaQueRevisa();
  await x.escribe('restaurante', '5222900060006', 'Hola', '¿Qué tienen?');
  const delBot = await x.delBot('restaurante');
  assert.ok(delBot.length >= 2 && delBot.every((m) => m.version === 'v1'), 'cada respuesta del bot lleva su versión');
  assert.equal((await x.convDe('restaurante', '5222900060006')).version, 'v1');
  const v1 = (await x.c.almacen.de(x.restaurante.id).lee('versiones', 'v1'))!;
  assert.equal(v1.huella, createHash('sha256').update(canonico(v1.contenido)).digest('hex'));
  assert.notEqual(v1.huella, (await x.c.almacen.de(x.tienda.id).lee('versiones', 'v1'))!.huella, 'cada cliente, su bot');
  const v2 = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'regla', politicas: { temasRestringidos: ['cerveza', 'mezcal'] } });
  assert.ok(v2.ok && v2.valor.huella !== v1.huella);
  assert.deepEqual(await x.c.almacen.de(x.restaurante.id).lee('versiones', 'v1'), v1, 'corregir no reescribe la versión de la que parte');
  const pyme = await x.escribe('tienda', '5222900060007', 'Hola');
  assert.ok(pyme);
  const laboratorio = await circuito();
  const cl = laboratorio.c.meta.cliente(laboratorio.tienda.canal.phoneNumberId, '5222900060008', 'Persona');
  cl.escribe('Hola');
  await laboratorio.c.asienta();
  assert.ok((await laboratorio.c.almacen.de(laboratorio.tienda.id).lista('mensajes')).every((m) => m.version === undefined), 'fuera de la agencia no hay versiones');
});

test('RF-118: por versión y sin texto, la resolución, los traspasos por motivo y lo que tarda el cliente en contestarlos', async () => {
  const x = await agenciaQueRevisa();
  await x.escribe('restaurante', '5222900060009', 'Hola');
  await x.escribe('restaurante', '5222900060010', '¿Abren mañana?');
  const quejosa = await x.escribe('restaurante', '5222900060011', QUEJA);
  x.c.reloj.avanza(7 * 60_000);
  x.c.meta.duenoContesta(x.restaurante.canal.phoneNumberId, quejosa.waId, 'Lo reviso ahora mismo');
  await x.c.asienta();
  const v2 = await x.revision.corrige('ana', x.restaurante.id, { tipo: 'regla', politicas: { umbralTraspasoCentavos: 500_00 } });
  assert.ok(v2.ok);
  const i = (await x.c.almacen.inquilino(x.restaurante.id))!;
  await x.c.almacen.guardaInquilino({ ...i, agencia: { ...i.agencia!, version: 'v2' } });
  await x.escribe('restaurante', '5222900060012', 'Hola de nuevo');
  const r = await x.revision.cifras('ana', x.restaurante.id);
  assert.ok(r.ok);
  const [c1, c2] = r.valor;
  assert.deepEqual(c1, { version: 'v1', conversaciones: 3, traspasadas: 1, tasaResolucion: 2 / 3, traspasosPorMotivo: { queja: 1 }, minutosParaContestar: { casos: 1, mediana: 7 } });
  assert.deepEqual(c2, { version: 'v2', conversaciones: 1, traspasadas: 0, tasaResolucion: 1, traspasosPorMotivo: {}, minutosParaContestar: { casos: 0, mediana: null } });
  for (const prohibido of ['estafa', 'Abren', '52229000600']) assert.ok(!JSON.stringify(r).includes(prohibido), prohibido);
});
