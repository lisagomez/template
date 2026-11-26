#!/usr/bin/env node
/**
 * Simulacro de firma del paquete de CDC del goal optimiza-repo (lazo l11), en memoria: cada propuesta
 * `docs/goals/optimiza-repo-cdc-*.md` se pega al final de la bitácora COMPLETA y `revisaFirmas` (la 6b) tiene que ver
 * (1) firmada y con la aprobación marcada → nada nuevo; (2) firmada sin marcar la aprobación → 1 casilla vacía;
 * (3) con un hueco en vez de nombre → 1 sin firma. Además: la bitácora real no tiene ninguna entrada sin firma, y
 * ninguna propuesta lleva ☐ fuera de su línea «Gate aplicado». No escribe nada.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { revisaFirmas } from '../lib/firmas.mjs';
import { leeDisco, textoCompleto } from '../lib/bitacora.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const verde = (s) => `\x1b[32m${s}\x1b[0m`;
const rojo = (s) => `\x1b[31m${s}\x1b[0m`;
const HOY = '2026-11-24';

const bitacora = textoCompleto(leeDisco(raiz));
const base = revisaFirmas(bitacora);
let bien = base.sinFirma.length === 0 && base.casillaVacia.length === 0;
console.log(`Bitácora completa: ${base.total} entradas, ${base.firmadas} firmadas · sin firma ${base.sinFirma.length} · casilla vacía ${base.casillaVacia.length} ${bien ? verde('✓ nada «pendiente»') : rojo('✗')}`);

const propuestas = readdirSync(join(raiz, 'docs/goals')).filter((f) => /^optimiza-repo-cdc-.+\.md$/.test(f)).sort();
for (const f of propuestas) {
  const texto = readFileSync(join(raiz, 'docs/goals', f), 'utf8');
  const desde = texto.search(/^## Entrada/m);
  const entrada = texto.slice(texto.indexOf('\n### ', desde) + 1).replace(/^### AAAA-MM-DD/m, `### ${HOY}`);
  const fueraDelGate = texto.split('\n').filter((l) => l.includes('☐') && !/aprobaci[oó]n humana ☐/.test(l));
  const casos = [
    ['firmada y marcada', entrada.replace('aprobación humana ☐', 'aprobación humana ☑').replace(/\*\*Aprobado por\*\*:\s*$/m, '**Aprobado por**: **lisagomez** (el laboratorio) — «sí», con el diff delante.'), 0, 0],
    ['firmada sin marcar la aprobación', entrada.replace(/\*\*Aprobado por\*\*:\s*$/m, '**Aprobado por**: **lisagomez** (el laboratorio)'), 0, 1],
    ['con un hueco en vez de nombre', entrada.replace(/\*\*Aprobado por\*\*:\s*$/m, '**Aprobado por**: pendiente'), 1, 0],
  ];
  console.log(`\n${f}${fueraDelGate.length ? rojo(` ✗ ${fueraDelGate.length} línea(s) con ☐ fuera del gate`) : verde(' ✓ ningún ☐ fuera de «Gate aplicado»')}`);
  bien &&= fueraDelGate.length === 0;
  for (const [nombre, pegada, sinFirma, casilla] of casos) {
    const r = revisaFirmas(`${bitacora.trimEnd()}\n\n${pegada}`);
    const ok = r.sinFirma.length - base.sinFirma.length === sinFirma && r.casillaVacia.length - base.casillaVacia.length === casilla && r.total === base.total + 1;
    bien &&= ok;
    console.log(`  ${ok ? verde('✓') : rojo('✗')} ${nombre}: +${r.sinFirma.length - base.sinFirma.length} sin firma, +${r.casillaVacia.length - base.casillaVacia.length} casilla vacía (esperado +${sinFirma}, +${casilla})`);
  }
}
console.log(bien ? verde('\nPaquete firmable: los tres casos dan lo esperado en cada propuesta.') : rojo('\nEl paquete no es firmable tal cual.'));
process.exit(bien ? 0 : 1);
