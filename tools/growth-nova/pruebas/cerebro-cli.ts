/**
 * PRP-025, fase 5: decidir una por una y emitir la orden, desde el CLI del laboratorio.
 *  - de punta a punta: cargar los tres lotes del cerebro, pedir las propuestas, listarlas y decidir, en seco y aplicando;
 *    la orden en modo manual en la carpeta del workspace, y en pantalla ni el canario ni una cifra;
 *  - una propuesta superada no tiene nada que decidir, y un escrito que no cita el id corto se rechaza;
 *  - no se decide dos veces, ni varias a la vez, ni lo que no está para aprobar; el motivo es de la lista cerrada;
 *  - anular es solo para una orden vigente, por escrito, y lo anulado vuelve a poder proponerse;
 *  - borrar un lote vacía sus órdenes: su contenido no está en ningún archivo de la base, las decisiones quedan;
 *  - solo un workspace ficticio, y dos clínicas de la misma agencia no se ven las decisiones.
 */
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { hogarDe, MOTIVOS_DE_DECISION, type Ambito } from '../dist/index.js';
import { ejecutaAnuncios } from '../dist/laboratorio/anuncios-cli.js';
import { abreBase } from '../dist/pglite/index.js';
import { ACCION_LEAD, ACCION_MENSAJE, clinicaPlantada, MARGEN_CLINICA, META_ASISTENCIA_CLINICA } from '../dist/sinteticos/index.js';
import type { EntregaDePropuestas, Propuesta } from '../dist/cerebro/salida.js';
import { CANARIO, COBRADO_CANARIO, conCanario, GASTO_CANARIO, PACIENTES_CANARIOS } from './_clinica.ts';

const REPO = fileURLToPath(new URL('../../../', import.meta.url));
const AHORA = new Date('2026-12-07T12:00:00.000Z');
const A: Ambito = { agencia: 'agencia-dos', espacio: 'ws-clinica-norte' };
const B: Ambito = { agencia: 'agencia-dos', espacio: 'ws-clinica-sur' };
const R: Ambito = { agencia: 'agencia-dos', espacio: 'ws-clinica-real' };
const ficticio = JSON.parse(readFileSync(new URL('../datos/inquilinos/agencia-lumbre.json', import.meta.url), 'utf8')) as Record<string, unknown>;

type Resultado = { codigo: number; salida: string };

/** Un GROWTH_NOVA_HOME desechable con dos clínicas ficticias de la misma agencia y una real, y los archivos del cliente. */
async function mundo() {
  const home = mkdtempSync(join(tmpdir(), 'gn-cerebro-'));
  const archivos = mkdtempSync(join(tmpdir(), 'gn-clinica-'));
  const h = hogarDe(home, REPO);
  let reloj = AHORA;
  const corre = async (...args: string[]): Promise<Resultado> => (await ejecutaAnuncios(args, { home, repo: REPO, ahora: () => reloj }))!;
  const avanza = (dias: number) => { reloj = new Date(AHORA.getTime() + dias * 864e5); };
  await corre('anuncios-vencidos'); // crea las carpetas
  for (const [a, esFicticia] of [[A, true], [B, true], [R, false]] as const) {
    writeFileSync(join(h.inquilinos, `${a.espacio}.json`), JSON.stringify({ ...ficticio, id: a.espacio, agencia: a.agencia, ficticio: esFicticia, cliente: { id: `cl-${a.espacio}`, nombre: 'Clínica sintética', ficticio: esFicticia } }));
  }
  const ruta = (n: string, x: unknown) => { const p = join(archivos, n); writeFileSync(p, JSON.stringify(x)); return p; };
  /** Los archivos de una clínica: el export semanal (sin sus últimas `menos` semanas), el diario, el registro y el embudo. */
  const clinica = (semilla: number, o: { canario?: boolean; menos?: number } = {}) => {
    const base = clinicaPlantada({ semilla });
    const c = o.canario ? conCanario(base) : base;
    const semanas = [...new Set(c.semanal.data.map((f) => String(f.date_start)))].sort();
    const hasta = semanas[semanas.length - 1 - (o.menos ?? 0)]!;
    const n = `${semilla}-${o.canario ? 'c' : 's'}-${o.menos ?? 0}`;
    return {
      semanas: ruta(`semanal-${n}.json`, { ...c.semanal, data: c.semanal.data.filter((f) => String(f.date_start) <= hasta) }),
      diario: ruta(`diario-${n}.json`, c.diario), registro: ruta(`registro-${n}.json`, c.registro),
      embudo: ruta(`embudo-${n}.json`, { ...c.embudo, metaAsistencia: o.canario ? { valor: 0.75, base: `acuerdo ${CANARIO}` } : META_ASISTENCIA_CLINICA }),
    };
  };
  const escrito = (texto: string) => ruta(`escrito-${Math.random().toString(16).slice(2)}.txt`, texto);
  return { home, h, corre, avanza, clinica, escrito, limpia: () => { rmSync(home, { recursive: true, force: true }); rmSync(archivos, { recursive: true, force: true }); } };
}
type Mundo = Awaited<ReturnType<typeof mundo>>;

const loteDe = (s: string) => /lote-[0-9a-f-]{36}/.exec(s)![0];
const entregaDe = (s: string) => /entrega-[0-9a-f-]{36}/.exec(s)![0];
const comun = ['--plazo-dias', '30', '--persona', 'laboratorio'];

/** Carga los tres lotes del cerebro de una clínica y devuelve sus ids, con las salidas de la carga. */
const ACCIONES = ['--accion', ACCION_LEAD, '--accion', ACCION_MENSAJE, '--ausente-es-cero'];

/** Carga solo el export semanal por anuncio: sin él no hay propuestas, y con él solo, alcanza. */
async function cargaSemanas(m: Mundo, a: Ambito, f: ReturnType<Mundo['clinica']>) {
  const s = await m.corre('anuncios-carga', '--inquilino', a.espacio, '--tipo', 'semanas', '--insights', f.semanas, ...ACCIONES, ...comun);
  assert.equal(s.codigo, 0, s.salida);
  return loteDe(s.salida);
}

async function cargaClinica(m: Mundo, a: Ambito, f: ReturnType<Mundo['clinica']>, o: { base?: string } = {}) {
  const acciones = ACCIONES;
  const s = await m.corre('anuncios-carga', '--inquilino', a.espacio, '--tipo', 'semanas', '--insights', f.semanas, ...acciones, ...comun);
  const c = await m.corre('anuncios-carga', '--inquilino', a.espacio, '--tipo', 'clinica', '--insights', f.diario, '--registro', f.registro, ...acciones,
    '--etapa-meta', 'contacto', '--etapa-registro', 'paciente_nuevo', '--margen', String(MARGEN_CLINICA), '--base', o.base ?? 'sobre lo cobrado, sin IVA', ...comun);
  const e = await m.corre('anuncios-carga', '--inquilino', a.espacio, '--tipo', 'embudo', '--embudo', f.embudo, ...comun);
  for (const r of [s, c, e]) assert.equal(r.codigo, 0, r.salida);
  return { semanas: loteDe(s.salida), clinica: loteDe(c.salida), embudo: loteDe(e.salida), salidas: [s.salida, c.salida, e.salida] };
}

/** Pide las propuestas y lee el paquete que quedó en la carpeta del workspace. */
async function pide(m: Mundo, a: Ambito, lotes: readonly string[]) {
  const r = await m.corre('anuncios-pide', '--inquilino', a.espacio, '--skill', 'propuestas', '--lotes', lotes.join(','));
  assert.equal(r.codigo, 0, r.salida);
  const ruta = /paquete: (.+)$/m.exec(r.salida)![1]!;
  const paquete = JSON.parse(readFileSync(ruta, 'utf8')) as { entrega: { entrega: string }; propuestas: EntregaDePropuestas; mensaje: string };
  return { r, ruta, paquete, actuar: paquete.propuestas.propuestas.filter((p) => p.semaforo === 'actuar') };
}

const decide = (m: Mundo, a: Ambito, p: Pick<Propuesta, 'huella'>, decision: string, escrito: string, ...mas: string[]) =>
  m.corre('anuncios-decide', '--inquilino', a.espacio, '--propuesta', p.huella, '--decision', decision, '--escrito', escrito, '--persona', 'dra-norte', ...mas);
const aplicando = ['--aplicar', '--confirmada-por', 'laboratorio'];

/** Ni el canario ni una cifra de la clínica: nombres, bases escritas, gasto, cobrado, pacientes, margen e ids de anuncio. */
function limpia(s: string, ids: readonly string[] = []): boolean {
  return ![CANARIO, String(GASTO_CANARIO), String(COBRADO_CANARIO), String(PACIENTES_CANARIOS), String(MARGEN_CLINICA), ...ids].some((x) => s.includes(x));
}

test('de punta a punta: cargar, pedir, listar y decidir; la orden en la carpeta; en pantalla ni el canario ni una cifra', async () => {
  const m = await mundo();
  try {
    const l = await cargaClinica(m, A, m.clinica(1, { canario: true }), { base: `base ${CANARIO}` });
    const { r: pedido, ruta, paquete, actuar } = await pide(m, A, [l.semanas, l.clinica, l.embudo]);
    assert.ok(ruta.startsWith(m.h.workspaces) && (statSync(ruta).mode & 0o777) === 0o600, 'el paquete, en la carpeta del workspace y solo para el dueño');
    assert.ok(actuar.length >= 2, 'la clínica sintética trae al menos dos propuestas para aprobar');
    // El mensaje para la clínica: una línea por propuesta para aprobar, con su id, y se contesta una por una.
    for (const p of actuar) assert.match(paquete.mensaje, new RegExp(`• ${p.id}: `));
    assert.match(paquete.mensaje, /una por una/);
    assert.doesNotMatch(paquete.mensaje, /\bS[ií]\b a todo|Responda S[ií]/);
    const ids = paquete.propuestas.propuestas.map((p) => p.objeto.id).filter((x) => /^\d{6,}$/.test(x));
    assert.ok(ids.length, 'hay ids de anuncio que buscar en pantalla');

    const lista = await m.corre('anuncios-propuestas', '--inquilino', A.espacio);
    assert.equal(lista.codigo, 0, lista.salida);
    for (const p of paquete.propuestas.propuestas) assert.match(lista.salida, new RegExp(`${p.id}\\s+${p.semaforo}\\s+${p.tipo}\\s+${p.huella}`));
    assert.equal(lista.salida.match(/sin decidir/g)?.length, actuar.length);

    const [p, q] = actuar as [Propuesta, Propuesta];
    const carta = m.escrito(`Buenos días. Apruebo ${p.id} y rechazo ${q.id}: ya la probamos. Dra. Norte`);
    const seco = await decide(m, A, p, 'aprueba', carta);
    assert.equal(seco.codigo, 0, seco.salida);
    assert.match(seco.salida, /^EN SECO: dra-norte aprobaría /);
    assert.match(seco.salida, /orden +O-[0-9a-f]{12}, en modo manual/);
    // Las dos llaves: sin --aplicar, o sin --confirmada-por, sigue en seco.
    for (const mitad of [['--confirmada-por', 'laboratorio'], ['--aplicar']]) {
      const r = await decide(m, A, p, 'aprueba', carta, ...mitad);
      assert.match(r.salida, /^EN SECO: /, mitad.join(' '));
    }
    assert.ok(!existsSync(join(m.h.workspaces, A.agencia, A.espacio, 'ordenes')), 'en seco no se escribe la orden');
    const aprobada = await decide(m, A, p, 'aprueba', carta, ...aplicando);
    assert.equal(aprobada.codigo, 0, aprobada.salida);
    const archivo = /ruta +(.+)$/m.exec(aprobada.salida)![1]!;
    assert.ok(archivo.startsWith(join(m.h.workspaces, A.agencia, A.espacio, 'ordenes')) && (statSync(archivo).mode & 0o777) === 0o600);
    const orden = JSON.parse(readFileSync(archivo, 'utf8')) as { orden: string; propuesta: string; modo: string; pasos: string[] };
    assert.equal(orden.propuesta, p.huella);
    assert.equal(orden.modo, 'manual');
    assert.ok(orden.pasos.length > 0);
    const rechazada = await decide(m, A, q, 'rechaza', carta, '--motivo', 'ya_se_probo', ...aplicando);
    assert.equal(rechazada.codigo, 0, rechazada.salida);

    const despues = await m.corre('anuncios-propuestas', '--inquilino', A.espacio);
    assert.match(despues.salida, new RegExp(`${p.id}.*aprobada · orden ${orden.orden} vigente`));
    assert.match(despues.salida, new RegExp(`${q.id}.*rechazada \\(ya_se_probo\\)`));
    const verifica = await m.corre('anuncios-verifica', '--inquilino', A.espacio, '--entrega', entregaDe(pedido.salida));
    assert.equal(verifica.codigo, 0, verifica.salida);

    for (const s of [...l.salidas, pedido.salida, lista.salida, seco.salida, aprobada.salida, rechazada.salida, despues.salida, verifica.salida]) {
      assert.ok(limpia(s, ids), `salió contenido de la clínica en pantalla: ${s.slice(0, 120)}`);
    }
    // El registro guarda huellas y códigos: ni el texto del escrito ni la orden fuera de su fila.
    const base = await abreBase(m.h.base);
    try {
      const ds = await base.almacen.decisiones(A);
      assert.deepEqual(ds.map((d) => [d.propuesta, d.accion, d.motivo, d.persona, d.confirmadaPor]), [[p.huella, 'aprueba', null, 'dra-norte', 'laboratorio'], [q.huella, 'rechaza', 'ya_se_probo', 'dra-norte', 'laboratorio']]);
      assert.ok(ds.every((d) => /^sha256:[0-9a-f]{64}$/.test(d.huellaEscrito)));
      const os = await base.almacen.ordenes(A);
      assert.deepEqual(os.map((o) => [o.orden, o.propuesta, o.lote]), [[orden.orden, p.huella, l.semanas]]);
    } finally { await base.cierra(); }
  } finally { m.limpia(); }
});

test('una propuesta superada no tiene nada que decidir, y un escrito que no cita el id corto se rechaza', async () => {
  const m = await mundo();
  try {
    const vieja = await cargaClinica(m, A, m.clinica(1, { menos: 1 }));
    const antes = await pide(m, A, [vieja.semanas, vieja.clinica, vieja.embudo]);
    const p = antes.actuar[0]!;
    const nueva = await cargaClinica(m, A, m.clinica(1));
    const ahora = await pide(m, A, [nueva.semanas, nueva.clinica, nueva.embudo]);
    assert.ok(!ahora.paquete.propuestas.propuestas.some((x) => x.huella === p.huella), 'con la semana nueva, la propuesta vieja ya no sale');
    const superada = await decide(m, A, p, 'aprueba', m.escrito(`Apruebo ${p.id}`), ...aplicando);
    assert.equal(superada.codigo, 1);
    assert.match(superada.salida, /\(superada\)/);

    const x = ahora.actuar[0]!;
    const otroId = `${x.id}0`;
    for (const texto of [`Apruebo ${otroId}`, 'Apruebo la de pausar el anuncio', `Apruebo ${p.id === x.id ? 'P-0000' : p.id}`]) {
      const r = await decide(m, A, x, 'aprueba', m.escrito(texto));
      assert.equal(r.codigo, 1, texto);
      assert.match(r.salida, /\(escrito-no-cita\)/, texto);
    }
    // Contraprueba: el id con otras mayúsculas y otro guion sí lo cita.
    const conGuion = await decide(m, A, x, 'aprueba', m.escrito(`apruebo ${x.id.replace('P-', 'p‑').toUpperCase()}.`));
    assert.equal(conGuion.codigo, 0, conGuion.salida);
  } finally { m.limpia(); }
});

test('no se decide dos veces, ni varias a la vez, ni lo que no está para aprobar; el motivo es de la lista cerrada', async () => {
  const m = await mundo();
  try {
    const l = await cargaClinica(m, A, m.clinica(1));
    const { paquete, actuar } = await pide(m, A, [l.semanas, l.clinica, l.embudo]);
    const [p, q] = actuar as [Propuesta, Propuesta];
    const carta = m.escrito(`Apruebo ${p.id}. Rechazo ${q.id}.`);
    assert.equal((await decide(m, A, p, 'aprueba', carta, ...aplicando)).codigo, 0);
    for (const d of ['aprueba', 'rechaza']) {
      const otra = await decide(m, A, p, d, carta, ...(d === 'rechaza' ? ['--motivo', 'prefiere_esperar'] : []), ...aplicando);
      assert.equal(otra.codigo, 1);
      assert.match(otra.salida, /\(ya-decidida\)/);
    }
    const varias = await m.corre('anuncios-decide', '--inquilino', A.espacio, '--propuesta', p.huella, '--propuesta', q.huella, '--decision', 'aprueba', '--escrito', carta, '--persona', 'dra-norte');
    assert.equal(varias.codigo, 2);
    assert.match(varias.salida, /una propuesta por vez/);
    const vigilar = paquete.propuestas.propuestas.find((x) => x.semaforo !== 'actuar')!;
    const noSe = await decide(m, A, vigilar, 'aprueba', m.escrito(`Apruebo ${vigilar.id}`));
    assert.match(noSe.salida, /\(no-se-aprueba\)/);
    assert.match((await decide(m, A, q, 'rechaza', carta)).salida, /\(motivo-invalido\)/);
    assert.match((await decide(m, A, q, 'rechaza', carta, '--motivo', 'porque_si')).salida, /\(motivo-invalido\)/);
    assert.match((await decide(m, A, q, 'rechaza', carta, '--motivo', MOTIVOS_DE_DECISION.anula[0])).salida, /\(motivo-invalido\)/, 'un motivo de anular no rechaza');
    assert.match((await decide(m, A, q, 'aprueba', carta, '--motivo', 'ya_se_probo')).salida, /\(motivo-de-mas\)/);
    const nombre = await m.corre('anuncios-decide', '--inquilino', A.espacio, '--propuesta', q.huella, '--decision', 'aprueba', '--escrito', carta, '--persona', 'Dra. Norte');
    assert.equal(nombre.codigo, 2);
    assert.match(nombre.salida, /es un id/);
    assert.equal((await decide(m, A, q, 'rechaza', carta, '--motivo', 'prefiere_esperar')).codigo, 0, 'contraprueba: con su motivo, en seco');
  } finally { m.limpia(); }
});

test('anular: solo una orden vigente y por escrito; sale de la carpeta, y su objeto vuelve a poder proponerse', async () => {
  const m = await mundo();
  try {
    const l = await cargaClinica(m, A, m.clinica(1));
    const lotes = [l.semanas, l.clinica, l.embudo];
    const { actuar } = await pide(m, A, lotes);
    const [p, q] = actuar as [Propuesta, Propuesta];
    const aprobada = await decide(m, A, p, 'aprueba', m.escrito(`Apruebo ${p.id}`), ...aplicando);
    const archivo = /ruta +(.+)$/m.exec(aprobada.salida)![1]!;
    const orden = /orden +(O-[0-9a-f]{12})/.exec(aprobada.salida)![1]!;
    // Con la orden abierta, la entrega siguiente la sigue y no la vuelve a proponer.
    const sigue = await pide(m, A, lotes);
    assert.deepEqual(sigue.paquete.propuestas.enSeguimiento.map((x) => x.propuesta), [p.huella]);
    assert.ok(!sigue.paquete.propuestas.propuestas.some((x) => x.tipo === p.tipo && x.objeto.id === p.objeto.id));

    assert.match((await decide(m, A, q, 'anula', m.escrito(`Anulo ${q.id}`), '--motivo', 'cambio_de_plan')).salida, /\(sin-orden\)/, 'sin aprobar no hay orden');
    assert.match((await decide(m, A, p, 'anula', m.escrito(`Anulo ${p.id}`), '--motivo', 'ya_se_probo')).salida, /\(motivo-invalido\)/);
    assert.match((await decide(m, A, p, 'anula', m.escrito(`Anulo ${q.id}`), '--motivo', 'cambio_de_plan')).salida, /\(escrito-no-cita\)/);
    const anulada = await decide(m, A, p, 'anula', m.escrito(`Anulo ${p.id}, cambiamos de plan`), '--motivo', 'cambio_de_plan', ...aplicando);
    assert.equal(anulada.codigo, 0, anulada.salida);
    assert.match(anulada.salida, new RegExp(`orden +${orden}: deja de estar abierta`));
    assert.ok(!existsSync(archivo), 'la orden anulada sale de la carpeta');
    assert.match((await decide(m, A, p, 'anula', m.escrito(`Anulo ${p.id}`), '--motivo', 'cambio_de_plan')).salida, /\(ya-anulada\)/);
    const lista = await m.corre('anuncios-propuestas', '--inquilino', A.espacio);
    assert.match(lista.salida, new RegExp(`${orden}\\s+${p.tipo}\\s+${p.huella}\\s+anulada`));
    const otra = await pide(m, A, lotes);
    assert.deepEqual(otra.paquete.propuestas.enSeguimiento, [], 'la anulada ya no se sigue');
    assert.ok(otra.paquete.propuestas.propuestas.some((x) => x.tipo === p.tipo && x.objeto.id === p.objeto.id), 'y su objeto vuelve a poder proponerse');

    // Con el reloj después del plazo del lote: la orden vencida ya no se anula, y lo de un lote vencido ya no se aprueba.
    const [r1, r2] = otra.actuar.filter((x) => x.huella !== q.huella && x.huella !== p.huella) as [Propuesta, Propuesta | undefined];
    assert.equal((await decide(m, A, q, 'aprueba', m.escrito(`Apruebo ${q.id}`), ...aplicando)).codigo, 0);
    m.avanza(31);
    assert.match((await decide(m, A, q, 'anula', m.escrito(`Anulo ${q.id}`), '--motivo', 'ya_no_aplica')).salida, /\(sin-orden\)/, 'la orden vencida no se anula');
    assert.match((await decide(m, A, r2 ?? r1, 'aprueba', m.escrito(`Apruebo ${(r2 ?? r1).id}`))).salida, /\(lote-vencido\)/);
  } finally { m.limpia(); }
});

/** Las rutas de la base donde aparece el texto: una búsqueda propia de la prueba, aparte de `hallaEnArchivos`. */
function dondeAparece(dir: string, texto: string): string[] {
  const aguja = Buffer.from(texto, 'utf8');
  return readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile())
    .map((d) => join(d.parentPath, d.name)).filter((f) => readFileSync(f).includes(aguja)).map((f) => f.slice(dir.length + 1));
}

test('borrar un lote vacía sus órdenes: su contenido no está en ningún archivo de la base, y las decisiones quedan', async () => {
  const m = await mundo();
  try {
    const l = await cargaClinica(m, A, m.clinica(1));
    const { actuar } = await pide(m, A, [l.semanas, l.clinica, l.embudo]);
    const [p, q] = actuar as [Propuesta, Propuesta];
    const ap = await decide(m, A, p, 'aprueba', m.escrito(`Apruebo ${p.id}`), ...aplicando);
    const aq = await decide(m, A, q, 'aprueba', m.escrito(`Apruebo ${q.id}`), ...aplicando);
    const archivos = [ap, aq].map((r) => /ruta +(.+)$/m.exec(r.salida)![1]!);
    // Lo que solo la orden tiene en la base: la regla que la refutaría y su primer paso, tal como se guardan en JSON.
    const testigos = archivos.flatMap((f) => { const o = JSON.parse(readFileSync(f, 'utf8')) as { refutacion: { texto: string }; pasos: string[] }; return [o.refutacion.texto, o.pasos[0]!]; })
      .map((t) => JSON.stringify(t).slice(1, -1));
    for (const t of testigos) assert.ok(dondeAparece(m.h.base, t).length, `antes de borrar, la orden está en la base: la búsqueda no es ciega (${t.slice(0, 30)}…)`);

    // La clínica no es el lote ancla: sus órdenes salen de una entrega que la leyó, y se vacían igual.
    const seco = await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', l.clinica, '--motivo', 'peticion', '--persona', 'laboratorio');
    assert.match(seco.salida, /, 2 orden\(es\) que se vaciarían con él,/);
    const borra = await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', l.clinica, '--motivo', 'peticion', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena');
    assert.equal(borra.codigo, 0, borra.salida);
    assert.match(borra.salida, /^Borrado con constancia: /);
    assert.match(borra.salida, /; 2 orden\(es\) vaciadas en la base y 2 quitadas de la carpeta/);
    for (const f of archivos) assert.ok(!existsSync(f), 'la orden sale de la carpeta con su lote');
    assert.deepEqual(testigos.flatMap((t) => dondeAparece(m.h.base, t)), [], 'el contenido de la orden no está en ningún archivo de la base, WAL incluido');

    const base = await abreBase(m.h.base);
    try {
      assert.equal((await base.almacen.decisiones(A)).length, 2, 'las decisiones quedan');
      const os = await base.almacen.ordenes(A);
      assert.ok(os.length === 2 && os.every((o) => o.contenido === null && o.borradoEn !== null && /^sha256:/.test(o.huellaContenido)));
      assert.equal((await base.almacen.constancias(A))[0]!.ordenes, 2);
    } finally { await base.cierra(); }
    assert.match((await decide(m, A, p, 'anula', m.escrito(`Anulo ${p.id}`), '--motivo', 'ya_no_aplica')).salida, /\(sin-orden\)/, 'una orden vaciada no se anula');
    // El lote ancla también: con él se va la entrega, y ya no hay nada que listar ni decidir.
    const ancla = await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', l.semanas, '--motivo', 'peticion', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena');
    assert.equal(ancla.codigo, 0, ancla.salida);
    assert.match((await m.corre('anuncios-propuestas', '--inquilino', A.espacio)).salida, /no hay una entrega de propuestas con su lote vivo/);
  } finally { m.limpia(); }
});

test('el lote ancla se lleva sus órdenes, y en seco el borrado dice cuántas', async () => {
  const m = await mundo();
  try {
    const l = await cargaClinica(m, A, m.clinica(1));
    const { actuar } = await pide(m, A, [l.semanas, l.clinica, l.embudo]);
    const p = actuar[0]!;
    await decide(m, A, p, 'aprueba', m.escrito(`Apruebo ${p.id}`), ...aplicando);
    const embudo = await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', l.embudo, '--motivo', 'peticion', '--persona', 'laboratorio');
    assert.match(embudo.salida, /, 1 orden\(es\) que se vaciarían con él,/, 'el embudo lo leyó la misma entrega');
    const borra = await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', l.semanas, '--motivo', 'plazo', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena');
    assert.match(borra.salida, /; 1 orden\(es\) vaciadas en la base y 1 quitadas de la carpeta/);
  } finally { m.limpia(); }
});

test('dos órdenes de lotes distintos con los mismos pasos: borrar uno vacía solo la suya, y el borrado se verifica', async () => {
  const m = await mundo();
  try {
    // La semana anterior y la completa: el primer lote está entero dentro del segundo, así que sus testigos son los de la orden.
    const s1 = await cargaSemanas(m, A, m.clinica(3, { menos: 1 }));
    const p = (await pide(m, A, [s1])).actuar.find((x) => x.tipo === 'pausar_anuncio')!;
    const o1 = /orden +(O-[0-9a-f]{12})/.exec((await decide(m, A, p, 'aprueba', m.escrito(`Apruebo ${p.id}`), ...aplicando)).salida)![1]!;
    const s2 = await cargaSemanas(m, A, m.clinica(3));
    const q = (await pide(m, A, [s2])).actuar.find((x) => x.tipo === 'pausar_anuncio')!;
    assert.notEqual(q.objeto.id, p.objeto.id, 'la pausa abierta se sigue y sale la del otro anuncio');
    assert.equal((await decide(m, A, q, 'aprueba', m.escrito(`Apruebo ${q.id}`), ...aplicando)).codigo, 0);
    const borra = await m.corre('anuncios-borra', '--inquilino', A.espacio, '--lote', s1, '--motivo', 'peticion', '--persona', 'laboratorio', '--aplicar', '--confirmada-por', 'duena');
    assert.equal(borra.codigo, 0, borra.salida);
    assert.match(borra.salida, /^Borrado con constancia: [\s\S]*; 1 orden\(es\) vaciadas en la base y 1 quitadas de la carpeta/);
    const base = await abreBase(m.h.base);
    try {
      const os = await base.almacen.ordenes(A);
      assert.equal(os.length, 2);
      for (const o of os) assert.equal(o.contenido === null, o.orden === o1, `${o.orden}: solo se vacía la orden del lote borrado`);
    } finally { await base.cierra(); }
  } finally { m.limpia(); }
});

test('solo un workspace ficticio; y dos clínicas de la misma agencia no se ven las decisiones', async () => {
  const m = await mundo();
  try {
    const f = m.clinica(1);
    const real = await m.corre('anuncios-carga', '--inquilino', R.espacio, '--tipo', 'semanas', '--insights', f.semanas, '--accion', ACCION_LEAD, ...comun);
    assert.equal(real.codigo, 1);
    assert.match(real.salida, /solo a un workspace ficticio/);
    for (const c of [['anuncios-propuestas'], ['anuncios-decide', '--propuesta', `sha256:${'a'.repeat(64)}`, '--decision', 'aprueba', '--escrito', f.semanas, '--persona', 'x']]) {
      const r = await m.corre(c[0]!, '--inquilino', R.espacio, ...c.slice(1));
      assert.equal(r.codigo, 1);
      assert.match(r.salida, /solo para un workspace ficticio/);
    }
    const dos = await m.corre('anuncios-carga', '--inquilino', A.espacio, '--tipo', 'componentes', '--insights', f.semanas, '--accion', ACCION_LEAD, '--accion', ACCION_MENSAJE, ...comun);
    assert.equal(dos.codigo, 2, 'el análisis lee una sola acción');
    // Sin la etapa declarada, la carga de la clínica se detiene.
    const sinEtapa = await m.corre('anuncios-carga', '--inquilino', A.espacio, '--tipo', 'clinica', '--insights', f.diario, '--registro', f.registro, '--accion', ACCION_LEAD,
      '--etapa-meta', 'contacto', '--margen', String(MARGEN_CLINICA), '--base', 'sin IVA', ...comun);
    assert.equal(sinEtapa.codigo, 1);
    assert.match(sinEtapa.salida, /\(lectura-invalida\)/);

    const la = await cargaClinica(m, A, f);
    const lb = await cargaClinica(m, B, m.clinica(2));
    const { actuar } = await pide(m, A, [la.semanas, la.clinica, la.embudo]);
    await pide(m, B, [lb.semanas, lb.clinica, lb.embudo]);
    const p = actuar[0]!;
    const carta = m.escrito(`Apruebo ${p.id}`);
    assert.equal((await decide(m, A, p, 'aprueba', carta, ...aplicando)).codigo, 0);
    const ajena = await decide(m, B, p, 'aprueba', carta, ...aplicando);
    assert.match(ajena.salida, /\(superada\)/, 'la propuesta de la otra clínica no es de este workspace');
    const lista = await m.corre('anuncios-propuestas', '--inquilino', B.espacio);
    assert.doesNotMatch(lista.salida, /Órdenes del workspace/, 'la orden de la otra clínica no se ve');
    const conLotesAjenos = await m.corre('anuncios-pide', '--inquilino', B.espacio, '--skill', 'propuestas', '--lotes', [la.semanas, la.clinica].join(','));
    assert.equal(conLotesAjenos.codigo, 1);
    assert.match(conLotesAjenos.salida, /no existe para este inquilino/);
  } finally { m.limpia(); }
});
