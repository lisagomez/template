/**
 * El núcleo del editor: lo editado a mano pasa las mismas reglas que lo generado, las promesas se eligen y no se
 * escriben, la forma de la página se respeta, los ajustes son de un catálogo cerrado y el lienzo nunca contamina
 * el paquete. Cada regla con su siembra; y donde aplica, el Supervisor real juzga el resultado.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { POR_CONFIRMAR, PENDIENTE_VIDEO, ROTULO_VIDEO, hojaDeEstilo, pagina, renderiza, type Especificacion } from '../dist/index.js';
import {
  ConflictoDeVersion, PENDIENTE_PRECIO, PENDIENTE_TEXTOS, aplicaParche, compara, deshaz, edita, memoriaVersiones, ranurasDe, rehaz, versionInicial, vuelveA,
  type Resultado,
} from '../dist/editor/index.js';
import { escenaDe, especificacion, inquilinos, juzga } from './_ayuda.ts';

const ctx = (slug: string) => ({ inquilino: inquilinos.get(slug)!, autor: 'laboratorio' });
const aplica = (s: Especificacion, p: unknown) => aplicaParche(s, ctx(s.inquilino), p);
const ok = (r: Resultado): Especificacion => {
  assert.ok(r.ok, r.ok ? '' : r.motivo);
  return r.spec;
};
const rechazo = (r: Resultado, patron: RegExp) => {
  assert.equal(r.ok, false, 'se esperaba un rechazo');
  if (!r.ok) assert.match(r.motivo, patron);
};
const html = (s: Especificacion) => pagina(s);
const aprobada = async (s: Especificacion) => {
  const v = await juzga(escenaDe(s));
  assert.equal(v.veredicto, 'aprobado', JSON.stringify(v.hallazgos.slice(0, 3)));
};
const descubre = () => especificacion('faro-textil', 'restaurantes', 'descubre');
const comparaNogal = () => especificacion('nogal-y-sal', 'comedores-de-oficina', 'compara');
const titularDeCasos = (s: Especificacion) => ranurasDe(s).find((r) => r.campo === 'titular' && s.bloques[r.bloque ?? -1]?.tipo === 'casos')!;

test('sin ajustes ni ediciones, la hoja de estilo y la página son las de siempre', async () => {
  for (const s of [await descubre(), await comparaNogal()]) {
    assert.equal(hojaDeEstilo(s.marca, s.diseno, s.bloques), hojaDeEstilo(s.marca, s.diseno));
    assert.equal(pagina(s, {}), pagina(s));
  }
});

test('editar y deshacer regresa a la misma especificación y al mismo paquete, byte por byte', async () => {
  const s = await descubre();
  const original = structuredClone(s);
  const v1 = versionInicial(s, 'laboratorio', '2026-11-09T10:00:00Z');
  const e = edita([v1], ctx('faro-textil'), { op: 'texto', ruta: titularDeCasos(s).ruta, texto: 'Uniformes que aguantan la cocina' }, '2026-11-09T10:01:00Z');
  assert.ok(e.ok);
  assert.notDeepEqual(e.version.especificacion, original);
  const d = deshaz([v1, e.version], 'laboratorio', '2026-11-09T10:02:00Z');
  assert.ok(d.ok);
  assert.deepEqual(d.version.especificacion, original);
  const antes = renderiza(original);
  const despues = renderiza(d.version.especificacion);
  for (const archivo of ['sitio/index.html', 'sitio/estilos.css', 'revision/procedencia.json']) assert.equal(despues.get(archivo), antes.get(archivo), archivo);
});

test('un texto libre editado queda con la procedencia de quien lo editó y la página pasa al Supervisor', async () => {
  const s = await descubre();
  const r = titularDeCasos(s);
  const s2 = ok(aplica(s, { op: 'texto', ruta: r.ruta, texto: '  Uniformes que   aguantan la cocina ' }));
  const casos = s2.bloques[r.bloque!]!;
  assert.equal(casos.tipo === 'casos' ? casos.titular : null, 'Uniformes que aguantan la cocina');
  assert.ok(s2.procedencia.some((p) => p.tipo === 'libre' && p.texto === 'Uniformes que aguantan la cocina' && p.fuente === 'edición de laboratorio' && p.ranura === r.ruta));
  assert.ok(!s2.procedencia.some((p) => p.tipo === 'libre' && p.texto === r.valor), 'el texto que se fue ya no tiene procedencia');
  await aprobada(s2);
});

test('siembra: lo libre no promete, y el editor y el Supervisor rechazan lo mismo', async () => {
  const s = await descubre();
  const r = titularDeCasos(s);
  for (const [texto, tipo] of [['Entregamos en 48 horas', 'cifra'], ['Calidad garantizada en cada prenda', 'garantia'], ['La mejor tela del mercado', 'comparativo'], ['Ahorra tiempo con tu equipo', 'promesa-implicita'], ['Soluciones integrales para tu cocina', 'prohibido']] as const) {
    const x = aplica(s, { op: 'texto', ruta: r.ruta, texto });
    assert.equal(x.ok, false, texto);
    if (!x.ok) assert.ok(x.violaciones?.some((v) => v.tipo === tipo), `${texto}: ${x.motivo}`);
    const colado = structuredClone(s);
    if (colado.bloques[r.bloque!]!.tipo === 'casos') (colado.bloques[r.bloque!] as { titular: string }).titular = texto;
    colado.procedencia.push({ tipo: 'libre', texto, fuente: 'colado sin editor', ranura: r.ruta });
    const v = await juzga(escenaDe(colado));
    assert.equal(v.veredicto, 'rechazado', `el Supervisor deja pasar «${texto}»`);
  }
});

test('siembra: una promesa no se escribe, se elige de la lista de esta página', async () => {
  const s = await descubre();
  const promesa = ranurasDe(s).find((r) => r.clase === 'promesa' && r.campo === 'items.0.promesa')!;
  rechazo(aplica(s, { op: 'texto', ruta: promesa.ruta, texto: 'Bordamos lo que quieras' }), /se elige/);
  rechazo(aplica(s, { op: 'promesa', ruta: promesa.ruta, claim: 'X9' }), /no está en la lista/);
  rechazo(aplica(s, { op: 'promesa', ruta: promesa.ruta, claim: 'F3' }), /no está en la lista/);
  rechazo(aplica(s, { op: 'promesa', ruta: titularDeCasos(s).ruta, claim: 'F2' }), /texto libre/);
  const s2 = ok(aplica(s, { op: 'promesa', ruta: promesa.ruta, claim: 'F5' }));
  const f5 = inquilinos.get('faro-textil')!.claims.find((c) => c.id === 'F5')!;
  assert.ok(s2.procedencia.some((p) => p.tipo === 'promesa' && p.texto === f5.texto && p.claim === 'F5'));
  await aprobada(s2);
});

test('la primera pantalla va al principio, el cierre al final, y ninguno se quita', async () => {
  const s = await descubre();
  rechazo(aplica(s, { op: 'mueve-bloque', desde: 0, hasta: 1 }), /no se mueven/);
  rechazo(aplica(s, { op: 'mueve-bloque', desde: 1, hasta: 0 }), /al principio/);
  rechazo(aplica(s, { op: 'quita-bloque', bloque: s.bloques.length - 1 }), /no se quitan/);
  const s2 = ok(aplica(s, { op: 'agrega-bloque', tipo: 'oferta', posicion: 1 }));
  const s3 = ok(aplica(s2, { op: 'mueve-bloque', desde: 1, hasta: 2 }));
  assert.deepEqual(s3.bloques.map((b) => b.tipo), ['hero', 'casos', 'oferta', 'cierre']);
  const s4 = ok(aplica(s3, { op: 'quita-bloque', bloque: 2 }));
  assert.deepEqual(s4.bloques.map((b) => b.tipo), ['hero', 'casos', 'cierre']);
});

test('un bloque nuevo nace POR CONFIRMAR y deja de estar pendiente cuando alguien lo escribe', async () => {
  const s = await descubre();
  const s2 = ok(aplica(s, { op: 'agrega-bloque', tipo: 'objeciones', posicion: 2 }));
  const nuevo = s2.bloques[2]!;
  assert.ok(nuevo.tipo === 'objeciones' && nuevo.titular === POR_CONFIRMAR && nuevo.items[0]!.pregunta === POR_CONFIRMAR);
  assert.ok(s2.pendientes.includes(PENDIENTE_TEXTOS));
  const s3 = ok(aplica(s2, { op: 'texto', ruta: 'bloques.2.titular', texto: 'Lo que preguntan las cocinas' }));
  assert.ok(s3.pendientes.includes(PENDIENTE_TEXTOS), 'aún falta la pregunta');
  const s4 = ok(aplica(s3, { op: 'texto', ruta: 'bloques.2.items.0.pregunta', texto: '¿Pueden bordar el logotipo de mi restaurante' }));
  assert.ok(s4.bloques[2]!.tipo === 'objeciones' && s4.bloques[2]!.items[0]!.pregunta.endsWith('?'));
  assert.ok(!s4.pendientes.includes(PENDIENTE_TEXTOS));
  await aprobada(s4);
});

test('lo que el negocio no tiene no se inventa: respaldo sin respaldo, precio sin confirmar', async () => {
  const s = await descubre();
  rechazo(aplica(s, { op: 'agrega-bloque', tipo: 'respaldo', posicion: 1 }), /respaldo que enseñar/);
  const s2 = ok(aplica(s, { op: 'agrega-bloque', tipo: 'precio', posicion: 2 }));
  assert.ok(s2.bloques.some((b) => b.tipo === 'precio' && !b.confirmado && b.texto === POR_CONFIRMAR));
  assert.ok(s2.pendientes.includes(PENDIENTE_PRECIO));
  rechazo(aplica(s2, { op: 'agrega-bloque', tipo: 'precio', posicion: 1 }), /ya tiene/);
  const t25 = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const conRespaldo = ok(aplica(t25, { op: 'agrega-bloque', tipo: 'respaldo', posicion: 2 }));
  const b = conRespaldo.bloques[2]!;
  assert.ok(b.tipo === 'respaldo' && b.items[0]!.respaldo.length > 0);
});

test('los ajustes de diseño son de un catálogo cerrado y el render solo emite lo que se usa', async () => {
  const s = await comparaNogal();
  const i = s.bloques.findIndex((b) => b.tipo === 'objeciones');
  const s2 = ok(aplica(s, { op: 'ajustes', bloque: i, ajustes: { fondo: 'inverso', columnas: 2, espacio: 'l', alineacion: 'centro', titular: 'm' } }));
  assert.match(html(s2), /<section class="seccion f-inverso e-l al-centro tt-m col-2">/);
  const css = hojaDeEstilo(s2.marca, s2.diseno, s2.bloques);
  assert.match(css, /\.seccion\.f-inverso\{/);
  assert.doesNotMatch(css, /\.col-3 /);
  rechazo(aplica(s, { op: 'ajustes', bloque: i, ajustes: { fondo: 'acento' } }), /fondo/);
  rechazo(aplica(s, { op: 'ajustes', bloque: i, ajustes: { color: '#ff0000' } }), /color/);
  rechazo(aplica(s, { op: 'ajustes', bloque: i, ajustes: { columnas: 4 } }), /columnas/);
  rechazo(aplica(s, { op: 'ajustes', bloque: 0, ajustes: { fondo: 'sutil' } }), /no admite el ajuste «fondo»/);
  await aprobada(s2);
  const s3 = ok(aplica(s2, { op: 'ajustes', bloque: i, ajustes: {} }));
  assert.equal(html(s3), html(s), 'quitar los ajustes deja la página como estaba');
});

test('las marcas del lienzo existen solo en la vista del editor, nunca en el paquete', async () => {
  const s = await descubre();
  const lienzo = renderiza(s, {}, { marcas: true });
  const paquete = renderiza(s);
  assert.match(String(lienzo.get('sitio/index.html')), /<section class="hero marco" data-bloque="0" data-tipo="hero">/);
  assert.doesNotMatch(String(paquete.get('sitio/index.html')), /data-bloque|data-tipo/);
  assert.equal(lienzo.get('sitio/estilos.css'), paquete.get('sitio/estilos.css'));
});

test('cambiar a un diseño de video deja el video pendiente, y volver lo quita', async () => {
  const s = await comparaNogal();
  const v = ok(aplica(s, { op: 'diseno', diseno: 'video-central' }));
  assert.ok(v.pendientes.includes(PENDIENTE_VIDEO));
  assert.ok(v.procedencia.some((p) => p.texto === ROTULO_VIDEO));
  const m = ok(aplica(v, { op: 'diseno', diseno: 'mosaico' }));
  assert.ok(!m.pendientes.includes(PENDIENTE_VIDEO));
  assert.ok(!m.procedencia.some((p) => p.texto === ROTULO_VIDEO));
  assert.equal(html(m), html(s));
});

test('deshacer, rehacer y volver crean versiones nuevas: el historial no se reescribe', async () => {
  const s = await descubre();
  const c = ctx('faro-textil');
  const h = [versionInicial(s, 'laboratorio', 't0')];
  const empuja = (r: { ok: boolean; version?: unknown; motivo?: string }) => {
    assert.ok(r.ok, r.motivo);
    h.push(r.version as (typeof h)[number]);
    return h[h.length - 1]!.especificacion;
  };
  const a = empuja(edita(h, c, { op: 'texto', ruta: titularDeCasos(s).ruta, texto: 'Uniformes para tu cocina' }, 't1'));
  const b = empuja(edita(h, c, { op: 'diseno', diseno: 'portada' }, 't2'));
  assert.deepEqual(empuja(deshaz(h, 'laboratorio', 't3')), a);
  assert.deepEqual(empuja(deshaz(h, 'laboratorio', 't4')), s);
  assert.equal(deshaz(h, 'laboratorio', 't5').ok, false);
  assert.deepEqual(empuja(rehaz(h, 'laboratorio', 't5')), a);
  assert.deepEqual(empuja(rehaz(h, 'laboratorio', 't6')), b);
  assert.equal(rehaz(h, 'laboratorio', 't7').ok, false);
  assert.deepEqual(empuja(vuelveA(h, 1, 'laboratorio', 't7')), s);
  assert.deepEqual(empuja(deshaz(h, 'laboratorio', 't8')), b, 'deshacer un «volver» regresa a donde se estaba');
  assert.deepEqual(h.map((v) => v.numero), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const dif = compara(s, b);
  assert.deepEqual(dif.diseno, ['mosaico', 'portada']);
  assert.deepEqual(dif.textos.map((t) => t.ruta), [titularDeCasos(s).ruta]);
});

test('el almacén rechaza guardar sobre una versión que ya no es la última', async () => {
  const s = await descubre();
  const puerto = memoriaVersiones();
  const v1 = versionInicial(s, 'laboratorio', 't0');
  await puerto.agrega('l1', v1);
  const e = edita([v1], ctx('faro-textil'), { op: 'diseno', diseno: 'portada' }, 't1');
  assert.ok(e.ok);
  await puerto.agrega('l1', e.version);
  await assert.rejects(puerto.agrega('l1', e.version), ConflictoDeVersion);
  assert.equal((await puerto.lee('l1')).length, 2);
});

test('un parche mal formado o de otro inquilino se rechaza entero y la especificación no cambia', async () => {
  const s = await descubre();
  const antes = structuredClone(s);
  rechazo(aplica(s, { op: 'borra-todo' }), /parche inválido/);
  rechazo(aplica(s, { op: 'texto', ruta: titularDeCasos(s).ruta, texto: 'x'.repeat(401) }), /parche inválido/);
  rechazo(aplica(s, { op: 'texto', ruta: 'marca.nombre', texto: 'Otra marca' }), /no es un texto editable/);
  rechazo(aplica(s, { op: 'texto', ruta: 'bloques.0.etiqueta', texto: 'Otro nicho' }), /no es un texto editable/);
  rechazo(aplicaParche(s, { inquilino: inquilinos.get('nogal-y-sal')!, autor: 'x' }, { op: 'diseno', diseno: 'portada' }), /otro inquilino/);
  assert.deepEqual(s, antes);
});
