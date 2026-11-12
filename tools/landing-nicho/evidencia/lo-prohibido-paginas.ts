/**
 * ¿Cambia de veredicto alguna página ya hecha con el chequeo nuevo `lo_prohibido` (spec 016, fase 3)? Recorre un
 * volumen de páginas del laboratorio (las que generó el trío, con texto de modelo), lee cada `sitio/index.html` como lo
 * lee el Supervisor y busca la lista de lo que su marca no usa. Solo lee: no toca las páginas ni su expediente.
 *
 * Uso: node evidencia/lo-prohibido-paginas.ts <carpeta del volumen>
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { cargaInquilinos, type Especificacion } from '../dist/index.js';
import { leeHtml, textosLegibles, vetadasEn, type Paquete } from '../dist/chequeos/index.js';
import { REPO } from '../servicios/comun.ts';

const volumen = process.argv[2];
if (!volumen || !existsSync(volumen)) throw new Error('pásame la carpeta del volumen');
const negocios = cargaInquilinos({ repo: REPO });

function paginas(dir: string, hondo = 0): string[] {
  if (existsSync(join(dir, 'sitio/index.html')) && existsSync(join(dir, 'revision/especificacion.json'))) return [dir];
  if (hondo > 4) return [];
  return readdirSync(dir).map((x) => join(dir, x)).filter((x) => statSync(x).isDirectory()).flatMap((x) => paginas(x, hondo + 1));
}

let total = 0;
let conHallazgo = 0;
for (const dir of paginas(volumen)) {
  const spec = JSON.parse(readFileSync(join(dir, 'revision/especificacion.json'), 'utf8')) as Especificacion;
  const i = negocios.get(spec.inquilino);
  if (!i) continue;
  total++;
  const textos = textosLegibles({ html: leeHtml(readFileSync(join(dir, 'sitio/index.html'), 'utf8')) } as Paquete);
  const h = textos.flatMap((t) => vetadasEn(t, i.voz.nuncaUsa).map((v) => `«${v}» en «${t.slice(0, 100)}»`));
  if (h.length) { conHallazgo++; console.log(`✗ ${spec.inquilino} ${spec.url.ruta}: ${h.join(' · ')}`); }
}
console.log(`${total} páginas revisadas, ${conHallazgo} cambiarían de veredicto con lo_prohibido`);
