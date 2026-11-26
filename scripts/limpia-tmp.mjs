/**
 * Revisa `/tmp` y borra las carpetas que dejaron las pruebas (`mkdtemp` sin `rm`). Por defecto es un SIMULACRO:
 * dice que borraria y no toca nada. Las reglas de que se queda viven en `lib/limpia-tmp.mjs`.
 *
 *   npm run limpia:tmp                       # simulacro
 *   npm run limpia:tmp -- --borra            # borra las sueltas
 *   npm run limpia:tmp -- --minutos 30       # "reciente" = tocada hace menos de 30 min (por defecto 120)
 */
import { tmpdir } from 'node:os';
import { borra, prefijo, revisa } from './lib/limpia-tmp.mjs';

const args = process.argv.slice(2);
const valor = (flag, por_defecto) => {
  const i = args.indexOf(flag);
  return i === -1 ? por_defecto : args[i + 1];
};
const minutos = Number(valor('--minutos', '120'));
const base = valor('--dir', tmpdir());
if (!Number.isFinite(minutos) || minutos < 1) {
  console.error('--minutos tiene que ser un número de 1 en adelante');
  process.exit(2);
}

const mb = (b) => `${(b / 1024 / 1024).toFixed(0)} MB`;
const r = revisa({ base, minutos });
const total = r.sueltas.reduce((s, x) => s + x.bytes, 0);

console.log(`${base}: ${r.total} entradas`);
console.log(`  se quedan: ${r.ajenas} que no son carpetas de prueba tuyas · ${r.enUso.length} en uso por un proceso`
  + ` · ${r.recientes.length} tocadas hace menos de ${minutos} min`);
console.log(`  sueltas: ${r.sueltas.length} (${mb(total)})`);

const grupos = new Map();
for (const s of r.sueltas) {
  const g = grupos.get(prefijo(s.nombre)) ?? { n: 0, bytes: 0 };
  grupos.set(prefijo(s.nombre), { n: g.n + 1, bytes: g.bytes + s.bytes });
}
const orden = [...grupos].sort((a, b) => b[1].bytes - a[1].bytes);
for (const [p, g] of orden.slice(0, 12)) console.log(`    ${String(g.n).padStart(6)}  ${mb(g.bytes).padStart(8)}  ${p}`);
if (orden.length > 12) console.log(`    ... y ${orden.length - 12} prefijos más`);

if (!args.includes('--borra')) {
  console.log(r.sueltas.length ? '\nsimulacro: no borré nada. Para borrar: npm run limpia:tmp -- --borra' : '');
  process.exit(0);
}
const hecho = borra(base, r.sueltas);
console.log(`\nborré ${hecho.carpetas} carpetas y liberé ${mb(hecho.bytes)}`);
for (const f of hecho.fallos.slice(0, 10)) console.log(`  no pude borrar ${f}`);
process.exit(hecho.fallos.length ? 1 : 0);
