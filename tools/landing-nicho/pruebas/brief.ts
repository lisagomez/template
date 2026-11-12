/**
 * Agent-first (spec 016, fase 4 del PRP-015): del brief al borrador sin que nadie conteste preguntas. El brief se traduce
 * sin modelo; sin marca confirmada no se genera y se dice qué falta; sin margen de gasto del negocio, tampoco; lo que el
 * brief trae sin fuente queda POR CONFIRMAR. Un agente no aprueba ni publica, su versión lo dice, cada versión nueva pasa
 * sola por el Supervisor, y ningún dato de quien deja el formulario llega al modelo.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { LibroDeGasto, motivoSinMargen, type Medidor, type PasoDepartamento, type Solicitud } from '../../trio/dist/index.js';
import type { ClienteA2A } from '../../trio/dist/a2a/index.js';
import {
  Expediente, cargaPerfiles, departamentoLanding, faltaMarca, motorLanding, pedidoDeBrief, promptsDe, redactorPlantillas, type Brief, type Medicion, type Medir, type Redactor, type ReglaDura,
} from '../dist/index.js';
import { almacenArchivo, archivoDeAcceso, reclamaLaboratorio } from '../dist/almacen/index.js';
import { CABECERA_PERSONA, firmaPersona } from '../dist/sesion/index.js';
import { topesDe, TOPES_CORRIDA } from '../servicios/comun.ts';
import { creaEditor } from '../servicios/editor.ts';
import { creaPanel } from '../servicios/panel.ts';
import { creaPublicacion } from '../servicios/publicacion.ts';
import { creaRevisor } from '../servicios/revision.ts';
import { publicacionArchivo } from '../dist/publicacion/index.js';
import { REPO, especificacion, inquilinos, medicionSana, quienCon, temporal } from './_ayuda.ts';

const brief = (c: Partial<Brief> = {}): Brief => ({
  inquilino: 'turno-25', madre: false, nichos: ['despachos-contables'], etapas: ['descubre'], diseno: 'mosaico', contexto: { origen: '', conversion: '', objeciones: [] }, ...c,
});

test('el brief se traduce al pedido del trío sin modelo; lo que trae sin fuente queda POR CONFIRMAR (RF-7, RF-13)', () => {
  const t25 = inquilinos.get('turno-25')!;
  const r = pedidoDeBrief(brief({ etapas: ['compara'], contexto: { origen: 'Buscador y referidos', conversion: 'agendar un diagnóstico', objeciones: ['¿Se conecta con mi sistema?', 'Ahorra 40 % del tiempo de captura', 'Nuestros clientes ya confían en nosotros', 'Somos la mejor solución'] } }), t25);
  assert.ok(r.ok);
  assert.deepEqual(r.entrada.brief, { nichos: ['despachos-contables'] });
  const contextos = r.entrada.contextos as Record<string, { objeciones: string[]; origen: string }>;
  assert.deepEqual(contextos.compara!.objeciones, ['¿Se conecta con mi sistema?'], 'solo pasa lo que no promete');
  assert.equal(r.porConfirmar.length, 3);
  assert.ok(r.porConfirmar.every((x) => x.includes('POR CONFIRMAR')));
  assert.match(r.porConfirmar.join(' '), /cifra[\s\S]*40|testimonio|soluci/);
  assert.deepEqual(pedidoDeBrief(brief({ nichos: [] }), t25), { ok: false, motivo: 'Elige la página madre o al menos un nicho.' });
  const ajeno = pedidoDeBrief(brief({ nichos: ['restaurantes'] }), t25);
  assert.ok(!ajeno.ok && /restaurantes/.test(ajeno.motivo));
  assert.ok(!pedidoDeBrief(brief(), inquilinos.get('faro-textil')!).ok, 'el brief de otro negocio');
});

const solicitud = (inquilino: string): Solicitud => ({ id: 's1', inquilino, departamento: 'landing', fase: 'nueva', pregunta: null, vista_previa: null, datos: {}, tareas: [], rechazo: null });

test('con el brief, el trío genera sin preguntar el mapa; sin marca confirmada no genera y dice qué falta (RF-7, RF-8)', async () => {
  const expediente = new Expediente(join(temporal(), 'exp'));
  const d = departamentoLanding({ inquilino: (s) => inquilinos.get(s) ?? null, expediente, perfiles: cargaPerfiles() });
  const t = pedidoDeBrief(brief({ madre: true, nichos: ['despachos-contables', 'cedis-y-distribuidoras'], etapas: ['descubre'] }), inquilinos.get('turno-25')!);
  assert.ok(t.ok);
  const p: PasoDepartamento = await d.avanza(solicitud('turno-25'), t.entrada);
  assert.equal(p.tipo, 'tareas', JSON.stringify(p));
  assert.ok(p.tipo === 'tareas');
  assert.deepEqual(p.tareas.map((x) => (x.contexto as { nicho: string | null }).nicho).sort(), ['cedis-y-distribuidoras', 'despachos-contables', null].sort(), 'la madre y los dos nichos del brief, nada más');

  const faro = pedidoDeBrief(brief({ inquilino: 'faro-textil', nichos: ['restaurantes'] }), inquilinos.get('faro-textil')!);
  assert.ok(faro.ok);
  const sin = await d.avanza(solicitud('faro-textil'), faro.entrada);
  assert.deepEqual(sin, { tipo: 'rechazo', motivo: faltaMarca(inquilinos.get('faro-textil')!, 'ausente') });
});

test('el tope de gasto es por negocio, y sin margen no se pide nada (RF-18)', () => {
  const negocios = new Map([...inquilinos].map(([k, v]) => [k, k === 'nogal-y-sal' ? { ...v, topeGastoUsd: 0.2 } : v] as const));
  const topes = topesDe(negocios);
  assert.deepEqual(topes.porInquilino, { 'nogal-y-sal': 0.2 });
  const fila = (inquilino: string, costoUsd: number) => ({ cuando: new Date(0).toISOString(), inquilino, task_id: 't', intento: 1, clase: 'c', modelo: 'm', uso: null, costoUsd, costoProveedorUsd: null });
  assert.match(motivoSinMargen([fila('nogal-y-sal', 0.25)], topes, { inquilino: 'nogal-y-sal', taskId: 'otra' }, Date.now()) ?? '', /tope del inquilino.*0\.2\b/);
  assert.equal(motivoSinMargen([fila('turno-25', 0.25)], topes, { inquilino: 'turno-25', taskId: 'otra' }, Date.now()), null, `los demás conservan US$${TOPES_CORRIDA.porInquilinoUsd}`);
});

/** Un trío de mentira que anota lo que se le pide y contesta como el Orquestador cuando ya hay tareas. */
function trioDePrueba() {
  const pedidos: Record<string, unknown>[] = [];
  const vista = { id: 's1', contextId: 'c1', estado: 'en_ejecucion', artefactos: { solicitud: { fase: 'en_trio', pregunta: null, vista_previa: null, rechazo: null, tareas: [] } } };
  const cliente = {
    envia: async (_i: string, _h: string, e: { entrada: Record<string, unknown> }) => { pedidos.push(e.entrada); return vista; },
    lee: async () => vista,
  } as unknown as ClienteA2A;
  return { cliente, pedidos };
}

async function galeria(datos: string) {
  const llave = 'b'.repeat(40);
  const trio = trioDePrueba();
  const panel = creaPanel({ cliente: trio.cliente, redactor: 'plantillas', galeria: 'http://127.0.0.1:1', datos, llave });
  reclamaLaboratorio(archivoDeAcceso(join(datos, 'landings')), 'lab', [...inquilinos.keys()], '2026-11-12T10:00:00.000Z');
  const srv = createServer((req: IncomingMessage, res) => { req.headers.host = '127.0.0.1:1'; void panel.atiende(req, res, new URL(req.url ?? '/', 'http://x').pathname, () => ({ filas: [], solicitudes: [] }) as never); });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  const pide = (cuerpo: unknown) => fetch(`${base}/api/pedidos`, { method: 'POST', headers: { 'content-type': 'application/json', [CABECERA_PERSONA]: firmaPersona(llave, 'lab', 'POST', '/api/pedidos') }, body: JSON.stringify(cuerpo) });
  return { pide, trio, cierra: () => new Promise<void>((ok) => { srv.close(() => { ok(); }); }) };
}

test('la galería: sin marca o sin margen no pide nada; con todo, pide al trío el brief y dice qué quedó POR CONFIRMAR', async () => {
  const datos = temporal();
  const g = await galeria(datos);
  try {
    const sinMarca = await g.pide(brief({ inquilino: 'faro-textil', nichos: ['restaurantes'] }));
    assert.equal(sinMarca.status, 409);
    assert.deepEqual(((await sinMarca.json()) as { falta: string }).falta, 'marca');
    const ok = await g.pide(brief({ etapas: ['compara'], contexto: { origen: 'buscador', conversion: '', objeciones: ['Ahorra 40 % del tiempo'] } }));
    assert.equal(ok.status, 201, await ok.clone().text());
    assert.equal(((await ok.json()) as { porConfirmar: string[] }).porConfirmar.length, 1);
    assert.equal(g.trio.pedidos.length, 1, 'solo se pidió el que tenía marca');
    assert.deepEqual(g.trio.pedidos[0]!.brief, { nichos: ['despachos-contables'] });

    mkdirSync(join(datos, 'ejecutor'), { recursive: true });
    new LibroDeGasto(join(datos, 'ejecutor', 'gasto.jsonl')).anota({ cuando: new Date().toISOString(), inquilino: 'turno-25', task_id: 't', intento: 1, clase: 'c', modelo: 'm', uso: null, costoUsd: 2, costoProveedorUsd: null });
    const sinMargen = await g.pide(brief());
    assert.equal(sinMargen.status, 409);
    const cuerpo = (await sinMargen.json()) as { falta: string; error: string };
    assert.deepEqual([cuerpo.falta, /Turno 25.*tope del inquilino/.test(cuerpo.error)], ['gasto', true]);
    assert.equal(g.trio.pedidos.length, 1, 'y no se pidió nada más');
  } finally { await g.cierra(); }
});

const medir: Medir = async (_raiz: string, reglas: readonly ReglaDura[]) => {
  const p = Object.fromEntries(reglas.filter((r) => r.tipo === 'proporcion-color').map((r) => [r.texto, 5]));
  return medicionSana({ reglasDuras: reglas } as never, { movil: { ancho: 360, alto: 640, desborde: false, ctaFondoPx: 340, objetivosChicos: [], bajoContraste: [], cubreContenido: [], proporciones: p, pantallas: 4 } } as Partial<Medicion>);
};

test('un agente no aprueba ni publica; su versión dice que es suya; cada versión nueva pasa sola por el Supervisor (RF-14, RF-15, RF-17, RF-20)', async () => {
  const almacen = almacenArchivo(temporal());
  const s = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const l = await almacen.crea({ inquilino: 'turno-25', titulo: 'Despachos', origen: 'trio:b1', especificacion: s, autor: 'trío', agente: 'trío', cuando: '2026-11-12T10:00:00.000Z' });
  assert.equal((await almacen.versiones('turno-25').lee(l.id))[0]!.agente, 'trío', 'la versión 1 del trío lo dice');
  const revisor = creaRevisor({ repo: REPO, carpeta: temporal(), negocios: inquilinos, medir });
  const editor = creaEditor({ almacen, negocios: inquilinos, repo: REPO, revisor, revisaSola: { esperaMs: 10 } });
  const publicacion = creaPublicacion({ almacen, negocios: inquilinos, repo: REPO, revisor, puerto: publicacionArchivo(temporal()), sitios: temporal(), env: {} });
  const agente = quienCon('agente-1', ['aprueba', 'publica'], () => true, true);
  const srv = createServer((req, res) => {
    const ruta = new URL(req.url ?? '/', 'http://x').pathname;
    void (async () => { if (await editor.atiende(req, res, ruta, agente)) return; if (await publicacion.atiende(req, res, ruta, agente)) return; res.statusCode = 418; res.end(); })();
  });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  const post = (ruta: string, cuerpo: unknown) => fetch(`${base}${ruta}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
  try {
    const editada = await post(`/api/landings/turno-25/${l.id}`, { base: 1, accion: { tipo: 'parche', parche: { op: 'diseno', diseno: 'portada' } } });
    assert.equal(editada.status, 200, await editada.clone().text());
    const v = (await editada.json()) as { revisionEnCola: boolean; historial: { numero: number; agente: string | null }[] };
    assert.equal(v.revisionEnCola, true, 'RF-20: entra a la cola sola');
    assert.deepEqual(v.historial.map((x) => [x.numero, x.agente]), [[2, 'agente-1'], [1, 'trío']], 'RF-17');
    let revisiones = await almacen.revisiones('turno-25').lee(l.id);
    for (let i = 0; i < 100 && !revisiones.some((r) => r.version === 2); i++) { await new Promise((ok) => { setTimeout(ok, 50); }); revisiones = await almacen.revisiones('turno-25').lee(l.id); }
    assert.equal(revisiones.find((r) => r.version === 2)?.veredicto, 'aprobado', 'y el veredicto llegó sin pedirlo');
    const aprobar = await post(`/api/landings/turno-25/${l.id}/aprobacion`, { version: 2 });
    assert.deepEqual([aprobar.status, ((await aprobar.json()) as { error: string }).error], [403, 'Aprobar lo hace una persona.'], 'RF-14, aunque traiga el permiso');
    assert.deepEqual(await almacen.aprobaciones('turno-25').lee(l.id), []);
    const publicar = await post(`/api/publicacion/turno-25/dominios`, { hostname: 'turno25.test' });
    assert.deepEqual([publicar.status, ((await publicar.json()) as { error: string }).error], [403, 'Publicar lo hace una persona.'], 'RF-15');
  } finally { await new Promise<void>((ok) => { srv.close(() => { ok(); }); }); }
});

test('siembra: un contacto con un marcador no aparece en nada de lo que se le manda al modelo (RF-65, RF-66)', async () => {
  const datos = temporal();
  const MARCADOR = 'marcador-de-visitante-7f3a9c';
  // El marcador vive donde viven los contactos del laboratorio y en el expediente del negocio.
  mkdirSync(join(datos, 'contactos', 'turno-25'), { recursive: true });
  writeFileSync(join(datos, 'contactos', 'turno-25', 'contacto.json'), JSON.stringify({ nombre: MARCADOR, correo: `${MARCADOR}@ejemplo.invalid` }));
  const vistos: string[] = [];
  const espia: Redactor = { nombre: 'espia', redacta: async (p, m: Medidor) => { const { sistema, usuario } = promptsDe(p); vistos.push(sistema + usuario); return redactorPlantillas.redacta(p, m); } };
  const expediente = new Expediente(join(datos, 'exp'));
  const d = departamentoLanding({ inquilino: (x) => inquilinos.get(x) ?? null, expediente, perfiles: cargaPerfiles() });
  const t = pedidoDeBrief(brief({ madre: true, nichos: inquilinos.get('turno-25')!.nichos.map((n) => n.slug), etapas: ['descubre', 'compara', 'decide'], contexto: { origen: 'buscador', conversion: 'agendar', objeciones: ['¿Cuánto cuesta?'] } }), inquilinos.get('turno-25')!);
  assert.ok(t.ok);
  const p = await d.avanza(solicitud('turno-25'), t.entrada);
  assert.ok(p.tipo === 'tareas');
  const motor = motorLanding({ redactor: espia, repo: REPO });
  const medidor: Medidor = { antes() {}, anota() {} };
  for (const tarea of p.tareas) await motor.corre({ tarea: { ...tarea, observaciones: [] } as never, dir: temporal(), medidor } as never);
  assert.equal(vistos.length, p.tareas.length, 'se vio cada petición al modelo');
  assert.ok(vistos.every((x) => x.includes('Turno 25')), 'y la captura funciona');
  assert.ok(vistos.every((x) => !x.includes(MARCADOR)), 'ningún dato de un visitante llega al modelo');

  // Y por construcción: nada del camino que arma lo que va al modelo importa el almacén de contactos.
  const camino = [...readdirSync(join(REPO, 'tools/landing-nicho/src/redactor')).map((f) => `src/redactor/${f}`), 'src/generador.ts', 'src/motor.ts', 'src/departamento.ts', 'src/plano/brief.ts', 'servicios/ejecutor.ts', 'servicios/reescritura.ts', 'servicios/orquestador.ts'];
  for (const f of camino) {
    const codigo = readFileSync(join(REPO, 'tools/landing-nicho', f), 'utf8');
    assert.ok(!/from ['"][^'"]*contactos(?:\/(?!campos)[^'"]*)?['"]/.test(codigo), `${f} no lee contactos`);
  }
});

test('sin marca, se define en su página: una frase, cómo quedaría y la confirma una persona (RF-8)', async () => {
  const { creaMarca } = await import('../servicios/marca.ts');
  const guardadas = new Map<string, unknown>();
  const marca = creaMarca({
    almacen: almacenArchivo(temporal()), corpus: inquilinos, negocios: new Map(inquilinos),
    marcaDe: (slug) => (guardadas.get(slug) as never) ?? inquilinos.get(slug)!.marca, guardaMarca: (slug, m) => { guardadas.set(slug, m); },
  });
  const pide = async (quien: ReturnType<typeof quienCon>, slug: string, cuerpo: unknown) => {
    const srv = createServer((req, res) => { void marca.atiende(req, res, `/api/marca/${slug}`, quien); });
    await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
    try {
      return await fetch(`http://127.0.0.1:${(srv.address() as AddressInfo).port}/`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
    } finally { await new Promise<void>((ok) => { srv.close(() => { ok(); }); }); }
  };
  const ana = quienCon('ana', []);
  const vista = (await (await pide(ana, 'faro-textil', { frase: 'azul marino y arena' })).json()) as { marca: unknown; propuesta: { pregunta: string } };
  assert.equal(vista.marca, null, 'ver cómo quedaría no la guarda');
  assert.match(vista.propuesta.pregunta, /¿La uso\?/);
  assert.equal((await pide(quienCon('agente-1', [], () => true, true), 'faro-textil', { frase: 'azul marino y arena', confirma: true })).status, 403, 'un agente no confirma una marca');
  const confirmada = (await (await pide(ana, 'faro-textil', { frase: 'azul marino y arena', confirma: true })).json()) as { marca: { legibilidad: unknown[] } | null };
  assert.ok(confirmada.marca && confirmada.marca.legibilidad.length === 4);
  assert.equal((guardadas.get('faro-textil') as { confirmada: boolean }).confirmada, true);
  assert.equal((await pide(ana, 'turno-25', { frase: 'rojo y negro' })).status, 409, 'una marca confirmada no se cambia por aquí');
});
