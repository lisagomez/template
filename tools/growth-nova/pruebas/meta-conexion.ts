/**
 * PRP-026, fase 2: conectar y desconectar un workspace ficticio, contra el Meta simulado. Ninguna prueba sale de
 * 127.0.0.1 y el token es un canario: no puede aparecer en pantalla, en las trazas, en la base (WAL incluido) ni en el
 * detalle de un error. Cada regla con su contraprueba.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chmodSync, existsSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PGlite } from '@electric-sql/pglite';
import { enInquilino } from '../../trio/dist/pglite/index.js';
import { abreBase, aplicaMigracion, AlmacenDeConexiones } from '../dist/pglite/index.js';
import { huellaTexto } from '../dist/comun/huella.js';
import { credencialesVigentes, SOLO_FICTICIOS_META } from '../dist/laboratorio/meta-cli.js';
import { CUENTA_SIMULADA, OTRA_CUENTA } from '../dist/laboratorio/meta-simulado.js';
import { compara, IMPLICITOS_DE_META, PERMISOS_DECLARABLES, permisosDeclarados } from '../dist/meta/permisos.js';
import { CONTRATO_GROWTH_NOVA } from '../dist/index.js';
import { HOST_META } from '../dist/meta/consultas.js';
import { conSimulado, mundoMeta, SANDBOX, SECRETO_CANARIO, TOKEN_CANARIO, VECINO } from './_meta.ts';

const conecta = (m: ReturnType<typeof mundoMeta>, url: string, ...extra: string[]) =>
  m.corre('anuncios-conecta', '--inquilino', SANDBOX.espacio, '--cuenta', CUENTA_SIMULADA, '--persona', 'laboratorio', '--meta', url, ...extra);
const aplica = ['--aplicar', '--confirmada-por', 'duena'];
const ID_CUENTA = CUENTA_SIMULADA.slice(4);

/** Una búsqueda propia, aparte del código: en qué archivos de `dir` aparece el texto. */
function dondeAparece(dir: string, texto: string): string[] {
  if (!existsSync(dir)) return [];
  const aguja = Buffer.from(texto, 'utf8');
  return readdirSync(dir, { recursive: true, withFileTypes: true }).filter((d) => d.isFile())
    .map((d) => join(d.parentPath, d.name)).filter((f) => readFileSync(f).includes(aguja)).map((f) => f.slice(dir.length + 1));
}

test('en seco dice qué comprobaría y cómo guardar el token, sin llamar a Meta ni mostrar el secreto', async () => {
  const m = mundoMeta();
  try {
    await conSimulado({}, async (s) => {
      const sinNada = await conecta(m, s.url);
      assert.equal(sinNada.codigo, 0, sinNada.salida);
      assert.match(sinNada.salida, /EN SECO/);
      assert.match(sinNada.salida, /token\s+ausente/);
      assert.match(sinNada.salida, /umask 077\n.*\n.*sandbox-meta"\n.*mkdir -p "\$D"\n\s+read -rsp 'Token: ' T\n/, 'dice cómo guardarlo sin pasar por el chat, y read cierra el paso 1');
      assert.match(sinNada.salida, /printf %s "\$T" > "\$D\/meta\.token"; echo " \$\{#T\}"; unset T/);
      assert.match(sinNada.salida, /printf %s "\$T" > "\$S\/meta-app\.secreto"/, 'y el secreto de la app');
      assert.ok(!sinNada.salida.includes('GROWTH_NOVA_HOME'), 'no depende de una variable que la otra terminal puede no tener');
      const comandos = sinNada.salida.split('\n').filter((l) => /^ {7}\S/.test(l));
      assert.ok(comandos.length >= 9, comandos.join('\n'));
      for (const l of comandos) assert.ok(l.trim().length <= 72, `línea corta, que no se parta al pegarla: ${l.trim()}`);
      m.guardaAmbos();
      const conTodo = await conecta(m, s.url);
      assert.match(conTodo.salida, new RegExp(`token\\s+presente \\(${TOKEN_CANARIO.length} caracteres\\)`));
      assert.match(conTodo.salida, new RegExp(`secreto app\\s+presente \\(${SECRETO_CANARIO.length} caracteres\\)`));
      for (const fuga of [TOKEN_CANARIO, SECRETO_CANARIO, TOKEN_CANARIO.slice(0, 8), ID_CUENTA]) assert.ok(!conTodo.salida.includes(fuga), 'el seco no muestra el secreto, un prefijo ni la cuenta');
      assert.equal(s.llamadas.length, 0, 'el seco no llama a Meta');
    });
  } finally { m.limpia(); }
});

test('conectar comprueba contra Meta y anota la huella del token, nunca el token; una segunda conexión vigente no entra', async () => {
  const m = mundoMeta();
  try {
    m.guardaAmbos();
    await conSimulado({}, async (s) => {
      const r = await conecta(m, s.url, ...aplica);
      assert.equal(r.codigo, 0, r.salida);
      assert.match(r.salida, /Conectado sandbox-meta: C-[0-9a-f]{12} · permisos: exactos · cuentas: 1 · versión v27\.0/);
      assert.ok(!r.salida.includes(ID_CUENTA) && !r.salida.includes(TOKEN_CANARIO));
      assert.deepEqual(s.llamadas.map((l) => l.ruta), ['/v27.0/me/permissions', '/v27.0/me/adaccounts']);
      const otra = await conecta(m, s.url, ...aplica);
      assert.equal(otra.codigo, 1);
      assert.match(otra.salida, /ya tiene una conexión vigente/);
    });
    const b = await abreBase(m.h.base);
    try {
      const v = await b.conexiones.vigente(SANDBOX);
      assert.equal(v?.huellaToken, huellaTexto(TOKEN_CANARIO));
      assert.equal(v?.cuenta, CUENTA_SIMULADA);
      assert.deepEqual(v?.permisos, ['ads_read']);
      assert.equal(v?.confirmadaPor, 'duena');
    } finally { await b.cierra(); }
  } finally { m.limpia(); }
});

test('un workspace real no conecta, aunque esté registrado; uno de la carpeta que se diga ficticio tampoco (revisor fresco, hallazgo 9; contraprueba: el del repo, sí)', async () => {
  const m = mundoMeta();
  try {
    await m.corre('anuncios-vencidos'); // crea las carpetas
    const plantilla = JSON.parse(readFileSync(fileURLToPath(new URL('../datos/inquilinos/agencia-lumbre.json', import.meta.url)), 'utf8')) as Record<string, unknown>;
    const ws = (id: string, ficticio: boolean, clienteFicticio: boolean) =>
      writeFileSync(join(m.h.inquilinos, `${id}.json`), JSON.stringify({ ...plantilla, id, agencia: 'agencia-real', ficticio, cliente: { id: `cl-${id}`, nombre: 'Cliente', ficticio: clienteFicticio } }));
    ws('ws-real', false, false);
    ws('ws-cliente-real', true, false);
    ws('ws-ficticio', true, true);
    for (const id of ['ws-real', 'ws-cliente-real', 'ws-ficticio']) m.guardaAmbos({ agencia: 'agencia-real', espacio: id });
    await conSimulado({}, async (s) => {
      // `ws-ficticio` dice ficticio en los dos niveles, pero vive en la carpeta del laboratorio: esa bandera no la revisa nadie.
      for (const id of ['ws-real', 'ws-cliente-real', 'ws-ficticio']) {
        const r = await m.corre('anuncios-conecta', '--inquilino', id, '--cuenta', CUENTA_SIMULADA, '--persona', 'laboratorio', '--meta', s.url, ...aplica);
        assert.equal(r.codigo, 1, id);
        assert.equal(r.salida, SOLO_FICTICIOS_META, id);
        const t = await m.corre('anuncios-trae', '--inquilino', id, '--tipo', 'semanas', '--desde', '2026-09-07', '--hasta', '2026-09-13', '--meta', s.url, '--accion', 'lead', '--plazo-dias', '30', '--persona', 'laboratorio');
        assert.equal(t.salida, SOLO_FICTICIOS_META, `${id}: tampoco trae`);
      }
      assert.equal(s.llamadas.length, 0, 'ninguno llega a llamar a Meta');
      m.guardaAmbos();
      const f = await m.corre('anuncios-conecta', '--inquilino', SANDBOX.espacio, '--cuenta', CUENTA_SIMULADA, '--persona', 'laboratorio', '--meta', s.url, ...aplica);
      assert.equal(f.codigo, 0, `contraprueba: el del repo conecta: ${f.salida}`);
    });
  } finally { m.limpia(); }
});

test('un permiso o una cuenta de más no conectan, y la pantalla cuenta sin nombrar (contraprueba: con lo exacto, sí)', async () => {
  const m = mundoMeta();
  try {
    m.guardaAmbos();
    for (const [opciones, esperado] of [
      [{ casos: ['permiso-de-mas'] }, /permisos: sobran 1 · cuentas: 1/],
      [{ casos: ['dos-cuentas'] }, /permisos: exactos · cuentas: 2/],
      [{ permisos: [] }, /permisos: faltan 1/],
      [{ casos: ['version-distinta'] }, /version-servida-distinta/],
    ] as const) {
      await conSimulado(opciones, async (s) => {
        const r = await conecta(m, s.url, ...aplica);
        assert.equal(r.codigo, 1, r.salida);
        assert.match(r.salida, esperado);
        for (const nombre of ['ads_management', OTRA_CUENTA, OTRA_CUENTA.slice(4), ID_CUENTA]) assert.ok(!r.salida.includes(nombre), `no nombra ${nombre}`);
      });
    }
    await conSimulado({ cuenta: OTRA_CUENTA }, async (s) => {
      const r = await conecta(m, s.url, ...aplica);
      assert.match(r.salida, /cuentas: 1, ninguna es la declarada/);
    });
    const b = await abreBase(m.h.base);
    try { assert.equal(await b.conexiones.vigente(SANDBOX), null, 'nada quedó anotado'); } finally { await b.cierra(); }
    await conSimulado({}, async (s) => {
      const r = await conecta(m, s.url, ...aplica);
      assert.equal(r.codigo, 0, `contraprueba: con lo exacto, conecta: ${r.salida}`);
    });
  } finally { m.limpia(); }
});

test('H10: ads_management ya no se declara, y concedido de más no conecta (contraprueba: ads_read exacto, sí)', async () => {
  assert.deepEqual([...PERMISOS_DECLARABLES], ['ads_read'], 'solo lectura: la fase 4 midió que la sandbox no lo exige');
  for (const texto of ['ads_management', 'ads_read,ads_management']) assert.equal(permisosDeclarados(texto), null, texto);
  assert.deepEqual(permisosDeclarados('ads_read'), ['ads_read']);
  const entrada = CONTRATO_GROWTH_NOVA.herramientas.find((h) => h.nombre === 'anuncios_conecta')?.entrada;
  const pedido = (permisos: string[]) => ({ inquilino: SANDBOX.espacio, cuenta: CUENTA_SIMULADA, persona: 'laboratorio', permisos });
  assert.equal(entrada?.safeParse(pedido(['ads_management'])).success, false, 'el contrato tampoco lo admite');
  assert.equal(entrada?.safeParse(pedido(['ads_read'])).success, true, 'contraprueba del contrato');
  const m = mundoMeta();
  try {
    m.guardaAmbos();
    await conSimulado({ permisos: ['ads_read', 'ads_management'] }, async (s) => {
      for (const declarados of ['ads_management,ads_read', 'ads_management']) {
        const r = await conecta(m, s.url, '--permisos', declarados, ...aplica);
        assert.equal(r.codigo, 2, r.salida);
        assert.match(r.salida, /--permisos solo admite ads_read/);
      }
      assert.equal(s.llamadas.length, 0, 'declararlo no llega a Meta');
      const r = await conecta(m, s.url, ...aplica);
      assert.equal(r.codigo, 1, r.salida);
      assert.match(r.salida, /permisos: sobran 1/);
      assert.ok(!r.salida.includes('ads_management'), 'cuenta sin nombrar');
    });
    const b = await abreBase(m.h.base);
    try { assert.equal(await b.conexiones.vigente(SANDBOX), null, 'nada quedó anotado'); } finally { await b.cierra(); }
    await conSimulado({}, async (s) => {
      const r = await conecta(m, s.url, '--permisos', 'ads_read', ...aplica);
      assert.equal(r.codigo, 0, `contraprueba: ads_read exacto conecta: ${r.salida}`);
    });
  } finally { m.limpia(); }
});

test('public_profile, que Meta agrega a todo token, no cuenta de más; es la única excepción y no sustituye a ads_read', () => {
  const c = CUENTA_SIMULADA;
  assert.deepEqual([...IMPLICITOS_DE_META], ['public_profile'], 'una sola excepción, con nombre');
  assert.equal(compara(['ads_read'], ['ads_read', 'public_profile'], c, [c]).ok, true, 'medido en la fase 4: ads_read + public_profile conecta');
  assert.equal(compara(['ads_read'], ['ads_read'], c, [c]).ok, true, 'sin public_profile, también');
  for (const otro of ['ads_management', 'business_management', 'pages_show_list', 'email']) {
    const x = compara(['ads_read'], ['ads_read', 'public_profile', otro], c, [c]);
    assert.equal(x.ok, false, `contraprueba: ${otro} sigue sin conectar`);
    assert.equal(x.sobranPermisos, 1, otro);
  }
  const solo = compara(['ads_read'], ['public_profile'], c, [c]);
  assert.equal(solo.ok, false, 'public_profile no reemplaza a ads_read');
  assert.equal(solo.faltanPermisos, 1);
});

test('el secreto solo se lee de un archivo 600 propio: ni argumento, ni entorno, ni archivo abierto, ni enlace', async () => {
  const m = mundoMeta();
  const antes = process.env.META_ACCESS_TOKEN;
  try {
    await conSimulado({}, async (s) => {
      for (const arg of ['--token', '--access-token', '--secreto', '--app-secret']) {
        const r = await conecta(m, s.url, arg, TOKEN_CANARIO, ...aplica);
        assert.equal(r.codigo, 2, arg);
        assert.ok(!r.salida.includes(TOKEN_CANARIO));
      }
      process.env.META_ACCESS_TOKEN = TOKEN_CANARIO;
      const delEntorno = await conecta(m, s.url, ...aplica);
      assert.match(delEntorno.salida, /no hay el token/, 'la variable de entorno no se lee');
      const { token } = m.guardaAmbos();
      chmodSync(token, 0o644);
      assert.match((await conecta(m, s.url, ...aplica)).salida, /permisos son 644, más abiertos que 600/);
      chmodSync(token, 0o600);
      chmodSync(join(m.h.secretos, SANDBOX.agencia), 0o755);
      assert.match((await conecta(m, s.url, ...aplica)).salida, /la carpeta agencia-lumbre tiene permisos 755/);
      chmodSync(join(m.h.secretos, SANDBOX.agencia), 0o700);
      rmSync(token);
      const fuera = join(m.home, 'otro-token');
      writeFileSync(fuera, TOKEN_CANARIO, { mode: 0o600 });
      symlinkSync(fuera, token);
      assert.match((await conecta(m, s.url, ...aplica)).salida, /enlace simbólico/);
      rmSync(token);
      m.guarda(SANDBOX, 'token', 'corto');
      assert.match((await conecta(m, s.url, ...aplica)).salida, /no tiene la forma de un secreto/);
      assert.equal(s.llamadas.length, 0, 'ningún intento inseguro llegó a Meta');
      m.guardaAmbos();
      assert.equal((await conecta(m, s.url, ...aplica)).codigo, 0, 'contraprueba: con el archivo bien, conecta');
    });
  } finally {
    if (antes === undefined) delete process.env.META_ACCESS_TOKEN; else process.env.META_ACCESS_TOKEN = antes;
    m.limpia();
  }
});

test('el canario del token no sale: ni en pantalla, ni en las trazas, ni en la base con su WAL, ni en los errores', async () => {
  const m = mundoMeta();
  try {
    m.guardaAmbos();
    const salidas: string[] = [];
    await conSimulado({}, async (s) => {
      salidas.push((await conecta(m, s.url)).salida, (await conecta(m, s.url, ...aplica)).salida);
    });
    await conSimulado({ casos: ['token-revocado'] }, async (s) => {
      // Otro workspace ficticio para provocar un error de Meta con el token canario.
      m.guardaAmbos(VECINO);
      salidas.push((await m.corre('anuncios-conecta', '--inquilino', VECINO.espacio, '--cuenta', CUENTA_SIMULADA, '--persona', 'laboratorio', '--meta', s.url, ...aplica)).salida);
    });
    salidas.push((await m.corre('anuncios-desconecta', '--inquilino', SANDBOX.espacio, '--persona', 'laboratorio')).salida);
    salidas.push((await m.corre('anuncios-desconecta', '--inquilino', SANDBOX.espacio, '--persona', 'laboratorio', ...aplica)).salida);
    assert.match(salidas[2]!, /no conecta: Meta respondió 400 \(código 190\/458\)/);
    for (const x of salidas) for (const fuga of [TOKEN_CANARIO, SECRETO_CANARIO, ID_CUENTA]) assert.ok(!x.includes(fuga), `pantalla: ${x.slice(0, 60)}`);
    for (const dir of [m.h.base, m.h.trazas, m.h.workspaces, m.h.inquilinos]) {
      assert.deepEqual(dondeAparece(dir, TOKEN_CANARIO), [], `el token en ${dir}`);
      assert.deepEqual(dondeAparece(dir, SECRETO_CANARIO), [], `el secreto en ${dir}`);
    }
    assert.deepEqual(dondeAparece(m.h.trazas, ID_CUENTA), [], 'la cuenta no va en las trazas');
    assert.ok(dondeAparece(m.h.base, ID_CUENTA).length > 0, 'contraprueba: la búsqueda no es ciega (la cuenta sí está en la base)');
    assert.ok(dondeAparece(m.h.secretos, TOKEN_CANARIO).length > 0, 'contraprueba: el token del vecino sigue en su archivo');
  } finally { m.limpia(); }
});

test('ni meta/ ni el CLI de Meta tocan el entorno ni lanzan procesos: el token no llega a argv ni a environ', () => {
  const src = fileURLToPath(new URL('../src/', import.meta.url));
  const archivos = [...readdirSync(join(src, 'meta')).map((n) => join(src, 'meta', n)), join(src, 'laboratorio', 'meta-cli.ts')];
  // Con punto, con corchetes o importado de `node:process` (revisor fresco de la fase 5, S65: `process['env']` pasaba).
  const prohibido = /process\s*(?:\.\s*|\[\s*['"`])(?:env|argv)\b|['"](?:node:)?process['"]|child_process|(?<![.\w])(spawn|exec|execFile|execSync|execFileSync)\(/;
  assert.deepEqual(archivos.filter((f) => prohibido.test(readFileSync(f, 'utf8'))).map((f) => f.slice(src.length)), []);
  for (const lectura of ["const t = process.env.META_ACCESS_TOKEN", "const t = process['env']['META_ACCESS_TOKEN']", 'const a = process["argv"]', "import { env } from 'node:process'", "import { argv } from 'process'", 'const t = globalThis.process.env.X']) {
    assert.ok(prohibido.test(lectura), `contraprueba: el patrón ve ${lectura}`);
  }
});

/** La base en memoria con la migración y una conexión de la sandbox. */
async function baseConConexion() {
  const db = new PGlite();
  await aplicaMigracion(db);
  const c = new AlmacenDeConexiones(db);
  await c.anota(SANDBOX, { conexion: 'C-0123456789ab', cuenta: CUENTA_SIMULADA, permisos: ['ads_read'], huellaToken: huellaTexto(TOKEN_CANARIO), versionApi: 'v27.0', conectadaEn: new Date(), conectadaPor: 'laboratorio', confirmadaPor: 'duena', host: HOST_META });
  return { db, c, ajustes: (a: typeof SANDBOX) => ({ 'app.agencia': a.agencia, 'app.espacio': a.espacio }) };
}

test('el agente no lee gn_conexiones: ni una columna (contraprueba: con el permiso concedido, la lee)', async () => {
  const { db, ajustes } = await baseConConexion();
  try {
    await assert.rejects(enInquilino(db, ajustes(SANDBOX), 'growth_nova_analisis', (tx) => tx.query('select cuenta from gn_conexiones')), /permission denied/);
    const r = await db.query<{ n: number }>(`select count(*)::int as n from information_schema.column_privileges where table_name = 'gn_conexiones' and grantee = 'growth_nova_analisis'`);
    assert.equal(r.rows[0]!.n, 0);
    await db.exec('grant select on gn_conexiones to growth_nova_analisis; create policy sabotaje on gn_conexiones for select to growth_nova_analisis using (true);');
    const leida = await enInquilino(db, ajustes(SANDBOX), 'growth_nova_analisis', (tx) => tx.query<{ cuenta: string }>('select cuenta from gn_conexiones'));
    assert.equal(leida.rows[0]?.cuenta, CUENTA_SIMULADA, 'contraprueba: la prueba no es ciega');
  } finally { await db.close(); }
});

test('toda tabla gn_* lleva RLS y FORCE RLS, para que su dueño no la salte donde no sea superusuario (revisor fresco, S59; contraprueba: sin FORCE, se ve)', async () => {
  const { db } = await baseConConexion();
  try {
    const sinForzar = async () => (await db.query<{ relname: string }>(
      `select relname from pg_class where relname like 'gn\\_%' and relkind = 'r' and not (relrowsecurity and relforcerowsecurity) order by relname`)).rows.map((x) => x.relname);
    const n = (await db.query<{ n: number }>(`select count(*)::int as n from pg_class where relname like 'gn\\_%' and relkind = 'r'`)).rows[0]!.n;
    assert.ok(n >= 7, `la consulta mira tablas que existen (${n})`);
    assert.deepEqual(await sinForzar(), []);
    await db.exec('alter table gn_conexiones no force row level security');
    assert.deepEqual(await sinForzar(), ['gn_conexiones'], 'contraprueba: sin FORCE, la prueba lo ve');
  } finally { await db.close(); }
});

test('la conexión de un workspace no sirve en otro de la misma agencia (dos sabotajes de la política)', async () => {
  const { db, c, ajustes } = await baseConConexion();
  try {
    assert.equal(await c.vigente(VECINO), null);
    assert.equal(await c.desconecta(VECINO, 'C-0123456789ab', { cuando: new Date(), persona: 'x', confirmadaPor: 'y', motivo: 'peticion', tokenBorrado: false }), false, 'el vecino no la desconecta');
    await assert.rejects(enInquilino(db, ajustes(VECINO), 'growth_nova_carga', (tx) => tx.query(
      `insert into gn_conexiones (agencia, espacio, conexion, cuenta, permisos, huella_token, version_api, conectada_en, conectada_por, confirmada_por)
       values ($1, $2, 'C-aaaaaaaaaaaa', 'act_1', '{ads_read}', $3, 'v27.0', now(), 'x', 'y')`, [SANDBOX.agencia, SANDBOX.espacio, huellaTexto('z')])), /row-level security/, 'no escribe en el ámbito de otro');
    assert.ok(await c.vigente(SANDBOX), 'el dueño sí la ve');
    await db.exec(`drop policy gn_conexiones_carga on gn_conexiones; create policy gn_conexiones_carga on gn_conexiones for all to growth_nova_carga using (agencia = current_setting('app.agencia', true)) with check (true);`);
    assert.ok(await c.vigente(VECINO), 'sabotaje 1 (solo la agencia): el vecino la ve, y la prueba lo caza');
    await db.exec(`drop policy gn_conexiones_carga on gn_conexiones; create policy gn_conexiones_carga on gn_conexiones for all to growth_nova_carga using (true) with check (true);`);
    assert.ok(await c.vigente({ agencia: 'otra-agencia', espacio: 'otro' }), 'sabotaje 2 (sin política): otra agencia la ve');
  } finally { await db.close(); }
});

test('desconectar borra el token y deja la constancia; la conexión no vuelve y el workspace puede conectar otra', async () => {
  const m = mundoMeta();
  try {
    const { token } = m.guardaAmbos();
    await conSimulado({}, async (s) => {
      const primera = /C-[0-9a-f]{12}/.exec((await conecta(m, s.url, ...aplica)).salida)![0];
      const seco = await m.corre('anuncios-desconecta', '--inquilino', SANDBOX.espacio, '--persona', 'laboratorio');
      assert.match(seco.salida, new RegExp(`EN SECO: laboratorio desconectaría ${primera}`));
      assert.ok(existsSync(token), 'el seco no borra');
      const r = await m.corre('anuncios-desconecta', '--inquilino', SANDBOX.espacio, '--persona', 'laboratorio', '--motivo', 'peticion', ...aplica);
      assert.equal(r.codigo, 0, r.salida);
      assert.match(r.salida, /archivo del token borrado/);
      assert.match(r.salida, /Revocar el token en Meta lo hace una persona/);
      assert.ok(!existsSync(token));
      assert.match((await m.corre('anuncios-desconecta', '--inquilino', SANDBOX.espacio, '--persona', 'laboratorio', ...aplica)).salida, /no hay una conexión vigente/);
      m.guardaAmbos();
      const segunda = /C-[0-9a-f]{12}/.exec((await conecta(m, s.url, ...aplica)).salida)![0];
      assert.notEqual(segunda, primera);
      const b = await abreBase(m.h.base);
      try {
        const todas = await b.conexiones.todas(SANDBOX);
        const vieja = todas.find((x) => x.conexion === primera);
        assert.equal(todas.length, 2);
        assert.equal((await b.conexiones.vigente(SANDBOX))?.conexion, segunda);
        assert.deepEqual([vieja?.desconectadaPor, vieja?.desconexionConfirmadaPor, vieja?.motivoDesconexion, vieja?.tokenBorrado], ['laboratorio', 'duena', 'peticion', true]);
      } finally { await b.cierra(); }
    });
    const db = new PGlite(m.h.base);
    try {
      await assert.rejects(enInquilino(db, { 'app.agencia': SANDBOX.agencia, 'app.espacio': SANDBOX.espacio }, 'growth_nova_carga',
        (tx) => tx.query(`update gn_conexiones set motivo_desconexion = 'revocada' where desconectada_en is not null`)), /ya se desconectó: no vuelve/);
    } finally { await db.close(); }
  } finally { m.limpia(); }
});

test('el interruptor de apagado: sin el archivo del token no se lee de Meta, y con otro token tampoco', async () => {
  const m = mundoMeta();
  try {
    const { token } = m.guardaAmbos();
    let url = '';
    await conSimulado({}, async (s) => { url = s.url; assert.equal((await conecta(m, s.url, ...aplica)).codigo, 0); });
    const b = await abreBase(m.h.base);
    try {
      const bien = await credencialesVigentes(m.h, SANDBOX, b, url);
      assert.ok('credenciales' in bien && bien.credenciales.token === TOKEN_CANARIO, 'contraprueba: con el archivo, sí');
      rmSync(token);
      const sin = await credencialesVigentes(m.h, SANDBOX, b, url);
      assert.ok('codigo' in sin && /no se lee de Meta \(no hay el token/.test(sin.salida), JSON.stringify(sin));
      m.guarda(SANDBOX, 'token', `${TOKEN_CANARIO}-otro`);
      const otro = await credencialesVigentes(m.h, SANDBOX, b, url);
      assert.ok('codigo' in otro && /el token cambió/.test(otro.salida));
      assert.ok('codigo' in (await credencialesVigentes(m.h, VECINO, b, url)), 'el vecino no está conectado');
    } finally { await b.cierra(); }
  } finally { m.limpia(); }
});

test('el token va solo al host contra el que se conectó; una conexión sin host es de Meta (revisor fresco, hallazgo 1)', async () => {
  const m = mundoMeta();
  try {
    m.guardaAmbos();
    let url = '';
    await conSimulado({}, async (s) => { url = s.url; assert.equal((await conecta(m, s.url, ...aplica)).codigo, 0); });
    const b = await abreBase(m.h.base);
    try {
      assert.equal((await b.conexiones.vigente(SANDBOX))?.host, url, 'la conexión guarda su host');
      const otroPuerto = `http://127.0.0.1:${Number(new URL(url).port) === 9 ? 10 : 9}`;
      for (const otro of [otroPuerto, HOST_META]) {
        const r = await credencialesVigentes(m.h, SANDBOX, b, otro);
        assert.ok('codigo' in r && r.salida.includes(`se conectó contra ${url}`) && !r.salida.includes(TOKEN_CANARIO), `${otro}: ${JSON.stringify(r)}`);
      }
    } finally { await b.cierra(); }
    // Una conexión anotada antes de la columna (la de la sandbox): su host es Meta, y el simulado no la usa.
    const { db, c } = await baseConConexion();
    try {
      await db.exec(`update gn_conexiones set host = null`);
      const base = { conexiones: c } as unknown as Parameters<typeof credencialesVigentes>[2];
      assert.ok('codigo' in (await credencialesVigentes(m.h, SANDBOX, base, url)), 'sin host, no va al simulado');
      assert.ok('credenciales' in (await credencialesVigentes(m.h, SANDBOX, base, HOST_META)), 'sin host, sí a Meta');
    } finally { await db.close(); }
  } finally { m.limpia(); }
});

test('el laboratorio solo anota y desconecta: sus columnas de UPDATE son las de la desconexión, y nadie borra', async () => {
  const { db } = await baseConConexion();
  try {
    const cols = await db.query<{ column_name: string }>(
      `select column_name from information_schema.column_privileges where grantee = 'growth_nova_carga' and table_name = 'gn_conexiones' and privilege_type = 'UPDATE' order by column_name`);
    assert.deepEqual(cols.rows.map((x) => x.column_name), ['desconectada_en', 'desconectada_por', 'desconexion_confirmada_por', 'motivo_desconexion', 'token_borrado']);
    const tabla = await db.query<{ privilege_type: string }>(
      `select privilege_type from information_schema.role_table_grants where table_name = 'gn_conexiones' and grantee in ('growth_nova_carga', 'growth_nova_analisis') order by privilege_type`);
    assert.deepEqual(tabla.rows.map((x) => x.privilege_type), ['INSERT', 'SELECT'], 'ni DELETE, ni TRUNCATE, ni UPDATE de la tabla entera');
  } finally { await db.close(); }
});
