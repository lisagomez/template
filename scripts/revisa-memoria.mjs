#!/usr/bin/env node
/**
 * Revisa la memoria del proyecto (`.claude/memory/`): que el índice que se importa en cada sesión
 * (`MEMORY.md`) siga sirviendo para recordar y que ninguna nota quede donde nadie la encuentra.
 *
 * Rojo (exit 1):
 *   - una nota de `user/`, `feedback/`, `project/` o `reference/` que no enlaza ni `MEMORY.md` ni
 *     `MEMORY-archivo.md`: una nota que ningún índice nombra no se recuerda nunca;
 *   - un enlace de cualquiera de los dos índices a un archivo que no existe;
 *   - una nota sin `**Al día al:** AAAA-MM-DD` en sus primeras líneas;
 *   - una línea del índice de más de 200 caracteres: el detalle va en la nota, no en lo que se paga siempre.
 * Aviso (no pone rojo, porque el tiempo solo no rompe nada): las notas del índice con más de 30 días sin
 * ponerse al día, y las fechas ya pasadas junto a «caduca», «vence» o «expira».
 * Aviso también si el índice pasa del 90 % de su tope en `.claude/presupuesto-contexto.json`, contado con el mismo
 * contador que `mide:contexto`: el rojo llega ahí, y el aviso da margen para archivar lo cerrado antes (el #468
 * se enteró en el CI, con 1305 de 1300).
 *
 * Antes de revisar, siembra en una carpeta temporal cada falla y exige que la cace (la prueba de la prueba).
 *
 * Uso: node scripts/revisa-memoria.mjs [--hoy AAAA-MM-DD] [--dir ruta]
 */
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { contador } from './lib/cuenta-tokens.mjs';

const TIPOS = ['user', 'feedback', 'project', 'reference'];
const MAX_LINEA = 200;
const MAX_DIAS = 30;
const AVISO_TOPE = 0.9;
const PRESUPUESTO = '.claude/presupuesto-contexto.json';
const AL_DIA = /^\*\*Al día al:\*\* (\d{4}-\d{2}-\d{2})/m;
const ENLACE = /\]\(([^)\s]+\.md)\)/g;
const CADUCA = /(caduca|vence|expira)[^.\n]{0,40}?(\d{4}-\d{2}-\d{2})/gi;

const lee = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null);
const dias = (desde, hasta) => Math.round((Date.parse(hasta) - Date.parse(desde)) / 86_400_000);

function notasDe(dir) {
  return TIPOS.flatMap((t) => (existsSync(join(dir, t))
    ? readdirSync(join(dir, t)).filter((f) => f.endsWith('.md')).map((f) => `${t}/${f}`)
    : []));
}

/**
 * @param {{ tope: number, cuenta: (texto: string) => number } | null} [presupuesto] el tope del índice y su contador
 * @returns {{ rojos: string[], avisos: string[], notas: number, activas: number }}
 */
export function revisa(dir, hoy, presupuesto = null) {
  const rojos = [];
  const avisos = [];
  const indice = lee(join(dir, 'MEMORY.md'));
  if (indice === null) return { rojos: ['falta MEMORY.md, el índice que se importa'], avisos, notas: 0, activas: 0 };
  const archivo = lee(join(dir, 'MEMORY-archivo.md')) ?? '';
  const enlaces = (t) => [...t.matchAll(ENLACE)].map((m) => m[1]);
  for (const e of [...enlaces(indice), ...enlaces(archivo)]) if (!existsSync(join(dir, e))) rojos.push(`enlace roto: ${e}`);
  const esNota = (e) => !e.startsWith('MEMORY');
  const activas = new Set(enlaces(indice).filter(esNota));
  const archivadas = new Set(enlaces(archivo).filter(esNota));
  for (const l of indice.split('\n')) {
    if (l.startsWith('- [') && l.length > MAX_LINEA) rojos.push(`línea de índice de ${l.length} caracteres (máx. ${MAX_LINEA}): ${l.slice(0, 60)}…`);
  }
  if (presupuesto?.tope) {
    const tokens = presupuesto.cuenta(indice);
    const pct = Math.round((100 * tokens) / presupuesto.tope);
    if (tokens > AVISO_TOPE * presupuesto.tope) {
      avisos.push(`MEMORY.md va en ${tokens} tokens, el ${pct} % de su tope (${presupuesto.tope}): pasa lo cerrado a MEMORY-archivo.md antes de sumar líneas`);
    }
  }
  const notas = notasDe(dir);
  for (const n of notas) {
    const texto = lee(join(dir, n));
    if (!activas.has(n) && !archivadas.has(n)) rojos.push(`sin índice: ${n} (ni MEMORY.md ni MEMORY-archivo.md la nombran)`);
    const fecha = texto.split('\n').slice(0, 6).join('\n').match(AL_DIA)?.[1];
    if (!fecha || Number.isNaN(Date.parse(fecha))) { rojos.push(`sin «**Al día al:** AAAA-MM-DD» arriba: ${n}`); continue; }
    if (!activas.has(n)) continue;
    if (dias(fecha, hoy) > MAX_DIAS) avisos.push(`${n}: al día al ${fecha} (${dias(fecha, hoy)} días)`);
    for (const m of texto.matchAll(CADUCA)) if (m[2] < hoy) avisos.push(`${n}: «${m[1]} … ${m[2]}», fecha ya pasada`);
  }
  return { rojos, avisos: [...new Set(avisos)], notas: notas.length, activas: activas.size };
}

/** Siembra cada falla en una memoria mínima y exige que caiga donde debe. */
function siembras() {
  const base = {
    'MEMORY.md': '# Indice\n- [Uno](project/uno.md) — gancho corto.\n- [Archivo](MEMORY-archivo.md) — lo cerrado.\n',
    'MEMORY-archivo.md': '# Archivo\n- [Dos](project/dos.md) — cerrado.\n',
    'project/uno.md': '# Uno\n\n**Al día al:** 2026-11-01\n\nTexto.\n',
    'project/dos.md': '# Dos\n\n**Al día al:** 2026-01-01\n\nCerrado; no avisa por viejo.\n',
  };
  // Un contador fijo: la siembra no depende de que `gpt-tokenizer` esté instalado.
  const cuenta = (texto) => Math.round(texto.length / 4);
  const alPct = (pct) => ({ tope: Math.ceil(cuenta(base['MEMORY.md']) / pct), cuenta });
  const casos = [
    ['control: la memoria sana, con el índice al 80 % del tope, no da rojo ni aviso', {}, (r) => !r.rojos.length && !r.avisos.length, alPct(0.8)],
    ['índice al 95 % de su tope (aviso)', {}, (r) => !r.rojos.length && r.avisos.some((x) => x.includes('de su tope')), alPct(0.95)],
    ['nota que ningún índice nombra', { 'feedback/suelta.md': '# S\n\n**Al día al:** 2026-11-01\n' }, (r) => r.rojos.some((x) => x.includes('suelta.md'))],
    ['enlace roto en el índice', { 'MEMORY.md': `${base['MEMORY.md']}- [Fantasma](project/no-existe.md) — x.\n` }, (r) => r.rojos.some((x) => x.startsWith('enlace roto'))],
    ['nota sin fecha', { 'project/uno.md': '# Uno\n\nSin fecha.\n' }, (r) => r.rojos.some((x) => x.includes('Al día al'))],
    ['línea de índice demasiado larga', { 'MEMORY.md': `${base['MEMORY.md']}- [Larga](project/uno.md) — ${'x'.repeat(210)}\n` }, (r) => r.rojos.some((x) => x.startsWith('línea de índice'))],
    ['sin MEMORY.md', { 'MEMORY.md': null }, (r) => r.rojos.some((x) => x.startsWith('falta MEMORY.md'))],
    ['nota del índice vieja (aviso)', { 'project/uno.md': '# Uno\n\n**Al día al:** 2026-09-01\n' }, (r) => !r.rojos.length && r.avisos.some((x) => x.includes('días'))],
    ['fecha de caducidad pasada (aviso)', { 'project/uno.md': '# Uno\n\n**Al día al:** 2026-11-01\n\nEl token caduca 2026-10-29.\n' }, (r) => !r.rojos.length && r.avisos.some((x) => x.includes('ya pasada'))],
  ];
  const fallas = [];
  for (const [nombre, cambios, caza, presupuesto = null] of casos) {
    const dir = mkdtempSync(join(tmpdir(), 'revisa-memoria-'));
    try {
      for (const [ruta, texto] of Object.entries({ ...base, ...cambios })) {
        if (texto === null) continue;
        mkdirSync(dirname(join(dir, ruta)), { recursive: true });
        writeFileSync(join(dir, ruta), texto);
      }
      if (!caza(revisa(dir, '2026-11-10', presupuesto))) fallas.push(nombre);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  return { total: casos.length, fallas };
}

/** El tope del índice y el contador de `mide:contexto`; null si el presupuesto no lo declara. */
async function presupuestoDelIndice(raiz) {
  const texto = lee(join(raiz, PRESUPUESTO));
  if (texto === null) return null;
  const cfg = JSON.parse(texto);
  const tope = cfg.niveles?.siempre?.por_archivo?.['.claude/memory/MEMORY.md'];
  if (!tope) return null;
  const { cuenta } = await contador(cfg.calibracion);
  return { tope, cuenta };
}

async function main() {
  const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
  const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
  const dir = resolve(arg('--dir') ?? join(raiz, '.claude/memory'));
  // El tope es del índice del proyecto: con otra carpeta (`--dir`) no se mide.
  const presupuesto = arg('--dir') ? null : await presupuestoDelIndice(raiz);
  const hoy = arg('--hoy') ?? new Date().toISOString().slice(0, 10);
  const s = siembras();
  if (s.fallas.length) {
    console.error(`✗ siembras: ${s.total - s.fallas.length} de ${s.total} cazadas; no cayó: ${s.fallas.join(' · ')}`);
    process.exit(2);
  }
  console.log(`✓ siembras: ${s.total} de ${s.total} cazadas`);
  const r = revisa(dir, hoy, presupuesto);
  for (const a of r.avisos) console.log(`  · aviso: ${a}`);
  for (const x of r.rojos) console.log(`  ✗ ${x}`);
  const resumen = `${r.notas} notas, ${r.activas} en el índice, ${r.avisos.length} avisos`;
  if (r.rojos.length) {
    console.error(`\n✗ Memoria con ${r.rojos.length} problema(s): ${resumen}.`);
    process.exit(1);
  }
  console.log(`\n✓ Memoria en orden: ${resumen}${r.avisos.length ? ' (revisar cuando toque: no ponen rojo)' : ''}.`);
}

if (process.argv[1] && process.argv[1].endsWith('revisa-memoria.mjs')) await main();
