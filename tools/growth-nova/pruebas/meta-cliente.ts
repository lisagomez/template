/**
 * PRP-026, fase 1: la puerta hacia Meta, contra el Meta simulado en 127.0.0.1. Ninguna prueba sale de loopback.
 *
 * Cada regla con su sabotaje en rojo: solo lectura (un POST, un DELETE, una ruta fuera de la lista, un `fields` que no
 * sale de un `CAMPOS_*`, un parámetro fuera de la lista), hosts cerrados, consultas derivadas de los lectores, versión
 * fijada contra el glosario, `appsecret_proof`, páginas sin `paging` ni token, límites sin bucle, token revocado sin
 * reintento y errores sin el mensaje de Meta.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GLOSARIO } from '../../glosario-meta/dist/index.js';
import { CAMPOS_SEMANA_DE_ANUNCIO, consultaSemanalPorAnuncio, leeSemanasDeAnuncio } from '../dist/cerebro/semanas.js';
import { CAMPOS_COMPONENTES, consultaDeComponente } from '../dist/creativos/componentes.js';
import { CAMPOS_VENTAS_META, consultaDeVentasMeta } from '../dist/creativos/conciliacion.js';
import { CAMPOS_CELDAS, CAMPOS_PRUEBA_AB, consultaDePruebaAB } from '../dist/creativos/estudio-ab.js';
import {
  ConsultaInvalida, FIELDS_PERMITIDOS, HOST_META, huellaDeConsulta, insightsDeConjunto, peticionesDe, VERSION_API, type PeticionDeMeta,
} from '../dist/meta/consultas.js';
import {
  baseMeta, cuentasAlcanzadas, ErrorDeMeta, FueraDeMeta, NoEsLectura, PaginaFuera, permisosConcedidos, pide, trae, urlDe, versionDe, type Fetch,
} from '../dist/meta/cliente.js';
import { CUENTA_SIMULADA, OTRA_CUENTA } from '../dist/laboratorio/meta-simulado.js';
import { CAMPANAS_CLINICA, clinicaPlantada } from '../dist/sinteticos/index.js';
import { conSimulado, CREDENCIALES, esperaAnotada, fetchLocal, SalioDeLoopback, SECRETO_CANARIO, TOKEN_CANARIO } from './_meta.ts';

const SEMANAS = { desde: '2026-09-07', hasta: '2026-10-18' } as const; // seis semanas de la clínica, de lunes a domingo
const semanas = () => peticionesDe('semanas', { cuenta: CUENTA_SIMULADA, periodo: SEMANAS })[0]!;
const ACCIONES = [...new Set(CAMPANAS_CLINICA.map((c) => c.accion))];

test('las consultas salen de consulta*() y de CAMPOS_*: nadie puede pedir lo que el lector rechazaría', () => {
  const pares: [PeticionDeMeta, Record<string, unknown>, readonly string[]][] = [
    [semanas(), consultaSemanalPorAnuncio()[0]!.parametros, CAMPOS_SEMANA_DE_ANUNCIO],
    [peticionesDe('clinica', { cuenta: CUENTA_SIMULADA, periodo: SEMANAS })[0]!, consultaDeVentasMeta()[0]!.parametros, CAMPOS_VENTAS_META],
    [peticionesDe('conciliacion', { cuenta: CUENTA_SIMULADA, periodo: SEMANAS })[0]!, consultaDeVentasMeta()[0]!.parametros, CAMPOS_VENTAS_META],
    [peticionesDe('componentes', { cuenta: CUENTA_SIMULADA, periodo: SEMANAS, dimension: 'title_asset' })[0]!, consultaDeComponente('title_asset').parametros, CAMPOS_COMPONENTES],
    [peticionesDe('prueba_ab', { estudio: '1234567890', periodo: SEMANAS })[0]!, consultaDePruebaAB()[0]!.parametros, CAMPOS_CELDAS],
    [insightsDeConjunto('2345678901', SEMANAS), consultaDePruebaAB()[1]!.parametros, CAMPOS_PRUEBA_AB],
  ];
  for (const [p, declarada, campos] of pares) {
    assert.equal(p.parametros.fields, campos.join(','), p.que);
    for (const [k, x] of Object.entries(declarada)) assert.equal(p.parametros[k], String(x), `${p.que}: ${k}`);
    const extra = Object.keys(p.parametros).filter((k) => !(k in declarada) && k !== 'time_range');
    assert.deepEqual(extra, [], `${p.que}: parámetros que la consulta declarada no tiene`);
  }
  for (const campos of [CAMPOS_SEMANA_DE_ANUNCIO, CAMPOS_COMPONENTES, CAMPOS_VENTAS_META, CAMPOS_PRUEBA_AB, CAMPOS_CELDAS]) assert.ok(FIELDS_PERMITIDOS.has(campos.join(',')));
  assert.equal(JSON.parse(semanas().parametros.time_range!).since, SEMANAS.desde, 'el periodo va explícito');
  // Contraprueba: un fields con una columna que ningún lector declara no se puede pedir.
  assert.throws(() => urlDe(HOST_META, 'GET', `/${CUENTA_SIMULADA}/insights`, { ...semanas().parametros, fields: `${CAMPOS_SEMANA_DE_ANUNCIO.join(',')},cpm` }), NoEsLectura);
});

test('con semanas, el periodo va de lunes a domingo; sin periodo o con uno al revés no hay consulta', () => {
  assert.throws(() => peticionesDe('semanas', { cuenta: CUENTA_SIMULADA, periodo: { desde: '2026-09-08', hasta: '2026-10-18' } }), ConsultaInvalida);
  assert.throws(() => peticionesDe('semanas', { cuenta: CUENTA_SIMULADA, periodo: { desde: '2026-09-07', hasta: '2026-10-17' } }), ConsultaInvalida);
  assert.throws(() => peticionesDe('clinica', { cuenta: CUENTA_SIMULADA, periodo: { desde: '2026-10-18', hasta: '2026-09-07' } }), ConsultaInvalida);
  assert.throws(() => peticionesDe('clinica', { cuenta: CUENTA_SIMULADA, periodo: { desde: '2026-02-30', hasta: '2026-03-01' } }), ConsultaInvalida);
  assert.throws(() => peticionesDe('clinica', { cuenta: '100000000000001', periodo: SEMANAS }), ConsultaInvalida, 'la cuenta va como act_<número>');
  assert.doesNotThrow(() => peticionesDe('clinica', { cuenta: CUENTA_SIMULADA, periodo: { desde: '2026-09-08', hasta: '2026-09-10' } }), 'por día no exige lunes');
});

test('la versión va fijada y es la que el glosario registra para los campos que se piden (contraprueba: otra versión choca)', () => {
  const versionDe = new Map(GLOSARIO.filter((e) => e.campoMeta).map((e) => [e.campoMeta!, e.vigencia.versionApi]));
  const pedidos = [...new Set([...FIELDS_PERMITIDOS].flatMap((f) => f.split(',')))].filter((c) => versionDe.has(c));
  const choques = (v: string) => pedidos.filter((c) => versionDe.get(c) !== v);
  assert.ok(pedidos.length >= 9, `se comparan ${pedidos.length} campos con el glosario`);
  assert.deepEqual(choques(VERSION_API), []);
  assert.ok(choques('v26.0').length > 0, 'contraprueba: con otra versión, los campos chocan');
  const u = urlDe(HOST_META, 'GET', semanas().ruta, semanas().parametros);
  assert.ok(u.pathname.startsWith(`/${VERSION_API}/`), 'la URL lleva la versión aunque la ruta no la diga');
  assert.throws(() => urlDe(HOST_META, 'GET', `/v26.0/${CUENTA_SIMULADA}/insights`, semanas().parametros), NoEsLectura, 'otra versión no está en la lista');
});

test('solo lectura y lista cerrada: lo demás se rechaza sin abrir conexión (sabotajes en rojo)', async () => {
  let llamadas = 0;
  const espia: Fetch = (u, i) => { llamadas++; return fetchLocal(u, i); };
  const p = semanas(), base = 'http://127.0.0.1:9';
  const sabotajes: [string, string, Record<string, string>][] = [
    ['POST', p.ruta, p.parametros],
    ['DELETE', p.ruta, p.parametros],
    ['GET', `/${CUENTA_SIMULADA}/ads`, { fields: 'id' }],
    ['GET', `/${CUENTA_SIMULADA}/campaigns`, { fields: 'id' }],
    ['GET', p.ruta, { ...p.parametros, fields: 'spend,impressions' }],
    ['GET', p.ruta, { ...p.parametros, access_token: TOKEN_CANARIO }],
    ['GET', p.ruta, { ...p.parametros, action_attribution_windows: '["7d_click"]' }],
    ['GET', p.ruta, { level: 'ad', time_increment: '7' }],
  ];
  for (const [metodo, ruta, parametros] of sabotajes) {
    await assert.rejects(pide(espia, base, CREDENCIALES, metodo, ruta, parametros), NoEsLectura, `${metodo} ${ruta}`);
  }
  assert.equal(llamadas, 0, 'ningún sabotaje llegó a abrir conexión');
  await assert.rejects(pide(espia, base, CREDENCIALES, 'GET', p.ruta, p.parametros), TypeError, 'control: una petición buena sí sale (y aquí no hay nadie en el puerto 9)');
  assert.equal(llamadas, 1);
  const mensaje = (() => { try { urlDe(base, 'GET', `/${CUENTA_SIMULADA}/ads`, {}); return ''; } catch (e) { return (e as Error).message; } })();
  assert.ok(!mensaje.includes(CUENTA_SIMULADA.slice(4)), 'el error no repite el id de la cuenta');
});

test('hosts cerrados: Meta o 127.0.0.1 con puerto, sin ruta, credenciales ni consulta', () => {
  assert.equal(baseMeta(HOST_META), HOST_META);
  assert.equal(baseMeta(`${HOST_META}/`), HOST_META);
  assert.equal(baseMeta('http://127.0.0.1:4321'), 'http://127.0.0.1:4321');
  for (const malo of ['http://graph.facebook.com', 'https://graph.facebook.com.evil.example', 'https://evil.example', 'https://127.0.0.1:4321', 'http://localhost:4321', 'http://127.0.0.1',
    'http://127.0.0.2:4321', 'https://user:pass@graph.facebook.com', 'https://graph.facebook.com/v27.0', 'https://graph.facebook.com/?access_token=x', 'no es url']) {
    assert.throws(() => baseMeta(malo), FueraDeMeta, malo);
  }
  const m = (() => { try { baseMeta('https://evil.example/v27.0/act_1?access_token=x'); return ''; } catch (e) { return (e as Error).message; } })();
  assert.ok(!m.includes('access_token') && !m.includes('/v27.0'), 'el error no repite la ruta ni la consulta');
});

test('ninguna prueba sale de 127.0.0.1 (contraprueba: el host real en una prueba la detiene antes de conectar)', async () => {
  await assert.rejects(pide(fetchLocal, HOST_META, CREDENCIALES, 'GET', semanas().ruta, semanas().parametros), SalioDeLoopback);
  await assert.rejects(trae(fetchLocal, HOST_META, CREDENCIALES, semanas()), SalioDeLoopback, 'trae no lo convierte en un fallo temporal ni lo reintenta');
});

test('trae página por página: las páginas no llevan paging ni el token, y el lector de semanas las lee tal cual', async () => {
  await conSimulado({}, async (m) => {
    const urls: string[] = [];
    const espia: Fetch = (u, i) => { urls.push(u.toString()); return fetchLocal(u, i); };
    const t = await trae(espia, m.url, CREDENCIALES, semanas(), { porPagina: 7 });
    assert.ok(urls.length > 1 && urls.every((x) => !x.includes(TOKEN_CANARIO) && !x.includes('access_token')), 'el token va en la cabecera, nunca en la URL que sale');
    const esperadas = clinicaPlantada({ semilla: 7, semanas: 6 }).semanal.data;
    assert.ok(t.paginas.length > 1, `${t.paginas.length} páginas`);
    assert.equal(t.llamadas, t.paginas.length);
    assert.deepEqual(t.paginas.flatMap((p) => p.data), esperadas.map((f) => Object.fromEntries(Object.entries(f).filter(([k]) => (CAMPOS_SEMANA_DE_ANUNCIO as readonly string[]).includes(k)))));
    for (const p of t.paginas) assert.deepEqual(Object.keys(p), ['data']);
    const bytes = JSON.stringify(t);
    for (const fuga of [TOKEN_CANARIO, SECRETO_CANARIO, 'paging', 'access_token', 'appsecret_proof']) assert.ok(!bytes.includes(fuga), `lo traído no lleva ${fuga}`);
    assert.equal(t.versionServida, VERSION_API);
    assert.equal(t.uso.insightsApp, 1);
    assert.equal(t.uso.insightsCuenta, 2);
    // Como la sandbox a un usuario del sistema (evidencia/sandbox-meta.json): el uso del negocio llega, el de la app no.
    assert.equal(t.uso.negocio, 1, 'Insights trae x-business-use-case-usage');
    assert.equal(t.uso.app, null, 'Insights no trae x-app-usage');
    assert.equal(t.uso.recuperaEnSegundos, 0);
    assert.ok(m.llamadas.every((l) => l.conToken && l.conPrueba && l.metodo === 'GET'), 'cada llamada lleva token y appsecret_proof');
    assert.ok(m.llamadas.every((l) => !l.tokenEnUrl), 'Meta tampoco lo vio en la URL');
    assert.ok(m.llamadas.slice(1).every((l) => l.parametros.after && !('access_token' in l.parametros)), 'la página siguiente se pide con el cursor, no con la URL de Meta');
    assert.equal(leeSemanasDeAnuncio(t.paginas, ACCIONES).length, esperadas.length, 'el lector de semanas acepta las páginas');
  });
});

test('appsecret_proof en cada llamada (contraprueba: sin la prueba, o con la de otro secreto, Meta no responde)', async () => {
  await conSimulado({}, async (m) => {
    const sinPrueba: Fetch = (u, i) => { const v = new URL(u); v.searchParams.delete('appsecret_proof'); return fetchLocal(v, i); };
    await assert.rejects(trae(sinPrueba, m.url, CREDENCIALES, semanas()), (e: unknown) => e instanceof ErrorDeMeta && e.estado === 400 && e.codigo === 100);
    await assert.rejects(trae(fetchLocal, m.url, { ...CREDENCIALES, secretoApp: 'otro' }, semanas()), (e: unknown) => e instanceof ErrorDeMeta && e.codigo === 100);
    assert.ok(m.llamadas.every((l) => !l.conPrueba));
  });
});

test('permisos concedidos y cuentas alcanzadas, como los dice Meta (un permiso o una cuenta de más se ven)', async () => {
  await conSimulado({}, async (m) => {
    assert.deepEqual(await permisosConcedidos(fetchLocal, m.url, CREDENCIALES), { permisos: ['ads_read', 'public_profile'], versionServida: VERSION_API }, 'los rechazados no cuentan; public_profile lo agrega Meta');
    assert.deepEqual(await cuentasAlcanzadas(fetchLocal, m.url, CREDENCIALES), { cuentas: [CUENTA_SIMULADA], versionServida: VERSION_API });
  });
  await conSimulado({ casos: ['permiso-de-mas', 'dos-cuentas'] }, async (m) => {
    assert.deepEqual((await permisosConcedidos(fetchLocal, m.url, CREDENCIALES)).permisos, ['ads_management', 'ads_read', 'public_profile']);
    assert.deepEqual((await cuentasAlcanzadas(fetchLocal, m.url, CREDENCIALES)).cuentas, [CUENTA_SIMULADA, OTRA_CUENTA]);
  });
});

test('la página siguiente hacia otro host u otra ruta no se pide, ni una paginación sin fin, ni una redirección', async () => {
  for (const [caso, motivo] of [['pagina-a-otro-host', /otro host/], ['pagina-a-otra-ruta', /otra ruta/], ['sin-fin', /repite un cursor/]] as const) {
    await conSimulado({ casos: [caso] }, async (m) => {
      await assert.rejects(trae(fetchLocal, m.url, CREDENCIALES, semanas(), { porPagina: 7 }), (e: unknown) => e instanceof PaginaFuera && motivo.test(e.message), caso);
      assert.ok(m.llamadas.length <= 2, `${caso}: ${m.llamadas.length} llamadas`);
    });
  }
  await conSimulado({ casos: ['redireccion'] }, async (m) => {
    await assert.rejects(trae(fetchLocal, m.url, CREDENCIALES, semanas()), (e: unknown) => e instanceof ErrorDeMeta && e.clase === 'redireccion');
    assert.equal(m.llamadas.length, 1, 'no se reintenta ni se sigue');
  });
});

test('límites: un bloqueo de 300 s no se espera ni se vuelve bucle; uno corto se espera una vez; un token revocado no se reintenta', async () => {
  const largo = esperaAnotada();
  await conSimulado({ casos: ['limite'] }, async (m) => {
    await assert.rejects(trae(fetchLocal, m.url, CREDENCIALES, semanas(), { espera: largo.espera }), (e: unknown) => e instanceof ErrorDeMeta && e.clase === 'limite' && e.esperaSegundos === 300 && /5 min/.test(e.message));
    assert.equal(m.llamadas.length, 1);
    assert.deepEqual(largo.pedidas, []);
  });
  const corto = esperaAnotada();
  await conSimulado({ casos: ['limite-corto'] }, async (m) => {
    const t = await trae(fetchLocal, m.url, CREDENCIALES, semanas(), { espera: corto.espera, porPagina: 500 });
    assert.deepEqual(corto.pedidas, [2000]);
    assert.equal(t.llamadas, 2);
  });
  const revocado = esperaAnotada();
  await conSimulado({ casos: ['token-revocado'] }, async (m) => {
    await assert.rejects(trae(fetchLocal, m.url, CREDENCIALES, semanas(), { espera: revocado.espera }), (e: unknown) => e instanceof ErrorDeMeta && e.clase === 'token' && /reconectar/.test(e.message));
    assert.equal(m.llamadas.length, 1);
    assert.deepEqual(revocado.pedidas, []);
  });
  const temporal = esperaAnotada();
  await conSimulado({ casos: ['temporal'] }, async (m) => {
    const t = await trae(fetchLocal, m.url, CREDENCIALES, semanas(), { espera: temporal.espera, porPagina: 500 });
    assert.deepEqual(temporal.pedidas, [1000], 'un fallo temporal se reintenta una vez');
    assert.ok(t.paginas.length >= 1);
    assert.equal(m.llamadas.length, 2);
  });
});

test('el tope de reintentos: un fallo que no se repone, de Meta o de la red, da exactamente reintentos + 1 llamadas (revisor fresco, S50 y S51)', async () => {
  const meta = esperaAnotada();
  await conSimulado({ casos: ['temporal-siempre'] }, async (m) => {
    await assert.rejects(trae(fetchLocal, m.url, CREDENCIALES, semanas(), { espera: meta.espera }), (e: unknown) => e instanceof ErrorDeMeta && e.clase === 'temporal' && e.estado === 500);
    assert.equal(m.llamadas.length, 3, 'dos reintentos por omisión, no más');
    assert.deepEqual(meta.pedidas, [1000, 2000]);
  });
  // La red caída: `fetch` lanza TypeError. Pasadas 10 llamadas lanza otra cosa, para que un bucle sin tope salga en rojo y no cuelgue.
  const red = esperaAnotada();
  let llamadas = 0;
  const caida: Fetch = () => { llamadas++; return Promise.reject(llamadas > 10 ? new Error('sin tope: bucle') : new TypeError('fetch failed')); };
  await assert.rejects(trae(caida, HOST_META, CREDENCIALES, semanas(), { espera: red.espera }), (e: unknown) => e instanceof ErrorDeMeta && e.clase === 'temporal' && e.estado === 0);
  assert.equal(llamadas, 3);
  assert.deepEqual(red.pedidas, [1000, 2000]);
  llamadas = 0;
  await assert.rejects(trae(caida, HOST_META, CREDENCIALES, semanas(), { espera: red.espera, reintentos: 0 }), ErrorDeMeta);
  assert.equal(llamadas, 1, 'contraprueba: con cero reintentos, una sola llamada');
});

test('demasiado para una sola llamada (100/1504018, 2/1504038, 100/1487534): no se reintenta y pide un periodo más corto (contraprueba: sin subcódigo, el 2 se reintenta y el 100 es una consulta rechazada)', async () => {
  const responde = (estado: number, code: number, sub?: number): Fetch => async () =>
    new Response(JSON.stringify({ error: { message: 'mensaje de Meta', type: 'OAuthException', code, ...(sub ? { error_subcode: sub } : {}) } }), { status: estado });
  for (const [estado, code, sub] of [[400, 100, 1504018], [500, 2, 1504038], [400, 100, 1487534]] as const) {
    let llamadas = 0;
    const f = responde(estado, code, sub);
    const cuenta: Fetch = (...a) => { llamadas++; return f(...a); };
    const e = esperaAnotada();
    await assert.rejects(trae(cuenta, HOST_META, CREDENCIALES, semanas(), { espera: e.espera }),
      (x: unknown) => x instanceof ErrorDeMeta && x.clase === 'demasiado' && x.subcodigo === sub && /periodo más corto/.test(x.message) && !x.message.includes('mensaje de Meta'), `${code}/${sub}`);
    assert.equal(llamadas, 1, `${code}/${sub}: una sola llamada, sin reintento`);
    assert.deepEqual(e.pedidas, []);
  }
  let llamadas = 0;
  const sinSub = responde(500, 2);
  const e = esperaAnotada();
  await assert.rejects(trae((...a) => { llamadas++; return sinSub(...a); }, HOST_META, CREDENCIALES, semanas(), { espera: e.espera }), (x: unknown) => x instanceof ErrorDeMeta && x.clase === 'temporal');
  assert.equal(llamadas, 3, 'contraprueba: el 2 sin subcódigo sigue siendo temporal y se reintenta');
  await assert.rejects(trae(responde(400, 100), HOST_META, CREDENCIALES, semanas(), { espera: e.espera }), (x: unknown) => x instanceof ErrorDeMeta && x.clase === 'consulta');
});

test('la versión que dice Meta se valida: sin la cabecera, «no se puede saber»; algo que no es una versión, «no-reconocida» (revisor fresco, S18 y hallazgo 14)', async () => {
  const h = (v?: string) => new Headers(v === undefined ? {} : { 'facebook-api-version': v });
  assert.equal(versionDe(h()), null);
  assert.equal(versionDe(h('v27.0')), 'v27.0');
  for (const rara of ['v27.0 (texto de fuera)', 'v27', '27.0', 'v27.0,v28.0', '<script>']) assert.equal(versionDe(h(rara)), 'no-reconocida', rara);
  await conSimulado({ casos: ['sin-version'] }, async (m) => {
    assert.equal((await trae(fetchLocal, m.url, CREDENCIALES, semanas(), { porPagina: 500 })).versionServida, null);
  });
  await conSimulado({ casos: ['version-rara'] }, async (m) => {
    const t = await trae(fetchLocal, m.url, CREDENCIALES, semanas(), { porPagina: 500 });
    assert.equal(t.versionServida, 'no-reconocida');
    assert.ok(!JSON.stringify(t).includes('texto de fuera'), 'el texto de fuera no entra a lo traído');
  });
});

test('los errores no llevan el mensaje de Meta ni el token, y la versión servida distinta se ve', async () => {
  await conSimulado({ casos: ['token-revocado'] }, async (m) => {
    const e = await trae(fetchLocal, m.url, CREDENCIALES, semanas()).then(() => null, (x: unknown) => x as Error);
    assert.ok(e && !e.message.includes('mensaje del simulado') && !e.message.includes(TOKEN_CANARIO) && !e.message.includes(m.url));
  });
  await conSimulado({ casos: ['version-distinta'] }, async (m) => {
    assert.equal((await trae(fetchLocal, m.url, CREDENCIALES, semanas())).versionServida, 'v28.0');
  });
  await conSimulado({ casos: ['cuenta-vacia'] }, async (m) => {
    assert.deepEqual((await trae(fetchLocal, m.url, CREDENCIALES, semanas())).paginas, [{ data: [] }]);
  });
  await conSimulado({ casos: ['campo-de-mas'] }, async (m) => {
    const t = await trae(fetchLocal, m.url, CREDENCIALES, semanas());
    assert.throws(() => leeSemanasDeAnuncio(t.paginas, ACCIONES), /campos que la consulta no pide/, 'RF-123: el lector detiene la columna sin pedir');
  });
  await conSimulado({ cuenta: OTRA_CUENTA }, async (m) => {
    await assert.rejects(trae(fetchLocal, m.url, CREDENCIALES, semanas()), (e: unknown) => e instanceof ErrorDeMeta && e.clase === 'consulta', 'una cuenta que el token no alcanza');
  });
});

test('la huella de la consulta no lleva el id de la cuenta y cambia con el periodo', () => {
  const a = huellaDeConsulta(semanas());
  assert.equal(a, huellaDeConsulta(peticionesDe('semanas', { cuenta: OTRA_CUENTA, periodo: SEMANAS })[0]!));
  assert.notEqual(a, huellaDeConsulta(peticionesDe('semanas', { cuenta: CUENTA_SIMULADA, periodo: { desde: SEMANAS.desde, hasta: '2026-10-11' } })[0]!));
  assert.ok(!a.includes(CUENTA_SIMULADA.slice(4)));
});
