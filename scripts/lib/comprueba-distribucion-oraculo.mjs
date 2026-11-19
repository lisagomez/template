/**
 * La comprobación que corre `scripts/empaqueta-oraculo.mjs` tras armar la distribución del Oráculo. No es una suite de
 * `node --test`: la que la alcanza en el gate es `tools/oraculo-empresarial/pruebas/prueba-distribucion.ts`.
 * Prueba la distribución como la vive una empresa: el zip descomprimido en una carpeta que no sabe nada del repo, con
 * otro HOME y sin ninguna variable del Oráculo ni del motor de OCR. Cada paso dice qué comprobó.
 *
 * Los pasos: versión · `npm run demo` · `diagnostico` (el triage listo y la casa fuera del paquete) · handshake MCP
 * por stdio (versión real, herramientas, una llamada, ni una línea que no sea JSON) · `atender` de punta a punta con
 * un `gog` falso (el `ss-triage` empaquetado y los catálogos recortados) · respaldar → limpiar → restaurar ·
 * `conectar` (JSON válido que apunta al lanzador de la carpeta).
 */
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const GOG_FALSO = `#!/usr/bin/env node
import { readFileSync } from 'node:fs';
const [a, b] = process.argv.slice(2);
const d = JSON.parse(readFileSync(process.env.GOG_FALSO_DATOS, 'utf8'));
const sale = (o) => process.stdout.write(JSON.stringify(o));
if (a === 'gmail' && b === 'labels') sale(d.etiquetas);
else if (a === 'gmail' && b === 'search') sale({ threads: [{ id: 'hilo1' }], nextPageToken: '' });
else if (a === 'gmail' && b === 'thread') sale({ thread: d.hilo, downloaded: [] });
else { process.stderr.write('comando no esperado'); process.exit(9); }
`;

const CORREO_SINTETICO = {
  id: 'hilo1',
  messages: [{
    id: 'd1', labelIds: ['Label_7'], internalDate: String(Date.now()),
    headers: { from: 'Prueba <prueba@ejemplo.mx>', subject: 'Dump al grabar pedido', date: 'Wed, 18 Nov 2026 10:00:00 -0600' },
    body: 'En S/4HANA, al grabar el pedido en VA01 sale el dump DBSQL_DUPLICATE_KEY_ERROR.',
  }],
};

export function pruebaDistribucion(zip, nombre, version) {
  const trabajo = mkdtempSync(join(tmpdir(), 'oraculo-empresa-'));
  const pasos = [];
  const paso = (que, ok, detalle = '') => { pasos.push({ que, ok: !!ok, detalle }); return !!ok; };
  try {
    const descomprime = spawnSync('unzip', ['-q', zip, '-d', trabajo], { encoding: 'utf8' });
    if (!paso('se descomprime', descomprime.status === 0, descomprime.stderr.trim())) return { ok: false, pasos };
    const carpeta = join(trabajo, nombre);
    const home = join(trabajo, 'home');
    mkdirSync(home);
    // Ni una variable del Oráculo, de gog ni del motor de OCR: solo PATH y el HOME nuevo.
    const env = { PATH: process.env.PATH ?? '', HOME: home };
    const corre = (args, extra = {}, input) => spawnSync(process.execPath, ['oraculo.mjs', ...args], { cwd: carpeta, encoding: 'utf8', env: { ...env, ...extra }, input, timeout: 180_000 });
    const json = (r) => { try { return JSON.parse(r.stdout); } catch { return null; } };

    paso('versión', corre(['version']).stdout.trim() === version, version);
    const demo = spawnSync('npm', ['run', '--silent', 'demo'], { cwd: carpeta, encoding: 'utf8', env, timeout: 180_000 });
    paso('npm run demo', demo.status === 0 && demo.stdout.includes('"totalDocumentos": 7'), demo.status === 0 ? '7 documentos de la demo' : demo.stderr.slice(0, 200));
    const casa = join(home, '.oraculo-empresarial');
    const d = json(corre(['diagnostico']));
    paso('diagnostico', d?.distribucion && d?.triageSap?.listo && d?.casa?.ruta === casa, d ? `casa ${d.casa.ruta}; triage ${d.triageSap.listo ? 'listo' : 'NO listo'}` : 'sin JSON');
    paso('la casa queda fuera del paquete', existsSync(join(casa, 'empresa.sqlite')) && !existsSync(join(carpeta, 'tools', 'oraculo-empresarial', '.oraculo')));

    mcp(corre, version, paso);
    atender(corre, trabajo, paso);
    respaldo(corre, trabajo, paso);

    const conectar = corre(['conectar', 'claude-desktop']);
    const bloque = conectar.stdout.slice(conectar.stdout.indexOf('{'));
    let servidor = null;
    try { servidor = JSON.parse(bloque).mcpServers['oraculo-empresa']; } catch { /* lo dice el paso */ }
    paso('conectar claude-desktop', servidor?.args?.[0] === join(carpeta, 'oraculo.mjs') && servidor?.env?.ORACULO_HOME === casa, servidor ? servidor.args[0] : 'sin JSON');
    return { ok: pasos.every((p) => p.ok), pasos };
  } finally {
    rmSync(trabajo, { recursive: true, force: true });
  }
}

function mcp(corre, version, paso) {
  const mensajes = [
    { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'prueba', version: '0' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'oraculo_preguntar', arguments: { pregunta: '¿Qué proveedores están en la lista 69-B?' } } },
  ];
  const r = corre(['mcp'], {}, mensajes.map((m) => JSON.stringify(m)).join('\n') + '\n');
  const lineas = r.stdout.trim().split('\n');
  const respuestas = lineas.map((l) => { try { return JSON.parse(l); } catch { return null; } });
  const porId = (id) => respuestas.find((x) => x?.id === id);
  const herramientas = porId(2)?.result?.tools?.map((t) => t.name) ?? [];
  paso('MCP: solo JSON-RPC en la salida', respuestas.length >= 3 && respuestas.every(Boolean), `${lineas.length} líneas`);
  paso('MCP: initialize con la versión real', porId(1)?.result?.serverInfo?.version === version, porId(1)?.result?.serverInfo?.version);
  paso('MCP: tools/list', herramientas.includes('oraculo_preguntar') && herramientas.includes('oraculo_sql'), `${herramientas.length} herramientas`);
  paso('MCP: tools/call responde', !porId(3)?.error && !!porId(3)?.result?.content?.[0]?.text);
}

function atender(corre, trabajo, paso) {
  const gog = join(trabajo, 'gog-falso.mjs');
  writeFileSync(gog, GOG_FALSO);
  chmodSync(gog, 0o755);
  const datos = join(trabajo, 'gog-datos.json');
  writeFileSync(datos, JSON.stringify({ etiquetas: [{ id: 'Label_7', name: 'DUMP' }], hilo: CORREO_SINTETICO }));
  const extra = { GOG_BIN: gog, GOG_FALSO_DATOS: datos };
  const configura = corre(['configurar', 'accion', 'DUMP', 'triage-sap'], extra);
  if (!paso('configurar accion DUMP triage-sap', configura.status === 0, configura.stderr.trim().slice(0, 200))) return;
  const r = corre(['atender'], extra);
  let s = null;
  try { s = JSON.parse(r.stdout); } catch { /* lo dice el paso */ }
  const uno = s?.atendidos?.[0];
  paso('atender con el ss-triage empaquetado', r.status === 0 && s?.atendidos?.length === 1 && s.fallidos.length === 0 && uno?.transaccion === 'VA01',
    s ? `transacción ${uno?.transaccion ?? '—'}, caso: ${uno?.caso ?? '—'}, fallidos ${s.fallidos.length}` : r.stderr.slice(0, 200));
}

function respaldo(corre, trabajo, paso) {
  const json = (r) => { try { return JSON.parse(r.stdout); } catch { return null; } };
  const enCasa = json(corre(['respaldar']));
  const otroDisco = json(corre(['respaldar', join(trabajo, 'otro-disco')]));
  if (!paso('respaldar (en la casa y en otro disco)', enCasa?.ok && otroDisco?.ok && otroDisco.conteos.totalDocumentos === 7, otroDisco?.ruta)) return;
  corre(['limpiar']);
  paso('limpiar borra el respaldo de la casa', !existsSync(enCasa.ruta));
  const restaurado = json(corre(['restaurar', otroDisco.ruta]));
  paso('restaurar verificado', restaurado?.verificada && JSON.stringify(restaurado.conteos) === JSON.stringify(otroDisco.conteos), restaurado ? `${restaurado.conteos.totalDocumentos} documentos` : 'no restauró');
}
