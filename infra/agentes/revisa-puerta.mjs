#!/usr/bin/env node
/**
 * Revisión de la puerta del servidor de agentes (PRP-028, fase 2), sin conexión a Cloudflare. Repetible y rápida.
 *
 *   node infra/agentes/revisa-puerta.mjs
 *
 * Comprueba:
 *   (a) la configuración de ejemplo del túnel pasa el validador propio (Access en cada regla, solo 127.0.0.1, 404 al
 *       final, sin warp-routing), y cada sabotaje de esas reglas sale en rojo;
 *   (b) el `cloudflared` del compose (la misma imagen, por digest) valida las reglas sin red (`tunnel ingress validate`);
 *   (c) en el compose, los servicios que el despliegue de agentes levanta por nombre no publican ningún puerto, y la
 *       puerta corre con la red del host, sin redes del compose, de solo lectura, fijada por digest, sin
 *       autoactualización y con las métricas solo en 127.0.0.1 (por defecto escucharían en todas las interfaces);
 *   (d) las redes del grafo tienen exactamente los miembros de la revisión 1 de la AISIA del grafo, con TODOS los
 *       perfiles del compose encendidos: la puerta no entra en ninguna;
 *   (e) cada vertical lee su propio .env, y HERMES_ENV (solo la corrida de medición) los junta a propósito, aunque el
 *       entorno traiga el de cada vertical.
 *
 * Necesita Docker (el CLI para `compose config`; el demonio para (b)). Exit: 0 todo bien · 1 algo falló · 2 no pudo empezar.
 */
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leeYaml, revisa } from '../cerebro-personal/cloudflared/valida-access.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(AQUI, '../..');
const CONFIG = join(AQUI, 'cloudflared/config.yml');
// Lo que el despliegue levanta por nombre (nunca `up` a secas: arrancaría `app` y `caddy`, que publican 80 y 443).
const DESPLEGADOS = ['grafo-db', 'grafo-instala', 'grafo-migra', 'grafo', 'grafo-a2a-negocio', 'grafo-a2a-clientes',
  'puente-grafo-negocio', 'puente-grafo-clientes', 'hermes-negocio', 'hermes', 'puerta-agentes'];
// La opción A de la revisión 1 de la AISIA del grafo (2026-12-21): cada vertical alcanza solo su puente.
const REDES_DEL_GRAFO = {
  'grafo-db': ['grafo', 'grafo-db', 'grafo-instala', 'grafo-migra'],
  'grafo-negocio': ['hermes-negocio', 'puente-grafo-negocio'],
  'grafo-clientes': ['hermes', 'puente-grafo-clientes'],
  'grafo-nucleo-negocio': ['grafo', 'grafo-a2a-negocio', 'puente-grafo-negocio'],
  'grafo-nucleo-clientes': ['grafo', 'grafo-a2a-clientes', 'puente-grafo-clientes'],
  'grafo-puerta': ['grafo', 'grafo-gate'],
};

const verde = (s) => `\x1b[32m${s}\x1b[0m`;
const rojo = (s) => `\x1b[31m${s}\x1b[0m`;
const gris = (s) => `\x1b[2m${s}\x1b[0m`;
const fallas = [];
let pasos = 0;
function comprueba(nombre, ok, detalle = '') {
  pasos += 1;
  console.log(`  ${ok ? verde('✓') : rojo('✗')} ${nombre}${detalle ? gris(` — ${detalle}`) : ''}`);
  if (!ok) fallas.push(nombre);
}
const corre = (cmd, args, env = {}) => {
  const r = spawnSync(cmd, args, { cwd: RAIZ, env: { ...process.env, ...env }, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  return { codigo: r.status ?? 1, salida: (r.stdout ?? '').trim(), errores: (r.stderr ?? '').trim() };
};
const T = mkdtempSync(join(tmpdir(), 'revisa-puerta-'));
const fin = (codigo) => { rmSync(T, { recursive: true, force: true }); process.exit(codigo); };
if (corre('docker', ['compose', 'version']).codigo !== 0) { console.error(rojo('✗ hace falta Docker con compose')); fin(2); }

// --- (a) el validador y sus sabotajes ---------------------------------------------------------------------------
console.log('▸ (a) la configuración del túnel, con el validador propio');
const texto = readFileSync(CONFIG, 'utf8');
// 'limpio' | 'regla' (el validador la rechaza por una de sus reglas) | 'yaml' (ni la lee). Un sabotaje tiene que caer
// por una regla: si cae porque el YAML no se lee, la regla que dice probar no se ejerce.
const veredicto = (cfgTexto) => {
  let cfg;
  try { cfg = leeYaml(cfgTexto); } catch { return 'yaml'; }
  const { reglas, generales } = revisa(cfg);
  return !generales.length && reglas.every((r) => !r.fallos.length) ? 'limpio' : 'regla';
};
comprueba('el ejemplo pasa: Access en cada regla, solo 127.0.0.1, 404 al final', veredicto(texto) === 'limpio');
const sabotajes = {
  'una regla sin Access': texto.replace(/\n {6}access:\n(?: {8}.*\n| {10}.*\n)+/, '\n'),
  // La línea de YAML, con su sangría: la primera «required: true» del archivo está en un comentario.
  'Access no obligatorio': texto.replace('        required: true\n', '        required: false\n'),
  'el SSH fuera de loopback': texto.replace('ssh://127.0.0.1:22', 'ssh://0.0.0.0:22'),
  'un servicio a otra máquina': texto.replace('ssh://127.0.0.1:22', 'ssh://10.0.0.5:22'),
  'sin la regla final 404': texto.replace('  - service: http_status:404\n', ''),
  'warp-routing encendido': `${texto}warp-routing:\n  enabled: true\n`,
  // Entre comillas: sin ellas, `*` es un alias de YAML y el validador ni lo lee (la regla del comodín no se ejercía).
  'un hostname con comodín': texto.replace('ssh-agentes.example.com', '"*.example.com"'),
};
for (const [nombre, saboteado] of Object.entries(sabotajes)) {
  const r = veredicto(saboteado);
  comprueba(`sabotaje en rojo: ${nombre}`, saboteado !== texto && r === 'regla', r === 'regla' ? '' : r);
}

const relleno = join(T, 'relleno.env');
writeFileSync(relleno, ['DOMAIN=revisa.invalid', 'TLS_EMAIL=revisa@revisa.invalid', 'NEXT_PUBLIC_SITE_URL=http://revisa.invalid',
  'NEXT_PUBLIC_SUPABASE_URL=http://revisa.invalid', 'NEXT_PUBLIC_SUPABASE_ANON_KEY=revisa'].join('\n') + '\n');
const config = (env = {}) => {
  // Todos los perfiles: un servicio de otro perfil (grafo-gate, ocr…) que se una a una red del grafo también cuenta.
  const r = corre('docker', ['compose', '--env-file', relleno, '--profile', '*', 'config', '--format', 'json'], env);
  if (r.codigo !== 0) { console.error(rojo(`✗ docker compose config: ${r.errores.split('\n').pop()}`)); fin(2); }
  return JSON.parse(r.salida).services;
};
const servicios = config();
const p = servicios['puerta-agentes'] ?? {};

// --- (b) cloudflared, la imagen del compose, valida las reglas sin red ------------------------------------------
console.log('▸ (b) cloudflared, la imagen del compose, sin red');
const v = p.image ? corre('docker', ['run', '--rm', '--network', 'none', '-v', `${CONFIG}:/etc/cloudflared/config.yml:ro`,
  p.image, 'tunnel', '--config', '/etc/cloudflared/config.yml', 'ingress', 'validate']) : { codigo: 1, errores: 'sin imagen' };
comprueba('`cloudflared tunnel ingress validate` acepta las reglas', v.codigo === 0, (v.salida || v.errores).split('\n').pop());

// --- (c) y (d) el compose ------------------------------------------------------------------------------------------
console.log('▸ (c, d) el compose del servidor de agentes');
const faltan = DESPLEGADOS.filter((s) => !servicios[s]);
comprueba('el compose define todos los servicios del despliegue', !faltan.length, faltan.join(', '));
const conPuertos = DESPLEGADOS.filter((s) => (servicios[s]?.ports ?? []).length);
comprueba('ningún servicio del despliegue publica un puerto', !conPuertos.length, conPuertos.join(', ') || '0 puertos');
comprueba('la puerta: red del host y en ninguna red del compose', p.network_mode === 'host' && !p.networks);
comprueba('la puerta: de solo lectura, sin capacidades y sin escalar privilegios',
  p.read_only === true && (p.cap_drop ?? []).includes('ALL') && (p.security_opt ?? []).includes('no-new-privileges:true'));
comprueba('la puerta: fijada por digest y sin autoactualización',
  /@sha256:[0-9a-f]{64}$/.test(p.image ?? '') && (p.command ?? []).includes('--no-autoupdate'));
const cmd = p.command ?? [];
const metricas = cmd.includes('--metrics') ? cmd[cmd.indexOf('--metrics') + 1] ?? '' : '';
comprueba('la puerta: métricas solo en 127.0.0.1 (cloudflared escucha en 0.0.0.0 si no se le dice)',
  cmd.includes('--metrics') && metricas.startsWith('127.0.0.1:'), metricas || 'sin --metrics');
for (const [red, esperados] of Object.entries(REDES_DEL_GRAFO)) {
  const miembros = Object.entries(servicios).filter(([, c]) => c.networks && red in c.networks).map(([n]) => n).sort();
  comprueba(`la red ${red} tiene los miembros de la AISIA`, JSON.stringify(miembros) === JSON.stringify([...esperados].sort()),
    miembros.join(', '));
}

// --- (e) un .env por vertical ---------------------------------------------------------------------------------------
console.log('▸ (e) un .env por vertical');
// `compose config` funde el contenido de cada env_file en `environment` (y omite el que no existe): se prueba con una
// marca distinta en cada archivo.
const marca = (s) => s?.environment?.MARCA_ENV;
for (const n of ['negocio', 'clientes', 'uno']) writeFileSync(join(T, `${n}.env`), `MARCA_ENV=${n}\n`);
const separados = config({ HERMES_NEGOCIO_ENV: join(T, 'negocio.env'), HERMES_CLIENTES_ENV: join(T, 'clientes.env') });
comprueba('negocio y clientes leen cada uno el suyo',
  marca(separados['hermes-negocio']) === 'negocio' && marca(separados.hermes) === 'clientes',
  `negocio → ${marca(separados['hermes-negocio'])}, clientes → ${marca(separados.hermes)}`);
const juntos = config({ HERMES_ENV: join(T, 'uno.env'), HERMES_NEGOCIO_ENV: join(T, 'negocio.env'),
  HERMES_CLIENTES_ENV: join(T, 'clientes.env') });
comprueba('HERMES_ENV (solo la corrida de medición) les da el mismo a las dos, aunque estén los de cada vertical',
  marca(juntos['hermes-negocio']) === 'uno' && marca(juntos.hermes) === 'uno');

console.log(fallas.length ? rojo(`\n✗ ${fallas.length} de ${pasos} comprobaciones fallaron: ${fallas.join(' · ')}`)
  : verde(`\n✓ puerta de agentes: ${pasos}/${pasos} comprobaciones en verde`));
fin(fallas.length ? 1 : 0);
