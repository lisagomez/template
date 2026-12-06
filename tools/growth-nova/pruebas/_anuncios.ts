/**
 * El mundo de las pruebas del CLI de anuncios (fases 4 y 5 del PRP-024): un GROWTH_NOVA_HOME desechable fuera del repo,
 * un workspace real y los archivos del cliente con sus canarios. Lo comparten `anuncios-cli.ts` y `anuncios-trazas.ts`.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hogarDe, type Ambito } from '../dist/index.js';
import { ejecutaAnuncios } from '../dist/laboratorio/anuncios-cli.js';
import { ACCION_PLANTADA, respuestaDeTitulos, ventasPlantadas } from '../dist/sinteticos/index.js';

export const REPO = fileURLToPath(new URL('../../../', import.meta.url));
export const AHORA = new Date('2026-12-05T12:00:00.000Z');
export const CANARIO = 'CANARIO-BORRA-QX';
export const VENTA_CANARIA = 98765.4321;
export const MARGEN = '0.37';
export const A: Ambito = { agencia: 'agencia-uno', espacio: 'ws-cafe-norte' };

const ficticio = JSON.parse(readFileSync(new URL('../datos/inquilinos/agencia-lumbre.json', import.meta.url), 'utf8')) as Record<string, unknown>;

/** Un GROWTH_NOVA_HOME desechable fuera del repo, con un workspace real y los archivos del cliente con sus canarios. */
export function mundo() {
  const home = mkdtempSync(join(tmpdir(), 'gn-home-'));
  const archivos = mkdtempSync(join(tmpdir(), 'gn-cliente-'));
  const h = hogarDe(home, REPO);
  const corre = (...args: string[]) => ejecutaAnuncios(args, { home, repo: REPO, ahora: () => AHORA });
  const v = ventasPlantadas({ semilla: 1 });
  const registro = { ...v.registro, ventas: v.registro.ventas.map((x: { total: number }, i: number) => (i === 3 ? { ...x, total: VENTA_CANARIA } : x)) };
  const titulos = respuestaDeTitulos({ semilla: 1, entrega: 'al-azar' });
  const primero = (titulos.data[0] as { title_asset: { id: string } }).title_asset.id;
  const conCanario = { data: titulos.data.map((f) => {
    const t = f.title_asset as { id: string; text: string };
    return t.id === primero ? { ...f, title_asset: { ...t, text: `${CANARIO} ${t.text}` } } : f;
  }) };
  const ruta = (n: string, x: unknown) => { const p = join(archivos, n); writeFileSync(p, JSON.stringify(x)); return p; };
  const f = { insights: ruta('meta.json', v.insights), registro: ruta('ventas.json', registro), titulos: ruta('titulos.json', conCanario) };
  return { home, h, corre, f, limpia: () => { rmSync(home, { recursive: true, force: true }); rmSync(archivos, { recursive: true, force: true }); } };
}

/** Un workspace real en la carpeta de inquilinos. Por omisión, `A`; otro de la misma agencia es el competidor. */
export async function conInquilino(m: ReturnType<typeof mundo>, a: Ambito = A, cliente = 'cl-1') {
  await m.corre('anuncios-verifica', '--inquilino', a.espacio, '--entrega', 'x'); // crea las carpetas
  writeFileSync(join(m.h.inquilinos, `${a.espacio}.json`), JSON.stringify({ ...ficticio, id: a.espacio, agencia: a.agencia, ficticio: false, cliente: { id: cliente, nombre: 'Cliente sintético', ficticio: false } }));
}

export const loteDe = (salida: string) => /lote-[0-9a-f-]{36}/.exec(salida)![0];
export const entregaDe = (salida: string) => /entrega-[0-9a-f-]{36}/.exec(salida)![0];

export async function cargaDos(m: ReturnType<typeof mundo>) {
  const c = (await m.corre('anuncios-carga', '--inquilino', A.espacio, '--tipo', 'conciliacion', '--insights', m.f.insights, '--registro', m.f.registro,
    '--accion', ACCION_PLANTADA, '--ausente-es-cero', '--margen', MARGEN, '--base', 'sin IVA', '--plazo-dias', '30', '--persona', 'laboratorio'))!;
  assert.equal(c.codigo, 0, c.salida);
  const t = (await m.corre('anuncios-carga', '--inquilino', A.espacio, '--tipo', 'componentes', '--insights', m.f.titulos, '--dimension', 'title_asset',
    '--accion', ACCION_PLANTADA, '--ausente-es-cero', '--plazo-dias', '30', '--persona', 'laboratorio'))!;
  assert.equal(t.codigo, 0, t.salida);
  return { conciliacion: loteDe(c.salida), componentes: loteDe(t.salida), salidas: [c.salida, t.salida] };
}

export const limpia = (s: string) => !s.includes(CANARIO) && !s.includes(String(VENTA_CANARIA)) && !s.includes(MARGEN);
