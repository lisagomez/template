#!/usr/bin/env node
// Genera las páginas de turno25.com desde UNA plantilla (el diseño) y un mensaje por página (el texto).
//
//   node genera.mjs                escribe public/index.html y public/<nicho>/index.html (solo los de «publicar»: true)
//   node genera.mjs --comprueba    no escribe nada: falla si public/ no es lo generado (lo corre despliega.sh)
//   node genera.mjs --vista <dir>  copia public/ a <dir> y escribe ahí TODAS las páginas, borradores incluidos
//   node genera.mjs --rutas        lista las rutas publicadas (despliega.sh las comprueba en vivo)
//
// El candado: un mensaje fuera del esquema, un hueco sin llenar, un «POR CONFIRMAR» o una cifra que no está en
// mensajes/aprobado.json detienen todo. Así no vuelve a publicarse una cifra que nadie midió (el 85 % del 2026-12-20).
import { readFileSync, writeFileSync, readdirSync, mkdirSync, existsSync, cpSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const RAIZ = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(RAIZ, 'public');
const RESERVADAS = new Set(['assets', 'privacidad', 'terminos']);

const texto = z.string().trim().min(1);
const cuenta = (t, c) => t.split(c).length - 1;
// El titular lleva UNA parte *destacada* (naranja, <em>) y a lo sumo una _de remate_ (gris, .sl); el resto es libre.
const titular = texto.refine((t) => cuenta(t, '*') === 2 && [0, 2].includes(cuenta(t, '_')) && /\*[^*_]+\*/.test(t),
  'el titular lleva una parte *destacada* y, si quieres, una _de remate_ (sin anidarlas)');
const paso = z.object({ etiqueta: texto, titulo: texto, texto }).strict();
// Una tarjeta del recorrido: el número del paso y el ícono son de la plantilla; el texto, de cada página.
const etapa = z.object({ titulo: texto, texto, entregable: texto }).strict();
// Una tarjeta de cifra: el número va solo (lo anima data-to) y la unidad aparte. El candado revisa la cifra igual.
const tarjeta = z.object({ numero: z.string().regex(/^\d+$/, 'el número va sin unidad'), unidad: texto, titulo: texto, texto }).strict();
export const Mensaje = z.object({
  ruta: z.string().regex(/^\/([a-z0-9]+(-[a-z0-9]+)*\/)?$/, 'la ruta es «/» o «/<nicho>/» en kebab-case'),
  publicar: z.boolean(),
  titulo: texto,
  descripcion: texto,
  // El fondo del hero: el circuito de la genérica o el de CPQ (plantilla/fondo-<nombre>.html).
  fondo: z.enum(['circuito', 'cpq']).default('circuito'),
  hero: z.object({ etiqueta: texto, titular, texto, boton: texto, video: texto }).strict(),
  cierre: z.object({ titular: texto }).strict(),
  // «Cómo trabajamos»: el recorrido de cinco pasos con scroll horizontal. Toda página lo trae, con su propio texto.
  recorrido: z.object({ titular: texto, texto, pasos: z.tuple([etapa, etapa, etapa, etapa, etapa]) }).strict(),
  // Opcional: el proceso típico del nicho en tres pasos (plantilla/proceso.html). Sin él, la sección no aparece.
  proceso: z.object({ etiqueta: texto, titular: texto, texto, pasos: z.tuple([paso, paso, paso]) }).strict().optional(),
  // Una de las dos: «impacto» (las cuatro cifras de la genérica, plantilla/impacto.html) u «oferta» (tres tarjetas
  // propias, las condiciones del piloto y un botón, plantilla/oferta.html).
  impacto: z.object({ titular: texto, texto }).strict().optional(),
  oferta: z.object({
    etiqueta: texto,
    titular: texto,
    texto,
    cifras: z.tuple([tarjeta, tarjeta, tarjeta]),
    condiciones: texto,
    boton: texto,
  }).strict().optional(),
}).strict().refine((m) => Boolean(m.impacto) !== Boolean(m.oferta), {
  message: 'la página lleva «impacto» u «oferta», una de las dos', path: ['impacto'],
});

/** Secciones opcionales: cada una es un fragmento de plantilla/ que entra en el hueco {{seccion.<nombre>}}. */
const SECCIONES = ['proceso', 'impacto', 'oferta'];
const FONDOS = ['circuito', 'cpq'];
/** Lo que falta confirmar: un borrador puede llevarlo (se ve en la vista), una página publicada no. */
const PENDIENTE = /POR CONFIRMAR|\{\{|\}\}/i;

export const Aprobado = z.object({
  _comentario: z.string().optional(),
  aprobadoPor: texto,
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  cifras: z.array(texto).min(1),
}).strict();

const leeJson = (ruta, esquema) => {
  const r = esquema.safeParse(JSON.parse(readFileSync(ruta, 'utf8')));
  if (!r.success) throw new Error(`${ruta}: ${r.error.issues.map((i) => `${i.path.join('.') || '(raíz)'} ${i.message}`).join('; ')}`);
  return r.data;
};

/** {hero: {etiqueta: 'x'}} → {'hero.etiqueta': 'x'} */
export const aplana = (obj, prefijo = '') => Object.entries(obj).reduce((acc, [k, v]) => (
  v !== null && typeof v === 'object' ? { ...acc, ...aplana(v, `${prefijo}${k}.`) } : { ...acc, [`${prefijo}${k}`]: v }
), {});

const escapa = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Las marcas del titular, DESPUÉS de escapar: el texto nunca trae HTML propio. */
const marcas = (s) => s.replace(/\*([^*]+)\*/, '<em>$1</em>').replace(/_([^_]+)_/, '<span class="sl">$1</span>');
const FORMATO = { 'hero.titular': marcas };
/** Lo que lee una persona del mensaje: sin las marcas del titular. */
const sinMarcas = (s) => String(s).replace(/[*_]/g, '');

const HUECO = /\{\{([a-z0-9.]+)\}\}/g;
/**
 * Llena cada {{clave}}. Un hueco sin valor o un valor sin hueco es un error: el esquema y la plantilla van juntos.
 * `crudos` son fragmentos ya armados (las secciones): entran tal cual, sin escapar.
 */
export function rellena(plantilla, mensaje, crudos = {}) {
  const valores = aplana(mensaje);
  delete valores.publicar;
  const todas = { ...valores, ...crudos };
  const huecos = new Set([...plantilla.matchAll(HUECO)].map((m) => m[1]));
  const errores = [
    ...[...huecos].filter((h) => !(h in todas)).map((h) => `la plantilla pide {{${h}}} y el mensaje no lo trae`),
    ...Object.keys(todas).filter((k) => !huecos.has(k)).map((k) => `«${k}» no tiene hueco en la plantilla`),
  ];
  if (errores.length) throw new Error(errores.join('; '));
  return plantilla.replace(HUECO, (_, k) => (k in crudos ? crudos[k] : (FORMATO[k] ?? ((s) => s))(escapa(valores[k]))));
}

/** La página entera: cada sección opcional se arma con su fragmento si el mensaje la trae, o queda vacía. */
export function arma(plantillas, mensaje) {
  const resto = { ...mensaje };
  delete resto.fondo;
  // El fondo no lleva huecos: rellenarlo sin valores comprueba justo eso.
  const crudos = { 'seccion.fondo': rellena(plantillas[`fondo-${mensaje.fondo}`], {}) };
  for (const s of SECCIONES) {
    crudos[`seccion.${s}`] = mensaje[s] ? rellena(plantillas[s], { [s]: mensaje[s] }) : '';
    delete resto[s];
  }
  return rellena(plantillas.index, resto, crudos);
}

/** Lo que lee una persona: sin comentarios, scripts, estilos, SVG ni etiquetas. */
export const textoVisible = (html) => html
  .replace(/<!--[\s\S]*?-->/g, ' ')
  .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>/gi, ' ')
  .replace(/<[^>]+>/g, ' ')
  .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
  .replace(/\s+/g, ' ');

const CIFRA = /(?<![\p{L}\d.,])(\d+(?:[.,]\d+)?)\s*(%|×|(?:h\/mes|horas?|minutos|min|días|dias|semanas|sem|h|s)(?![\p{L}]))?/gu;
/** «30 min», «30min» y «30 Min» son la misma cifra. */
export const normaliza = (c) => c.toLowerCase().replace(/\s+/g, '');
export const cifrasDe = (t) => [...t.matchAll(CIFRA)].map((m) => normaliza(`${m[1]}${m[2] ?? ''}`));

/**
 * El candado sobre la página ya armada y sobre el mensaje (la descripción no es texto visible).
 * `errores` detienen siempre (una cifra sin aprobar, también en un borrador); `pendientes` son lo que falta confirmar.
 */
export function revisa(html, mensaje, aprobado) {
  const permitidas = new Set(aprobado.cifras.map(normaliza));
  const todo = `${textoVisible(html)} ${Object.values(aplana(mensaje)).map(sinMarcas).join(' ')}`;
  const fuera = [...new Set(cifrasDe(todo))].filter((c) => !permitidas.has(c));
  const pendientes = Object.entries(aplana(mensaje)).filter(([, v]) => PENDIENTE.test(String(v))).map(([k]) => k);
  if (PENDIENTE.test(textoVisible(html)) && !pendientes.length) pendientes.push('la plantilla');
  return {
    errores: fuera.length ? [`cifras que no están en mensajes/aprobado.json: ${fuera.join(', ')}`] : [],
    pendientes,
  };
}

const archivoDe = (ruta) => (ruta === '/' ? 'index.html' : join(ruta.slice(1, -1), 'index.html'));

/** Lee plantilla, aprobado y mensajes; devuelve las páginas armadas o lanza con TODOS los errores juntos. */
export function genera(raiz = RAIZ) {
  const nombres = ['index', ...SECCIONES, ...FONDOS.map((f) => `fondo-${f}`)];
  const plantillas = Object.fromEntries(nombres.map((n) => [n, readFileSync(join(raiz, `plantilla/${n}.html`), 'utf8')]));
  const aprobado = leeJson(join(raiz, 'mensajes/aprobado.json'), Aprobado);
  const archivos = readdirSync(join(raiz, 'mensajes')).filter((n) => n.endsWith('.json') && n !== 'aprobado.json').sort();
  const paginas = [];
  const errores = [];
  for (const nombre of archivos) {
    try {
      const mensaje = leeJson(join(raiz, 'mensajes', nombre), Mensaje);
      const slug = mensaje.ruta.slice(1, -1);
      if (RESERVADAS.has(slug)) throw new Error(`la ruta ${mensaje.ruta} ya es de otra parte del sitio`);
      if (paginas.some((p) => p.ruta === mensaje.ruta)) throw new Error(`la ruta ${mensaje.ruta} está repetida`);
      const html = arma(plantillas, mensaje);
      const { errores: fallas, pendientes } = revisa(html, mensaje, aprobado);
      if (mensaje.publicar && pendientes.length) fallas.push(`falta confirmar antes de publicar (POR CONFIRMAR o {{…}}): ${pendientes.join(', ')}`);
      if (fallas.length) throw new Error(fallas.join('; '));
      paginas.push({ nombre, ruta: mensaje.ruta, publicar: mensaje.publicar, archivo: archivoDe(mensaje.ruta), html, pendientes });
    } catch (e) {
      errores.push(`${nombre}: ${e.message}`);
    }
  }
  if (!paginas.some((p) => p.ruta === '/' && p.publicar)) errores.push('falta la genérica publicada (ruta «/»)');
  if (errores.length) throw new Error(errores.join('\n'));
  return paginas;
}

const escribe = (dir, p) => {
  mkdirSync(dirname(join(dir, p.archivo)), { recursive: true });
  writeFileSync(join(dir, p.archivo), p.html);
};

/** Lo publicado coincide byte a byte, y ningún borrador está en public/. */
export function comprueba(paginas, dir = PUBLIC) {
  return paginas.flatMap((p) => {
    const ruta = join(dir, p.archivo);
    if (!p.publicar) return existsSync(ruta) ? [`${p.nombre} es borrador y está en public/${p.archivo}`] : [];
    if (!existsSync(ruta)) return [`falta public/${p.archivo}`];
    return readFileSync(ruta, 'utf8') === p.html ? [] : [`public/${p.archivo} no es lo que generan plantilla/ y ${p.nombre}`];
  });
}

function main(args) {
  const paginas = genera();
  const publicadas = paginas.filter((p) => p.publicar);
  for (const p of paginas.filter((x) => x.pendientes.length)) {
    // A stderr: `--rutas` alimenta un bucle de despliega.sh y su stdout solo lleva rutas.
    console.error(`· ${p.nombre} (borrador) falta confirmar: ${p.pendientes.join(', ')}`);
  }
  if (args[0] === '--rutas') return publicadas.forEach((p) => console.log(p.ruta));
  if (args[0] === '--comprueba') {
    const fallas = comprueba(paginas);
    if (fallas.length) throw new Error(`${fallas.join('\n')}\nCorre «node genera.mjs» y haz commit.`);
    return console.log(`✔ public/ al día: ${publicadas.length} página(s) publicada(s), ${paginas.length - publicadas.length} borrador(es).`);
  }
  if (args[0] === '--vista') {
    if (!args[1]) throw new Error('--vista necesita una carpeta');
    cpSync(PUBLIC, args[1], { recursive: true });
    paginas.forEach((p) => escribe(args[1], p));
    return console.log(`✔ Vista en ${args[1]}: ${paginas.map((p) => p.ruta).join(' ')}`);
  }
  publicadas.forEach((p) => escribe(PUBLIC, p));
  console.log(`✔ Escritas: ${publicadas.map((p) => `public/${p.archivo}`).join(', ')}`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main(process.argv.slice(2)); } catch (e) { console.error(`✘ ${e.message}`); process.exit(1); }
}
