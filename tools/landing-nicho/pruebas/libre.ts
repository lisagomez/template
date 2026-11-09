/**
 * La sección libre y la biblioteca de bloques (PRP-014 fase 4). Componer filas, columnas y elementos con la marca y
 * pasar el Supervisor; las siembras del plan: un color o un tamaño fuera de escala, una promesa escrita a mano, un
 * segundo CTA principal compuesto a mano (en el paquete) y un bloque guardado que entra en otra landing con la misma
 * huella de sección y se revisa contra la página de destino.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { esquemaEspecificacion, hojaDeEstilo, htmlDeSeccion, pagina, type Bloque, type Especificacion } from '../dist/index.js';
import { aplicaParche, paraBiblioteca, ranurasDe, type AccionLibre, type Resultado } from '../dist/editor/index.js';
import { copia, escenaDe, especificacion, inquilinos, juzga } from './_ayuda.ts';

const aplica = (s: Especificacion, p: unknown) => aplicaParche(s, { inquilino: inquilinos.get(s.inquilino)!, autor: 'ana' }, p);
const ok = (r: Resultado): Especificacion => { assert.ok(r.ok, r.ok ? '' : r.motivo); return (r as Extract<Resultado, { ok: true }>).spec; };
const rechazo = (r: Resultado, patron: RegExp) => {
  assert.equal(r.ok, false, 'se esperaba un rechazo');
  if (!r.ok) assert.match(r.motivo, patron);
};
const iLibre = (s: Especificacion) => s.bloques.findIndex((b) => b.tipo === 'libre');
const libre = (s: Especificacion, accion: AccionLibre) => aplica(s, { op: 'libre', bloque: iLibre(s), accion });
const en = (s: Especificacion, f: number, c: number, e: number) => `bloques.${iLibre(s)}.filas.${f}.columnas.${c}.elementos.${e}`;
const escribe = (s: Especificacion, ruta: string, texto: string) => ok(aplica(s, { op: 'texto', ruta, texto }));
const huella = (html: string) => createHash('sha256').update(html).digest('hex');
const aprobada = async (s: Especificacion) => {
  const v = await juzga(escenaDe(s));
  assert.equal(v.veredicto, 'aprobado', JSON.stringify(v.hallazgos.slice(0, 3)));
};

/** Una sección libre de dos filas: texto y lista con promesa y botón; luego tres columnas, figura y espacio. */
async function compuesta(nicho = 'restaurantes'): Promise<Especificacion> {
  let s = ok(aplica(await especificacion('faro-textil', nicho, 'descubre'), { op: 'agrega-bloque', tipo: 'libre', posicion: 1 }));
  s = escribe(s, `${en(s, 0, 0, 0)}.texto`, 'Uniformes para cada turno');
  s = escribe(s, `${en(s, 0, 0, 1)}.texto`, 'Filipinas, mandiles y bordado con el escudo de tu cocina.');
  s = ok(libre(s, { que: 'columnas', fila: 0, columnas: 2 }));
  s = escribe(s, `${en(s, 0, 1, 0)}.texto`, 'Pide una muestra antes de decidir.');
  for (const tipo of ['lista', 'promesa', 'boton'] as const) s = ok(libre(s, { que: 'agrega-elemento', fila: 0, columna: 1, tipo }));
  s = escribe(s, `${en(s, 0, 1, 1)}.items.0`, 'Filipinas con tu bordado');
  s = ok(libre(s, { que: 'agrega-fila', posicion: 1, columnas: 3 }));
  ['Cocina', 'Sala', 'Barra'].forEach((t, c) => { s = escribe(s, `${en(s, 1, c, 0)}.texto`, t); });
  s = ok(libre(s, { que: 'agrega-elemento', fila: 1, columna: 0, tipo: 'figura' }));
  s = ok(libre(s, { que: 'agrega-elemento', fila: 1, columna: 1, tipo: 'espacio' }));
  s = ok(libre(s, { que: 'estilo', fila: 0, columna: 0, elemento: 0, tamano: 'xl' }));
  s = ok(libre(s, { que: 'estilo', fila: 0, columna: 0, elemento: 1, tamano: 'l', tono: 'suave' }));
  return s;
}

test('una sección libre nueva nace POR CONFIRMAR, y la hoja de estilo solo cambia si la página tiene una', async () => {
  const base = await especificacion('faro-textil', 'restaurantes', 'descubre');
  const s = ok(aplica(base, { op: 'agrega-bloque', tipo: 'libre', posicion: 1 }));
  assert.equal(s.bloques[1]!.tipo, 'libre');
  assert.deepEqual(ranurasDe(s).filter((r) => r.bloque === 1).map((r) => r.valor), ['POR CONFIRMAR', 'POR CONFIRMAR']);
  assert.ok(s.pendientes.some((p) => /POR CONFIRMAR/.test(p)));
  assert.match(hojaDeEstilo(s.marca, s.diseno, s.bloques), /\.libre__fila\{/);
  assert.equal(hojaDeEstilo(base.marca, base.diseno, base.bloques), hojaDeEstilo(base.marca, base.diseno), 'sin sección libre, la hoja de siempre');
});

test('componer filas, columnas y elementos con la marca: la página pasa al Supervisor y lo escrito queda sin pendiente', async () => {
  const s = await compuesta();
  const html = pagina(s);
  assert.match(html, /<div class="libre__fila c-2">/);
  assert.match(html, /<div class="libre__fila c-3">/);
  assert.match(html, /<h2 class="libre__titular lt-xl">Uniformes para cada turno<\/h2>/);
  assert.match(html, /<p class="libre__texto ts-l suave">/);
  const acciones = [...html.matchAll(/data-accion="principal" href="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(acciones.length >= 2, "la primera pantalla y la sección libre");
  assert.equal(new Set(acciones).size, 1, 'el botón de la sección libre es la misma acción principal');
  assert.ok(s.procedencia.some((p) => p.tipo === 'libre' && p.texto === 'Pide una muestra antes de decidir.' && p.fuente === 'edición de ana'));
  assert.ok(!s.pendientes.some((p) => /Textos nuevos/.test(p)), 'ya no queda texto POR CONFIRMAR');
  await aprobada(s);
});

test('siembra: un color, un tamaño o una medida fuera de escala se rechaza, en el parche y en la especificación', async () => {
  const s = await compuesta();
  rechazo(libre(s, { que: 'estilo', fila: 0, columna: 0, elemento: 0, tamano: '42px' } as never), /parche inválido/);
  rechazo(libre(s, { que: 'estilo', fila: 0, columna: 0, elemento: 1, tono: '#ff0000' } as never), /parche inválido/);
  rechazo(libre(s, { que: 'estilo', fila: 0, columna: 0, elemento: 1, tamano: 'xl' }), /no es un tamano de texto/);
  rechazo(libre(s, { que: 'estilo', fila: 0, columna: 0, elemento: 0, tamano: 's' }), /no es un tamano de titular/);
  rechazo(libre(s, { que: 'estilo', fila: 0, columna: 0, elemento: 0, alto: 'l' }), /no tiene «alto»/);
  rechazo(libre(s, { que: 'columnas', fila: 0, columnas: 4 } as never), /parche inválido/);
  const conColor = structuredClone(s);
  (conColor.bloques[iLibre(s)] as Extract<Bloque, { tipo: 'libre' }>).filas[0]!.columnas[0]!.elementos.push({ tipo: 'texto', texto: 'Hola', tamano: 'm', tono: 'texto', color: '#ff0000' } as never);
  assert.equal(esquemaEspecificacion.safeParse(conColor).success, false);
  rechazo(aplica(s, { op: 'inserta-bloque', posicion: 1, bloque: conColor.bloques[iLibre(s)] }), /no tiene la forma esperada/);
});

test('siembra: una promesa no se escribe a mano dentro de la sección libre, y lo libre no promete', async () => {
  const s = await compuesta();
  rechazo(aplica(s, { op: 'texto', ruta: `${en(s, 0, 1, 2)}.texto`, texto: 'Bordamos lo que quieras' }), /se elige/);
  rechazo(aplica(s, { op: 'texto', ruta: `${en(s, 0, 0, 1)}.texto`, texto: 'Entregamos en 48 horas, garantizado' }), /promete algo que no está en la lista/);
  rechazo(aplica(s, { op: 'texto', ruta: `${en(s, 0, 1, 1)}.items.0`, texto: 'El mejor bordado de la ciudad' }), /promete algo/);
  rechazo(aplica(s, { op: 'promesa', ruta: `${en(s, 0, 1, 2)}.texto`, claim: 'F3' }), /no está en la lista/);
  const s2 = ok(aplica(s, { op: 'promesa', ruta: `${en(s, 0, 1, 2)}.texto`, claim: 'F2' }));
  const f2 = inquilinos.get('faro-textil')!.claims.find((c) => c.id === 'F2')!;
  assert.ok(s2.procedencia.some((p) => p.tipo === 'promesa' && p.texto === f2.texto && p.claim === 'F2'));
});

test('siembra en el paquete: un segundo CTA principal compuesto a mano y un texto libre que promete quedan en rojo en el Supervisor', async () => {
  const e = escenaDe(await compuesta());
  const conOtraAccion = copia(e);
  const index = join(conOtraAccion.dir, 'sitio/index.html');
  const html = readFileSync(index, 'utf8');
  const seccion = html.indexOf('<section class="libre seccion"');
  const libreHtml = html.slice(seccion).replace(/data-accion="principal" href="[^"]+"/, 'data-accion="principal" href="https://otra-agenda.example/cita"');
  writeFileSync(index, html.slice(0, seccion) + libreHtml);
  const v = await juzga(conOtraAccion);
  assert.ok(v.hallazgos.some((h) => h.regla === 'una_accion_principal' && /otra-agenda/.test(h.evidencia)), JSON.stringify(v.hallazgos.slice(0, 3)));
  const conSuelto = copia(e);
  const index2 = join(conSuelto.dir, 'sitio/index.html');
  writeFileSync(index2, readFileSync(index2, 'utf8').replace('<div class="libre__columna">', '<div class="libre__columna"><a class="boton" href="#conversion">Pide informes</a>'));
  assert.ok((await juzga(conSuelto)).hallazgos.some((h) => h.regla === 'una_accion_principal' && /compiten/.test(h.evidencia)));
  const s = await compuesta();
  const colado = structuredClone(s);
  (colado.bloques[iLibre(s)] as Extract<Bloque, { tipo: 'libre' }>).filas[0]!.columnas[0]!.elementos[1] = { tipo: 'texto', texto: 'Ahorra 36 horas al mes', tamano: 'm', tono: 'texto' };
  colado.procedencia.push({ tipo: 'libre', texto: 'Ahorra 36 horas al mes', fuente: 'edición de alguien', ranura: `${en(s, 0, 0, 1)}.texto` });
  assert.ok((await juzga(escenaDe(colado))).hallazgos.some((h) => h.regla === 'libres_sin_promesa'));
});

test('guardar como bloque: lo fijo no se guarda; uno guardado entra en otra landing con la misma huella de sección', async () => {
  const a = await compuesta('restaurantes');
  assert.match((paraBiblioteca(a.bloques, 0) as { motivo: string }).motivo, /no van a la biblioteca/);
  const guardado = paraBiblioteca(a.bloques, iLibre(a)) as Bloque;
  assert.equal(guardado.tipo, 'libre');
  const b = ok(aplica(await especificacion('faro-textil', 'constructoras', 'descubre'), { op: 'inserta-bloque', posicion: 2, bloque: guardado }));
  assert.equal(b.bloques[2]!.tipo, 'libre');
  assert.equal(huella(htmlDeSeccion(b, 2)), huella(htmlDeSeccion(a, iLibre(a))), 'misma huella de sección en las dos landings');
  assert.ok(b.procedencia.some((p) => p.tipo === 'libre' && p.texto === 'Uniformes para cada turno' && /biblioteca/.test(p.fuente)));
  await aprobada(b);
});

test('lo que se inserta se revisa contra la página de destino: promesa de otro nicho, texto que promete, etiqueta y respaldo', async () => {
  const a = await compuesta('restaurantes');
  const guardado = paraBiblioteca(a.bloques, iLibre(a)) as Extract<Bloque, { tipo: 'libre' }>;
  const escuelas = await especificacion('faro-textil', 'escuelas-privadas', 'descubre');
  const f5 = inquilinos.get('faro-textil')!.claims.find((c) => c.id === 'F5')!;
  const conF5 = structuredClone(guardado);
  conF5.filas[0]!.columnas[1]!.elementos[2] = { tipo: 'promesa', texto: f5.texto };
  rechazo(aplica(escuelas, { op: 'inserta-bloque', posicion: 1, bloque: conF5 }), /no está en la lista de esta página/);
  const promete = structuredClone(guardado);
  promete.filas[0]!.columnas[0]!.elementos[1] = { tipo: 'texto', texto: 'Garantizado al 100%', tamano: 'm', tono: 'texto' };
  rechazo(aplica(escuelas, { op: 'inserta-bloque', posicion: 1, bloque: promete }), /promete algo/);
  rechazo(aplica(escuelas, { op: 'inserta-bloque', posicion: 1, bloque: a.bloques[0] }), /no se inserta desde la biblioteca/);
  const origen = await especificacion('faro-textil', 'restaurantes', 'descubre');
  const iCasos = origen.bloques.findIndex((x) => x.tipo === 'casos');
  const casos = paraBiblioteca(origen.bloques, iCasos) as Extract<Bloque, { tipo: 'casos' }>;
  const destino = await especificacion('faro-textil', 'restaurantes', 'compara');
  const etiqueta = structuredClone(casos);
  etiqueta.items[0]!.etiquetas = ['Inventada'];
  rechazo(aplica(destino, { op: 'inserta-bloque', posicion: 1, bloque: etiqueta }), /no es una palabra declarada/);
  const respaldo = structuredClone(casos);
  const original = respaldo.items[0]!.respaldo;
  respaldo.items[0]!.respaldo = 'Garantía total de por vida';
  const d = ok(aplica(destino, { op: 'inserta-bloque', posicion: 1, bloque: respaldo }));
  assert.equal((d.bloques[1] as Extract<Bloque, { tipo: 'casos' }>).items[0]!.respaldo, original, 'el respaldo sale otra vez de su promesa');
});
