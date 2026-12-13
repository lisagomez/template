/**
 * PRP-026, fase 3: traer un lote de Meta por el mismo camino que un export, contra el Meta simulado.
 *  - los mismos bytes, traídos o cargados como export, dan la misma huella del export y del resultado en las cuatro skills
 *    (contraprueba: un byte cambiado da otra huella);
 *  - el lote dice de dónde vino, y `verifica` lo muestra sin la cuenta;
 *  - RF-102 (atribución mezclada), RF-123 (una columna sin pedir) y una versión servida distinta detienen la carga;
 *  - sin conexión, sin el archivo del token o en un workspace real, no se llama a Meta; un límite no se vuelve bucle y un
 *    token revocado pide reconectar;
 *  - una traza por llamada a Meta, sin URL, token, cuenta ni nombres;
 *  - el lazo del cerebro corre seis semanas traídas.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { leeSpans, type Guardado } from '../../plataforma/dist/obs/index.js';
import { huellaDeBytes } from '../dist/index.js';
import { abreBase } from '../dist/pglite/index.js';
import { bytesDe, SOLO_FICTICIOS_META } from '../dist/laboratorio/meta-cli.js';
import { CUENTA_SIMULADA } from '../dist/laboratorio/meta-simulado.js';
import { insightsDeConjunto, peticionesDe, type TipoTraible } from '../dist/meta/consultas.js';
import { trae } from '../dist/meta/cliente.js';
import { ACCION_LEAD, ACCION_MENSAJE, ACCION_PLANTADA, CAMPANAS_CLINICA, CELDAS_PLANTADAS, respuestaDePruebaAB, ventasPlantadas } from '../dist/sinteticos/index.js';
import { celdasDe } from '../dist/creativos/estudio-ab.js';
import { conSimulado, CREDENCIALES, fetchLocal, mundoMeta, SANDBOX, SECRETO_CANARIO, TOKEN_CANARIO, VECINO } from './_meta.ts';

type Mundo = ReturnType<typeof mundoMeta>;
const ESTUDIO = '6000000000000000001';
const ID_CUENTA = CUENTA_SIMULADA.slice(4);
const aplica = ['--aplicar', '--confirmada-por', 'duena'];
const comun = ['--plazo-dias', '30', '--persona', 'laboratorio'];
const loteDe = (s: string) => /lote-[0-9a-f-]{36}/.exec(s)![0];
const huellaExportDe = (s: string) => /export +(sha256:[0-9a-f]{64})/.exec(s)![1]!;
const valor = (s: Guardado, k: string): unknown => { const v = s.attributes.find((a) => a.key === k)?.value; return v ? Object.values(v)[0] : undefined; };

/** Un mundo con la sandbox conectada al simulado `url`. */
async function conectado(url: string): Promise<Mundo> {
  const m = mundoMeta();
  m.guardaAmbos();
  const r = await m.corre('anuncios-conecta', '--inquilino', SANDBOX.espacio, '--cuenta', CUENTA_SIMULADA, '--persona', 'laboratorio', '--meta', url, ...aplica);
  assert.equal(r.codigo, 0, r.salida);
  return m;
}

/** Cada tipo, con su periodo y lo que pide además de Meta. */
function casoDe(tipo: Exclude<TipoTraible, 'clinica'>, m: Mundo) {
  const archivo = (n: string, x: unknown) => { const p = join(m.home, n); writeFileSync(p, JSON.stringify(x)); return p; };
  switch (tipo) {
    case 'semanas': return { skill: 'propuestas', periodo: ['2026-09-07', '2026-10-18'], extra: ['--accion', ACCION_LEAD, '--accion', ACCION_MENSAJE, '--ausente-es-cero'] };
    case 'conciliacion': return { skill: 'conciliacion', periodo: ['2026-11-02', '2026-11-29'], extra: ['--accion', ACCION_PLANTADA, '--ausente-es-cero', '--registro', archivo('ventas.json', ventasPlantadas({ semilla: 7 }).registro), '--margen', '0.4', '--base', 'sin IVA'] };
    case 'componentes': return { skill: 'componentes', periodo: ['2026-11-01', '2026-11-30'], extra: ['--dimension', 'title_asset', '--accion', ACCION_PLANTADA, '--ausente-es-cero'] };
    case 'prueba_ab': return { skill: 'prueba_ab', periodo: ['2026-11-02', '2026-11-22'], extra: ['--estudio', ESTUDIO, '--accion', ACCION_PLANTADA, '--ausente-es-cero'] };
  }
}

/** Pide la skill sobre el lote y devuelve la huella del resultado. */
async function resultadoDe(m: Mundo, skill: string, lote: string): Promise<string> {
  const args = skill === 'propuestas' ? ['--skill', 'propuestas', '--lotes', lote] : ['--skill', skill, '--lote', lote];
  const r = await m.corre('anuncios-pide', '--inquilino', SANDBOX.espacio, ...args);
  assert.equal(r.codigo, 0, r.salida);
  return /completada · entrega-[0-9a-f-]{36} · (sha256:[0-9a-f]{64})/.exec(r.salida)![1]!;
}

/** Los bytes que tendría el lote, pedidos aparte con el cliente y serializados con `bytesDe`, como un export a mano. */
async function bytesAparte(url: string, tipo: Exclude<TipoTraible, 'clinica'>, periodo: string[]): Promise<Uint8Array> {
  const p = { desde: periodo[0]!, hasta: periodo[1]! };
  const pet = peticionesDe(tipo, { cuenta: CUENTA_SIMULADA, periodo: p, estudio: ESTUDIO, dimension: 'title_asset' })[0]!;
  const primero = await trae(fetchLocal, url, CREDENCIALES, pet);
  if (tipo !== 'prueba_ab') return bytesDe(tipo, [primero]);
  const resto = [];
  for (const c of CELDAS_PLANTADAS) resto.push(await trae(fetchLocal, url, CREDENCIALES, insightsDeConjunto(c.conjunto, p)));
  return bytesDe(tipo, [primero, ...resto]);
}

test('lo traído entra como un export: la misma huella del export y del resultado en las cuatro skills (contraprueba: un byte cambiado)', async () => {
  for (const tipo of ['semanas', 'conciliacion', 'componentes', 'prueba_ab'] as const) {
    await conSimulado({}, async (s) => {
      const traido = await conectado(s.url), cargado = mundoMeta(), cambiado = mundoMeta();
      try {
        const c = casoDe(tipo, traido);
        const t = await traido.corre('anuncios-trae', '--inquilino', SANDBOX.espacio, '--tipo', tipo, '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!, '--meta', s.url, ...c.extra, ...comun);
        assert.equal(t.codigo, 0, `${tipo}: ${t.salida}`);
        const bytes = await bytesAparte(s.url, tipo, c.periodo);
        assert.equal(huellaExportDe(t.salida), huellaDeBytes(bytes), `${tipo}: la huella del lote traído es la de sus bytes`);
        const archivo = join(cargado.home, 'export.json');
        writeFileSync(archivo, bytes);
        const cc = casoDe(tipo, cargado);
        const l = await cargado.corre('anuncios-carga', '--inquilino', SANDBOX.espacio, '--tipo', tipo, '--insights', archivo, ...cc.extra, ...comun);
        assert.equal(l.codigo, 0, `${tipo}: ${l.salida}`);
        assert.equal(huellaExportDe(l.salida), huellaExportDe(t.salida), `${tipo}: misma huella del export`);
        assert.equal(await resultadoDe(cargado, c.skill, loteDe(l.salida)), await resultadoDe(traido, c.skill, loteDe(t.salida)), `${tipo}: misma huella del resultado`);
        const otro = Buffer.from(bytes);
        const i = otro.indexOf('"spend":"') + 9;
        otro[i] = otro[i] === 0x31 ? 0x32 : 0x31;
        const archivoOtro = join(cambiado.home, 'export.json');
        writeFileSync(archivoOtro, otro);
        const x = await cambiado.corre('anuncios-carga', '--inquilino', SANDBOX.espacio, '--tipo', tipo, '--insights', archivoOtro, ...casoDe(tipo, cambiado).extra, ...comun);
        assert.equal(x.codigo, 0, x.salida);
        assert.notEqual(huellaExportDe(x.salida), huellaExportDe(t.salida), `${tipo}: contraprueba, un byte cambiado da otra huella`);
      } finally { traido.limpia(); cargado.limpia(); cambiado.limpia(); }
    });
  }
});

test('las celdas de una prueba A/B en varias páginas se leen como en una (contraprueba: una página sola, como antes)', () => {
  const { celdas } = respuestaDePruebaAB({ semilla: 7 });
  const enPaginas = celdas.data.map((c) => ({ data: [c] }));
  assert.deepEqual(celdasDe(enPaginas).map((c) => [c.id, [...c.objetos]]), celdasDe(celdas).map((c) => [c.id, [...c.objetos]]));
  assert.equal(celdasDe(enPaginas).length, CELDAS_PLANTADAS.length);
  assert.deepEqual(celdasDe(celdas.data).map((c) => c.id), CELDAS_PLANTADAS.map((c) => c.celda), 'la lista de celdas sin páginas sigue igual');
});

test('el lote dice de dónde vino, y verifica lo muestra sin la cuenta; uno cargado a mano dice «de un export»', async () => {
  await conSimulado({}, async (s) => {
    const m = await conectado(s.url);
    try {
      const c = casoDe('semanas', m);
      const t = await m.corre('anuncios-trae', '--inquilino', SANDBOX.espacio, '--tipo', 'semanas', '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!, '--meta', s.url, ...c.extra, ...comun);
      assert.match(t.salida, /consulta sha256:[0-9a-f]{64}\n {2}periodo {2}2026-09-07 a 2026-10-18\n {2}versión {2}v27\.0 \(Meta dijo: v27\.0\)/);
      const lote = loteDe(t.salida);
      const b = await abreBase(m.h.base);
      let conexion = '';
      try {
        const o = await b.almacen.origenDe(SANDBOX, lote);
        assert.equal(o?.origen, 'meta');
        if (o?.origen === 'meta') {
          assert.deepEqual([o.versionApi, o.versionServida, o.desde, o.hasta], ['v27.0', 'v27.0', '2026-09-07', '2026-10-18']);
          assert.match(o.conexion, /^C-[0-9a-f]{12}$/);
          conexion = o.conexion;
        }
        assert.equal(await b.almacen.origenDe(VECINO, lote), null, 'el vecino no ve el lote');
      } finally { await b.cierra(); }
      const pide = await m.corre('anuncios-pide', '--inquilino', SANDBOX.espacio, '--skill', 'propuestas', '--lotes', lote);
      const entrega = /entrega-[0-9a-f-]{36}/.exec(pide.salida)![0];
      const v = await m.corre('anuncios-verifica', '--inquilino', SANDBOX.espacio, '--entrega', entrega);
      assert.equal(v.codigo, 0, v.salida);
      assert.match(v.salida, new RegExp(`lote ${lote}: de Meta \\(${conexion}, consulta sha256:[0-9a-f]{64}, v27\\.0, Meta dijo v27\\.0, 2026-09-07 a 2026-10-18\\)`));
      assert.ok(!v.salida.includes(ID_CUENTA) && !t.salida.includes(ID_CUENTA), 'ni la cuenta');
      const archivo = join(m.home, 'semanal.json');
      writeFileSync(archivo, await bytesAparte(s.url, 'semanas', c.periodo));
      const l = await m.corre('anuncios-carga', '--inquilino', SANDBOX.espacio, '--tipo', 'semanas', '--insights', archivo, ...c.extra, ...comun);
      const p2 = await m.corre('anuncios-pide', '--inquilino', SANDBOX.espacio, '--skill', 'propuestas', '--lotes', loteDe(l.salida));
      const v2 = await m.corre('anuncios-verifica', '--inquilino', SANDBOX.espacio, '--entrega', /entrega-[0-9a-f-]{36}/.exec(p2.salida)![0]);
      assert.match(v2.salida, new RegExp(`lote ${loteDe(l.salida)}: de un export`));
    } finally { m.limpia(); }
  });
});

test('RF-102, RF-123 y la versión servida distinta detienen la carga: no queda ningún lote', async () => {
  for (const [caso, tipo, codigo] of [['atribucion-mezclada', 'conciliacion', 'atribucion-mezclada'], ['campo-de-mas', 'semanas', 'campo-no-declarado'], ['version-distinta', 'semanas', 'version-servida-distinta']] as const) {
    await conSimulado({}, async (s) => {
      const m = await conectado(s.url);
      try {
        s.cambia([caso]);
        const c = casoDe(tipo, m);
        const r = await m.corre('anuncios-trae', '--inquilino', SANDBOX.espacio, '--tipo', tipo, '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!, '--meta', s.url, ...c.extra, ...comun);
        assert.equal(r.codigo, 1, `${caso}: ${r.salida}`);
        assert.match(r.salida, new RegExp(`falló \\(${codigo}\\)`), caso);
        const b = await abreBase(m.h.base);
        try { assert.deepEqual(await b.almacen.vencimientos(SANDBOX), [], `${caso}: ningún lote`); } finally { await b.cierra(); }
      } finally { m.limpia(); }
    });
  }
});

test('sin conexión, sin el archivo del token o en un workspace real, no se llama a Meta; los errores de la petición, antes de salir', async () => {
  await conSimulado({}, async (s) => {
    const m = await conectado(s.url);
    try {
      const c = casoDe('semanas', m);
      const trae = (ws: string, ...mas: string[]) => m.corre('anuncios-trae', '--inquilino', ws, '--tipo', 'semanas', '--meta', s.url, ...c.extra, ...comun, ...mas);
      const antes = s.llamadas.length;
      assert.match((await trae(VECINO.espacio, '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!)).salida, /no está conectado a Meta/);
      assert.match((await trae(SANDBOX.espacio, '--desde', '2026-09-08', '--hasta', c.periodo[1]!)).salida, /--desde es un lunes/);
      assert.equal((await trae(SANDBOX.espacio)).codigo, 2, 'sin periodo');
      assert.match((await m.corre('anuncios-trae', '--inquilino', SANDBOX.espacio, '--tipo', 'embudo', '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!, ...comun)).salida, /el embudo lo arma la clínica/);
      assert.match((await trae(SANDBOX.espacio, '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!, '--insights', 'x.json')).salida, /no lee --insights/);
      assert.equal((await trae(SANDBOX.espacio, '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!, '--token', TOKEN_CANARIO)).codigo, 2);
      const plantilla = JSON.parse(readFileSync(new URL('../datos/inquilinos/agencia-lumbre.json', import.meta.url), 'utf8')) as Record<string, unknown>;
      writeFileSync(join(m.h.inquilinos, 'ws-real.json'), JSON.stringify({ ...plantilla, id: 'ws-real', agencia: 'agencia-real', ficticio: false, cliente: { id: 'cl-real', nombre: 'Cliente', ficticio: false } }));
      m.guardaAmbos({ agencia: 'agencia-real', espacio: 'ws-real' });
      assert.equal((await trae('ws-real', '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!)).salida, SOLO_FICTICIOS_META, 'un workspace real no trae, aunque tenga su token');
      rmSync(join(m.h.secretos, SANDBOX.agencia, SANDBOX.espacio, 'meta.token'));
      assert.match((await trae(SANDBOX.espacio, '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!)).salida, /no se lee de Meta \(no hay el token/);
      assert.equal(s.llamadas.length, antes, 'ninguno llegó a Meta');
      m.guardaAmbos();
      assert.equal((await trae(SANDBOX.espacio, '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!)).codigo, 0, 'contraprueba: con todo en orden, trae');
    } finally { m.limpia(); }
  });
});

test('anuncios-trae no manda el token a otro host que el de su conexión (revisor fresco, hallazgo 1; contraprueba: al suyo, sí)', async () => {
  await conSimulado({}, async (suyo) => {
    await conSimulado({}, async (otro) => {
      const m = await conectado(suyo.url);
      try {
        const c = casoDe('semanas', m);
        const trae = (url: string) => m.corre('anuncios-trae', '--inquilino', SANDBOX.espacio, '--tipo', 'semanas', '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!, '--meta', url, ...c.extra, ...comun);
        const r = await trae(otro.url);
        assert.equal(r.codigo, 1, r.salida);
        assert.ok(r.salida.includes(`se conectó contra ${suyo.url}`), r.salida);
        assert.equal(otro.llamadas.length, 0, 'el otro host no recibió nada: ni el token ni su appsecret_proof');
        assert.equal((await trae(suyo.url)).codigo, 0, 'contraprueba: contra su host, trae');
      } finally { m.limpia(); }
    });
  });
});

test('la versión que Meta no dice queda «no se puede saber» en el lote y la traza; una que no es versión no conecta ni se escribe (revisor fresco, S18 y hallazgo 14)', async () => {
  await conSimulado({ casos: ['sin-version'] }, async (s) => {
    const m = await conectado(s.url);
    try {
      const c = casoDe('semanas', m);
      const t = await m.corre('anuncios-trae', '--inquilino', SANDBOX.espacio, '--tipo', 'semanas', '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!, '--meta', s.url, ...c.extra, ...comun);
      assert.equal(t.codigo, 0, t.salida);
      assert.match(t.salida, /versión {2}v27\.0 \(Meta dijo: no se puede saber\)/);
      const b = await abreBase(m.h.base);
      try {
        const o = await b.almacen.origenDe(SANDBOX, loteDe(t.salida));
        assert.ok(o?.origen === 'meta' && o.versionServida === null, JSON.stringify(o));
      } finally { await b.cierra(); }
      const deMeta = leeSpans(join(m.h.trazas, 'anuncios.jsonl')).filter((x) => x.name === 'GET meta insights');
      assert.ok(deMeta.length > 0 && deMeta.every((x) => valor(x, 't25.meta.version') === 'no-se-sabe'));
    } finally { m.limpia(); }
  });
  await conSimulado({ casos: ['version-rara'] }, async (s) => {
    const m = mundoMeta();
    try {
      m.guardaAmbos();
      const r = await m.corre('anuncios-conecta', '--inquilino', SANDBOX.espacio, '--cuenta', CUENTA_SIMULADA, '--persona', 'laboratorio', '--meta', s.url, ...aplica);
      assert.equal(r.codigo, 1);
      assert.match(r.salida, /version-servida-distinta/);
      const trazas = existsSync(m.h.trazas) ? readdirSync(m.h.trazas).map((n) => readFileSync(join(m.h.trazas, n), 'utf8')).join('') : '';
      for (const salida of [r.salida, trazas]) assert.ok(!salida.includes('texto de fuera'), 'el texto de fuera no llega a la pantalla ni a la traza');
    } finally { m.limpia(); }
  });
});

/** Los archivos de `dir` (recursivo) que contienen `texto`, fuera de la carpeta de secretos. */
function dondeAparece(dir: string, texto: string, salvo: string): string[] {
  const aguja = Buffer.from(texto, 'utf8');
  return readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile())
    .map((d) => join(d.parentPath, d.name)).filter((f) => !f.startsWith(salvo) && readFileSync(f).includes(aguja)).map((f) => f.slice(dir.length + 1));
}

test('el canario del token y del secreto no sale por trae, pide ni verifica: ni en lotes, paquetes, base, trazas ni pantalla (revisor fresco, hallazgo 8)', async () => {
  await conSimulado({}, async (s) => {
    const m = await conectado(s.url);
    try {
      const c = casoDe('semanas', m);
      const t = await m.corre('anuncios-trae', '--inquilino', SANDBOX.espacio, '--tipo', 'semanas', '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!, '--meta', s.url, ...c.extra, ...comun);
      assert.equal(t.codigo, 0, t.salida);
      const pide = await m.corre('anuncios-pide', '--inquilino', SANDBOX.espacio, '--skill', 'propuestas', '--lotes', loteDe(t.salida));
      assert.equal(pide.codigo, 0, pide.salida);
      const v = await m.corre('anuncios-verifica', '--inquilino', SANDBOX.espacio, '--entrega', /entrega-[0-9a-f-]{36}/.exec(pide.salida)![0]);
      for (const canario of [TOKEN_CANARIO, SECRETO_CANARIO]) {
        assert.deepEqual(dondeAparece(m.home, canario, m.h.secretos), [], `${canario.slice(0, 12)}… fuera de secretos/`);
        for (const r of [t, pide, v]) assert.ok(!r.salida.includes(canario), 'ni en pantalla');
        assert.ok(dondeAparece(m.h.secretos, canario, '\0').length > 0, 'contraprueba: la búsqueda no es ciega (está en su archivo)');
      }
    } finally { m.limpia(); }
  });
});

test('un límite largo no se espera ni se vuelve bucle, un token revocado pide reconectar y una consulta demasiado grande, un periodo más corto', async () => {
  await conSimulado({}, async (s) => {
    const m = await conectado(s.url);
    try {
      const c = casoDe('semanas', m);
      for (const [caso, esperado] of [['limite', /no se trajo nada: Meta respondió 400 \(código 80000\/2446079\).*vuelve a intentarlo en 5 min/], ['token-revocado', /reconectar[\s\S]*anuncios-desconecta --motivo token-invalido/], ['tiempo-agotado', /no se trajo nada: Meta respondió 400 \(código 100\/1504018\): la consulta pide demasiado[\s\S]*Pide un periodo más corto con --desde y --hasta/]] as const) {
        s.cambia([caso]);
        const antes = s.llamadas.length;
        const r = await m.corre('anuncios-trae', '--inquilino', SANDBOX.espacio, '--tipo', 'semanas', '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!, '--meta', s.url, ...c.extra, ...comun);
        assert.equal(r.codigo, 1, r.salida);
        assert.match(r.salida, esperado);
        assert.equal(s.llamadas.length - antes, 1, `${caso}: una sola llamada, sin reintento`);
      }
    } finally { m.limpia(); }
  });
});

test('una traza por llamada a Meta, sin URL, token, cuenta ni nombres, y 0 descartados (contraprueba: los nombres sí están en los datos)', async () => {
  await conSimulado({ porPagina: 7 }, async (s) => {
    const m = await conectado(s.url);
    try {
      const c = casoDe('semanas', m);
      const r = await m.corre('anuncios-trae', '--inquilino', SANDBOX.espacio, '--tipo', 'semanas', '--desde', c.periodo[0]!, '--hasta', c.periodo[1]!, '--meta', s.url, ...c.extra, ...comun);
      assert.equal(r.codigo, 0, r.salida);
      const llamadas = Number(/en (\d+) llamada/.exec(r.salida)![1]);
      assert.ok(llamadas > 1, 'varias páginas');
      const archivo = join(m.h.trazas, 'anuncios.jsonl');
      const spans = leeSpans(archivo);
      const raiz = spans.find((x) => !x.parentSpanId && valor(x, 't25.comando') === 'anuncios-trae')!;
      const deMeta = spans.filter((x) => x.traceId === raiz.traceId && x.name === 'GET meta insights');
      assert.equal(deMeta.length, llamadas);
      for (const x of deMeta) {
        assert.equal(Number(valor(x, 'http.response.status_code')), 200);
        assert.equal(valor(x, 't25.meta.version'), 'v27.0');
        assert.equal(x.parentSpanId, raiz.spanId, 'cuelga del comando');
      }
      assert.equal(Number(valor(raiz, 't25.descartados')), 0);
      const texto = readFileSync(archivo, 'utf8');
      const nombres = CAMPANAS_CLINICA.map((x) => x.nombre);
      for (const fuga of [TOKEN_CANARIO, ID_CUENTA, 'appsecret_proof', '/v27.0/', 'graph.facebook', ...nombres]) assert.ok(!texto.includes(fuga), `la traza lleva ${fuga}`);
      const b = await abreBase(m.h.base);
      try {
        const g = await b.almacen.lee(SANDBOX, loteDe(r.salida));
        assert.ok(nombres.some((n) => JSON.stringify(g).includes(n)), 'contraprueba: los nombres de campaña sí viajan en el lote');
      } finally { await b.cierra(); }
    } finally { m.limpia(); }
  });
});

test('el lazo del cerebro corre seis semanas traídas del simulado: cada semana, su entrega', async () => {
  await conSimulado({}, async (s) => {
    const m = await conectado(s.url);
    try {
      const c = casoDe('semanas', m);
      const lunes = ['2026-09-07', '2026-09-14', '2026-09-21', '2026-09-28', '2026-10-05', '2026-10-12'];
      for (const [i, l] of lunes.entries()) {
        const domingo = new Date(Date.parse(l) + 6 * 864e5).toISOString().slice(0, 10);
        const t = await m.corre('anuncios-trae', '--inquilino', SANDBOX.espacio, '--tipo', 'semanas', '--desde', lunes[0]!, '--hasta', domingo, '--meta', s.url, ...c.extra, ...comun);
        assert.equal(t.codigo, 0, `semana ${i + 1}: ${t.salida}`);
        const p = await m.corre('anuncios-pide', '--inquilino', SANDBOX.espacio, '--skill', 'propuestas', '--lotes', loteDe(t.salida));
        assert.equal(p.codigo, 0, `semana ${i + 1}: ${p.salida}`);
      }
      const b = await abreBase(m.h.base);
      try {
        const semanas = (await b.almacen.entregas(SANDBOX)).map((e) => e.semana);
        assert.deepEqual(semanas, lunes, 'una entrega por semana, en orden');
      } finally { await b.cierra(); }
    } finally { m.limpia(); }
  });
});
