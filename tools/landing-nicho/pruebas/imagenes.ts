/**
 * Las imágenes propias (spec 016, fase 5 del PRP-015): una foto de teléfono sale sin GPS ni cámara y bien orientada
 * (RF-38); un SVG, un HTML disfrazado o un JPEG cortado no pasan (RF-39); el alternativo se propone desde la sección y
 * queda POR CONFIRMAR hasta que una persona lo escribe o lo confirma (RF-40); una imagen que rompe el presupuesto no
 * entra y dice cuánto excede (RF-41); y la página con fotos pasa el Supervisor.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { MAXIMO_SUBIDA, metadatosDe, preparaImagen, type ImagenPreparada } from '../dist/imagenes/index.js';
import { PRESUPUESTO, archivoDeImagen, leeRecursos, pesoDelSitio, renderiza, type Especificacion } from '../dist/index.js';
import { PENDIENTE_ALT, aplicaParche, contextoImagenes, ranurasDe, type ImagenDisponible, type Resultado } from '../dist/editor/index.js';
import { almacenArchivo } from '../dist/almacen/index.js';
import { CORTADO, DISFRAZADO, SVG, fabrica, fotoConGps, fotoConRuido, fotoLisa } from './_imagenes.ts';
import { REPO, escenaDe, especificacion, inquilinos, juzga, temporal } from './_ayuda.ts';

const ok = (r: Resultado): Especificacion => { assert.ok(r.ok, r.ok ? '' : r.motivo); return (r as Extract<Resultado, { ok: true }>).spec; };
const rechazo = (r: Resultado, patron: RegExp) => {
  assert.equal(r.ok, false, 'se esperaba un rechazo');
  if (!r.ok) assert.match(r.motivo, patron);
};
const fuentesDe = (s: Especificacion) => new Map(s.marca.tipografia.archivos.map((f) => [f.destino, readFileSync(join(REPO, f.archivo)).length]));
const conImagenes = (s: Especificacion, d: readonly ImagenDisponible[]) => ({ inquilino: inquilinos.get(s.inquilino)!, autor: 'ana', imagenes: contextoImagenes(d, fuentesDe(s)) });
const aplica = (s: Especificacion, d: readonly ImagenDisponible[], p: unknown) => aplicaParche(s, conImagenes(s, d), p);
const prepara = async (b: Uint8Array): Promise<ImagenPreparada> => {
  const p = await preparaImagen(fabrica, b);
  assert.ok(p.ok, p.ok ? '' : p.motivo);
  return (p as Extract<typeof p, { ok: true }>).imagen;
};
/** Los bytes de cada variante por su destino en `sitio/`: lo que la galería lee del almacén. */
const bytesDe = (imgs: readonly ImagenPreparada[]) => Object.fromEntries(imgs.flatMap((i) => i.variantes.map((v) => [archivoDeImagen({ huella: i.huella, ancho: v.ancho }), v.bytes])));
const pagina = () => especificacion('faro-textil', 'restaurantes', 'descubre');
const sitio = (a: ReadonlyMap<string, string | Uint8Array>) => [...a].filter(([k]) => k.startsWith('sitio/')).reduce((n, [, v]) => n + (typeof v === 'string' ? Buffer.byteLength(v) : v.length), 0);

test('RF-38: una foto de teléfono sale sin GPS, sin cámara y bien orientada; nunca se agranda', async () => {
  const original = await fotoConGps(1600, 1200);
  assert.deepEqual(metadatosDe(original), { exif: true, gps: true, xmp: false }, 'la foto de prueba trae su GPS');
  const i = await prepara(original);
  assert.equal(i.formato, 'jpeg');
  assert.match(i.huella, /^sha256:[0-9a-f]{64}$/);
  assert.deepEqual(i.variantes.map((v) => v.ancho), [480, 720, 960, 1200], 'tomada de lado mide 1200 de ancho: no se agranda a 1280');
  for (const v of i.variantes) {
    assert.deepEqual(metadatosDe(v.bytes), { exif: false, gps: false, xmp: false }, `la variante de ${v.ancho} trae metadatos`);
    assert.ok(v.alto > v.ancho, 'la orientación del teléfono se respeta: se ve vertical');
    assert.equal(v.peso, v.bytes.length);
  }
  assert.equal((await prepara(original)).huella, i.huella, 'el mismo archivo da la misma huella');
});

test('RF-39: un SVG, un HTML disfrazado, un JPEG cortado, algo vacío o enorme no pasan, y dicen por qué', async () => {
  const casos: [Uint8Array, RegExp][] = [
    [SVG, /SVG/], [DISFRAZADO, /documento/], [CORTADO, /no se pudo leer/], [new Uint8Array(), /vacía/],
    [new Uint8Array(MAXIMO_SUBIDA + 1), /el máximo es 15 MB/], [new TextEncoder().encode('no soy una foto, soy texto'), /no es una foto/],
  ];
  for (const [b, motivo] of casos) {
    const p = await preparaImagen(fabrica, b);
    assert.equal(p.ok, false);
    if (!p.ok) assert.match(p.motivo, motivo);
  }
});

test('RF-40: en la primera pantalla, la foto va con su alternativo propuesto y POR CONFIRMAR; una persona lo confirma o lo escribe', async () => {
  const lisa = await prepara(await fotoLisa());
  const s0 = await pagina();
  const s = ok(aplica(s0, [lisa], { op: 'imagen', bloque: 0, huella: lisa.huella }));
  const hero = s.bloques[0]!;
  assert.ok(hero.tipo === 'hero' && hero.imagen);
  if (hero.tipo !== 'hero' || !hero.imagen) return;
  assert.equal(hero.imagen.ancho, 960, 'la primera pantalla pide 960');
  assert.equal(hero.imagen.altConfirmado, false);
  assert.match(hero.imagen.alt, /^Foto de /);
  assert.ok(s.pendientes.includes(PENDIENTE_ALT));
  assert.ok(ranurasDe(s).some((r) => r.ruta === 'bloques.0.imagen.alt' && r.clase === 'libre'), 'el alternativo es un texto que se edita');

  const confirmada = ok(aplica(s, [lisa], { op: 'confirma-alt', ruta: 'bloques.0.imagen.alt' }));
  assert.ok(!confirmada.pendientes.includes(PENDIENTE_ALT));
  const escrita = ok(aplica(s, [lisa], { op: 'texto', ruta: 'bloques.0.imagen.alt', texto: 'Mesa de un comedor con manteles bordados' }));
  assert.ok(!escrita.pendientes.includes(PENDIENTE_ALT), 'escribirlo una persona lo confirma');
  rechazo(aplica(s, [lisa], { op: 'texto', ruta: 'bloques.0.imagen.alt', texto: 'El mejor uniforme de México, garantizado' }), /promete/);
  rechazo(aplica(s, [lisa], { op: 'reescritura', bloque: 0, tarea: 't', cambios: [{ ruta: 'bloques.0.imagen.alt', texto: 'otra' }] }), /persona que la ve/);

  const otra = await prepara(await fotoLisa(1300, 800));
  const cambiada = ok(aplica(escrita, [lisa, otra], { op: 'imagen', bloque: 0, huella: otra.huella }));
  assert.ok(cambiada.pendientes.includes(PENDIENTE_ALT), 'otra foto: su texto vuelve a estar por confirmar');
  const sinFoto = ok(aplica(cambiada, [lisa, otra], { op: 'quita-imagen', bloque: 0 }));
  assert.ok(sinFoto.bloques[0]!.tipo === 'hero' && !sinFoto.bloques[0]!.imagen && !sinFoto.pendientes.includes(PENDIENTE_ALT), 'vuelve el mosaico');
});

test('el render: la foto con sus medidas y su alternativo, sus bytes en sitio/img, su procedencia, y el peso que suma el editor', async () => {
  const lisa = await prepara(await fotoLisa());
  const s = ok(aplica(ok(aplica(await pagina(), [lisa], { op: 'imagen', bloque: 0, huella: lisa.huella })), [lisa], { op: 'confirma-alt', ruta: 'bloques.0.imagen.alt' }));
  const v960 = lisa.variantes.find((v) => v.ancho === 960)!;
  const archivo = archivoDeImagen({ huella: lisa.huella, ancho: 960 });
  const a = renderiza(s, { ...leeRecursos(s, REPO), ...bytesDe([lisa]) });
  const html = a.get('sitio/index.html') as string;
  assert.ok(html.includes(`<img src="${archivo}" width="960" height="${v960.alto}" alt="`), html.slice(0, 400));
  const inicio = html.indexOf('<section class="hero');
  const primera = html.slice(inicio, html.indexOf('</section>', inicio));
  assert.ok(primera.includes('class="hero__foto"') && !primera.includes('class="mosaico"'), 'en la primera pantalla, la foto va en lugar del mosaico');
  assert.deepEqual(a.get(`sitio/${archivo}`), v960.bytes);
  const procedencia = JSON.parse(a.get('revision/procedencia.json') as string) as { imagenes: { ref: string; origen: string }[] };
  assert.ok(procedencia.imagenes.some((i) => i.ref === archivo && i.origen === 'cliente'));
  assert.equal(pesoDelSitio(s, contextoImagenes([lisa], fuentesDe(s)).tamano), sitio(a), 'el peso que calcula el editor es el del paquete');
  assert.throws(() => renderiza(s, leeRecursos(s, REPO)), /falta la imagen/);
});

test('RF-41: se pone la variante más ancha que cabe; si ni la más ligera cabe, no entra y dice cuánto excede', async () => {
  const s0 = await pagina();
  const fuentes = fuentesDe(s0);
  const base = pesoDelSitio(s0, (d) => fuentes.get(d)!);
  const margen = PRESUPUESTO.sitioBytes - base;
  // Variantes de pesos hechos a la medida del margen: la de 960 no cabe, la de 720 sí.
  const a: ImagenDisponible = { huella: `sha256:${'a'.repeat(64)}`, variantes: [{ ancho: 480, alto: 320, peso: 40 }, { ancho: 720, alto: 480, peso: margen - 2_000 }, { ancho: 960, alto: 640, peso: margen + 5_000 }] };
  const s = ok(aplica(s0, [a], { op: 'imagen', bloque: 0, huella: a.huella }));
  assert.equal(s.bloques[0]!.tipo === 'hero' && s.bloques[0]!.imagen?.ancho, 720);
  // Otra que ni en 480 cabe: excede por 1 234 bytes, o sea 2 KB redondeando hacia arriba.
  const libreIndice = 1;
  const conLibre = ok(aplicaParche(s, conImagenes(s, [a]), { op: 'agrega-bloque', tipo: 'libre', posicion: libreIndice }));
  const ocupado = pesoDelSitio(conLibre, contextoImagenes([a], fuentes).tamano);
  const b: ImagenDisponible = { huella: `sha256:${'b'.repeat(64)}`, variantes: [{ ancho: 480, alto: 320, peso: PRESUPUESTO.sitioBytes - ocupado + 1_234 }] };
  const r = aplica(conLibre, [a, b], { op: 'imagen', bloque: libreIndice, huella: b.huella, fila: 0, columna: 0 });
  rechazo(r, /no cabe en el peso de la página/);
  rechazo(r, /excede por 2 KB/);
  // Con una foto de verdad y mucho ruido, la de 960 no cabe y baja sola.
  const ruido = await prepara(await fotoConRuido());
  const conRuido = ok(aplica(s0, [ruido], { op: 'imagen', bloque: 0, huella: ruido.huella }));
  const puesta = conRuido.bloques[0]!.tipo === 'hero' ? conRuido.bloques[0]!.imagen : undefined;
  assert.ok(puesta && puesta.ancho < 960, `con ruido se esperaba una variante menor a 960 (fue ${puesta?.ancho})`);
  assert.ok(pesoDelSitio(conRuido, contextoImagenes([ruido], fuentes).tamano) <= PRESUPUESTO.sitioBytes);
});

test('dónde va y dónde no: la sección libre (por columnas), no un diseño de video, no otra sección, no una imagen de otro negocio', async () => {
  const lisa = await prepara(await fotoLisa());
  const s0 = await pagina();
  const conLibre = ok(aplica(s0, [lisa], { op: 'agrega-bloque', tipo: 'libre', posicion: 1 }));
  const tres = ok(aplica(conLibre, [lisa], { op: 'libre', bloque: 1, accion: { que: 'columnas', fila: 0, columnas: 3 } }));
  const s = ok(aplica(tres, [lisa], { op: 'imagen', bloque: 1, huella: lisa.huella, fila: 0, columna: 2 }));
  const b = s.bloques[1]!;
  const e = b.tipo === 'libre' ? b.filas[0]!.columnas[2]!.elementos.at(-1) : undefined;
  assert.equal(e?.tipo === 'imagen' && e.imagen.ancho, 480, 'en tres columnas basta 480');
  rechazo(aplica(s, [lisa], { op: 'libre', bloque: 1, accion: { que: 'estilo', fila: 0, columna: 2, elemento: 1, tamano: 'l' } }), /no tiene «tamano»/);
  const sinFoto = ok(aplica(s, [lisa], { op: 'libre', bloque: 1, accion: { que: 'quita-elemento', fila: 0, columna: 2, elemento: 1 } }));
  assert.ok(!sinFoto.pendientes.includes(PENDIENTE_ALT));

  rechazo(aplica(await especificacion('faro-textil', 'restaurantes', 'descubre', {}, 'video-lateral'), [lisa], { op: 'imagen', bloque: 0, huella: lisa.huella }), /diseño de video/);
  const casos = s0.bloques.findIndex((x) => x.tipo === 'casos');
  rechazo(aplica(s0, [lisa], { op: 'imagen', bloque: casos, huella: lisa.huella }), /no lleva fotos/);
  rechazo(aplica(s0, [lisa], { op: 'imagen', bloque: 0, huella: `sha256:${'c'.repeat(64)}` }), /no es de este negocio/);
  rechazo(aplicaParche(s0, { inquilino: inquilinos.get(s0.inquilino)!, autor: 'ana' }, { op: 'imagen', bloque: 0, huella: lisa.huella }), /no hay imágenes del negocio/);
  // Una sección de la biblioteca con una foto que este negocio no tiene no entra.
  const seccion = s.bloques[1];
  rechazo(aplica(s0, [], { op: 'inserta-bloque', posicion: 1, bloque: seccion }), /no hay imágenes del negocio|no es de este negocio/);
  ok(aplica(s0, [lisa], { op: 'inserta-bloque', posicion: 1, bloque: seccion }));
});

test('la página con fotos pasa el Supervisor (medición simulada; la de Chromium va en la evidencia)', async () => {
  const lisa = await prepara(await fotoLisa());
  let s = ok(aplica(await pagina(), [lisa], { op: 'imagen', bloque: 0, huella: lisa.huella }));
  s = ok(aplica(s, [lisa], { op: 'texto', ruta: 'bloques.0.imagen.alt', texto: 'Mesa de un comedor con manteles bordados' }));
  s = ok(aplica(s, [lisa], { op: 'agrega-bloque', tipo: 'libre', posicion: 1 }));
  s = ok(aplica(s, [lisa], { op: 'texto', ruta: 'bloques.1.filas.0.columnas.0.elementos.0.texto', texto: 'Uniformes para cada turno' }));
  s = ok(aplica(s, [lisa], { op: 'texto', ruta: 'bloques.1.filas.0.columnas.0.elementos.1.texto', texto: 'Filipinas y mandiles con el escudo de tu cocina.' }));
  s = ok(aplica(s, [lisa], { op: 'imagen', bloque: 1, huella: lisa.huella, fila: 0, columna: 0 }));
  s = ok(aplica(s, [lisa], { op: 'confirma-alt', ruta: 'bloques.1.filas.0.columnas.0.elementos.2.imagen.alt' }));
  assert.deepEqual(s.pendientes.filter((p) => p === PENDIENTE_ALT), []);
  const v = await juzga(escenaDe(s, bytesDe([lisa])));
  assert.equal(v.veredicto, 'aprobado', JSON.stringify(v.hallazgos.slice(0, 4)));
});

test('RF-37 en archivo: la imagen queda en su negocio, con la declaración y sin el original; la misma huella no cambia de dueño', async () => {
  const raiz = temporal();
  const almacen = almacenArchivo(raiz);
  const i = await prepara(await fotoConGps());
  const nueva = { huella: i.huella, formato: i.formato, ancho: i.ancho, alto: i.alto, personas: 'con-permiso' as const, variantes: i.variantes };
  const f = await almacen.imagenes('faro-textil').sube(nueva, 'ana', '2026-11-12T10:00:00.000Z');
  assert.equal(f.subidaPor, 'ana');
  assert.equal(f.personas, 'con-permiso');
  const otra = await almacen.imagenes('faro-textil').sube({ ...nueva, personas: 'ninguna' }, 'beto', '2026-11-12T11:00:00.000Z');
  assert.deepEqual(otra, f, 'la misma foto no se reescribe ni cambia de declaración');
  assert.deepEqual((await almacen.imagenes('faro-textil').lista()).map((x) => x.huella), [i.huella]);
  assert.deepEqual(await almacen.imagenes('turno-25').lista(), [], 'otro negocio no la ve');
  assert.equal(await almacen.imagenes('turno-25').bytes(i.huella, 480), null);
  assert.deepEqual(await almacen.imagenes('faro-textil').bytes(i.huella, 480), i.variantes[0]!.bytes);
  assert.equal(await almacen.imagenes('faro-textil').bytes(i.huella, 333), null);
  const dir = join(raiz, 'faro-textil', '.imagenes', i.huella.slice(7));
  assert.deepEqual(readdirSync(dir).sort(), ['1200.webp', '480.webp', '720.webp', '960.webp', 'ficha.json'], 'el original con su GPS no se guarda');
  await assert.rejects(almacen.imagenes('faro-textil').sube({ ...nueva, huella: `sha256:${'d'.repeat(64)}`, personas: 'no-se' as never }, 'ana', 'x'), /no es válida/);
});
