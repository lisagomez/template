/**
 * El formulario y los contactos (PRP-014, fase 8, tras la firma de C3 y AISIA del 2026-11-10), sin base real: la
 * página lleva la casilla sin marcar y el campo trampa; un envío crea contacto y consentimiento; un envío masivo se
 * corta; el borrado elimina el contacto y deja su constancia; la hoja CSV no ejecuta fórmulas; y no hay `service_role`
 * en la ruta (verificable en el código). La base (rol dedicado, RLS) se prueba en `contactos-base.ts`.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request, type Server } from 'node:http';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { renderiza, leeRecursos } from '../dist/index.js';
import { almacenArchivo } from '../dist/almacen/index.js';
import {
  CAMPO_CASILLA, CAMPO_TRAMPA, ErrorContactos, TOPE_POR_LANDING_AL_DIA, aCsv, capturaRealAbierta, contactosArchivo, creaLimites, leeEnvio, utmDe,
  type CampoDeclarado, type Envio, type EstadoDeVersion,
} from '../dist/contactos/index.js';
import { creaContactos } from '../servicios/contactos.ts';
import { REPO, especificacion, escenaDe, inquilinos, juzga, temporal, laboratorio } from './_ayuda.ts';

const CAMPOS_T25: CampoDeclarado[] = [
  { nombre: 'nombre', requerido: true }, { nombre: 'correo', requerido: true }, { nombre: 'empresa', requerido: true }, { nombre: 'telefono', requerido: false },
];
const bueno = (extra: Record<string, string> = {}) => new URLSearchParams({ nombre: 'Ana Prueba', correo: 'Ana@Ejemplo.invalid', empresa: 'Despacho Prueba', telefono: '', [CAMPO_TRAMPA]: '', [CAMPO_CASILLA]: 'si', ...extra }).toString();

test('la página de Turno 25 lleva la casilla sin marcar, el campo trampa y el teléfono opcional, y el Supervisor la aprueba', async () => {
  const s = await especificacion('turno-25', 'despachos-contables', 'compara');
  const html = renderiza(s, leeRecursos(s, REPO)).get('sitio/index.html');
  assert.ok(typeof html === 'string');
  assert.match(html, /<form class="formulario" method="post" action="\/formulario">/);
  assert.match(html, /<input id="c-acepto_aviso" name="acepto_aviso" type="checkbox" value="si" required>/);
  assert.doesNotMatch(html, /acepto_aviso"[^>]*checked/);
  assert.match(html, /<div class="trampa" aria-hidden="true">.*name="pagina_web" type="text" tabindex="-1" autocomplete="off">/);
  assert.match(html, /name="telefono" type="tel" autocomplete="tel">/, 'el teléfono no es obligatorio');
  assert.match(html, /name="correo" type="email" autocomplete="email" required>/);
  assert.match(html, /form-action (?:'|&#39;)self(?:'|&#39;); base-uri/, 'un destino de la misma página no suma orígenes a la CSP');
  assert.match(html, /<a href="\/aviso-de-privacidad\/">Aviso de privacidad<\/a>/);
  const v = await juzga(escenaDe(s));
  assert.equal(v.veredicto, 'aprobado', JSON.stringify(v.hallazgos));
});

test('leer un envío: solo los campos de la página, la casilla obligatoria, la trampa descarta y el motivo no repite lo escrito', () => {
  const ok = leeEnvio(bueno(), CAMPOS_T25);
  assert.deepEqual(ok, { tipo: 'envio', clave: 'correo:ana@ejemplo.invalid', datos: { nombre: 'Ana Prueba', correo: 'Ana@Ejemplo.invalid', empresa: 'Despacho Prueba', telefono: null } });
  assert.deepEqual(leeEnvio(bueno({ [CAMPO_TRAMPA]: 'http://spam.invalid' }), CAMPOS_T25), { tipo: 'trampa' });
  const casos: [string, RegExp][] = [
    [bueno({ [CAMPO_CASILLA]: '' }), /casilla/],
    [`${bueno()}&boletin=si`, /campos que no son suyos/],
    [`${bueno()}&nombre=Otra`, /campos que no son suyos/],
    [bueno({ correo: 'no-es-correo' }), /correo/],
    [bueno({ empresa: '' }), /Falta tu empresa/],
    [bueno({ telefono: '12' }), /teléfono/],
    [bueno({ nombre: 'x'.repeat(5000) }), /demasiado grande/],
    [bueno({ nombre: 'Ana\u0007' }), /caracteres/],
  ];
  for (const [cuerpo, motivo] of casos) {
    const l = leeEnvio(cuerpo, CAMPOS_T25);
    assert.equal(l.tipo, 'rechazo', cuerpo.slice(0, 80));
    if (l.tipo === 'rechazo') {
      assert.match(l.motivo, motivo);
      assert.doesNotMatch(l.motivo, /Ana|no-es-correo|boletin|xxxx/, 'el motivo no repite lo escrito');
    }
  }
  const soloTel = leeEnvio(new URLSearchParams({ nombre: 'Beto', telefono: '+52 55 1234 5678', [CAMPO_CASILLA]: 'si', [CAMPO_TRAMPA]: '' }).toString(), [{ nombre: 'nombre', requerido: true }, { nombre: 'telefono', requerido: true }]);
  assert.equal(soloTel.tipo === 'envio' && soloTel.clave, 'telefono:525512345678');
});

test('el UTM sale del Referer y nada más de la URL; el límite por IP corta al sexto envío de la hora', () => {
  assert.deepEqual(utmDe('http://x.localhost/a/?utm_source=boletin&utm_campaign=otono&correo=ana%40x.invalid&utm_term=%07'), { utm_source: 'boletin', utm_campaign: 'otono' });
  assert.deepEqual(utmDe('javascript:alert(1)'), {});
  assert.deepEqual(utmDe(undefined), {});
  let ahora = new Date('2026-11-10T10:00:00Z');
  const l = creaLimites({ reloj: () => ahora });
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(() => l.admite('10.0.0.1')), [true, true, true, true, true, false]);
  assert.equal(l.admite('10.0.0.2'), true, 'otra IP tiene su propia cuenta');
  ahora = new Date('2026-11-10T11:00:01Z');
  assert.equal(l.admite('10.0.0.1'), true, 'pasada la hora vuelve a admitir');
});

test('la hoja CSV neutraliza fórmulas y escapa comillas', () => {
  const envio = { landing: '00000000-0000-4000-8000-000000000001', version: 1, utm: { utm_source: '=cmd' }, aviso: 'v1', finalidad: 'agendar', cuando: '2026-11-10T10:00:00.000Z' };
  const csv = aCsv([{ id: '00000000-0000-4000-8000-0000000000c1', inquilino: 'turno-25', nombre: '=HYPERLINK("http://x.invalid","clic")', correo: '@x', telefono: '+5255', empresa: 'La "Buena"', creado: envio.cuando, ultimoEnvio: envio.cuando, envios: [envio] }]);
  assert.ok(csv.startsWith('﻿"Nombre"'));
  assert.ok(csv.includes(`"'=HYPERLINK(""http://x.invalid"",""clic"")"`));
  assert.ok(csv.includes(`"'@x"`) && csv.includes(`"'+5255"`) && csv.includes(`"'=cmd"`) && csv.includes('"La ""Buena"""'));
});

const LANDING = '00000000-0000-4000-8000-0000000000aa';
const envioDe = (cuando: string, clave = 'correo:ana@ejemplo.invalid', datos: Partial<Envio['datos']> = {}): Envio => ({
  inquilino: 'turno-25', landing: LANDING, version: 1, clave, utm: { utm_source: 'prueba' }, aviso: 'aviso-v1', finalidad: 'agendar tu diagnóstico', cuando,
  datos: { nombre: 'Ana', correo: 'ana@ejemplo.invalid', telefono: null, empresa: null, ...datos },
});

test('en archivo: un envío crea contacto y consentimiento, el repetido se junta, el tope corta y borrar deja constancia', async () => {
  let estado: EstadoDeVersion = 'aprobada';
  const ahora = new Date('2026-11-10T12:00:00Z');
  const p = contactosArchivo(temporal(), { aprobada: async () => estado, reloj: () => ahora });
  assert.equal(await p.recepcion.recibe(envioDe('2026-11-10T10:00:00.000Z')), 'guardado');
  assert.equal(await p.recepcion.recibe(envioDe('2026-11-10T10:05:00.000Z', undefined, { nombre: null, empresa: 'Despacho' })), 'guardado');
  const c = p.contactos('turno-25');
  const [uno, ...otros] = await c.lista();
  assert.equal(otros.length, 0, 'el mismo correo es un solo contacto');
  assert.equal(uno?.nombre, 'Ana', 'un campo vacío no borra lo que ya estaba');
  assert.equal(uno?.empresa, 'Despacho');
  assert.deepEqual(uno?.envios.map((e) => [e.aviso, e.finalidad, e.utm.utm_source]), [['aviso-v1', 'agendar tu diagnóstico', 'prueba'], ['aviso-v1', 'agendar tu diagnóstico', 'prueba']]);
  assert.deepEqual(await p.contactos('nogal-y-sal').lista(), [], 'otro negocio no ve nada');
  estado = 'sin-aprobar';
  await assert.rejects(p.recepcion.recibe(envioDe('2026-11-10T10:06:00.000Z')), (e: unknown) => e instanceof ErrorContactos && e.codigo === 'sin-permiso');
  estado = 'no-existe';
  await assert.rejects(p.recepcion.recibe(envioDe('2026-11-10T10:06:00.000Z')), (e: unknown) => e instanceof ErrorContactos && e.codigo === 'no-existe');
  estado = 'aprobada';
  for (let i = 2; i < TOPE_POR_LANDING_AL_DIA; i += 1) await p.recepcion.recibe(envioDe('2026-11-10T11:00:00.000Z', `correo:p${i}@x.invalid`));
  assert.equal(await p.recepcion.recibe(envioDe('2026-11-10T11:30:00.000Z', 'correo:sobra@x.invalid')), 'tope', 'el envío 201 del día no se guarda');
  assert.equal(await p.recepcion.recibe(envioDe('2026-11-11T08:00:00.000Z', 'correo:manana@x.invalid')), 'guardado', 'al otro día vuelve a recibir');
  assert.equal((await c.exporta('ana')).length, TOPE_POR_LANDING_AL_DIA);
  assert.equal(await c.borra(uno!.id, 'ana'), true);
  assert.equal(await c.borra(uno!.id, 'ana'), false);
  assert.ok(!(await c.lista()).some((x) => x.id === uno!.id));
  assert.deepEqual((await c.bitacora()).map((b) => [b.accion, b.cuantos, b.autor]), [['borra', 1, 'ana'], ['exporta', TOPE_POR_LANDING_AL_DIA, 'ana']]);
});

test('la retención: a los 12 meses del último envío el contacto se borra solo, con constancia y sin autor', async () => {
  const raiz = temporal();
  const p = contactosArchivo(raiz, { aprobada: async () => 'aprobada' });
  await p.recepcion.recibe(envioDe('2025-11-01T10:00:00.000Z', 'correo:vieja@x.invalid'));
  await p.recepcion.recibe(envioDe('2026-01-10T10:00:00.000Z', 'correo:nueva@x.invalid'));
  assert.equal(await p.purga(new Date('2026-11-10T00:00:00Z')), 1);
  assert.deepEqual((await p.contactos('turno-25').lista()).map((c) => c.correo), ['ana@ejemplo.invalid']);
  const hoja = JSON.parse(readFileSync(join(raiz, 'turno-25.json'), 'utf8')) as { borrados: Record<string, unknown>[] };
  assert.deepEqual(Object.keys(hoja.borrados[0]!).sort(), ['autor', 'contacto', 'cuando', 'motivo'], 'la constancia no lleva datos personales');
  assert.equal(hoja.borrados[0]!.motivo, 'retencion');
  assert.deepEqual((await p.contactos('turno-25').bitacora())[0], { accion: 'purga', cuantos: 1, autor: null, cuando: '2026-11-10T00:00:00.000Z' });
});

interface Respuesta { status: number; cuerpo: string; tipo: string }
function pide(srv: Server, metodo: string, ruta: string, o: { host?: string; cuerpo?: string; referer?: string } = {}): Promise<Respuesta> {
  const { port } = srv.address() as { port: number };
  return new Promise((ok, mal) => {
    const headers: Record<string, string> = { host: o.host ?? `127.0.0.1:${port}` };
    if (o.cuerpo !== undefined) headers['content-type'] = 'application/x-www-form-urlencoded';
    if (o.referer) headers.referer = o.referer;
    const r = request({ host: '127.0.0.1', port, method: metodo, path: ruta, headers }, (res) => {
      const partes: Buffer[] = [];
      res.on('data', (p: Buffer) => partes.push(p));
      res.on('end', () => ok({ status: res.statusCode ?? 0, cuerpo: Buffer.concat(partes).toString('utf8'), tipo: String(res.headers['content-type'] ?? '') }));
    });
    r.on('error', mal);
    r.end(o.cuerpo);
  });
}

test('la vista de laboratorio sirve la versión aprobada, recibe el formulario y el panel lista, exporta y borra', async () => {
  const almacen = almacenArchivo(temporal());
  const s = await especificacion('turno-25', 'despachos-contables', 'compara');
  const l = await almacen.crea({ inquilino: 'turno-25', titulo: 'Prueba', origen: 'prueba:formulario', especificacion: s, autor: 'prueba', cuando: '2026-11-10T09:00:00.000Z' });
  const sinAprobar = await almacen.crea({ inquilino: 'turno-25', titulo: 'Sin aprobar', origen: 'prueba:sin', especificacion: s, autor: 'prueba', cuando: '2026-11-10T09:00:00.000Z' });
  await almacen.aprobaciones('turno-25').aprueba(l.id, { version: 1, huella: 'a'.repeat(64), reglasHuella: 'r', gates: 27, autor: 'prueba', cuando: '2026-11-10T09:01:00.000Z' });
  const srv = createServer((req, res) => {
    const ruta = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    void (async () => {
      if (await c.sitio(req, res, ruta)) return;
      if (await c.atiende(req, res, ruta, laboratorio)) return;
      res.statusCode = 404; res.end();
    })();
  });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const c = creaContactos({ almacen, negocios: inquilinos, repo: REPO, raiz: temporal(), puerto: (srv.address() as { port: number }).port });
  const host = new URL(c.vistaDe('turno-25', l.id)).host;
  try {
    assert.equal((await pide(srv, 'GET', '/', { host })).status, 302);
    const pagina = await pide(srv, 'GET', s.url.ruta, { host });
    assert.equal(pagina.status, 200);
    assert.match(pagina.cuerpo, /name="acepto_aviso"/);
    assert.match((await pide(srv, 'GET', '/aviso-de-privacidad/', { host })).cuerpo, /Borrador no vigente/);
    assert.equal((await pide(srv, 'GET', s.url.ruta, { host: new URL(c.vistaDe('turno-25', sinAprobar.id)).host })).status, 404, 'sin aprobación no hay vista');
    const referer = `http://${host}${s.url.ruta}?utm_source=prueba&utm_medium=correo`;
    const r = await pide(srv, 'POST', '/formulario', { host, cuerpo: bueno(), referer });
    assert.equal(r.status, 200, r.cuerpo);
    assert.match(r.cuerpo, /Recibido/);
    assert.doesNotMatch(r.cuerpo, /Ana Prueba|Ejemplo\.invalid|Despacho Prueba/, 'la respuesta no repite lo escrito');
    assert.equal((await pide(srv, 'POST', '/formulario', { host, cuerpo: bueno({ [CAMPO_TRAMPA]: 'spam', correo: 'bot@x.invalid' }) })).status, 200, 'al bot se le responde igual');
    assert.equal((await pide(srv, 'POST', '/formulario', { host, cuerpo: bueno({ [CAMPO_CASILLA]: '' }) })).status, 422);
    assert.equal((await pide(srv, 'POST', '/formulario', { host: new URL(c.vistaDe('turno-25', sinAprobar.id)).host, cuerpo: bueno() })).status, 404);
    const lista = JSON.parse((await pide(srv, 'GET', '/api/contactos/turno-25')).cuerpo) as { contactos: { id: string; correo: string; envios: { utm: Record<string, string>; aviso: string }[] }[]; aviso: string };
    assert.deepEqual(lista.contactos.map((x) => x.correo), ['Ana@Ejemplo.invalid'], 'el bot no quedó');
    assert.deepEqual(lista.contactos[0]!.envios[0]!.utm, { utm_source: 'prueba', utm_medium: 'correo' });
    assert.equal(lista.contactos[0]!.envios[0]!.aviso, 'aviso-landings-borrador-2026-11-09');
    for (const n of ['cuarto', 'quinto']) assert.equal((await pide(srv, 'POST', '/formulario', { host, cuerpo: bueno() })).status, 200, `el ${n} de la hora`);
    assert.equal((await pide(srv, 'POST', '/formulario', { host, cuerpo: bueno() })).status, 429, 'el sexto de la hora desde la misma IP se corta');
    const csv = await pide(srv, 'POST', '/api/contactos/turno-25/exporta');
    assert.match(csv.tipo, /text\/csv/);
    assert.match(csv.cuerpo, /Ana@Ejemplo\.invalid/);
    assert.equal((await pide(srv, 'DELETE', `/api/contactos/turno-25/${lista.contactos[0]!.id}`)).status, 200);
    const despues = JSON.parse((await pide(srv, 'GET', '/api/contactos/turno-25')).cuerpo) as { contactos: unknown[]; bitacora: { accion: string }[] };
    assert.deepEqual(despues.contactos, []);
    assert.deepEqual(despues.bitacora.map((b) => b.accion), ['borra', 'exporta']);
  } finally {
    srv.close();
  }
});

const sinComentarios = (t: string) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '').replace(/\s\/\/.*$/gm, '');

test('no hay service_role en la recepción ni en el panel de contactos (C7), y el gate de la captura real solo abre con 1', () => {
  const dir = join(REPO, 'tools/landing-nicho/src/contactos');
  const archivos = [...readdirSync(dir).map((f) => join(dir, f)), join(REPO, 'tools/landing-nicho/servicios/contactos.ts')];
  for (const f of archivos) assert.doesNotMatch(sinComentarios(readFileSync(f, 'utf8')), /service_role|SERVICE_ROLE|bypassrls/i, f);
  assert.equal(capturaRealAbierta({}), false);
  assert.equal(capturaRealAbierta({ LANDINGS_CAPTURA_REAL: 'true' }), false);
  assert.equal(capturaRealAbierta({ LANDINGS_CAPTURA_REAL: '1' }), true);
});
