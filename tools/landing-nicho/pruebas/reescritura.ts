/**
 * «Reescribir con IA» (PRP-014 fase 6), la parte pura: de la página que generó el trío se toman solo los textos libres de
 * la sección del mismo tipo; las promesas no se tocan; un texto que promete de más se descarta con su motivo; y aceptar la
 * propuesta es un parche que pasa el mismo filtro y deja la procedencia de la IA y de quien aceptó.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LibroDeGasto } from '../../trio/dist/index.js';
import type { ClienteA2A, VistaTarea } from '../../trio/dist/a2a/index.js';
import { Expediente, type Bloque, type Especificacion } from '../dist/index.js';
import { aplicaParche, propuestaDeReescritura, type Propuesta, type TrabajoReescritura } from '../dist/editor/index.js';
import { creaReescritor } from '../servicios/reescritura.ts';
import { escenaDe, especificacion, inquilinos, juzga, temporal } from './_ayuda.ts';

type Casos = Extract<Bloque, { tipo: 'casos' }>;
const ctx = { inquilino: inquilinos.get('turno-25')!, autor: 'ana' };
const iDe = (s: Especificacion, tipo: Bloque['tipo']) => s.bloques.findIndex((b) => b.tipo === tipo);

/** Lo que traería una página nueva del trío: otros textos en los casos, uno de ellos con una promesa inventada. */
function generada(s: Especificacion): Especificacion {
  const g = structuredClone(s);
  const c = g.bloques[iDe(g, 'casos')] as Casos;
  c.titular = 'Lo que cambia en tu despacho';
  c.items[0]!.detalle = 'Revisas cada documento con su evidencia a la vista.';
  c.items[0]!.promesa = 'Otra promesa que no está en la lista';
  if (c.items[1]) c.items[1].titulo = 'Garantizamos cero errores en 24 horas';
  return g;
}

const comoPropuesta = (r: ReturnType<typeof propuestaDeReescritura>) => { assert.ok(!('motivo' in r), JSON.stringify(r)); return r as Propuesta; };

test('la propuesta toma solo textos libres de la sección del mismo tipo, descarta lo que promete y no toca las promesas', async () => {
  const s = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const i = iDe(s, 'casos');
  const p = comoPropuesta(propuestaDeReescritura(s, generada(s), i, ctx));
  assert.deepEqual(p.cambios.map((c) => c.campo).sort(), ['items.0.detalle', 'titular']);
  assert.equal(p.cambios.find((c) => c.campo === 'titular')!.despues, 'Lo que cambia en tu despacho');
  assert.ok(!p.cambios.some((c) => c.campo.endsWith('promesa')), 'la promesa no se toca');
  assert.deepEqual(p.descartados.map((d) => d.campo), ['items.1.titulo']);
  assert.match(p.descartados[0]!.motivo, /promete algo que no está en la lista/);
});

test('aceptar la propuesta es una versión: mismo filtro, procedencia de la IA y de quien aceptó, y la página pasa al Supervisor', async () => {
  const s = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const i = iDe(s, 'casos');
  const p = comoPropuesta(propuestaDeReescritura(s, generada(s), i, ctx));
  const r = aplicaParche(s, ctx, { op: 'reescritura', bloque: i, tarea: 'lp-descubre-despachos-contables-abc123', cambios: p.cambios.map((c) => ({ ruta: c.ruta, texto: c.despues })) });
  assert.ok(r.ok, r.ok ? '' : r.motivo);
  const nueva = (r as Extract<typeof r, { ok: true }>).spec;
  assert.equal((nueva.bloques[i] as Casos).titular, 'Lo que cambia en tu despacho');
  assert.equal((nueva.bloques[i] as Casos).items[0]!.promesa, (s.bloques[i] as Casos).items[0]!.promesa);
  assert.ok(nueva.procedencia.some((x) => x.tipo === 'libre' && x.texto === 'Lo que cambia en tu despacho' && x.fuente === 'reescritura con IA (lp-descubre-despachos-contables-abc123), aceptada por ana'));
  const v = await juzga(escenaDe(nueva));
  assert.equal(v.veredicto, 'aprobado', JSON.stringify(v.hallazgos.slice(0, 3)));
});

test('siembra: una salida con promesa inventada se rechaza también al aceptarla, y nada se cuela de otra sección ni en una promesa', async () => {
  const s = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const i = iDe(s, 'casos');
  const base = { op: 'reescritura', bloque: i, tarea: 'lp-x' };
  const r1 = aplicaParche(s, ctx, { ...base, cambios: [{ ruta: `bloques.${i}.titular`, texto: 'Ahorra 36 horas al mes, garantizado' }] });
  assert.equal(r1.ok, false);
  assert.match((r1 as { motivo: string }).motivo, /titular: el texto promete algo/);
  const r2 = aplicaParche(s, ctx, { ...base, cambios: [{ ruta: 'bloques.0.titular', texto: 'Un titular de otra sección' }] });
  assert.match((r2 as { motivo: string }).motivo, /no es un texto de esa sección/);
  const r3 = aplicaParche(s, ctx, { ...base, cambios: [{ ruta: `bloques.${i}.items.0.promesa`, texto: 'Una promesa escrita por la IA' }] });
  assert.match((r3 as { motivo: string }).motivo, /se elige, no se escribe/);
  const conLibre = aplicaParche(s, ctx, { op: 'agrega-bloque', tipo: 'libre', posicion: 1 });
  assert.ok(conLibre.ok);
  const l = (conLibre as Extract<typeof conLibre, { ok: true }>).spec;
  assert.match((propuestaDeReescritura(l, l, 1, ctx) as { motivo: string }).motivo, /se escribe a mano/);
});

// --- La conversación con el trío, con un Orquestador de prueba -------------------------------------------------------

interface Escenario { readonly respuestas: string[]; readonly cliente: ClienteA2A; readonly carpetas: { volumen: string; expediente: string; gasto: string } }

/** Un Orquestador que propone el mapa de todos los nichos, acepta «quita …» y «sí», y entrega la página `generada`. */
function orquestador(s: Especificacion, g: Especificacion, fase = 'espera_mapa'): Escenario {
  const raiz = temporal();
  const carpetas = { volumen: join(raiz, 'volumen'), expediente: join(raiz, 'expediente'), gasto: join(raiz, 'gasto.jsonl') };
  const respuestas: string[] = [];
  let nichos = inquilinos.get(s.inquilino)!.nichos.map((n) => ({ slug: n.slug }));
  let tareas: { task_id: string; estado: string; motivo: null }[] = [];
  let lecturas = 0;
  const vista = (f: string): VistaTarea => ({ id: 's1', contextId: 'c1', estado: 'input-required' as never, motivo: null, artefactos: { solicitud: { id: 's1', fase: f, pregunta: '¿así?', vista_previa: { madre: null, nichos }, rechazo: null, tareas } } });
  const cliente: ClienteA2A = {
    async envia(_inq, skill, datos) {
      if (skill === 'pide') return vista(fase);
      if (skill === 'traza') return { ...vista('en_trio'), artefactos: { traza: { fila: { resultado: { worktree: 'turno-25/lp-t/intento-1', artefactos: { redactor: 'plantillas' } } } } } };
      const r = String((datos.entrada as { respuesta: string }).respuesta);
      respuestas.push(r);
      if (r.startsWith('quita ')) { nichos = nichos.filter((n) => n.slug !== r.slice(6)); return vista('espera_mapa'); }
      new Expediente(carpetas.expediente).guardaPedido(s.inquilino, 'lp-t', { pagina: 'nicho', nicho: s.nicho, etapa: s.etapa, diseno: s.diseno, anuncio: null, hermanas: [] });
      const dir = join(carpetas.volumen, 'turno-25/lp-t/intento-1/revision');
      mkdirSync(dir, { recursive: true });
      writeFileSync(join(dir, 'especificacion.json'), JSON.stringify(g));
      const libro = new LibroDeGasto(carpetas.gasto);
      for (const costoUsd of [0.0012, null]) libro.anota({ cuando: '2026-11-09T10:00:00Z', inquilino: s.inquilino, task_id: 'lp-t', intento: 1, clase: 'redaccion-de-marketing', modelo: 'm', uso: costoUsd === null ? null : { entrada: 900, salida: 300 }, costoUsd, costoProveedorUsd: null });
      tareas = [{ task_id: 'lp-t', estado: 'en_ejecucion', motivo: null }];
      return vista('en_trio');
    },
    async lee() {
      lecturas += 1;
      if (lecturas > 1) tareas = tareas.map((t) => ({ ...t, estado: 'aprobada' }));
      return vista('en_trio');
    },
  };
  return { respuestas, cliente, carpetas };
}

async function termina(leer: () => TrabajoReescritura | null): Promise<TrabajoReescritura> {
  for (let i = 0; i < 400; i += 1) {
    const t = leer();
    if (t && (t.estado === 'lista' || t.estado === 'fallo')) return t;
    await new Promise((ok) => { setTimeout(ok, 5); });
  }
  throw new Error('la reescritura no terminó');
}

test('el editor acota el mapa a esta página, espera al trío y trae la propuesta con su gasto (una llamada sin costo queda en null)', async () => {
  const s = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const e = orquestador(s, generada(s));
  const r = creaReescritor({ cliente: e.cliente, negocios: inquilinos, ...e.carpetas, autor: 'ana', cadaMs: 1 });
  r.pide('l1', iDe(s, 'casos'), 3, s);
  const t = await termina(() => r.lee('l1'));
  assert.equal(t.estado, 'lista', t.motivo ?? '');
  const otros = inquilinos.get('turno-25')!.nichos.filter((n) => n.slug !== 'despachos-contables').map((n) => `quita ${n.slug}`);
  assert.deepEqual(e.respuestas, [...otros, 'sí'], 'quita los demás nichos y dice «sí»');
  assert.deepEqual(t.propuesta!.cambios.map((c) => c.campo).sort(), ['items.0.detalle', 'titular']);
  assert.equal(t.propuesta!.descartados.length, 1);
  assert.deepEqual({ tarea: t.tarea, version: t.version, redactor: t.redactor }, { tarea: 'lp-t', version: 3, redactor: 'plantillas' });
  assert.deepEqual(t.gasto, { llamadas: 2, usd: 0.0012, sinCosto: 1 });
  r.descarta('l1');
  assert.equal(r.lee('l1'), null);
});

test('sin marca confirmada la reescritura se detiene, dice por qué y no le contesta nada al trío', async () => {
  const s = await especificacion('turno-25', 'despachos-contables', 'descubre');
  const e = orquestador(s, generada(s), 'espera_si_marca');
  const r = creaReescritor({ cliente: e.cliente, negocios: inquilinos, ...e.carpetas, autor: 'ana', cadaMs: 1 });
  r.pide('l1', iDe(s, 'casos'), 1, s);
  const t = await termina(() => r.lee('l1'));
  assert.equal(t.estado, 'fallo');
  assert.match(t.motivo!, /marca de este negocio no está confirmada/);
  assert.deepEqual(e.respuestas, []);
});
