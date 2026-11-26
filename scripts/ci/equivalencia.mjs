#!/usr/bin/env node
/**
 * Informe de equivalencia (lazo l10 del goal optimiza-repo): el veredicto del padrón `validate`, gate por gate, en la
 * corrida de referencia y en cada rama. Lee la salida de `node scripts/corre-gates.mjs validate --sigue` (su resumen:
 * `✓ <gate> exit 0`, `✗ <gate>`, `✗ NO EJECUTABLE <gate>`). «Mismo veredicto» = todo gate de la referencia da lo
 * mismo en la rama; un gate nuevo se lista aparte, nunca como uno que ya pasaba.
 *
 * Uso: node scripts/ci/equivalencia.mjs antes=<log> <rama>=<log> …
 */
import { readFileSync } from 'node:fs';

const limpia = (s) => s.replace(/\x1b\[[0-9;]*m/g, '');
export function veredictos(texto) {
  const resumen = limpia(texto).split('─'.repeat(72)).at(-1) ?? '';
  const v = new Map();
  for (const l of resumen.split('\n')) {
    const m = /^ {2}(✓|✗(?: NO EJECUTABLE)?) (\S+)/.exec(l);
    if (m) v.set(m[2], m[1] === '✓' ? 'pasó' : m[1] === '✗' ? 'rojo' : 'no ejecutable');
  }
  const cifras = /pasaron: (\d+)\s+inactivos declarados: (\d+)\s+rojos: (\d+)/.exec(limpia(texto));
  const exit = /EXIT (\d+)/.exec(texto)?.[1] ?? '?';
  return { v, resumen: cifras ? `${cifras[1]} ✓ · ${cifras[3]} ✗ · ${cifras[2]} inactivos · exit ${exit}` : `sin resumen · exit ${exit}` };
}

if (process.argv[1]?.endsWith('equivalencia.mjs')) {
  const corridas = process.argv.slice(2).map((a) => { const [n, r] = a.split('='); return { n, ...veredictos(readFileSync(r, 'utf8')) }; });
  const [ref, ...ramas] = corridas;
  const gates = [...new Set(corridas.flatMap((c) => [...c.v.keys()]))];
  console.log(`| Gate | ${corridas.map((c) => c.n).join(' | ')} |\n|---|${corridas.map(() => '---').join('|')}|`);
  for (const g of gates) console.log(`| ${g}${ref.v.has(g) ? '' : ' (nuevo)'} | ${corridas.map((c) => c.v.get(g) ?? '—').join(' | ')} |`);
  console.log(`| **resumen** | ${corridas.map((c) => c.resumen).join(' | ')} |`);
  for (const r of ramas) {
    const distintos = [...ref.v].filter(([g, x]) => r.v.get(g) !== x).map(([g, x]) => `${g}: ${x} → ${r.v.get(g) ?? 'ausente'}`);
    console.log(`\n${r.n}: ${distintos.length ? `DISTINTO — ${distintos.join('; ')}` : `mismo veredicto en los ${ref.v.size} gates de la referencia`}; nuevos: ${[...r.v.keys()].filter((g) => !ref.v.has(g)).map((g) => `${g} ${r.v.get(g)}`).join(', ') || 'ninguno'}`);
  }
}
