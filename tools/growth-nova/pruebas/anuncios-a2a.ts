/**
 * PRP-024, fase 2: las tres skills del análisis de anuncios por A2A, de solo lectura y en 127.0.0.1. El mismo resultado
 * que llamar al análisis directo; un workspace no lee el lote de otro, tampoco de su misma agencia; un canario plantado
 * en el export y en el registro no sale; un inquilino real abre solo el análisis; la entrada es solo `{ lote }`; y cada
 * cifra de la salida tiene su entrada del glosario o su fórmula propia (RF-129 a RF-132), con sus contrapruebas.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { z } from 'zod';
import { AlmacenDeAnuncios, aplicaMigracion } from '../dist/pglite/index.js';
import {
  ALCANCE_CONCILIACION, ALCANCE_PRUEBA_AB, ADVERTENCIA_CORRELACIONAL, glosarioDeLaEntrega, huella, preparaLote, registroConReales,
  SALIDAS, SKILL_PROPUESTAS, SKILLS_ANUNCIOS, skillsA2A, terminosDelAnalisis, type Ambito, type LoteGuardado, type TipoDelAnalisis,
} from '../dist/index.js';
import { manejadorAnuncios, manejadorConAnuncios, salidaDelLote } from '../dist/a2a/index.js';
import { levantaA2A } from '../dist/laboratorio/index.js';
import { ACCION_PLANTADA, respuestaDePruebaAB, respuestaDeTitulos, ventasPlantadas } from '../dist/sinteticos/index.js';
import { entrada } from '../../glosario-meta/dist/index.js';

const bytes = (x: unknown) => new TextEncoder().encode(JSON.stringify(x));
const AHORA = new Date('2026-12-05T12:00:00.000Z');
const CANARIO = 'CANARIO-7Q2X';
/** El nombre de un título o de una celda: sale, porque es la etiqueta del agregado que el cliente lee; solo como `etiqueta`. */
const ETIQUETA = 'ETIQUETA-K9W4';
const CENTAVOS = 1234.57;
const VENTA_CANARIA = 987.65;

const ficticio = JSON.parse(readFileSync(new URL('../datos/inquilinos/agencia-lumbre.json', import.meta.url), 'utf8')) as Record<string, unknown>;
const real = (id: string, agencia: string) => ({ ...ficticio, id, agencia, ficticio: false, cliente: { id: `cl-${id}`, nombre: 'Cliente sintético', ficticio: false } });
const inquilinos = registroConReales([ficticio], [real('ws-cafe-norte', 'agencia-uno'), real('ws-cafe-sur', 'agencia-uno')]);
const A: Ambito = { agencia: 'agencia-uno', espacio: 'ws-cafe-norte' };
const B: Ambito = { agencia: 'agencia-uno', espacio: 'ws-cafe-sur' };

/** El canario en los nombres que la fila ya trae: un campo que la consulta no pide rechazaría el export (RF-123). */
const nombresCanarios = (f: Record<string, unknown>) => Object.fromEntries(['campaign_name', 'adset_name', 'ad_name'].filter((k) => k in f).map((k) => [k, CANARIO]));
/** El primer título con la etiqueta canaria: es texto del cliente, y el análisis lo devuelve como etiqueta de su grupo. */
const conTituloCanario = (r: { data: Record<string, unknown>[] }) => {
  const primero = (r.data[0]!.title_asset as { id: string }).id;
  return { data: r.data.map((f) => { const t = f.title_asset as { id: string; text: string }; return t.id === primero ? { ...f, title_asset: { ...t, text: `${ETIQUETA} ${t.text}` } } : f; }) };
};
/** El export de Meta con el canario en los nombres y en los centavos de un día, y el registro con una venta canaria. */
function conCanario<T extends { data: Record<string, unknown>[] }>(r: T): T {
  return { ...r, data: r.data.map((f, i) => ({ ...f, ...nombresCanarios(f), ...(i === 0 && f.spend != null ? { spend: String(CENTAVOS) } : {}) })) };
}
const comunes = { plazoDias: 30, cargadoPor: 'laboratorio', ahora: AHORA };
function lotes() {
  const v = ventasPlantadas({ semilla: 1 });
  const registro = { ...v.registro, ventas: v.registro.ventas.map((x: { total: number }, i: number) => (i === 3 ? { ...x, total: VENTA_CANARIA } : x)) };
  const ab = respuestaDePruebaAB({ semilla: 1 });
  return {
    conciliacion: preparaLote({ ...comunes, lectura: { tipo: 'conciliacion', accion: ACCION_PLANTADA, ausenteEsCero: true }, export: bytes(conCanario(v.insights)), registro: bytes(registro), margen: '0.4', baseMargen: 'sin IVA' }),
    componentes: preparaLote({ ...comunes, lectura: { tipo: 'componentes', dimension: 'title_asset', accion: ACCION_PLANTADA, ausenteEsCero: true }, export: bytes(conCanario(conTituloCanario(respuestaDeTitulos({ semilla: 1, entrega: 'al-azar' })))) }),
    prueba_ab: preparaLote({ ...comunes, lectura: { tipo: 'prueba_ab', accion: ACCION_PLANTADA }, export: bytes({ celdas: { data: ab.celdas.data.map((c, i) => (i === 0 ? { ...c, name: `${ETIQUETA} ${c.name}` } : c)) }, insights: conCanario(ab.insights) }) }),
  };
}

const sinLectores = { casos: async () => null, estrategia: async () => null, decision: async () => null };

async function laboratorio(solo = false) {
  const db = new PGlite();
  await aplicaMigracion(db);
  const almacen = new AlmacenDeAnuncios(db);
  const l = lotes();
  for (const x of Object.values(l)) await almacen.carga(A, x);
  const deB = preparaLote({ ...comunes, lectura: { tipo: 'conciliacion', accion: ACCION_PLANTADA }, export: bytes(ventasPlantadas({ semilla: 2 }).insights), registro: bytes(ventasPlantadas({ semilla: 2 }).registro), margen: '0.4', baseMargen: 'sin IVA' });
  await almacen.carga(B, deB);
  const lab = await levantaA2A([], sinLectores, { lotes: almacen, inquilinos, propuestas: almacen, solo });
  return { almacen, lab, l, deB };
}

const SKILL: Record<TipoDelAnalisis, string> = { componentes: SKILLS_ANUNCIOS[0], prueba_ab: SKILLS_ANUNCIOS[1], conciliacion: SKILLS_ANUNCIOS[2] };

test('la Agent Card sale del contrato: las tres skills nuevas en la completa, y con `solo` ellas y las propuestas', async () => {
  const ids = (t: unknown) => (t as { skills: { id: string }[] }).skills.map((s) => s.id).sort();
  const completa = await laboratorio();
  const solo = await laboratorio(true);
  try {
    assert.deepEqual(ids(await completa.lab.tarjeta()), skillsA2A().map((s) => s.id).sort());
    for (const s of SKILLS_ANUNCIOS) assert.ok(ids(await completa.lab.tarjeta()).includes(s), s);
    assert.deepEqual(ids(await solo.lab.tarjeta()), [...SKILLS_ANUNCIOS, SKILL_PROPUESTAS].sort());
  } finally { await completa.lab.cierra(); await solo.lab.cierra(); }
});

test('mismo resultado por A2A que directo, en las tres skills; el canario no sale en ningún artefacto', async () => {
  const { almacen, lab, l } = await laboratorio();
  try {
    const c = lab.cliente([...SKILLS_ANUNCIOS]);
    for (const tipo of ['componentes', 'prueba_ab', 'conciliacion'] as const) {
      const v = await c.envia(A.espacio, SKILL[tipo], { lote: l[tipo].lote });
      assert.equal(v.estado, 'completada', `${tipo}: ${v.motivo}`);
      const directo = SALIDAS[tipo].parse(salidaDelLote((await almacen.lee(A, l[tipo].lote)) as LoteGuardado));
      assert.equal(huella(v.artefactos.analisis), huella(directo), tipo);
      if (tipo === 'conciliacion') assert.notEqual((directo as { rentabilidad: unknown }).rentabilidad, null, 'la comparación incluye la rentabilidad');
      const texto = JSON.stringify(v.artefactos);
      assert.ok(!texto.includes(CANARIO), `${tipo}: el nombre canario salió`);
      // El título o la celda salen, y solo como etiqueta de su grupo: en ningún otro campo (revisor fresco, hallazgo 1).
      const dondeEtiqueta = rutasCon(v.artefactos, ETIQUETA);
      if (tipo !== 'conciliacion') assert.ok(dondeEtiqueta.length > 0, `${tipo}: la etiqueta canaria no salió: la prueba sería ciega`);
      assert.deepEqual(dondeEtiqueta.filter((r) => !r.endsWith('.etiqueta')), [], `${tipo}: la etiqueta salió fuera de \`etiqueta\``);
      assert.ok(!texto.includes(String(CENTAVOS)) && !texto.includes(String(VENTA_CANARIA)), `${tipo}: una cifra canaria salió`);
    }
  } finally { await lab.cierra(); }
});

test('aislamiento por A2A: el workspace B, de la misma agencia, no lee el lote de A; tampoco el ficticio de la casa', async () => {
  const { lab, l, deB } = await laboratorio();
  try {
    const c = lab.cliente([...SKILLS_ANUNCIOS]);
    assert.equal((await c.envia(B.espacio, SKILL.conciliacion, { lote: deB.lote })).estado, 'completada');
    for (const quien of [B.espacio, 'agencia-lumbre']) {
      const v = await c.envia(quien, SKILL.conciliacion, { lote: l.conciliacion.lote });
      assert.deepEqual([v.estado, v.motivo], ['rechazada', 'no existe para este inquilino'], quien);
    }
    const otroTipo = await c.envia(A.espacio, SKILL.componentes, { lote: l.conciliacion.lote });
    assert.equal(otroTipo.estado, 'rechazada', 'un lote de otro tipo es como uno que no existe');
  } finally { await lab.cierra(); }
});

test('la entrada es solo { lote }: margen, semilla o lectura al pedir se rechazan', async () => {
  const { lab, l } = await laboratorio();
  try {
    const c = lab.cliente([...SKILLS_ANUNCIOS]);
    for (const extra of [{ margen: '0.9' }, { semilla: 7 }, { accion: 'otra' }, { lote: 'lote-no-es-uuid' }]) {
      const v = await c.envia(A.espacio, SKILL.conciliacion, { lote: l.conciliacion.lote, ...extra });
      assert.equal(v.estado, 'rechazada', JSON.stringify(extra));
    }
  } finally { await lab.cierra(); }
});

test('un inquilino real abre solo el análisis, aunque su token traiga la entrevista (contraprueba: el ficticio sí pasa)', async () => {
  const base = { atiende: async () => ({ estado: 'completada' as const, motivo: 'base' }), vista: async () => ({ estado: 'completada' as const, motivo: 'base' }) };
  const m = manejadorConAnuncios(base, manejadorAnuncios({ lee: async () => null, anota: async () => {} }, inquilinos), inquilinos);
  const pide = (inquilino: string, skill: string) => m.atiende({ inquilino, skill, datos: {}, taskId: 't', contextId: 'c', persona: false });
  for (const s of ['growth-nova.entrevista', 'growth-nova.casos_de_uso', 'growth-nova.estrategia', 'growth-nova.siguiente_decision']) {
    assert.deepEqual(await pide(A.espacio, s), { estado: 'rechazada', motivo: 'no existe para este inquilino' }, s);
    assert.equal((await pide('agencia-lumbre', s)).motivo, 'base', `el ficticio no pasa a la base en ${s}`);
  }
  assert.equal(await m.vista(A.espacio, 't'), null);
  const { lab } = await laboratorio();
  try {
    const v = await lab.cliente(['growth-nova.entrevista']).envia(A.espacio, 'growth-nova.entrevista', {});
    assert.deepEqual([v.estado, v.motivo], ['rechazada', 'no existe para este inquilino']);
  } finally { await lab.cierra(); }
});

/** Las rutas (a.b.0.c) de cada texto que contiene `aguja`. */
function rutasCon(x: unknown, aguja: string, ruta = ''): string[] {
  if (typeof x === 'string') return x.includes(aguja) ? [ruta] : [];
  if (Array.isArray(x)) return x.flatMap((v, i) => rutasCon(v, aguja, `${ruta}.${i}`));
  if (x && typeof x === 'object') return Object.entries(x).flatMap(([k, v]) => rutasCon(v, aguja, `${ruta}.${k}`));
  return [];
}

test('el manejador pasa cada salida por su esquema: con uno que la rechaza, responde fallida y no anota (revisor fresco, S20)', async () => {
  const { almacen, l } = await laboratorio().then(async (x) => { await x.lab.cierra(); return x; });
  let anotadas = 0;
  const registro = { lee: (a: Ambito, lote: string) => almacen.lee(a, lote), anota: async () => { anotadas++; } };
  const pide = (valida?: Parameters<typeof manejadorAnuncios>[3]) => manejadorAnuncios(registro, inquilinos, undefined, valida)({ inquilino: A.espacio, skill: SKILL.componentes, datos: { lote: l.componentes.lote }, taskId: 't', contextId: 'c', persona: false });
  assert.equal((await pide()).estado, 'completada');
  assert.equal(anotadas, 1);
  assert.deepEqual(await pide(() => null), { estado: 'fallida', motivo: 'la salida no cumple el esquema de agregados' });
  assert.equal(anotadas, 1, 'una salida que no pasa su esquema no se anota ni sale');
});

test('un error se responde fallida con un motivo genérico, y una salida con un campo de más no pasa su esquema', async () => {
  const roto = { lote: 'x', tipo: 'conciliacion', lectura: { tipo: 'conciliacion', accion: ACCION_PLANTADA, ausenteEsCero: false }, datos: { tipo: 'conciliacion', meta: { dias: [], atribucion: null } }, registro: null, margen: null } as unknown as LoteGuardado;
  const m = manejadorAnuncios({ lee: async () => roto, anota: async () => {} }, inquilinos);
  const r = await m({ inquilino: A.espacio, skill: SKILL.conciliacion, datos: { lote: `lote-${'0'.repeat(8)}-0000-0000-0000-${'0'.repeat(12)}` }, taskId: 't', contextId: 'c', persona: false });
  assert.deepEqual(r, { estado: 'fallida', motivo: 'el análisis falló; el detalle no sale por esta vía' });
  const directo = SALIDAS.conciliacion.parse(salidaDelLote(lotesGuardados().conciliacion));
  assert.equal(SALIDAS.conciliacion.safeParse({ ...directo, filas: [] }).success, false);
  assert.equal(SALIDAS.conciliacion.safeParse({ ...directo, total: { ...directo.total, campana: CANARIO } }).success, false);
  // Dentro de cada semana tampoco cabe un campo de más (revisor fresco, S29).
  const semanas = (directo as { semanas: Record<string, unknown>[] }).semanas;
  assert.equal(SALIDAS.conciliacion.safeParse({ ...directo, semanas: [{ ...semanas[0]!, campana: CANARIO }, ...semanas.slice(1)] }).success, false);
});

/** Los lotes como los lee el agente, sin pasar por la base: para las pruebas del glosario. */
function lotesGuardados(): Record<TipoDelAnalisis, LoteGuardado> {
  const l = lotes();
  const de = (x: ReturnType<typeof preparaLote>): LoteGuardado => JSON.parse(JSON.stringify({ ...x, llave: undefined, cargadoPor: undefined })) as LoteGuardado;
  return { componentes: de(l.componentes), prueba_ab: de(l.prueba_ab), conciliacion: de(l.conciliacion) };
}

type Def = { type: string; shape?: Record<string, unknown>; innerType?: unknown; element?: unknown; items?: unknown[]; valueType?: unknown };
const def = (s: unknown): Def => (s as { _zod: { def: Def } })._zod.def;
const numerico = (s: unknown): boolean => {
  const d = def(s);
  if (d.type === 'number') return true;
  if (d.type === 'nullable' || d.type === 'optional') return numerico(d.innerType);
  return d.type === 'tuple' && (d.items ?? []).every(numerico);
};
/** Los nombres de todos los campos con cifras de un esquema de salida. */
function cifras(s: unknown, acc = new Set<string>()): Set<string> {
  const d = def(s);
  if (d.type === 'object') for (const [k, v] of Object.entries(d.shape ?? {})) (numerico(v) ? acc.add(k) : cifras(v, acc));
  else if (d.type === 'nullable' || d.type === 'optional') cifras(d.innerType, acc);
  else if (d.type === 'array') cifras(d.element, acc);
  else if (d.type === 'record') cifras(d.valueType, acc);
  return acc;
}
const sinTermino = (tipo: TipoDelAnalisis, esquema: unknown) => {
  const campos = new Set(terminosDelAnalisis(tipo, ACCION_PLANTADA).map((t) => t.campo));
  return [...cifras(esquema)].filter((c) => !campos.has(c));
};

test('glosario de la entrega: cada cifra tiene su entrada o su fórmula propia (contraprueba: una cifra nueva sin término se detecta)', () => {
  for (const tipo of ['componentes', 'prueba_ab', 'conciliacion'] as const) {
    assert.deepEqual(sinTermino(tipo, SALIDAS[tipo]), [], tipo);
    assert.deepEqual(sinTermino(tipo, (SALIDAS[tipo] as z.ZodObject).extend({ cifraNueva: z.number() })), ['cifraNueva'], `${tipo}: la contraprueba no vio la cifra nueva`);
  }
});

test('glosario de la entrega: definición, URL, fecha y trampas salen de la entrada, no de copias; lo que no es de Meta no se le atribuye', () => {
  for (const tipo of ['componentes', 'prueba_ab', 'conciliacion'] as const) {
    for (const e of glosarioDeLaEntrega(tipo, ACCION_PLANTADA)) {
      if (e.id == null) { assert.equal(e.clase, 'propio'); assert.equal(e.definicion, null); assert.ok(e.formula.length > 0, e.campo); continue; }
      const g = entrada(e.id);
      assert.deepEqual(e.definicion, { texto: g.definicion.texto, url: g.definicion.url, consultado: g.definicion.consultado }, e.id);
      assert.equal(e.clase, g.clase);
      assert.deepEqual(e.trampas, g.trampas ?? []);
    }
  }
  const mer = glosarioDeLaEntrega('conciliacion', ACCION_PLANTADA).find((e) => e.campo === 'mer')!;
  assert.equal(mer.clase, 'propio', 'el MER de Meta no es el MER de negocio del glosario');
});

/** El registro de citas del glosario: cada cita buscada literal en su página de Meta (`scripts/verifica-citas.mjs`). */
const REGISTRO = JSON.parse(readFileSync(new URL('../../glosario-meta/fuentes/citas.json', import.meta.url), 'utf8')) as { paginas: Record<string, { citas: { texto: string; encontrada: boolean }[] }> };
const verificada = (c: { url: string; texto: string }) => (REGISTRO.paginas[c.url]?.citas ?? []).some((x) => x.encontrada && x.texto === c.texto);

test('las citas de la salida salen del glosario y están verificadas literal en su página (contraprueba: una cita retocada no lo está)', () => {
  const l = lotesGuardados();
  for (const tipo of ['prueba_ab', 'conciliacion'] as const) {
    const { citas } = salidaDelLote(l[tipo]) as { citas: Record<string, { url: string; texto: string; glosario: string }> };
    assert.ok(Object.keys(citas).length > 0, tipo);
    for (const [k, c] of Object.entries(citas)) {
      const e = entrada(c.glosario);
      assert.ok([e.definicion, e.vigencia.cita, e.agregacionCita].some((x) => x?.texto === c.texto && x.url === c.url), `${tipo}.${k} no es una cita de ${c.glosario}`);
      assert.ok(verificada(c), `${tipo}.${k} no está verificada en el registro del glosario`);
    }
    const una = Object.values(citas)[0]!;
    assert.equal(verificada({ ...una, texto: `${una.texto} ` }), false, 'la contraprueba no vio la cita retocada');
  }
});

const PALABRA = /incremental/i;
const incrementales = (entradas: readonly { campo: string; id: string | null; nombre: string; etiqueta: string; formula: string }[]) =>
  entradas.filter((e) => PALABRA.test(`${e.id ?? ''} ${e.nombre} ${e.etiqueta} ${e.formula}`)).map((e) => e.campo);

test('RF-131 y RF-132: lo atribuido se rotula «atribuido» y nada se llama incremental (contraprueba: un término incremental se detecta)', () => {
  for (const tipo of ['componentes', 'prueba_ab', 'conciliacion'] as const) {
    const g = glosarioDeLaEntrega(tipo, ACCION_PLANTADA);
    assert.deepEqual(incrementales(g), [], tipo);
    for (const e of g.filter((x) => ['conversiones', 'valor', 'roas', 'comprasMeta', 'valorMeta', 'roasMeta'].includes(x.campo))) assert.match(e.etiqueta, /atribuid/, e.campo);
    const lifted = { ...g[0]!, id: 'conversions_incremental', nombre: entrada('conversions_incremental').nombre, campo: 'x' };
    assert.equal(incrementales([...g, lifted]).length, 1);
  }
  for (const t of [ALCANCE_CONCILIACION, ALCANCE_PRUEBA_AB, ADVERTENCIA_CORRELACIONAL]) assert.ok(!PALABRA.test(t));
  // La salida entera, no solo el glosario (revisor fresco): la palabra solo cabe en una trampa del glosario, que advierte
  // justo lo contrario («no la trates como si fuera incremental»). En una clave, una etiqueta o un nombre, no.
  const fuera = (x: unknown) => rutasConPalabra(x).filter((r) => !/^\.glosario\.\d+\.trampas\.\d+$/.test(r));
  const l = lotesGuardados();
  for (const tipo of ['componentes', 'prueba_ab', 'conciliacion'] as const) assert.deepEqual(fuera(salidaDelLote(l[tipo])), [], tipo);
  const sembrada = { ...(salidaDelLote(l.conciliacion) as Record<string, unknown>), roasIncremental: 2.1 };
  assert.deepEqual(fuera(sembrada), ['.roasIncremental (clave)'], 'contraprueba: una cifra llamada incremental se detecta');
});

/** Las rutas de cada clave o texto que nombra la incrementalidad. */
function rutasConPalabra(x: unknown, ruta = ''): string[] {
  if (typeof x === 'string') return PALABRA.test(x) ? [ruta] : [];
  if (Array.isArray(x)) return x.flatMap((v, i) => rutasConPalabra(v, `${ruta}.${i}`));
  if (x && typeof x === 'object') return Object.entries(x).flatMap(([k, v]) => [...(PALABRA.test(k) ? [`${ruta}.${k} (clave)`] : []), ...rutasConPalabra(v, `${ruta}.${k}`)]);
  return [];
}
