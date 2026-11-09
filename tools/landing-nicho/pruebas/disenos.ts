/** Los diseños: cambian la composición y no el texto, el espacio de video no finge ser un reproductor, y todos pasan las mismas reglas. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { DISENOS, Expediente, GRIS_BOTON, ROTULO_VIDEO, botonSobreOscuro, textoDeBoton, cargaPerfiles, conVideo, departamentoLanding, esquemaEspecificacion, hojaDeEstilo, type Diseno } from '../dist/index.js';
import type { PasoDepartamento, Solicitud } from '../../trio/dist/index.js';
import { escena, especificacion, inquilinos, juzga, temporal } from './_ayuda.ts';

const html = (dir: string) => readFileSync(join(dir, 'sitio/index.html'), 'utf8');
const textos = (h: string) => h.replace(/<head>[\s\S]*?<\/head>/, '').replace(/<[^>]+>/g, '\n').split('\n').map((t) => t.trim()).filter(Boolean);

test('cada diseño marca la página con su clase y lleva solo su parte de la hoja de estilo', async () => {
  for (const d of DISENOS) {
    const e = await escena('turno-25', 'despachos-contables', 'descubre', {}, d);
    assert.match(html(e.dir), new RegExp(`<body class="d-${d}(?: oscuro)?">`));
    const css = readFileSync(join(e.dir, 'sitio/estilos.css'), 'utf8');
    for (const otro of DISENOS.filter((x) => x !== d && x !== 'mosaico')) assert.doesNotMatch(css, new RegExp(`\\.d-${otro}\\b`), `${d} trae CSS de ${otro}`);
  }
});

test('el diseño no cambia el texto: los cuatro dicen lo mismo, salvo el rótulo del video', async () => {
  const base = textos(html((await escena('nogal-y-sal', 'comedores-de-oficina', 'compara')).dir));
  for (const d of DISENOS) {
    const t = textos(html((await escena('nogal-y-sal', 'comedores-de-oficina', 'compara', {}, d)).dir)).filter((x) => x !== ROTULO_VIDEO);
    assert.deepEqual([...new Set(t)].sort(), [...new Set(base)].sort(), d);
  }
});

test('el espacio de video dice que falta, queda POR CONFIRMAR y no se puede pulsar', async () => {
  for (const d of DISENOS) {
    const s = await especificacion('faro-textil', 'restaurantes', 'decide', {}, d);
    const e = await escena('faro-textil', 'restaurantes', 'decide', {}, d);
    const h = html(e.dir);
    const espacio = /<figure class="video">([\s\S]*?)<\/figure>/.exec(h);
    assert.equal(Boolean(espacio), conVideo(d), d);
    assert.equal(s.pendientes.some((p) => p.startsWith('El video')), conVideo(d), d);
    if (!espacio) continue;
    assert.doesNotMatch(espacio[1]!, /<(a|button|video|iframe|input)\b/, 'ni enlace, ni botón, ni reproductor');
    assert.match(espacio[1]!, new RegExp(ROTULO_VIDEO));
    assert.ok(s.procedencia.some((p) => p.texto === ROTULO_VIDEO && p.tipo === 'fijo'), 'el rótulo tiene dueño');
  }
});

test('control: los cuatro diseños pasan todas las reglas, con formulario y sin él', async () => {
  for (const [slug, nicho, etapa] of [['turno-25', 'despachos-contables', 'descubre'], ['faro-textil', 'restaurantes', 'decide'], ['nogal-y-sal', null, 'descubre']] as const) {
    for (const d of DISENOS) {
      const v = await juzga(await escena(slug, nicho, etapa, {}, d));
      assert.equal(v.veredicto, 'aprobado', `${slug}/${d}: ${JSON.stringify(v.hallazgos.slice(0, 3))}`);
    }
  }
});

test('el Supervisor caza un paquete con otro diseño que el pedido', async () => {
  const e = await escena('turno-25', 'despachos-contables', 'descubre', {}, 'mosaico');
  const v = await juzga(e, { pedido: { pagina: 'nicho', nicho: 'despachos-contables', etapa: 'descubre', diseno: 'video-central', anuncio: null, hermanas: ['cedis-y-distribuidoras', 'pymes-whatsapp'] } });
  assert.equal(v.veredicto, 'rechazado');
  assert.equal(v.gates.find((g) => g.regla === 'pagina_pedida')?.estado, 'fallo');
});

test('una especificación de antes, sin diseño, se lee como mosaico', async () => {
  const s = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const { diseno: _, ...vieja } = s;
  assert.equal(esquemaEspecificacion.parse(vieja).diseno, 'mosaico');
});

test('sobre el inverso, el botón se invierte cuando el acento no se distingue de él', () => {
  const nogal = inquilinos.get('nogal-y-sal')!.marca!;
  assert.deepEqual(botonSobreOscuro(nogal), { fondo: nogal.colores.sobreInverso, texto: nogal.colores.inverso }, 'Nogal y Sal: acento e inverso son el mismo verde');
  const turno = inquilinos.get('turno-25')!.marca!;
  assert.deepEqual(botonSobreOscuro(turno), { fondo: '#F26419', texto: '#141312' }, 'Turno 25: naranja con tinta, como manda su regla');
  assert.match(hojaDeEstilo(turno, 'portada'), /--boton-oscuro:#F26419;--sobre-boton-oscuro:#141312/);
});

test('la letra de un botón oscuro va en gris claro; en el naranja de Turno 25 y donde el gris no llega a AA, la de la marca', async () => {
  const nogal = inquilinos.get('nogal-y-sal')!.marca!;
  assert.equal(textoDeBoton(nogal), GRIS_BOTON, 'Nogal y Sal: verde oscuro');
  assert.match(hojaDeEstilo(nogal), new RegExp(`--texto-boton:${GRIS_BOTON}`));
  assert.match(hojaDeEstilo(nogal), /\.boton\{[^}]*color:var\(--texto-boton\)/);
  assert.equal(textoDeBoton(inquilinos.get('turno-25')!.marca!), '#141312', 'Turno 25: tinta sobre naranja, su regla dura');
  assert.equal(textoDeBoton(inquilinos.get('sonrisa-norte')!.marca!), '#FFFFFF', 'Sonrisa Norte: el gris daría 4.44:1');
  const conRegla = { ...nogal, reglasDuras: [{ tipo: 'color-exacto' as const, texto: 'Letra del botón en crema', rol: 'sobreAcento' as const, hex: '#FFFDF8' }] };
  assert.equal(textoDeBoton(conRegla), '#FFFDF8', 'una regla dura sobre ese color gana');
  const faro = (await especificacion('faro-textil', 'restaurantes', 'decide')).marca;
  assert.equal(textoDeBoton(faro), GRIS_BOTON, 'Faro Textil: azul marino, también en el botón del formulario');
});

const solicitud = (inquilino: string, s: Partial<Solicitud> = {}): Solicitud => ({ id: 's1', inquilino, departamento: 'landing', fase: 'nueva', pregunta: null, vista_previa: null, datos: {}, tareas: [], rechazo: null, ...s });
const sigue = (s: Solicitud, p: PasoDepartamento): Solicitud => (p.tipo === 'pregunta' || p.tipo === 'tareas' ? { ...s, fase: p.fase, datos: p.datos } : s);

async function tareasCon(diseno: unknown) {
  const expediente = new Expediente(join(temporal(), 'exp'));
  const d = departamentoLanding({ inquilino: (x) => inquilinos.get(x) ?? null, expediente, perfiles: cargaPerfiles() });
  let s = solicitud('turno-25');
  const primero = await d.avanza(s, diseno === undefined ? {} : { diseno });
  if (primero.tipo === 'rechazo') return { rechazo: primero.motivo };
  s = sigue(s, primero);
  const p = await d.avanza(s, { respuesta: 'sí' });
  assert.equal(p.tipo, 'tareas');
  return { tareas: p.tipo === 'tareas' ? p.tareas : [], expediente };
}

test('el diseño pedido viaja a cada tarea y al expediente; sin pedirlo, mosaico; uno ajeno no entra', async () => {
  const con = await tareasCon('video-lateral' satisfies Diseno);
  assert.ok(con.tareas!.length > 0);
  for (const t of con.tareas!) {
    assert.equal((t.contexto as { diseno: string }).diseno, 'video-lateral');
    assert.equal(con.expediente!.leePedido('turno-25', t.task_id!)?.diseno, 'video-lateral');
  }
  const sin = await tareasCon(undefined);
  assert.equal((sin.tareas![0]!.contexto as { diseno: string }).diseno, 'mosaico');
  assert.ok((await tareasCon('neon')).rechazo);
});
