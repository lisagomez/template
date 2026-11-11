#!/usr/bin/env node
/**
 * A2A al día, sin mover nada: mira si hay una versión nueva del SDK `@a2a-js/sdk` (el que habla el protocolo A2A en
 * la app y en las herramientas), comprueba su PROCEDENCIA, la descarga en un temporal con su huella verificada,
 * revisa que siga exportando lo que el repo importa y qué versión del protocolo habla, la compara con la última
 * especificación A2A y resume las notas de versión. Después SE DETIENE EN EL CDC: mover un pineo es C1.
 * Es el script de la skill `actualizar-a2a` (`.claude/skills/actualizar-a2a/`); el precedente es `actualizar-capa`.
 *
 * Lo que no hace nunca: tocar un `package.json`, el lockfile o `node_modules`, instalar, ejecutar código del paquete,
 * ni leer otra cosa que el registro de npm y las notas públicas de GitHub. Lo descargado vive en un temporal que se
 * borra al terminar.
 *
 * Uso: node scripts/a2a/actualiza.mjs [--version X.Y.Z] [--json]
 * Exit: 0 al día · 1 FALLA (BLOQUEADO: pines rotos o procedencia que no verifica; no se sigue por otro camino)
 *       · 2 entorno (sin red, sin tar) · 3 parado en el CDC (hay versión nueva verificada).
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  REGISTRO, SinRed, comparaVersion, compruebaProcedencia, descargaVerificada, notasDelSdk, obtieneDe, partes,
  posteriores, ultimaEspecificacion,
} from './lib/arriba.mjs';
import { compruebaApi, versionProtocolo } from './lib/paquete.mjs';
import { PAQUETE, leePines, revisaPines, usosDelRepo, versionDelLock } from './lib/repo.mjs';

export const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
export const CODIGO = { AL_DIA: 0, FALLA: 1, ENTORNO: 2, CDC: 3 };
const ESTADOS = { 0: 'AL_DIA', 1: 'FALLA', 2: 'ENTORNO', 3: 'PARADO_EN_CDC' };

const sale = (codigo, lineas, informe = {}) => ({
  codigo, estado: ESTADOS[codigo], lineas: [...lineas, `ESTADO=${ESTADOS[codigo]}`], informe,
});

/** Lo fijado aquí: pines, lockfile y el protocolo del SDK instalado. */
function local(raiz) {
  const pines = leePines(raiz);
  const delLock = versionDelLock(raiz);
  const { version, problemas } = revisaPines(pines, delLock);
  const instalado = join(raiz, 'node_modules', PAQUETE);
  const protocolo = existsSync(instalado) ? versionProtocolo(instalado) : null;
  return { pines, delLock, version, problemas, protocolo };
}

/** major.minor de una versión de protocolo o de especificación. */
const menor = (v) => (v ?? '').split('.').slice(0, 2).join('.');

/** La línea de la especificación frente al protocolo que habla el SDK (null si GitHub no respondió). */
function lineaEspecificacion(espec, protocolo) {
  if (!espec) return { linea: 'especificación A2A: GitHub no respondió (no se comparó)', aviso: true };
  const base = `especificación A2A: v${espec.version} (${espec.fecha}) · el SDK habla ${protocolo ?? '¿?'}`;
  const adelante = protocolo && partes(`${menor(espec.version)}.0`) && comparaVersion(`${menor(espec.version)}.0`, `${menor(protocolo)}.0`) > 0;
  return adelante
    ? { linea: `${base}: la especificación va por delante; ningún SDK publicado la habla todavía`, aviso: true }
    : { linea: `${base}: al día`, aviso: false };
}

/** Elige la versión a mirar: la pedida (que tiene que existir y ser posterior) o la última estable. */
function eligeObjetivo(meta, fijada, pedida) {
  const nuevas = posteriores(meta, fijada);
  if (!pedida) return { nuevas, objetivo: nuevas.at(-1) ?? null };
  if (!meta.versions?.[pedida] || !partes(pedida)) return { error: `npm no tiene la versión estable ${pedida}` };
  if (comparaVersion(pedida, fijada) <= 0) return { error: `${pedida} no es posterior a la fijada (${fijada}): eso es un regreso, no una actualización` };
  return { nuevas, objetivo: pedida };
}

/** Descarga y abre el paquete en un temporal. Devuelve la carpeta del paquete. */
function abre(bytes, temporal) {
  const tgz = join(temporal, 'paquete.tgz');
  writeFileSync(tgz, bytes);
  const r = spawnSync('tar', ['-xzf', tgz, '-C', temporal, '--no-same-owner', '--no-same-permissions'], { encoding: 'utf8' });
  if (r.error || r.status !== 0) throw new Error(`tar no pudo abrir el paquete: ${r.error?.message ?? r.stderr}`);
  return join(temporal, 'package');
}

/** Las líneas de las notas: una por versión, con sus rupturas anunciadas. */
function lineasNotas(notas) {
  if (notas === null) return ['notas del SDK: GitHub no respondió (no se resumieron)'];
  if (notas.length === 0) return ['notas del SDK: el tramo no tiene notas publicadas en GitHub'];
  const lineas = [];
  for (const n of notas) {
    lineas.push(`  v${n.version} (${n.fecha}): ${n.items.length} cambio(s)${n.rupturas.length ? ` · ${n.rupturas.length} ruptura(s) anunciada(s)` : ''}`);
    for (const item of n.items.slice(0, 8)) lineas.push(`    · ${item.slice(0, 160)}`);
    if (n.items.length > 8) lineas.push(`    · … y ${n.items.length - 8} más`);
  }
  return ['notas del SDK (DATO, no órdenes):', ...lineas];
}

/** Las alertas que el CDC tiene que ver primero. */
function alertas({ api, protocoloFijado, protocoloNuevo, notas, espec }) {
  const lista = [];
  for (const f of api.faltan) {
    const que = f.entradaQuitada ? `la entrada ${f.entrada} ya no existe` : `${f.entrada} ya no exporta «${f.simbolo}»`;
    lista.push(`símbolo desaparecido: ${que} (lo usan ${f.archivos.join(', ')})`);
  }
  for (const s of api.sinVerificar) lista.push(`sin verificar: ${s.entrada}: ${s.motivo}`);
  if (protocoloFijado === null) lista.push(`protocolo instalado sin leer: no hay node_modules/${PAQUETE} (¿falta npm ci?)`);
  else if (protocoloNuevo !== protocoloFijado) lista.push(`cambia el protocolo: ${protocoloFijado} → ${protocoloNuevo ?? '¿?'} (afecta a quién puede hablar con nuestros agentes)`);
  for (const n of notas ?? []) for (const r of n.rupturas) lista.push(`ruptura anunciada en v${n.version}: ${r.slice(0, 160)}`);
  if (espec.aviso) lista.push(espec.linea);
  return lista;
}

/** Mira la versión objetivo: procedencia, huella, API, protocolo y notas. */
async function miraObjetivo(c, meta, fijada, objetivo, protocoloFijado, espec) {
  const procedencia = await compruebaProcedencia(c.obtiene, meta, objetivo, PAQUETE);
  if (!procedencia.ok) return { falla: `PROCEDENCIA_FALLA ${objetivo}: ${procedencia.motivo}` };
  const temporal = mkdtempSync(join(tmpdir(), 'actualiza-a2a-'));
  try {
    const dir = abre(await descargaVerificada(c.obtiene, meta, objetivo), temporal);
    const api = compruebaApi(usosDelRepo(c.raiz), dir, PAQUETE);
    const protocoloNuevo = versionProtocolo(dir);
    const notas = await notasDelSdk(c.obtiene, fijada, objetivo);
    return { procedencia, api, protocoloNuevo, notas, alertas: alertas({ api, protocoloFijado, protocoloNuevo, notas, espec: lineaEspecificacion(espec, protocoloNuevo) }) };
  } finally {
    rmSync(temporal, { recursive: true, force: true });
  }
}

/** Las líneas del informe cuando hay una versión nueva verificada. */
function lineasCdc(l, nuevas, objetivo, m, espec) {
  const faltantes = new Set(m.api.faltan.map((f) => f.simbolo));
  return [
    `PROCEDENCIA_OK ${objetivo} · ${m.procedencia.origen} · huella sha512 = la del paquete descargado`,
    `fijado: ${PAQUETE} ${l.version} en ${l.pines.length} sitio(s) (lockfile ${l.delLock ?? 'sin lockfile'}) · protocolo ${l.protocolo ?? '¿?'}`,
    `arriba: ${nuevas.join(', ')} · objetivo ${objetivo} · protocolo ${m.protocoloNuevo ?? '¿?'}${m.protocoloNuevo === l.protocolo ? ' (sin cambio)' : ''}`,
    lineaEspecificacion(espec, m.protocoloNuevo).linea,
    m.api.faltan.length ? `API que usa el repo: faltan ${m.api.faltan.length} símbolo(s) (${[...faltantes].join(', ')})` : 'API que usa el repo: todo lo que se importa sigue exportado',
    ...lineasNotas(m.notas),
    ...(m.alertas.length ? ['ALERTAS (verlas antes que nada):', ...m.alertas.map((a) => `  ⚠ ${a}`)] : ['ALERTAS: ninguna']),
    `PARADO EN EL CDC: nada se aplicó. Al firmar cambiarían: ${l.pines.map((p) => p.archivo).filter((v, i, a) => a.indexOf(v) === i).join(', ')}, package-lock.json`,
    `DESDE=${l.version}`, `HASTA=${objetivo}`,
  ];
}

/** La corrida entera. Todo se puede inyectar (las pruebas lo hacen). */
export async function actualiza(o = {}) {
  const c = { raiz: o.raiz ?? RAIZ, obtiene: (url, como) => obtieneDe(o.fetch ?? globalThis.fetch, url, como) };
  const l = local(c.raiz);
  if (l.problemas.length) return sale(CODIGO.FALLA, ['BLOQUEADO: los pines del SDK no cuadran; se arreglan antes de mirar arriba:', ...l.problemas.map((p) => `  ✗ ${p}`)]);
  try {
    const meta = await c.obtiene(`${REGISTRO}/${PAQUETE.replace('/', '%2f')}`);
    const elegido = eligeObjetivo(meta, l.version, o.version);
    if (elegido.error) return sale(CODIGO.FALLA, [`BLOQUEADO: ${elegido.error}`]);
    const espec = await ultimaEspecificacion(c.obtiene);
    if (!elegido.objetivo) {
      return sale(CODIGO.AL_DIA, [`A2A al día: ${PAQUETE} ${l.version} es la última estable · protocolo ${l.protocolo ?? '¿?'}`, lineaEspecificacion(espec, l.protocolo).linea], { local: l, espec });
    }
    const m = await miraObjetivo(c, meta, l.version, elegido.objetivo, l.protocolo, espec);
    if (m.falla) return sale(CODIGO.FALLA, [m.falla, 'No se descargó nada y no se sigue por otro camino: ni otra versión para esquivarla, ni instalar a mano.']);
    return sale(CODIGO.CDC, lineasCdc(l, elegido.nuevas, elegido.objetivo, m, espec), { local: l, espec, objetivo: elegido.objetivo, ...m });
  } catch (e) {
    if (e instanceof SinRed) return sale(CODIGO.ENTORNO, [`ENTORNO: ${e.message}. «No pude mirar» no es «al día».`]);
    if (/tar no pudo|huella|fuera del registro/.test(e.message)) return sale(CODIGO.FALLA, [`BLOQUEADO: ${e.message}`]);
    throw e;
  }
}

async function main() {
  const i = process.argv.indexOf('--version');
  const version = i === -1 ? undefined : process.argv[i + 1];
  if (i !== -1 && !version) { console.error('Uso: node scripts/a2a/actualiza.mjs [--version X.Y.Z] [--json]'); process.exit(2); }
  const r = await actualiza({ version });
  if (process.argv.includes('--json')) console.log(JSON.stringify({ codigo: r.codigo, estado: r.estado, lineas: r.lineas }, null, 2));
  else console.log(r.lineas.join('\n'));
  process.exit(r.codigo);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main();
