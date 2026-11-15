/**
 * Las fotos del negocio, medidas con navegador real (spec 016, fase 5): a cada página se le pone una foto de teléfono
 * (con su GPS y tomada de lado) en la primera pantalla, salvo en los diseños de video, y otra con mucho ruido en una
 * sección libre de dos columnas; los alternativos los escribe «una persona». El Supervisor completo la juzga con
 * Chromium: contraste, desborde en móvil, LCP y CLS, CTA en la primera pantalla, procedencia de cada imagen y peso.
 * Además se comprueba que ningún archivo de imagen del paquete trae EXIF, GPS ni XMP. Pide Chromium: no va en
 * `prueba:tools`.
 *
 * Uso: node evidencia/imagenes-navegador.ts
 */
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { DISENOS, archivoDeImagen, conVideo, type Diseno, type Especificacion, type Etapa } from '../dist/index.js';
import { aplicaParche, contextoImagenes, type ImagenDisponible } from '../dist/editor/index.js';
import { metadatosDe, preparaImagen, type ImagenPreparada } from '../dist/imagenes/index.js';
import { REPO, escenaDe, especificacion, inquilinos, juzga } from '../pruebas/_ayuda.ts';
import { fabrica, fotoConGps, fotoConRuido } from '../pruebas/_imagenes.ts';
import { creaMedidor } from '../servicios/medidor.ts';

const CASOS: readonly (readonly [string, string | null, Etapa])[] = [
  ['turno-25', 'despachos-contables', 'descubre'], ['turno-25', null, 'descubre'], ['turno-25', 'despachos-contables', 'compara'],
  ['nogal-y-sal', 'comedores-de-oficina', 'compara'], ['faro-textil', 'restaurantes', 'descubre'],
];

async function prepara(b: Uint8Array): Promise<ImagenPreparada> {
  const p = await preparaImagen(fabrica, b);
  if (!p.ok) throw new Error(p.motivo);
  return p.imagen;
}

/** Compone con el editor, parche por parche: si uno se rechaza, la evidencia se detiene y dice cuál. */
function compone(inicial: Especificacion, imgs: readonly ImagenDisponible[]): Especificacion {
  const fuentes = new Map(inicial.marca.tipografia.archivos.map((f) => [f.destino, readFileSync(join(REPO, f.archivo)).length]));
  const ctx = { inquilino: inquilinos.get(inicial.inquilino)!, autor: 'evidencia', imagenes: contextoImagenes(imgs, fuentes) };
  let s = inicial;
  const p = (parche: unknown) => {
    const r = aplicaParche(s, ctx, parche);
    if (!r.ok) throw new Error(`${s.inquilino}/${s.diseno}: ${JSON.stringify(parche).slice(0, 120)} → ${r.motivo}`);
    s = r.spec;
  };
  if (!conVideo(s.diseno)) {
    p({ op: 'imagen', bloque: 0, huella: imgs[0]!.huella });
    p({ op: 'texto', ruta: 'bloques.0.imagen.alt', texto: 'Dos personas revisan papeles en una mesa de trabajo' });
  }
  p({ op: 'agrega-bloque', tipo: 'libre', posicion: 1 });
  p({ op: 'texto', ruta: 'bloques.1.filas.0.columnas.0.elementos.0.texto', texto: 'Así se ve el día a día' });
  p({ op: 'texto', ruta: 'bloques.1.filas.0.columnas.0.elementos.1.texto', texto: 'Una foto de nuestro equipo, tal como trabaja.' });
  p({ op: 'libre', bloque: 1, accion: { que: 'columnas', fila: 0, columnas: 2 } });
  p({ op: 'libre', bloque: 1, accion: { que: 'quita-elemento', fila: 0, columna: 1, elemento: 0 } });
  p({ op: 'imagen', bloque: 1, huella: imgs[1]!.huella, fila: 0, columna: 1 });
  p({ op: 'confirma-alt', ruta: 'bloques.1.filas.0.columnas.1.elementos.0.imagen.alt' });
  return s;
}

const imgs = [await prepara(await fotoConGps()), await prepara(await fotoConRuido())];
const bytes = Object.fromEntries(imgs.flatMap((i) => i.variantes.map((v) => [archivoDeImagen({ huella: i.huella, ancho: v.ancho }), v.bytes])));
const medidor = creaMedidor();
console.log('| Página | Diseño | Fotos (ancho) | Metadatos | Veredicto | Hallazgos |');
console.log('|---|---|---|---|---|---|');
let rechazos = 0;
for (const [slug, nicho, etapa] of CASOS) {
  for (const d of DISENOS as readonly Diseno[]) {
    const s = compone(await especificacion(slug, nicho, etapa, {}, d), imgs);
    const e = escenaDe(s, bytes);
    const dirImg = join(e.dir, 'sitio', 'img');
    const archivos = readdirSync(dirImg);
    const conMetadatos = archivos.filter((a) => { const m = metadatosDe(new Uint8Array(readFileSync(join(dirImg, a)))); return m.exif || m.gps || m.xmp; });
    const v = await juzga(e, { medir: medidor.medir });
    if (v.veredicto !== 'aprobado' || conMetadatos.length) rechazos += 1;
    const h = v.hallazgos.map((x) => `${x.regla}: ${x.evidencia.slice(0, 90)}`).join('<br>') || '—';
    console.log(`| ${slug}/${nicho ?? 'madre'}/${etapa} | ${d} | ${archivos.map((a) => a.split('-')[1]!.replace('.webp', '')).join(', ')} | ${conMetadatos.length ? conMetadatos.join(', ') : 'ninguno'} | ${v.veredicto} | ${h} |`);
  }
}
await medidor.cierra();
const total = CASOS.length * DISENOS.length;
console.log(`\n${total - rechazos} de ${total} páginas con fotos del negocio aprobadas con navegador real, sin metadatos en sus imágenes.`);
process.exit(rechazos ? 1 : 0);
