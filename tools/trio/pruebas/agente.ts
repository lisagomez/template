/** L9, el agente compartido: la superficie de solo lectura, los arreglos de costo y la conversación que se retoma. */
import assert from 'node:assert/strict';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import {
  ENTORNO_AHORRO, ESCRITURA_NEGADA, LECTURA_NEGADA, agenteClaude, agenteFijo, argumentos, interpreta, llamaRetomando, type RespuestaAgente,
} from '../dist/agente/index.js';
import { temporal } from './_ayuda.ts';

const peticion = { prompt: 'hola', esquema: { type: 'object' }, modelo: 'modelo-x', presupuestoUsd: 1.5 };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/**
 * Un `claude` falso: anota por llamada sus argumentos, su stdin y su entorno, y responde con el id de la sesión que le
 * pidieron. Con `RETOMAR_FALLA=1` en su carpeta, `--resume` sale sin JSON, como cuando la sesión no existe.
 */
function claudeFalso() {
  const d = temporal('trio-bin-');
  const bin = join(d, 'claude');
  writeFileSync(bin, [
    '#!/usr/bin/env bash',
    `n=$(( $(ls ${d}/llamada-*.args 2>/dev/null | wc -l) + 1 ))`,
    `printf '%s\\n' "$@" > ${d}/llamada-$n.args`,
    `cat > ${d}/llamada-$n.stdin`,
    `printf '%s|%s|%s' "\${CLAUDECODE:-ausente}" "\${FORCE_PROMPT_CACHING_5M:-}" "\${CLAUDE_CODE_DISABLE_CLAUDE_MDS:-}" > ${d}/llamada-$n.env`,
    'id=""; prev=""; for a in "$@"; do if [ "$prev" = "--session-id" ] || [ "$prev" = "--resume" ]; then id="$a"; fi; if [ "$prev" = "--resume" ] && [ -f ' + d + '/RETOMAR_FALLA ]; then echo "No conversation found" >&2; exit 1; fi; prev="$a"; done',
    // Como `claude`: con una sesión, `total_cost_usd` acumula lo de la sesión entera (un centavo por llamada aquí).
    `c=1; if [ -n "$id" ]; then c=$(( $(cat ${d}/costo-$id 2>/dev/null || echo 0) + 1 )); echo $c > ${d}/costo-$id; fi`,
    'echo "{\\"type\\":\\"result\\",\\"subtype\\":\\"success\\",\\"is_error\\":false,\\"session_id\\":\\"$id\\",\\"structured_output\\":{\\"n\\":$n},\\"total_cost_usd\\":0.0$c,\\"usage\\":{\\"input_tokens\\":1,\\"cache_creation_input_tokens\\":10,\\"cache_read_input_tokens\\":100,\\"output_tokens\\":2}}"',
  ].join('\n'));
  chmodSync(bin, 0o755);
  const llamada = (n: number) => ({
    args: readFileSync(join(d, `llamada-${n}.args`), 'utf8').trim().split('\n'),
    stdin: readFileSync(join(d, `llamada-${n}.stdin`), 'utf8'),
    env: readFileSync(join(d, `llamada-${n}.env`), 'utf8'),
  });
  return { d, bin, llamada };
}

const tras = (a: readonly string[], f: string) => a[a.indexOf(f) + 1];

const permitidas = (a: readonly string[]) => a.slice(a.indexOf('--allowedTools') + 1, a.indexOf('--disallowedTools'));

test('la superficie es de solo lectura: tres herramientas, sin hooks, sin MCP, sin skills, con tope', () => {
  const a = argumentos(peticion, '/repo/x');
  assert.equal(tras(a, '--tools'), 'Read,Grep,Glob');
  // Ninguna herramienta a secas: Grep y Glob permitidos así buscaban fuera de la carpeta (medido el 2026-12-31).
  assert.deepEqual(permitidas(a), ['Read(//repo/x/**)']);
  assert.equal(tras(a, '--model'), 'modelo-x');
  assert.equal(tras(a, '--max-budget-usd'), '1.50');
  assert.equal(tras(a, '--permission-mode'), 'dontAsk');
  for (const f of ['-p', '--strict-mcp-config', '--no-session-persistence', '--disable-slash-commands']) assert.ok(a.includes(f), f);
  for (const t of ['Bash', 'Edit', 'Write', 'WebFetch']) assert.ok(a.slice(a.indexOf('--disallowedTools')).includes(t), t);
  const ajustes = JSON.parse(tras(a, '--settings')!) as { disableAllHooks: boolean; permissions: { deny: string[] } };
  assert.equal(ajustes.disableAllHooks, true);
  for (const r of ['Read(**/.env*)', 'Read(.git/**)', 'Read(**/.claude/worktrees/**)']) assert.ok(ajustes.permissions.deny.includes(r), r);
  assert.deepEqual(ajustes.permissions.deny, [...LECTURA_NEGADA]);
  assert.ok(!a.includes('hola'), 'el prompt no va en los argumentos: va por stdin');
});

test('la superficie de escritura edita solo en su carpeta, sin terminal, y no toca lo que decide cómo se verifica', () => {
  const a = argumentos(peticion, '/arboles/t-1/', undefined, 'escritura');
  assert.equal(tras(a, '--tools'), 'Read,Grep,Glob,Edit,Write');
  assert.deepEqual(permitidas(a), ['Read(//arboles/t-1/**)', 'Edit(//arboles/t-1/**)']);
  const negadas = a.slice(a.indexOf('--disallowedTools') + 1, a.indexOf('--permission-mode'));
  for (const t of ['Bash', 'WebFetch', 'WebSearch', 'NotebookEdit']) assert.ok(negadas.includes(t), t);
  assert.ok(!negadas.includes('Edit') && !negadas.includes('Write'));
  const deny = (JSON.parse(tras(a, '--settings')!) as { permissions: { deny: string[] } }).permissions.deny;
  for (const r of ['Edit(//arboles/t-1/.git/**)', 'Edit(//arboles/t-1/**/package.json)', 'Edit(//arboles/t-1/.claude/**)', 'Edit(//arboles/t-1/**/tsconfig*.json)']) assert.ok(deny.includes(r), r);
  assert.equal(deny.length, LECTURA_NEGADA.length + ESCRITURA_NEGADA.length);
});

test('la llamada corre en su carpeta: la de la petición, o el repo del agente', async () => {
  const f = claudeFalso();
  const otra = temporal();
  await agenteClaude({ repo: f.d, bin: f.bin, superficie: 'escritura' }).corre({ ...peticion, prompt: 'x', dir: otra });
  await agenteClaude({ repo: f.d, bin: f.bin }).corre({ ...peticion, prompt: 'y' });
  assert.ok(f.llamada(1).args.includes(`Edit(/${otra}/**)`), f.llamada(1).args.join(' '));
  assert.ok(f.llamada(2).args.includes(`Read(/${f.d}/**)`), f.llamada(2).args.join(' '));
});

test('interpreta: salida, uso con lo escrito y lo leído del caché aparte, sin uso es null y el error guarda su status', () => {
  const r = interpreta(JSON.stringify({ subtype: 'success', is_error: false, session_id: 's', structured_output: { a: 1 }, total_cost_usd: 0.05, num_turns: 3, usage: { input_tokens: 10, cache_creation_input_tokens: 100, cache_read_input_tokens: 1000, output_tokens: 50 } }), 0, '');
  assert.ok(r.ok);
  assert.deepEqual(r.uso, { entrada: 1110, salida: 50, cacheLeida: 1000, cacheEscrita: 100 });
  assert.equal(r.sesionId, 's');
  assert.equal(interpreta(JSON.stringify({ subtype: 'success', structured_output: {} }), 0, '').uso, null);
  const caido = interpreta(JSON.stringify({ subtype: 'error_during_execution', is_error: true, api_error_status: 529, result: 'sobrecargado' }), 1, '');
  assert.ok(!caido.ok && caido.status === 529);
  const roto = interpreta('no es json', 1, 'algo se rompió');
  assert.ok(!roto.ok && /algo se rompió/.test(roto.motivo));
});

test('el entorno lleva los dos arreglos de costo, y CLAUDECODE no pasa', async () => {
  const f = claudeFalso();
  process.env.CLAUDECODE = '1';
  const r = await agenteClaude({ repo: f.d, bin: f.bin }).corre({ ...peticion, prompt: 'el encargo entero' });
  delete process.env.CLAUDECODE;
  assert.ok(r.ok, JSON.stringify(r));
  const l = f.llamada(1);
  assert.equal(l.stdin, 'el encargo entero');
  assert.equal(l.env, `ausente|${ENTORNO_AHORRO.FORCE_PROMPT_CACHING_5M}|${ENTORNO_AHORRO.CLAUDE_CODE_DISABLE_CLAUDE_MDS}`);
  assert.deepEqual(ENTORNO_AHORRO, { FORCE_PROMPT_CACHING_5M: '1', CLAUDE_CODE_DISABLE_CLAUDE_MDS: '1' });
});

test('con clave, la sesión se guarda; la segunda llamada la retoma con su id y la transcripción se borra al cerrar', async () => {
  const f = claudeFalso();
  const transcripciones = join(f.d, 'projects');
  const a = agenteClaude({ repo: f.d, bin: f.bin, transcripciones });
  const r1 = await a.corre({ ...peticion, sesion: 'acme/t1', prompt: 'completo' });
  assert.ok(r1.ok && !r1.retomada);
  const l1 = f.llamada(1);
  const id = tras(l1.args, '--session-id')!;
  assert.match(id, UUID);
  assert.ok(!l1.args.includes('--no-session-persistence'), 'con clave la sesión se guarda');
  assert.ok(a.conoce('acme/t1'));
  const r2 = await a.corre({ ...peticion, sesion: 'acme/t1', prompt: 'solo lo que rechazó el Supervisor' });
  assert.ok(r2.ok && r2.retomada);
  assert.deepEqual([r1.costoProveedorUsd, r2.costoProveedorUsd], [0.01, 0.01], 'al retomar, lo de esta llamada y no lo de la sesión entera');
  assert.equal(tras(f.llamada(2).args, '--resume'), id);
  assert.equal(f.llamada(2).stdin, 'solo lo que rechazó el Supervisor');
  mkdirSync(join(transcripciones, '-un-proyecto'), { recursive: true });
  writeFileSync(join(transcripciones, '-un-proyecto', `${id}.jsonl`), '{}');
  writeFileSync(join(transcripciones, '-un-proyecto', 'ajena.jsonl'), '{}');
  a.cierra();
  assert.equal(a.conoce('acme/t1'), false);
  assert.equal(existsSync(join(transcripciones, '-un-proyecto', `${id}.jsonl`)), false);
  assert.equal(existsSync(join(transcripciones, '-un-proyecto', 'ajena.jsonl')), true, 'lo ajeno no se toca');
});

test('llamaRetomando: retoma con el seguimiento; si retomar no corre, empieza de cero con el completo y anota las dos', async () => {
  const f = claudeFalso();
  const a = agenteClaude({ repo: f.d, bin: f.bin, transcripciones: join(f.d, 'projects') });
  const vistas: RespuestaAgente[] = [];
  let antes = 0;
  const ganchos = { antes: () => { antes += 1; }, cadaLlamada: (r: RespuestaAgente) => { vistas.push(r); } };
  const encargo = { completo: 'COMPLETO', seguimiento: 'SEGUIMIENTO' };
  await llamaRetomando(a, { ...peticion, clave: 'k', encargo, retomar: false }, ganchos);
  await llamaRetomando(a, { ...peticion, clave: 'k', encargo, retomar: true }, ganchos);
  assert.deepEqual([f.llamada(1).stdin, f.llamada(2).stdin], ['COMPLETO', 'SEGUIMIENTO']);
  writeFileSync(join(f.d, 'RETOMAR_FALLA'), '');
  const r = await llamaRetomando(a, { ...peticion, clave: 'k', encargo, retomar: true }, ganchos);
  assert.ok(r.ok && !r.retomada);
  assert.deepEqual([f.llamada(3).stdin, f.llamada(4).stdin], ['SEGUIMIENTO', 'COMPLETO']);
  assert.ok(f.llamada(4).args.includes('--session-id'), 'la nueva empieza su propia sesión');
  assert.equal(antes, 4);
  assert.equal(vistas.length, 4, 'las dos llamadas del tercer intento se anotan');
});

test('un binario que no existe dice cuál y por qué, y su sesión no queda para retomar', async () => {
  const a = agenteClaude({ repo: temporal(), bin: '/no/existe/claude' });
  const r = await a.corre({ ...peticion, sesion: 'x' });
  assert.ok(!r.ok);
  assert.match(r.motivo, /no arrancó \/no\/existe\/claude: ENOENT/);
  assert.equal(a.conoce('x'), false);
});

test('uno que no responde se corta y es definitivo, no transitorio', async () => {
  const d = temporal('trio-bin-');
  writeFileSync(join(d, 'lento'), '#!/usr/bin/env bash\nsleep 30\n');
  chmodSync(join(d, 'lento'), 0o755);
  const r = await agenteClaude({ repo: d, bin: join(d, 'lento'), timeoutMs: 300 }).corre(peticion);
  assert.ok(!r.ok);
  assert.match(r.motivo, /sin respuesta en 300 ms/);
  assert.equal(r.status, null);
});

test('el agente fijo dice si retomó, para probar motores sin modelo', async () => {
  const a = agenteFijo(() => ({ ok: true }));
  const r1 = await a.corre({ ...peticion, sesion: 'k' });
  const r2 = await a.corre({ ...peticion, sesion: 'k' });
  assert.deepEqual([r1.retomada, r2.retomada], [false, true]);
  a.olvida('k');
  assert.equal(a.conoce('k'), false);
});
