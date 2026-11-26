#!/usr/bin/env node
/**
 * Simulacro de firma sobre la bitacora CDC rotada. Es una MEDICION para el CDC de la rotacion, no un gate: lo
 * que la vigila en cada pasada es `verify:gobernanza` (6b y 6b-bis). Aqui se contesta una sola pregunta con tres
 * casos: ¿`revisaFirmas` ve exactamente lo mismo con la bitacora partida en archivos?
 *
 *   1. La bitacora de antes de rotar (`git show <ref>:BITACORA-CDC.md`) frente a la rotada leida entera
 *      (`textoCompleto`): mismos `sinFirma`, mismas `casillaVacia`, mismo total y mismas firmadas.
 *   2. La rotada + la entrada propuesta del CDC pegada al final con una firma con forma de nombre: ninguna sin
 *      firma nueva, una firmada mas, y la no-perdida sigue en verde (anadir al final no toca lo rotado).
 *   3. La rotada + la misma propuesta con un hueco en vez de nombre: exactamente una sin firma nueva (rojo).
 *
 * Todo en memoria: no escribe en la bitacora ni en ningun archivo.
 *
 * Uso:  node scripts/gobernanza/simulacro-firmas.mjs [--ref <commit>] [--propuesta <ruta.md>]
 *       --ref        la bitacora de antes (por defecto, la `base` de la ultima rotacion de indice.json)
 *       --propuesta  el documento del CDC; se toma el primer bloque ```markdown tras «## Entrada de bitácora propuesta»
 * Exit: 0 si los tres casos dan lo esperado · 1 si no.
 */
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { revisaFirmas } from '../lib/firmas.mjs';
import { textoCompleto, revisaRotacion, leeDisco, leeIndice, listaDisco, BITACORA } from '../lib/bitacora.mjs';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const arg = (nombre, defecto) => {
  const i = process.argv.indexOf(nombre);
  return i === -1 ? defecto : process.argv[i + 1];
};
const disco = leeDisco(raiz);
const ref = arg('--ref', leeIndice(disco)?.rotaciones.at(-1)?.base ?? 'HEAD');
const rutaPropuesta = arg('--propuesta', 'docs/goals/optimiza-repo-cdc-contexto.md');
const hoy = new Date().toISOString().slice(0, 10);

const original = execFileSync('git', ['show', `${ref}:${BITACORA}`], { cwd: raiz, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
const rotada = textoCompleto(disco);
const doc = readFileSync(join(raiz, rutaPropuesta), 'utf8');
const bloque = doc.split(/^## Entrada de bitácora propuesta\s*$/m)[1]?.match(/^```markdown\n([^]*?)^```/m)?.[1];
if (!bloque) {
  console.error(`✗ ${rutaPropuesta} no trae el bloque \`\`\`markdown tras «## Entrada de bitácora propuesta»`);
  process.exit(1);
}
// La entrada tal como la pegaria el laboratorio: con la fecha del dia y la linea de firma rellena.
const LINEA_VACIA = /^- \*\*Aprobado por\*\*:[ \t]*$/m;
if (!LINEA_VACIA.test(bloque)) {
  console.error('✗ la propuesta no trae «Aprobado por» vacio: la firma la escribe el laboratorio, no quien redacta');
  process.exit(1);
}
const conFirma = (valor) => bloque.replace(/^### AAAA-MM-DD/m, `### ${hoy}`).replace(LINEA_VACIA, `- **Aprobado por**: ${valor}`);
const NOMBRE = '**lisagomez** (el laboratorio) — simulacro, no es una firma';
const HUECO = 'pendiente'; // la forma que tumbo el gate el 2026-09-20 (aprendizajes de gobernanza)
const conPropuesta = (entrada) => (r) => (r === BITACORA ? `${disco(BITACORA)}\n${entrada}` : disco(r));

const resume = (r) => ({ total: r.total, firmadas: r.firmadas, sinFirma: r.sinFirma, casillaVacia: r.casillaVacia });
const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const linea = (r) => `${r.total} entradas · ${r.firmadas} firmadas · sin firma ${r.sinFirma.length} · casilla vacia ${r.casillaVacia.length}`;
let rojos = 0;
const veredicto = (ok, texto) => {
  if (!ok) rojos++;
  console.log(`  ${ok ? '✓' : '✗'} ${texto}`);
};

console.log(`Simulacro de revisaFirmas sobre la bitacora rotada (antes: ${ref}; propuesta: ${rutaPropuesta})\n`);

const r0 = resume(revisaFirmas(original));
const r1 = resume(revisaFirmas(rotada));
console.log('Caso 1 — la bitacora de antes frente a la rotada leida entera');
console.log(`  antes:   ${linea(r0)}`);
console.log(`  rotada:  ${linea(r1)}`);
console.log(`  identica byte a byte: ${original === rotada ? 'si' : 'no'} (${Buffer.byteLength(original)} y ${Buffer.byteLength(rotada)} bytes)`);
veredicto(igual(r0, r1), 'mismos sinFirma, mismas casillaVacia, mismo total y mismas firmadas');

const r2 = resume(revisaFirmas(textoCompleto(conPropuesta(conFirma(NOMBRE)))));
const nuevas2 = r2.sinFirma.filter((t) => !r1.sinFirma.includes(t));
const perdida2 = revisaRotacion(conPropuesta(conFirma(NOMBRE)), listaDisco(raiz));
console.log('\nCaso 2 — rotada + la propuesta pegada al final con una firma con forma de nombre');
console.log(`  ${linea(r2)}`);
veredicto(nuevas2.length === 0 && r2.casillaVacia.length === r1.casillaVacia.length, `0 sin firma nuevas (${nuevas2.length}) y 0 casillas vacias nuevas`);
veredicto(r2.total === r1.total + 1 && r2.firmadas === r1.firmadas + 1, 'una entrada mas, y firmada');
veredicto(perdida2.length === 0, `la no-perdida sigue en verde al anadir al final (${perdida2.length} fallos)`);

const r3 = resume(revisaFirmas(textoCompleto(conPropuesta(conFirma(HUECO)))));
const nuevas3 = r3.sinFirma.filter((t) => !r1.sinFirma.includes(t));
console.log('\nCaso 3 — rotada + la misma propuesta con un hueco en «Aprobado por» en vez de un nombre');
console.log(`  ${linea(r3)}`);
console.log(`  sin firma nueva: ${nuevas3.map((t) => t.slice(0, 90)).join(' | ') || '—'}`);
veredicto(nuevas3.length === 1 && r3.firmadas === r1.firmadas, 'exactamente 1 sin firma nueva: 6b la pondria en rojo');

console.log(rojos === 0 ? '\n✓ Los tres casos dan lo esperado.' : `\n✗ ${rojos} comprobacion(es) no dan lo esperado.`);
process.exit(rojos === 0 ? 0 : 1);
