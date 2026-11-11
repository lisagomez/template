/**
 * Las siembras que solo un navegador real ve: se rompe el CSS o el HTML de un paquete de verdad y se
 * mide con Chromium, sin medidor de mentira. Imprime la tabla. Pide Chromium: por eso no va en
 * `prueba:tools`.
 *
 * Uso: node evidencia/siembras-navegador.ts <carpeta de un paquete aprobado de Turno 25>
 */
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cargaInquilinos, type Medicion } from '../dist/index.js';
import { REPO } from '../servicios/comun.ts';
import { creaMedidor } from '../servicios/medidor.ts';

const [origen] = process.argv.slice(2);
if (!origen) throw new Error('falta la carpeta del paquete');
const reglas = cargaInquilinos({ repo: REPO }).get('turno-25')!.marca!.reglasDuras;
const NARANJA = 'El naranja ocupa menos del 10 % de una pantalla';
const medidor = creaMedidor();

interface Siembra { nombre: string; regla: string; aplica(dir: string): void; dice(m: Medicion): string; caza(m: Medicion): boolean }

const cambia = (ruta: string, f: (t: string) => string) => writeFileSync(ruta, f(readFileSync(ruta, 'utf8')));
const css = (d: string) => join(d, 'sitio/estilos.css');
const html = (d: string) => join(d, 'sitio/index.html');
const pct = (m: Medicion) => Math.max(m.movil.proporciones[NARANJA] ?? 0, m.escritorio.proporciones[NARANJA] ?? 0);

const SIEMBRAS: readonly Siembra[] = [
  { nombre: 'control sin sembrar', regla: '—', aplica() {}, dice: (m) => `naranja ${pct(m).toFixed(2)} %, CTA en ${Math.round(m.movil.ctaFondoPx ?? 0)} px, sin desborde`, caza: () => false },
  { nombre: 'fondo de la sección de casos en naranja', regla: 'reglas_duras_de_marca', aplica(d) { cambia(css(d), (t) => `${t}.casos{background:var(--acento)}`); }, dice: (m) => `naranja ${pct(m).toFixed(2)} %`, caza: (m) => pct(m) >= 10 },
  { nombre: 'la acción empujada abajo de la primera pantalla', regla: 'cta_en_primera_pantalla', aplica(d) { cambia(css(d), (t) => `${t}.bajada{margin-bottom:40rem}`); }, dice: (m) => `CTA en ${Math.round(m.movil.ctaFondoPx ?? 0)} px de ${m.movil.alto}`, caza: (m) => (m.movil.ctaFondoPx ?? 0) > m.movil.alto },
  { nombre: 'un elemento de 900 px de ancho', regla: 'movil_sin_desborde', aplica(d) { cambia(css(d), (t) => `${t}.hero{min-width:900px}`); }, dice: (m) => `desborde ${String(m.movil.desborde)}`, caza: (m) => m.movil.desborde },
  { nombre: 'texto gris claro sobre fondo claro', regla: 'contraste_aa', aplica(d) { cambia(css(d), (t) => `${t}.bajada{color:#d9d6d1}`); }, dice: (m) => `${m.movil.bajoContraste.length} textos bajo AA, el peor ${m.movil.bajoContraste[0]?.razon.toFixed(2) ?? '—'}:1`, caza: (m) => m.movil.bajoContraste.length > 0 },
  { nombre: 'una capa fija que tapa el contenido', regla: 'sin_patrones_oscuros', aplica(d) { cambia(css(d), (t) => `${t}.cabecera{position:fixed;inset:0;background:#000}`); }, dice: (m) => m.movil.cubreContenido.join(', ') || 'nada', caza: (m) => m.movil.cubreContenido.length > 0 },
  { nombre: 'un botón de 30 px de alto', regla: 'movil_sin_desborde', aplica(d) { cambia(css(d), (t) => `${t}.boton{min-height:30px;padding:0 1rem}`); }, dice: (m) => m.movil.objetivosChicos[0] ?? 'nada', caza: (m) => m.movil.objetivosChicos.length > 0 },
  { nombre: 'una imagen de un rastreador externo', regla: 'sin_rastreadores', aplica(d) { cambia(html(d), (t) => t.replace('</main>', '<img src="https://pixel.invalid/p.gif" alt=""></main>').replace("img-src &#39;self&#39; data:", 'img-src *')); }, dice: (m) => m.externas[0] ?? 'nada', caza: (m) => m.externas.length > 0 },
];

console.log('| Siembra | Chequeo | Medido en Chromium | Cazada |');
console.log('|---|---|---|---|');
let cazadas = 0;
for (const s of SIEMBRAS) {
  const d = mkdtempSync(join(tmpdir(), 'siembra-'));
  cpSync(origen, d, { recursive: true });
  s.aplica(d);
  const m = await medidor.medir(d, reglas);
  const ok = s.caza(m);
  if (ok) cazadas += 1;
  console.log(`| ${s.nombre} | ${s.regla} | ${s.dice(m)} | ${s.regla === '—' ? 'control' : ok ? 'sí' : 'NO'} |`);
}
await medidor.cierra();
console.log(`\n${cazadas} de ${SIEMBRAS.length - 1} siembras cazadas con navegador real.`);
process.exit(cazadas === SIEMBRAS.length - 1 ? 0 : 1);
