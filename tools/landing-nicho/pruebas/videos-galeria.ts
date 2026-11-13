/**
 * Los videos por la galería (spec 016, fase 7 del PRP-015), con el almacén en archivo y un trío falso (sin navegador ni
 * voz): pedir lo puede una persona o un agente del negocio; lo que el Supervisor aprobó se guarda cuando una persona
 * mira; aprobar lo hace una persona con el permiso (un agente recibe 403), solo con la versión actual (si cambió, el
 * video está desactualizado), sin nada POR CONFIRMAR y si el final es el borrador revisado; «otra idea» conserva el
 * anterior y le pasa su idea al encargo; lo de otro negocio no se ve.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import type { Encargo, MaterialDeEncargo, TrioVideo } from '../../plano-video/dist/index.js';
import { almacenArchivo, type PuertoAlmacen } from '../dist/almacen/index.js';
import { POR_CONFIRMAR } from '../dist/index.js';
import { creaVideos, type Finales } from '../servicios/videos.ts';
import type { Quien } from '../servicios/quien.ts';
import { REPO, especificacion, inquilinos, quienCon, temporal } from './_ayuda.ts';

const CUANDO = '2026-11-13T10:00:00.000Z';
const NEGOCIO = 'turno-25';
const deTurno = (slug: string) => slug === NEGOCIO;
const ANA = quienCon('ana', ['aprueba'], deTurno);
const BETO = quienCon('beto', [], deTurno);
const AGENTE = quienCon('agente-1', ['aprueba'], deTurno, true);
const CIRO = quienCon('ciro', ['aprueba'], (slug) => slug === 'faro-textil');

const mp4 = Uint8Array.from([0, 0, 0, 24, ...Buffer.from('ftypisom'), 0, 0, 2, 0, 9, 9, 9, 9]);
const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3, 4]);
const wav = (() => { const b = Buffer.alloc(48); b.write('RIFF', 0); b.write('WAVE', 8); b.writeUInt32LE(22_050, 24); return new Uint8Array(b); })();

/** Un trío que no rinde: escribe un paquete como el del motor y lo da por aprobado por el Supervisor. */
function trioFalso(encargos: Encargo[]) {
  return (materialDe: (e: Encargo) => Promise<MaterialDeEncargo>): TrioVideo => {
    const volumen = temporal();
    const filas = new Map<string, { estado: string; huella: string; intentos: number; motivo: string | null; resultado: { worktree: string }; tarea: { contexto: Encargo } }>();
    let n = 0;
    const orquestador = {
      async pide(inquilino: string, _d: string, entrada: Record<string, unknown>) {
        const e = { ...entrada, inquilino, proporciones: ['9:16', '16:9'] } as unknown as Encargo;
        const m = await materialDe(e);
        encargos.push(e);
        const id = `video-${String(entrada.landing).toLowerCase().slice(0, 20)}-v${e.version}-0000000${(n += 1)}`;
        const dir = join(volumen, id);
        mkdirSync(join(dir, '9x16'), { recursive: true });
        writeFileSync(join(dir, 'guion.json'), JSON.stringify({ version: 1, tratamiento: { idea: `Idea ${n}: leer la página.`, motivo: 'la página', descartadas: [] }, frases: [{ texto: m.material.accion, hechos: ['v:accion'], pantalla: null }] }));
        writeFileSync(join(dir, 'cola.json'), JSON.stringify({ titulo: `${m.material.marca}`, descripcion: m.material.accion, segundoMiniatura: 1 }));
        writeFileSync(join(dir, 'composicion.json'), JSON.stringify({ version: 1, escenas: [] }));
        writeFileSync(join(dir, '9x16', 'video-9x16-borrador.mp4'), mp4);
        for (const p of ['hoja-9x16.png', 'miniatura-borrador.png']) writeFileSync(join(dir, p), png);
        writeFileSync(join(dir, 'voz.wav'), wav);
        filas.set(id, { estado: 'aprobada', huella: 'e'.repeat(64), intentos: 1, motivo: null, resultado: { worktree: id }, tarea: { contexto: e } });
        return { id: `s${n}`, fase: 'en_trio', pregunta: null, vista_previa: null, rechazo: null, tareas: [{ task_id: id, estado: 'aprobada', intentos: 1, huella: null, motivo: null, objetivo: 'video' }] };
      },
      async lee(_i: string, id: string) { return filas.get(id) ?? null; },
      async aprueba(_i: string, id: string) { filas.get(id)!.estado = 'concretada'; return { ok: true, huella: 'e'.repeat(64) }; },
      async quietas() {},
    };
    return { orquestador, volumen } as unknown as TrioVideo;
  };
}

async function galeria(almacen: PuertoAlmacen, finales: Finales = { ok: true, finales: [{ nombre: 'final-9x16.mp4', bytes: mp4 }, { nombre: 'miniatura.png', bytes: png }] }) {
  const encargos: Encargo[] = [];
  const videos = creaVideos({ almacen, negocios: inquilinos, repo: REPO, carpeta: temporal(), reloj: () => new Date(CUANDO), trio: trioFalso(encargos), finales: async () => finales, listo: async () => null });
  let quien: Quien = ANA;
  const srv = createServer((req, res) => { void videos.atiende(req, res, new URL(req.url ?? '/', 'http://x').pathname, quien); });
  await new Promise<void>((ok) => { srv.listen(0, '127.0.0.1', ok); });
  const base = `http://127.0.0.1:${(srv.address() as AddressInfo).port}/api/videos`;
  return { encargos, base, como: (q: Quien) => { quien = q; }, cierra: () => new Promise<void>((ok) => { srv.close(() => { ok(); }); }) };
}

async function landing(almacen: PuertoAlmacen) {
  const spec = await especificacion(NEGOCIO, 'despachos-contables', 'descubre');
  const l = await almacen.crea({ inquilino: NEGOCIO, titulo: 'Despachos', origen: 'prueba:videos', especificacion: spec, autor: 'ana', cuando: CUANDO });
  return { id: l.id, spec };
}

test('pedir, recoger y aprobar un video: persona o agente piden; solo una persona con el permiso aprueba; otro negocio no ve nada', async () => {
  const almacen = almacenArchivo(temporal());
  const { id } = await landing(almacen);
  const g = await galeria(almacen);
  const url = `${g.base}/${NEGOCIO}/${id}`;
  try {
    g.como(AGENTE);
    const pedido = await fetch(url, { method: 'POST', body: '{}' });
    assert.equal(pedido.status, 202, 'un agente del negocio pide un video (RF-58)');
    const { encargo } = (await pedido.json()) as { encargo: { id: string } };
    g.como(AGENTE);
    assert.deepEqual(((await (await fetch(url)).json()) as { videos: unknown[] }).videos, [], 'un agente no recoge: no guarda a nombre de nadie');
    g.como(BETO);
    const lista = (await (await fetch(url)).json()) as { videos: { id: string; estado: string; pedidoPor: string; archivos: { nombre: string }[] }[]; encargos: unknown[] };
    assert.equal(lista.videos.length, 1, 'una persona del negocio lo recoge al mirar');
    assert.equal(lista.videos[0]!.id, encargo.id);
    assert.equal(lista.videos[0]!.estado, 'listo');
    assert.equal(lista.videos[0]!.pedidoPor, 'beto');
    assert.deepEqual(lista.encargos, []);
    const archivo = await fetch(`${url}/${encargo.id}/borrador-9x16.mp4`);
    assert.equal(archivo.status, 200);
    assert.equal(archivo.headers.get('content-type'), 'video/mp4');
    assert.deepEqual(new Uint8Array(await archivo.arrayBuffer()), mp4);

    g.como(CIRO);
    assert.equal((await fetch(url)).status, 404, 'otro negocio no ve sus videos');
    assert.equal((await fetch(`${url}/${encargo.id}/borrador-9x16.mp4`)).status, 404);
    g.como(AGENTE);
    assert.equal((await fetch(`${url}/${encargo.id}/aprobacion`, { method: 'POST' })).status, 403, 'un agente no aprueba (RF-14)');
    g.como(BETO);
    assert.equal((await fetch(`${url}/${encargo.id}/aprobacion`, { method: 'POST' })).status, 403, 'sin el permiso no se aprueba');
    g.como(ANA);
    const ok = await fetch(`${url}/${encargo.id}/aprobacion`, { method: 'POST' });
    assert.equal(ok.status, 200, await ok.clone().text());
    const { video } = (await ok.json()) as { video: { estado: string; aprobado: { por: string }; archivos: { nombre: string }[] } };
    assert.equal(video.estado, 'aprobado');
    assert.equal(video.aprobado.por, 'ana');
    assert.ok(video.archivos.some((a) => a.nombre === 'final-9x16.mp4'));
    assert.equal((await fetch(`${url}/${encargo.id}/aprobacion`, { method: 'POST' })).status, 409, 'se aprueba una vez');
  } finally { await g.cierra(); }
});

test('«otra idea» conserva el anterior y le pasa su idea; con la versión cambiada el video queda desactualizado y no se aprueba', async () => {
  const almacen = almacenArchivo(temporal());
  const { id, spec } = await landing(almacen);
  const g = await galeria(almacen);
  const url = `${g.base}/${NEGOCIO}/${id}`;
  try {
    g.como(ANA);
    const primero = ((await (await fetch(url, { method: 'POST', body: '{}' })).json()) as { encargo: { id: string } }).encargo.id;
    await fetch(url);
    assert.equal((await fetch(url, { method: 'POST', body: JSON.stringify({ otraIdea: true }) })).status, 202);
    assert.deepEqual(g.encargos[1]!.otraIdea, ['Idea 1: leer la página.'], 'el encargo nuevo lleva la idea del anterior (RF-54)');
    const dos = (await (await fetch(url)).json()) as { videos: { id: string }[] };
    assert.equal(dos.videos.length, 2, 'el anterior se conserva');
    const h = await almacen.versiones(NEGOCIO).lee(id);
    await almacen.versiones(NEGOCIO).agrega(id, { ...h[0]!, numero: 2, anterior: 1, especificacion: { ...spec, accion: { ...spec.accion, etiqueta: 'Otra acción' } } });
    const despues = (await (await fetch(url)).json()) as { videos: { id: string; estado: string }[] };
    assert.ok(despues.videos.every((v) => v.estado === 'desactualizado'), 'cambió la versión: desactualizados (RF-48)');
    const r = await fetch(`${url}/${primero}/aprobacion`, { method: 'POST' });
    assert.equal(r.status, 409);
    assert.match(((await r.json()) as { error: string }).error, /desactualizado/);
  } finally { await g.cierra(); }
});

test('no se aprueba con algo POR CONFIRMAR, ni si el final no es el borrador revisado', async () => {
  const almacen = almacenArchivo(temporal());
  const { id, spec } = await landing(almacen);
  const g = await galeria(almacen, { ok: false, motivo: 'el final en 9:16 no es el borrador revisado: 12 cuadros distintos fuera de su franja' });
  const url = `${g.base}/${NEGOCIO}/${id}`;
  try {
    g.como(ANA);
    const v = ((await (await fetch(url, { method: 'POST', body: '{}' })).json()) as { encargo: { id: string } }).encargo.id;
    await fetch(url);
    const r = await fetch(`${url}/${v}/aprobacion`, { method: 'POST' });
    assert.equal(r.status, 409);
    assert.match(((await r.json()) as { error: string }).error, /no es el borrador revisado/);
    assert.equal((await almacen.videos(NEGOCIO).lee(v))?.aprobado, null, 'no quedó aprobado');
    // Una versión con un texto POR CONFIRMAR: un video suyo no se aprueba (RF-47).
    const h = await almacen.versiones(NEGOCIO).lee(id);
    const conHueco = { ...spec, bloques: spec.bloques.map((b, i) => (i === 0 && 'titular' in b ? { ...b, titular: POR_CONFIRMAR } : b)) } as typeof spec;
    await almacen.versiones(NEGOCIO).agrega(id, { ...h[0]!, numero: 2, anterior: 1, especificacion: conHueco });
    const g2 = await galeria(almacen);
    try {
      g2.como(ANA);
      const v2 = ((await (await fetch(`${g2.base}/${NEGOCIO}/${id}`, { method: 'POST', body: '{}' })).json()) as { encargo: { id: string } }).encargo.id;
      await fetch(`${g2.base}/${NEGOCIO}/${id}`);
      const r2 = await fetch(`${g2.base}/${NEGOCIO}/${id}/${v2}/aprobacion`, { method: 'POST' });
      assert.equal(r2.status, 422, await r2.clone().text());
      assert.match(((await r2.json()) as { error: string }).error, /POR CONFIRMAR/);
    } finally { await g2.cierra(); }
  } finally { await g.cierra(); }
});
