/**
 * Los agentes en el laboratorio (spec 016, fase 8): el archivo con las mismas reglas que la base y la galería entera
 * atendiendo a un agente con la firma de la app. Lo que se prueba:
 *   · la credencial la da el laboratorio y el secreto sale una vez, sin guardarse (solo su huella);
 *   · un agente genera, lee, ajusta, comenta y pide la revisión y el video de su negocio (RF-58), con su nombre en lo
 *     que hace (RF-17);
 *   · aprobar, publicar y entregar un video se rechazan con su nombre (RF-60), y tampoco ve contactos (RF-65);
 *   · lo de otro negocio no existe para él (RF-61); revocada, lo siguiente se rechaza (RF-62);
 *   · cada petición, también la rechazada, queda en la bitácora del negocio con su resultado (RF-63);
 *   · la firma de una persona no vale como la de un agente, ni al revés.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { almacenArchivo, archivoDeAcceso, type AccionDeAgente as Anotada, type CredencialDeAgente, type PuertoAlmacen } from '../dist/almacen/index.js';
import {
  CABECERA_AGENTE, CABECERA_PERSONA, VIDA_MS, credencialDe, firmaAgente, firmaPersona, huellaDeCredencial, nuevaCredencial, verificaAgente,
} from '../dist/sesion/index.js';
import type { ClienteA2A } from '../../trio/dist/a2a/index.js';
import type { VistaEditor } from '../dist/editor/index.js';
import { creaPanel } from '../servicios/panel.ts';
import { accionDeAgente } from '../servicios/entrada-agente.ts';
import { A, ANA, B, BETO, CIRO, CUANDO, LAB } from './_acceso.ts';
import { escenarioDeAgentes } from './_agentes.ts';
import { especificacion, temporal } from './_ayuda.ts';

function sembrado(raiz: string): void {
  archivoDeAcceso(raiz).cambia(() => ({
    laboratorio: [LAB],
    miembros: [
      { inquilino: A, usuario: LAB, rol: 'dueno', creado: CUANDO }, { inquilino: B, usuario: LAB, rol: 'dueno', creado: CUANDO },
      { inquilino: A, usuario: ANA, rol: 'dueno', creado: CUANDO }, { inquilino: A, usuario: BETO, rol: 'editor', creado: CUANDO },
      { inquilino: B, usuario: CIRO, rol: 'dueno', creado: CUANDO },
    ],
    permisos: [], bitacora: [],
  }));
}

test('el archivo del laboratorio cumple las mismas reglas que la base para las credenciales de agente', async () => {
  const raiz = temporal();
  sembrado(raiz);
  const almacen = almacenArchivo(raiz);
  await escenarioDeAgentes(() => almacen, () => almacen.entradaDeAgentes());
  assert.equal(statSync(join(raiz, '.agentes.json')).mode & 0o777, 0o600, 'solo lo lee el usuario de la galería');
});

test('la credencial: 256 bits con su prefijo, se lee de «Authorization» y la firma vale para su método, su ruta y un minuto', () => {
  const { secreto, huella } = nuevaCredencial();
  assert.match(secreto, /^plano_ag_[A-Za-z0-9_-]{43}$/);
  assert.equal(huella, huellaDeCredencial(secreto));
  assert.notEqual(nuevaCredencial().secreto, secreto);
  assert.equal(credencialDe(`Bearer ${secreto}`), secreto);
  assert.equal(credencialDe(undefined), undefined, 'sin cabecera: no es un agente');
  assert.equal(credencialDe('Bearer otra-cosa'), null, 'algo que no es una credencial se rechaza');
  assert.equal(credencialDe(`Basic ${secreto}`), null);
  const llave = 'k'.repeat(40);
  const f = firmaAgente(llave, huella, 'post', '/api/landings/x/y', 1_000);
  assert.deepEqual(verificaAgente(llave, f, 'POST', '/api/landings/x/y', 1_500), { huella });
  assert.equal(verificaAgente(llave, f, 'GET', '/api/landings/x/y', 1_500), null, 'otro método');
  assert.equal(verificaAgente(llave, f, 'POST', '/api/landings/x/y/aprobacion', 1_500), null, 'otra ruta');
  assert.equal(verificaAgente(llave, f, 'POST', '/api/landings/x/y', 1_000 + VIDA_MS), null, 'vencida');
  const dePersona = firmaPersona(llave, ANA, 'POST', '/api/landings/x/y', 1_000);
  assert.equal(verificaAgente(llave, dePersona, 'POST', '/api/landings/x/y', 1_500), null, 'la firma de una persona no vale como la de un agente');
});

test('la lista cerrada: lo abierto a un agente, y aprobar, publicar y entregar un video con su nombre', () => {
  const l = `${A}/00000000-0000-4000-8000-000000000001`;
  const abiertas: [string, string, string][] = [
    ['GET', '/api/panel', 'lista'], ['POST', '/api/pedidos', 'genera'], ['GET', `/api/landings/${l}`, 'lee'], ['POST', `/api/landings/${l}`, 'ajusta'],
    ['POST', `/api/landings/${l}/comentarios`, 'comenta'], ['POST', `/api/landings/${l}/revision`, 'pide-revision'],
    ['POST', `/api/videos/${l}`, 'pide-video'], ['GET', `/api/videos/${l}`, 'lee-videos'], ['POST', `/api/landings/${l}/reescritura`, 'pide-reescritura'],
  ];
  for (const [m, r, accion] of abiertas) assert.deepEqual(accionDeAgente(m, r), { accion, abierta: true }, `${m} ${r}`);
  const cerradas: [string, string, string][] = [
    ['POST', `/api/landings/${l}/aprobacion`, 'aprueba'], ['POST', `/api/videos/${l}/video-x-v1-1/aprobacion`, 'aprueba-video'],
    ['GET', `/api/videos/${l}/video-x-v1-1/final-9x16.mp4`, 'entrega-video'], ['GET', `/api/videos/${l}/video-x-v1-1/borrador-9x16.mp4`, 'entrega-video'],
    ['POST', `/api/publicacion/${l}/prueba`, 'prueba-laboratorio'], ['POST', `/api/publicacion/${l}`, 'publica'], ['GET', `/api/publicacion/${A}`, 'publica'], ['GET', `/api/contactos/${A}`, 've-contactos'],
    ['POST', `/api/agentes/${A}`, 'credenciales'], ['POST', `/api/acceso/${A}`, 'permisos'], ['POST', `/api/externos/${A}/heygen`, 'servicios'],
    ['POST', `/api/imagenes/${A}`, 'sube-foto'], ['POST', `/api/marca/${A}`, 'marca'], ['POST', `/api/landings/${l}/comentarios/${l.slice(-36)}/cierre`, 'cierra-comentario'],
    ['DELETE', `/api/landings/${l}`, 'otra'], ['GET', '/api/algo-nuevo', 'otra'],
  ];
  for (const [m, r, accion] of cerradas) {
    const a = accionDeAgente(m, r);
    assert.deepEqual([a.accion, a.abierta, Boolean(a.motivo)], [accion, false, true], `${m} ${r}`);
  }
});

/** Un Orquestador de mentira que anota lo que se le pide y contesta como cuando ya hay tareas (como en `brief.ts`). */
const clienteFalso = (pedidos: unknown[]) => {
  const vista = { id: 's1', contextId: 'c1', estado: 'en_ejecucion', artefactos: { solicitud: { fase: 'en_trio', pregunta: null, vista_previa: null, rechazo: null, tareas: [] } } };
  return {
    envia: async (inquilino: string, _h: string, e: { entrada: Record<string, unknown> }) => { pedidos.push({ inquilino, entrada: e.entrada }); return vista; },
    lee: async () => vista,
  } as unknown as ClienteA2A;
};

/** La galería entera sobre un laboratorio sembrado, con una landing en cada negocio. Firma como la app. */
async function galeria() {
  const datos = temporal();
  const raiz = join(datos, 'landings');
  sembrado(raiz);
  const almacen: PuertoAlmacen = almacenArchivo(raiz);
  const deA = await almacen.crea({ inquilino: A, titulo: 'Comedores', origen: 'trio:a1', especificacion: await especificacion(A, 'comedores-de-oficina', 'descubre'), autor: 'trío', cuando: CUANDO });
  const deB = await almacen.crea({ inquilino: B, titulo: 'Ortodoncia', origen: 'trio:b1', especificacion: await especificacion(B, 'ortodoncia', 'descubre'), autor: 'trío', cuando: CUANDO });
  const llave = 'g'.repeat(40);
  const pedidos: unknown[] = [];
  const panel = creaPanel({ cliente: clienteFalso(pedidos), redactor: 'plantillas', galeria: 'http://127.0.0.1:1', datos, llave, almacen });
  const srv = createServer((req: IncomingMessage, res) => {
    req.headers.host = '127.0.0.1:1';
    void panel.atiende(req, res, new URL(req.url ?? '/', 'http://x').pathname, () => ({ filas: [], solicitudes: [] }) as never);
  });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  const envia = (cabeceras: Record<string, string>, metodo: string, ruta: string, cuerpo?: unknown) => fetch(`${base}${ruta}`, {
    method: metodo, headers: { 'content-type': 'application/json', ...cabeceras }, ...(cuerpo === undefined ? {} : { body: JSON.stringify(cuerpo) }),
  });
  const persona = (u: string, metodo: string, ruta: string, cuerpo?: unknown) => envia({ [CABECERA_PERSONA]: firmaPersona(llave, u, metodo, ruta) }, metodo, ruta, cuerpo);
  const agente = (secreto: string, metodo: string, ruta: string, cuerpo?: unknown) => envia({ [CABECERA_AGENTE]: firmaAgente(llave, huellaDeCredencial(secreto), metodo, ruta) }, metodo, ruta, cuerpo);
  return { persona, agente, envia, llave, raiz, deA: deA.id, deB: deB.id, pedidos, cierra: () => new Promise<void>((ok) => { srv.close(() => { ok(); }); }) };
}

interface VistaAgentes { puede: { emite: boolean; revoca: boolean }; credenciales: CredencialDeAgente[]; bitacora: Anotada[]; nueva?: { credencial: CredencialDeAgente; secreto: string } }

test('la galería: el laboratorio da la credencial, el agente trabaja en su negocio, lo prohibido se rechaza y todo queda', async () => {
  const g = await galeria();
  try {
    // La da solo el laboratorio; el secreto sale una vez y no se guarda.
    assert.equal((await g.persona(ANA, 'POST', `/api/agentes/${A}`, { accion: 'emite', nombre: 'Hermes' })).status, 403, 'alguien del cliente no la da');
    assert.equal((await g.persona(CIRO, 'GET', `/api/agentes/${A}`)).status, 404, 'para otro negocio no existe');
    const r = await g.persona(LAB, 'POST', `/api/agentes/${A}`, { accion: 'emite', nombre: 'Hermes' });
    assert.equal(r.status, 201);
    assert.equal(r.headers.get('cache-control'), 'no-store');
    const dada = (await r.json()) as VistaAgentes;
    const secreto = dada.nueva!.secreto;
    assert.match(secreto, /^plano_ag_/);
    assert.ok(!readFileSync(join(g.raiz, '.agentes.json'), 'utf8').includes(secreto), 'el secreto no se guarda');
    assert.ok(readFileSync(join(g.raiz, '.agentes.json'), 'utf8').includes(huellaDeCredencial(secreto)), 'su huella, sí');
    const vista = (await (await g.persona(BETO, 'GET', `/api/agentes/${A}`)).json()) as VistaAgentes;
    assert.deepEqual([vista.puede, vista.credenciales.map((c) => c.nombre), 'nueva' in vista], [{ emite: false, revoca: false }, ['Hermes'], false], 'la ve el negocio, sin el secreto');

    // RF-58: lo que sí puede, en su negocio.
    const panel = (await (await g.agente(secreto, 'GET', '/api/panel')).json()) as { negocios: { slug: string }[] };
    assert.deepEqual(panel.negocios.map((n) => n.slug), [A], 'solo su negocio');
    const brief = { inquilino: A, madre: false, nichos: ['comedores-de-oficina'], etapas: ['descubre'], contexto: { origen: '', conversion: '', objeciones: [] } };
    const pedido = await g.agente(secreto, 'POST', '/api/pedidos', brief);
    assert.equal(pedido.status, 201, await pedido.clone().text());
    assert.equal(g.pedidos.length, 1, 'el brief llega al Orquestador como el de una persona');
    const ruta = `/api/landings/${A}/${g.deA}`;
    const v1 = (await (await g.agente(secreto, 'GET', ruta)).json()) as VistaEditor;
    const titular = v1.ranuras.find((x) => x.bloque === 0 && x.campo === 'titular')!;
    const ajuste = await g.agente(secreto, 'POST', ruta, { base: 1, accion: { tipo: 'parche', parche: { op: 'texto', ruta: titular.ruta, texto: 'Comida de oficina, resuelta antes del mediodía' } } });
    assert.equal(ajuste.status, 200, await ajuste.clone().text());
    const v2 = (await ajuste.json()) as VistaEditor;
    assert.deepEqual([v2.version.numero, v2.historial[0]?.agente], [2, 'Hermes'], 'RF-17: la versión dice qué agente la hizo');
    const comentario = (await (await g.agente(secreto, 'POST', `${ruta}/comentarios`, { bloque: 0, texto: '¿Va mejor con el horario en el titular?' })).json()) as VistaEditor;
    assert.deepEqual(comentario.comentarios.map((c) => [c.agente, c.autor]), [['Hermes', null]], 'el comentario es del agente, no de una persona');

    // RF-60 y RF-65: aprobar, publicar y entregar un video; tampoco contactos ni credenciales.
    const prohibidas: [string, string, unknown?][] = [
      ['POST', `${ruta}/aprobacion`, { version: 2 }], ['POST', `/api/publicacion/${A}/${g.deA}`, {}],
      ['GET', `/api/videos/${A}/${g.deA}/video-comedores-v2-00000001/final-9x16.mp4`], ['GET', `/api/contactos/${A}`],
      ['POST', `/api/agentes/${A}`, { accion: 'emite', nombre: 'Otro' }],
    ];
    for (const [m, rr, c] of prohibidas) {
      const x = await g.agente(secreto, m, rr, c);
      assert.equal(x.status, 403, `${m} ${rr}`);
    }

    // RF-61: lo de otro negocio no existe para él.
    assert.equal((await g.agente(secreto, 'GET', `/api/landings/${B}/${g.deB}`)).status, 404);
    // La firma de una persona en la cabecera del agente no vale, y una credencial que no existe tampoco.
    assert.equal((await g.envia({ [CABECERA_AGENTE]: firmaPersona(g.llave, LAB, 'GET', '/api/panel') }, 'GET', '/api/panel')).status, 401);
    assert.equal((await g.agente(nuevaCredencial().secreto, 'GET', '/api/panel')).status, 401);

    // RF-63: todo quedó, con su resultado, lo último primero.
    const b = ((await (await g.persona(BETO, 'GET', `/api/agentes/${A}`)).json()) as VistaAgentes).bitacora;
    assert.deepEqual(b.map((x) => x.accion).reverse(), ['lista', 'genera', 'lee', 'ajusta', 'comenta', 'aprueba', 'publica', 'entrega-video', 've-contactos', 'credenciales', 'lee']);
    assert.ok(b.every((x) => x.nombre === 'Hermes' && x.credencial === dada.nueva!.credencial.id));
    assert.match(b.find((x) => x.accion === 'aprueba')!.resultado, /^rechazada \(403\): Aprobar/);
    assert.match(b.find((x) => x.accion === 'ajusta')!.resultado, /^hecha \(200\)$/);
    assert.match(b[0]!.resultado, /^rechazada \(404\)$/, 'lo de otro negocio queda como rechazado');

    // RF-62: la revoca alguien del negocio con permiso de aprobar; lo siguiente se rechaza y también queda.
    assert.equal((await g.persona(BETO, 'POST', `/api/agentes/${A}`, { accion: 'revoca', credencial: dada.nueva!.credencial.id })).status, 403);
    assert.equal((await g.persona(LAB, 'POST', `/api/acceso/${A}`, { accion: 'otorga', usuario: ANA, permiso: 'aprueba' })).status, 200);
    assert.equal((await g.persona(ANA, 'POST', `/api/agentes/${A}`, { accion: 'revoca', credencial: dada.nueva!.credencial.id })).status, 200);
    const tras = await g.agente(secreto, 'GET', '/api/panel');
    assert.equal(tras.status, 401);
    const ultima = ((await (await g.persona(ANA, 'GET', `/api/agentes/${A}`)).json()) as VistaAgentes).bitacora[0]!;
    assert.deepEqual([ultima.accion, ultima.resultado], ['lista', 'rechazada (401): la credencial está revocada']);
    assert.equal(((await (await g.persona(CIRO, 'GET', `/api/agentes/${B}`)).json()) as VistaAgentes).bitacora.length, 0, 'el otro negocio no ve nada de esto');
  } finally { await g.cierra(); }
});
