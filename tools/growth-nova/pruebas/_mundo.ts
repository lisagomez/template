/**
 * El mundo de las pruebas del CLI del cerebro (PRP-025, fases 5 y 6): un GROWTH_NOVA_HOME desechable con dos clínicas
 * ficticias de la misma agencia y una real, los archivos del cliente, y cargar, pedir y decidir por el CLI.
 */
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { hogarDe, type Ambito } from '../dist/index.js';
import { ejecutaAnuncios } from '../dist/laboratorio/anuncios-cli.js';
import { ACCION_LEAD, ACCION_MENSAJE, clinicaPlantada, MARGEN_CLINICA, META_ASISTENCIA_CLINICA, type Cambio } from '../dist/sinteticos/index.js';
import type { EntregaDePropuestas, Propuesta } from '../dist/cerebro/salida.js';
import { CANARIO, COBRADO_CANARIO, conCanario, GASTO_CANARIO, PACIENTES_CANARIOS } from './_clinica.ts';

export const REPO = fileURLToPath(new URL('../../../', import.meta.url));
export const AHORA = new Date('2026-12-07T12:00:00.000Z');
export const A: Ambito = { agencia: 'agencia-dos', espacio: 'ws-clinica-norte' };
export const B: Ambito = { agencia: 'agencia-dos', espacio: 'ws-clinica-sur' };
export const R: Ambito = { agencia: 'agencia-dos', espacio: 'ws-clinica-real' };
const ficticio = JSON.parse(readFileSync(new URL('../datos/inquilinos/agencia-lumbre.json', import.meta.url), 'utf8')) as Record<string, unknown>;

export type Resultado = { codigo: number; salida: string };

/** Un GROWTH_NOVA_HOME desechable con dos clínicas ficticias de la misma agencia y una real, y los archivos del cliente. */
export async function mundo() {
  const home = mkdtempSync(join(tmpdir(), 'gn-cerebro-'));
  const archivos = mkdtempSync(join(tmpdir(), 'gn-clinica-'));
  const h = hogarDe(home, REPO);
  let reloj = AHORA;
  const corre = async (...args: string[]): Promise<Resultado> => (await ejecutaAnuncios(args, { home, repo: REPO, ahora: () => reloj }))!;
  const avanza = (dias: number) => { reloj = new Date(AHORA.getTime() + dias * 864e5); };
  const fija = (cuando: Date) => { reloj = cuando; };
  await corre('anuncios-vencidos'); // crea las carpetas
  for (const [a, esFicticia] of [[A, true], [B, true], [R, false]] as const) {
    writeFileSync(join(h.inquilinos, `${a.espacio}.json`), JSON.stringify({ ...ficticio, id: a.espacio, agencia: a.agencia, ficticio: esFicticia, cliente: { id: `cl-${a.espacio}`, nombre: 'Clínica sintética', ficticio: esFicticia } }));
  }
  const ruta = (n: string, x: unknown) => { const p = join(archivos, n); writeFileSync(p, JSON.stringify(x)); return p; };
  /** Los archivos de una clínica: el export semanal (sin sus últimas `menos` semanas), el diario, el registro y el embudo. */
  const clinica = (semilla: number, o: { canario?: boolean; menos?: number; semanas?: number; cambios?: readonly Cambio[] } = {}) => {
    const base = clinicaPlantada({ semilla, semanas: o.semanas, cambios: o.cambios });
    const c = o.canario ? conCanario(base) : base;
    const semanas = [...new Set(c.semanal.data.map((f) => String(f.date_start)))].sort();
    const hasta = semanas[semanas.length - 1 - (o.menos ?? 0)]!;
    const n = `${semilla}-${o.canario ? 'c' : 's'}-${o.menos ?? 0}-${o.semanas ?? 12}-${o.cambios?.length ?? 0}`;
    return {
      semanas: ruta(`semanal-${n}.json`, { ...c.semanal, data: c.semanal.data.filter((f) => String(f.date_start) <= hasta) }),
      diario: ruta(`diario-${n}.json`, c.diario), registro: ruta(`registro-${n}.json`, c.registro),
      embudo: ruta(`embudo-${n}.json`, { ...c.embudo, metaAsistencia: o.canario ? { valor: 0.75, base: `acuerdo ${CANARIO}` } : META_ASISTENCIA_CLINICA }),
    };
  };
  const escrito = (texto: string) => ruta(`escrito-${Math.random().toString(16).slice(2)}.txt`, texto);
  return { home, h, corre, avanza, fija, clinica, escrito, limpia: () => { rmSync(home, { recursive: true, force: true }); rmSync(archivos, { recursive: true, force: true }); } };
}
export type Mundo = Awaited<ReturnType<typeof mundo>>;

export const loteDe = (s: string) => /lote-[0-9a-f-]{36}/.exec(s)![0];
export const entregaDe = (s: string) => /entrega-[0-9a-f-]{36}/.exec(s)![0];
export const comun = ['--plazo-dias', '30', '--persona', 'laboratorio'];

/** Carga los tres lotes del cerebro de una clínica y devuelve sus ids, con las salidas de la carga. */
export const ACCIONES = ['--accion', ACCION_LEAD, '--accion', ACCION_MENSAJE, '--ausente-es-cero'];

/** Carga solo el export semanal por anuncio: sin él no hay propuestas, y con él solo, alcanza. */
export async function cargaSemanas(m: Mundo, a: Ambito, f: ReturnType<Mundo['clinica']>) {
  const s = await m.corre('anuncios-carga', '--inquilino', a.espacio, '--tipo', 'semanas', '--insights', f.semanas, ...ACCIONES, ...comun);
  assert.equal(s.codigo, 0, s.salida);
  return loteDe(s.salida);
}

export async function cargaClinica(m: Mundo, a: Ambito, f: ReturnType<Mundo['clinica']>, o: { base?: string } = {}) {
  const acciones = ACCIONES;
  const s = await m.corre('anuncios-carga', '--inquilino', a.espacio, '--tipo', 'semanas', '--insights', f.semanas, ...acciones, ...comun);
  const c = await m.corre('anuncios-carga', '--inquilino', a.espacio, '--tipo', 'clinica', '--insights', f.diario, '--registro', f.registro, ...acciones,
    '--etapa-meta', 'contacto', '--etapa-registro', 'paciente_nuevo', '--margen', String(MARGEN_CLINICA), '--base', o.base ?? 'sobre lo cobrado, sin IVA', ...comun);
  const e = await m.corre('anuncios-carga', '--inquilino', a.espacio, '--tipo', 'embudo', '--embudo', f.embudo, ...comun);
  for (const r of [s, c, e]) assert.equal(r.codigo, 0, r.salida);
  return { semanas: loteDe(s.salida), clinica: loteDe(c.salida), embudo: loteDe(e.salida), salidas: [s.salida, c.salida, e.salida] };
}

/** Pide las propuestas y lee el paquete que quedó en la carpeta del workspace. */
export async function pide(m: Mundo, a: Ambito, lotes: readonly string[]) {
  const r = await m.corre('anuncios-pide', '--inquilino', a.espacio, '--skill', 'propuestas', '--lotes', lotes.join(','));
  assert.equal(r.codigo, 0, r.salida);
  const ruta = /paquete: (.+)$/m.exec(r.salida)![1]!;
  const paquete = JSON.parse(readFileSync(ruta, 'utf8')) as { entrega: { entrega: string }; propuestas: EntregaDePropuestas; mensaje: string };
  return { r, ruta, paquete, actuar: paquete.propuestas.propuestas.filter((p) => p.semaforo === 'actuar') };
}

export const decide = (m: Mundo, a: Ambito, p: Pick<Propuesta, 'huella'>, decision: string, escrito: string, ...mas: string[]) =>
  m.corre('anuncios-decide', '--inquilino', a.espacio, '--propuesta', p.huella, '--decision', decision, '--escrito', escrito, '--persona', 'dra-norte', ...mas);
export const aplicando = ['--aplicar', '--confirmada-por', 'laboratorio'];

/** Ni el canario ni una cifra de la clínica: nombres, bases escritas, gasto, cobrado, pacientes, margen e ids de anuncio. */
export function limpia(s: string, ids: readonly string[] = []): boolean {
  return ![CANARIO, String(GASTO_CANARIO), String(COBRADO_CANARIO), String(PACIENTES_CANARIOS), String(MARGEN_CLINICA), ...ids].some((x) => s.includes(x));
}
