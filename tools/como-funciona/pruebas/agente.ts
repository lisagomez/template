/** El agente: la superficie de `claude -p`, la lectura de su salida y el proceso, con un `claude` falso. */
import assert from 'node:assert/strict';
import { chmodSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { agenteClaude, argumentos, esquemaJson, interpreta, LECTURA_NEGADA, TIPOS } from '../dist/index.js';
import { escribe, temporal } from './_ayuda.ts';

const peticion = { prompt: 'hola', esquema: { type: 'object' }, modelo: 'modelo-x', presupuestoUsd: 1.5 };

test('la superficie es de solo lectura: tres herramientas, sin hooks, sin MCP, sin skills, con tope', () => {
  const a = argumentos(peticion);
  const tras = (f: string) => a[a.indexOf(f) + 1];
  assert.equal(tras('--tools'), 'Read,Grep,Glob');
  assert.equal(tras('--model'), 'modelo-x');
  assert.equal(tras('--max-budget-usd'), '1.50');
  assert.equal(tras('--permission-mode'), 'dontAsk');
  for (const f of ['-p', '--strict-mcp-config', '--no-session-persistence', '--disable-slash-commands']) assert.ok(a.includes(f), f);
  for (const t of ['Bash', 'Edit', 'Write', 'WebFetch']) assert.ok(a.slice(a.indexOf('--disallowedTools')).includes(t), t);
  const ajustes = JSON.parse(tras('--settings')!) as { disableAllHooks: boolean; permissions: { deny: string[] } };
  assert.equal(ajustes.disableAllHooks, true);
  for (const r of ['Read(**/.env*)', 'Read(.git/**)', 'Read(**/.claude/worktrees/**)']) assert.ok(ajustes.permissions.deny.includes(r), r);
  assert.deepEqual(ajustes.permissions.deny, [...LECTURA_NEGADA]);
  assert.ok(!a.includes('hola'), 'el prompt no va en los argumentos: va por stdin');
});

test('interpreta: éxito con salida estructurada, uso y costo', () => {
  const r = interpreta(JSON.stringify({ type: 'result', subtype: 'success', is_error: false, structured_output: { a: 1 }, total_cost_usd: 0.05, num_turns: 3, usage: { input_tokens: 10, cache_creation_input_tokens: 100, cache_read_input_tokens: 1000, output_tokens: 50 } }), 0, '');
  assert.ok(r.ok);
  assert.deepEqual(r.salida, { a: 1 });
  assert.deepEqual(r.uso, { entrada: 1110, salida: 50, cacheLeida: 1000 });
  assert.equal(r.costoProveedorUsd, 0.05);
});

test('interpreta: sin uso es null, no cero; un error del proveedor guarda su status', () => {
  const sinUso = interpreta(JSON.stringify({ subtype: 'success', structured_output: {} }), 0, '');
  assert.ok(sinUso.ok);
  assert.equal(sinUso.uso, null);
  const caido = interpreta(JSON.stringify({ subtype: 'error_during_execution', is_error: true, api_error_status: 529, result: 'sobrecargado' }), 1, '');
  assert.ok(!caido.ok);
  assert.equal(caido.status, 529);
  const sinSalida = interpreta(JSON.stringify({ subtype: 'success', result: 'texto' }), 0, '');
  assert.ok(!sinSalida.ok && /sin salida estructurada/.test(sinSalida.motivo));
  const roto = interpreta('no es json', 1, 'algo se rompió');
  assert.ok(!roto.ok && /algo se rompió/.test(roto.motivo));
});

test('el proceso: el prompt llega por stdin, CLAUDECODE no pasa, cwd es el repo', async () => {
  const d = temporal('cf-bin-');
  const bin = join(d, 'claude-falso');
  escribe(d, 'claude-falso', [
    '#!/usr/bin/env bash',
    `entrada=$(cat); printf '%s' "$entrada" > ${d}/stdin.txt; printf '%s' "\${CLAUDECODE:-ausente}" > ${d}/env.txt; pwd > ${d}/cwd.txt`,
    'echo \'{"type":"result","subtype":"success","is_error":false,"structured_output":{"ok":true},"total_cost_usd":0.01,"usage":{"input_tokens":1,"output_tokens":2}}\'',
  ].join('\n'));
  chmodSync(bin, 0o755);
  process.env.CLAUDECODE = '1';
  const r = await agenteClaude({ repo: d, bin }).corre({ ...peticion, prompt: 'el encargo entero' });
  delete process.env.CLAUDECODE;
  assert.ok(r.ok, JSON.stringify(r));
  assert.equal(readFileSync(join(d, 'stdin.txt'), 'utf8'), 'el encargo entero');
  assert.equal(readFileSync(join(d, 'env.txt'), 'utf8'), 'ausente');
  assert.equal(readFileSync(join(d, 'cwd.txt'), 'utf8').trim(), d);
});

test('el proceso: un binario que no existe dice cuál y por qué, sin reventar', async () => {
  const r = await agenteClaude({ repo: temporal(), bin: '/no/existe/claude' }).corre(peticion);
  assert.ok(!r.ok);
  assert.match(r.motivo, /no arrancó \/no\/existe\/claude: ENOENT/);
});

test('el proceso: uno que no responde se corta y es definitivo, no transitorio', async () => {
  const d = temporal('cf-bin-');
  escribe(d, 'lento', '#!/usr/bin/env bash\nsleep 30\n');
  chmodSync(join(d, 'lento'), 0o755);
  const r = await agenteClaude({ repo: d, bin: join(d, 'lento'), timeoutMs: 300 }).corre(peticion);
  assert.ok(!r.ok);
  assert.match(r.motivo, /sin respuesta en 300 ms/);
  assert.equal(r.status, null);
});

test('el esquema que recibe claude no trae la cabecera $schema que su validador rechaza', () => {
  for (const tipo of TIPOS) {
    const e = esquemaJson(tipo);
    assert.equal(e.$schema, undefined, tipo);
    assert.equal(e.type, 'object', tipo);
    assert.equal(e.additionalProperties, false, tipo);
  }
});
