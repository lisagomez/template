/**
 * La tabla de siembras: cada chequeo del Supervisor con lo que se le sembró y si lo cazó. Corre la
 * misma lista que `pruebas/siembras.ts`. Las que miden en navegador real están en
 * `siembras-navegador.ts`; aquí la medición va inyectada.
 *
 * Uso: node evidencia/siembras.ts
 */
import { CHEQUEOS } from '../dist/index.js';
import { copia, escena, juzga, type Escena } from '../pruebas/_ayuda.ts';
import { SIEMBRAS } from '../pruebas/_siembras.ts';

const bases = new Map<string, Promise<Escena>>();
const base = (b: readonly [string, string | null, 'descubre' | 'compara' | 'decide']) => {
  const k = b.join('/');
  if (!bases.has(k)) bases.set(k, escena(...b));
  return bases.get(k)!;
};

console.log('| Chequeo | Siembra | Estado del gate | Veredicto | Evidencia |');
console.log('|---|---|---|---|---|');
let cazadas = 0;
for (const s of SIEMBRAS) {
  const e = copia(await base(s.base));
  const o = s.aplica(e) ?? {};
  const v = await juzga(e, o);
  const gate = v.gates.find((g) => g.regla === s.regla);
  const h = v.hallazgos.find((x) => x.regla === s.regla);
  const cazada = gate?.estado !== 'paso' && v.veredicto === 'rechazado';
  if (cazada) cazadas += 1;
  console.log(`| ${s.regla} | ${s.que} | ${gate?.estado ?? '?'} | ${v.veredicto} | ${(h?.evidencia ?? gate?.evidencia ?? '').replace(/\|/g, '/').slice(0, 90)} |`);
}
const cubiertos = new Set(SIEMBRAS.map((s) => s.regla));
const sinSiembra = Object.keys(CHEQUEOS).filter((c) => !cubiertos.has(c));
console.log(`\n${cazadas} de ${SIEMBRAS.length} siembras cazadas. ${cubiertos.size} de ${Object.keys(CHEQUEOS).length} chequeos con siembra.${sinSiembra.length ? ` Sin siembra: ${sinSiembra.join(', ')}` : ''}`);
process.exit(cazadas === SIEMBRAS.length && sinSiembra.length === 0 ? 0 : 1);
