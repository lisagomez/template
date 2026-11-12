/**
 * La revisión y la aprobación desde el editor (PRP-014 fase 5). Una siembra por familia de chequeo, metida en una versión
 * sin pasar por el editor (lo que dejaría una lista de promesas cambiada, una regla nueva o un dato viejo), la juzga el
 * Supervisor real y el hallazgo queda señalado en su sección. Luego el ciclo por las rutas de la galería: no se aprueba
 * sin revisión, se aprueba la huella de la versión revisada, y editar la deja revocada.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Bloque, Especificacion, Medicion, Medir, ReglaDura } from '../dist/index.js';
import { ubicaHallazgos, versionInicial, type VistaEditor } from '../dist/editor/index.js';
import { almacenArchivo } from '../dist/almacen/index.js';
import { creaEditor } from '../servicios/editor.ts';
import { creaRevisor } from '../servicios/revision.ts';
import { REPO, escenaDe, especificacion, inquilinos, juzga, medicionSana, temporal, laboratorio, quienCon } from './_ayuda.ts';
import type { Quien } from '../servicios/quien.ts';

const turno = () => especificacion('turno-25', 'despachos-contables', 'descubre');
const iDe = (s: Especificacion, tipo: Bloque['tipo']) => s.bloques.findIndex((b) => b.tipo === tipo);
type Casos = Extract<Bloque, { tipo: 'casos' }>;

/** Una frase libre metida en el detalle del primer caso, con su procedencia: como si la hubiera dejado una versión vieja. */
function conDetalle(s: Especificacion, texto: string): Especificacion {
  const x = structuredClone(s);
  (x.bloques[iDe(x, 'casos')] as Casos).items[0]!.detalle = texto;
  x.procedencia.push({ tipo: 'libre', texto, fuente: 'edición de una versión vieja', ranura: `bloques.${iDe(x, 'casos')}.items.0.detalle` });
  return x;
}

/** Un medidor con forma buena y la proporción de color de cada regla en 5 %; lo que cambie una siembra se le pisa. */
const medir = (cambios: (m: Medicion) => Medicion = (m) => m): Medir => async (_raiz: string, reglas: readonly ReglaDura[]) => {
  const p = Object.fromEntries(reglas.filter((r) => r.tipo === 'proporcion-color').map((r) => [r.texto, 5]));
  return cambios(medicionSana({ reglasDuras: reglas } as never, { movil: { ancho: 360, alto: 640, desborde: false, ctaFondoPx: 340, objetivosChicos: [], bajoContraste: [], cubreContenido: [], proporciones: p, pantallas: 4 } }));
};

async function ubicados(s: Especificacion, m: Medir = medir()) {
  const v = await juzga(escenaDe(s), { medir: m });
  return { v, h: ubicaHallazgos(s, v.hallazgos) };
}

const en = (h: Awaited<ReturnType<typeof ubicados>>['h'], regla: string) => h.filter((x) => x.regla === regla);

test('una siembra por familia queda en rojo y señalada en la sección que la causa', async () => {
  const s = await turno();
  const casos = iDe(s, 'casos') >= 0 ? iDe(s, 'casos') : null;
  assert.notEqual(casos, null, 'la página de Turno 25 tiene casos');
  const fuera = structuredClone(s);
  (fuera.bloques[casos!] as Casos).items[0]!.promesa = 'Bordamos cualquier diseño en un día';
  fuera.procedencia.push({ tipo: 'promesa', texto: 'Bordamos cualquier diseño en un día', fuente: 'lista vieja', claim: 'X9' });
  const siembras: readonly (readonly [string, Especificacion, string])[] = [
    ['Claims: promesa fuera de la lista', fuera, 'claims_aprobados'],
    ['Claims: texto libre que promete', conDetalle(s, 'Entregamos en 48 horas, garantizado'), 'libres_sin_promesa'],
    ['Prueba: cifra de ejemplo de la guía', conDetalle(s, 'Pasa de 36 horas de captura a nada'), 'sin_cifras_de_ejemplo'],
    ['Patrones oscuros: urgencia falsa', conDetalle(s, 'Solo hoy revisamos tu caso'), 'sin_patrones_oscuros'],
    ['Privacidad: dato personal', conDetalle(s, 'Escríbele a ana.perez@correo.com'), 'sin_datos_personales'],
    ['Marca: nombre mal escrito', conDetalle(s, 'Así trabaja Turno25 contigo'), 'reglas_duras_de_marca'],
  ];
  for (const [familia, sembrada, regla] of siembras) {
    const { v, h } = await ubicados(sembrada);
    assert.equal(v.veredicto, 'rechazado', familia);
    const delaRegla = en(h, regla);
    assert.ok(delaRegla.length > 0, `${familia}: sin hallazgo de ${regla} (${JSON.stringify(h.map((x) => x.regla))})`);
    assert.ok(delaRegla.every((x) => x.bloque === casos), `${familia}: señalado en ${JSON.stringify(delaRegla.map((x) => x.bloque))}, no en los casos (${casos})`);
  }
  const lejos = await ubicados(s, medir((m) => ({ ...m, movil: { ...m.movil, ctaFondoPx: 1400 } })));
  assert.ok(en(lejos.h, 'cta_en_primera_pantalla').every((x) => x.bloque === 0) && en(lejos.h, 'cta_en_primera_pantalla').length === 1, 'Conversión: en la primera pantalla');
  const lenta = await ubicados(s, medir((m) => ({ ...m, lcpMs: 9000 })));
  const rendimiento = lenta.h.filter((x) => x.regla === 'movil_sin_desborde');
  assert.ok(rendimiento.length > 0 && rendimiento.every((x) => x.bloque === null), 'Rendimiento: de la página entera');
});

/** Una galería sobre un almacén y una carpeta de revisiones. Con las mismas carpetas es la misma galería reiniciada. */
async function galeria(o: { raiz?: string; carpeta?: string; quien?: Quien } = {}) {
  const raiz = o.raiz ?? temporal();
  const carpeta = o.carpeta ?? temporal();
  const almacen = almacenArchivo(raiz);
  const s = await turno();
  const l = await almacen.crea({ inquilino: 'turno-25', titulo: 'Despachos contables', origen: 'trio:t1', especificacion: s, autor: 'trío', cuando: '2026-11-09T10:00:00.000Z' });
  const revisor = creaRevisor({ repo: REPO, carpeta, negocios: inquilinos, medir: medir() });
  const editor = creaEditor({ almacen, negocios: inquilinos, repo: REPO, revisor });
  const quien = o.quien ?? laboratorio;
  const srv = createServer((req, res) => { void editor.atiende(req, res, decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname), quien); });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/api/landings/turno-25/${l.id}`;
  const post = (ruta: string, cuerpo: unknown) => fetch(`${base}${ruta}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) });
  return { almacen, raiz, carpeta, l, s, post, base, cierra: () => new Promise<void>((ok) => { srv.close(() => { ok(); }); }) };
}

const vista = async (r: Response) => { assert.equal(r.status, 200, await r.clone().text()); return (await r.json()) as VistaEditor & { readonly permisos: readonly string[] }; };

test('no se aprueba sin revisión; se aprueba la huella revisada; editar deja la aprobación revocada', async () => {
  const g = await galeria();
  try {
    assert.equal((await g.post('/aprobacion', { version: 1 })).status, 422, 'sin revisión no se aprueba');
    const revisada = await vista(await g.post('/revision', {}));
    assert.equal(revisada.revision?.veredicto, 'aprobado', JSON.stringify(revisada.revision?.hallazgos.slice(0, 3)));
    assert.match(revisada.revision!.huella!, /^[0-9a-f]{64}$/);
    assert.equal(revisada.aprobacion, null);
    const aprobada = await vista(await g.post('/aprobacion', { version: 1 }));
    assert.deepEqual({ v: aprobada.aprobacion?.version, h: aprobada.aprobacion?.huella, vigente: aprobada.aprobacion?.vigente }, { v: 1, h: revisada.revision!.huella, vigente: true });
    const editada = await vista(await g.post('', { base: 1, accion: { tipo: 'parche', parche: { op: 'diseno', diseno: 'portada' } } }));
    assert.equal(editada.aprobacion?.vigente, false, 'editar revoca');
    assert.equal(editada.aprobacion?.version, 1);
    assert.equal(editada.revision, null, 'la revisión de la versión 1 no dice nada de la 2');
    assert.equal((await g.post('/aprobacion', { version: 1 })).status, 409, 'una versión vieja no se aprueba');
    assert.equal((await g.post('/aprobacion', { version: 2 })).status, 422, 'la 2 todavía no se revisa');
    const otra = await vista(await g.post('/revision', {}));
    assert.equal(otra.revision?.version, 2);
    assert.notEqual(otra.revision?.huella, revisada.revision?.huella, 'otro diseño, otra huella');
  } finally { await g.cierra(); }
});

test('una versión con hallazgos no se aprueba, y la revisión los trae señalados con lo que falta confirmar', async () => {
  const g = await galeria();
  try {
    const pv = g.almacen.versiones('turno-25');
    const sembrada = conDetalle(g.s, 'Solo hoy revisamos tu caso');
    await pv.agrega(g.l.id, { ...versionInicial(sembrada, 'una versión vieja', '2026-11-09T10:01:00.000Z'), numero: 2, anterior: 1 });
    const v = await vista(await g.post('/revision', {}));
    assert.equal(v.revision?.veredicto, 'rechazado');
    const oscuro = v.revision!.hallazgos.find((x) => x.regla === 'sin_patrones_oscuros')!;
    assert.equal(oscuro.bloque, iDe(sembrada, 'casos'));
    assert.equal(oscuro.familia, 'Patrones oscuros');
    assert.ok(v.porConfirmar.pendientes.length > 0, 'la página de Turno 25 trae lo que falta confirmar');
    const r = await g.post('/aprobacion', { version: 2 });
    assert.equal(r.status, 422);
    assert.match(((await r.json()) as { error: string }).error, /hallazgo/);
  } finally { await g.cierra(); }
});

test('la revisión sobrevive a reiniciar la galería; aprobar pide el permiso y lo de otro negocio no existe (spec 016)', async () => {
  const g = await galeria();
  let revisada: VistaEditor;
  try {
    revisada = await vista(await g.post('/revision', {}));
    assert.equal(revisada.revision?.veredicto, 'aprobado');
  } finally { await g.cierra(); }

  // La misma galería, reiniciada: otro proceso sobre los mismos archivos, con una persona que no aprueba.
  const sinAprobar = await galeria({ raiz: g.raiz, carpeta: g.carpeta, quien: quienCon('beto', ['ve_contactos']) });
  try {
    const v = await vista(await fetch(sinAprobar.base));
    assert.deepEqual({ veredicto: v.revision?.veredicto, huella: v.revision?.huella }, { veredicto: 'aprobado', huella: revisada.revision!.huella }, 'RF-6: la revisión sigue ahí');
    assert.deepEqual(v.permisos, ['ve_contactos']);
    const r = await sinAprobar.post('/aprobacion', { version: 1 });
    assert.equal(r.status, 403, 'RF-4: sin el permiso no se aprueba');
    assert.equal(((await r.json()) as { falta: string }).falta, 'aprueba');
    assert.deepEqual(await g.almacen.aprobaciones('turno-25').lee(g.l.id), [], 'y no quedó aprobada');
  } finally { await sinAprobar.cierra(); }

  const ajena = await galeria({ raiz: g.raiz, carpeta: g.carpeta, quien: quienCon('ciro', ['aprueba'], (i) => i === 'nogal-y-sal') });
  try {
    assert.equal((await fetch(ajena.base)).status, 404, 'RF-3: la de otro negocio no existe');
    assert.equal((await ajena.post('/aprobacion', { version: 1 })).status, 404);
    assert.equal((await ajena.post('/revision', {})).status, 404);
  } finally { await ajena.cierra(); }

  const conPermiso = await galeria({ raiz: g.raiz, carpeta: g.carpeta, quien: quienCon('ana', ['aprueba']) });
  try {
    const aprobada = await vista(await conPermiso.post('/aprobacion', { version: 1 }));
    assert.deepEqual({ huella: aprobada.aprobacion?.huella, autor: (await g.almacen.aprobaciones('turno-25').lee(g.l.id))[0]?.autor }, { huella: revisada.revision!.huella, autor: 'ana' },
      'se aprueba con la revisión guardada, sin volver a revisar, y la aprobación es de quien aprobó');
  } finally { await conPermiso.cierra(); }
});
