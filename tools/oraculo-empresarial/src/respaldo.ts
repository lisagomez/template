/**
 * Respaldo y restauración de lo que guarda el Oráculo (1.5.0): la base, las copias de los documentos y la
 * configuración. Es el nivel N0 de `docs/FASE0-INFRAESTRUCTURA.md` §9.2: una copia local **con la restauración
 * comprobada**, porque un respaldo que nadie restauró no es un respaldo.
 *
 * - La base se copia con `VACUUM INTO`, nunca copiando el archivo en caliente: sale entera, compactada y sin WAL, y se
 *   comprueba con `PRAGMA integrity_check` antes de darla por buena.
 * - Cada archivo lleva su SHA-256 en `respaldo.json`; restaurar los verifica todos antes de tocar nada.
 * - El respaldo se escribe en una carpeta `.parcial` y se renombra al final: uno a medias nunca parece completo.
 * - Restaurar vuelve a abrir la base y compara los conteos con los del respaldo: si no cuadran, lo dice.
 * - **No entran los reportes de `atender`** (la AISIA: no se respaldan) y los respaldos **caducan a los
 *   `RETENCION_DIAS`**, como la base y las copias: un respaldo no alarga el plazo. `limpiar` también los borra.
 * - Van en claro, como la base (AISIA §5): copiarlos a otro medio es decisión de quien opera la máquina.
 */
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { AlmacenSqliteLocal } from './almacen/sqlite-local.ts';
import type { RadiografiaEmpresa } from './almacen/tipos.ts';
import { RETENCION_DIAS } from './acciones/atender.ts';
import { rutaConfiguracion } from './configuracion.ts';
import { versionDelOraculo } from './casa.ts';

export const FORMATO_RESPALDO = 1;
export const MANIFIESTO_RESPALDO = 'respaldo.json';
const PREFIJO = 'respaldo-';
const DIA = 86_400_000;

type Conteos = RadiografiaEmpresa['resumenGeneral'];
export interface ArchivoRespaldado { ruta: string; bytes: number; sha256: string }
export interface ManifiestoRespaldo {
  formato: number; oraculo: string; inquilino: string; fecha: string; conteos: Conteos; archivos: ArchivoRespaldado[]; fuera: string[]
}

const sha = (ruta: string) => createHash('sha256').update(readFileSync(ruta)).digest('hex');
const conteosDe = (almacen: AlmacenSqliteLocal): Conteos => almacen.obtenerRadiografia().resumenGeneral;
const tieneDatos = (c: Conteos) => c.totalDocumentos + c.totalEntidades + c.totalEventos + c.totalReglas + c.totalTablasElasticas > 0;
const sello = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');

/** Donde van los respaldos si no se dice otra cosa: junto a la base. */
export const carpetaDeRespaldos = (almacen: AlmacenSqliteLocal): string => {
  if (almacen.rutaDb === ':memory:') throw new Error('Una base en memoria no se respalda');
  return join(dirname(almacen.rutaDb), 'respaldos');
};

/** Copia la base, las copias de los documentos y la configuración a una carpeta nueva, verificada. */
export function respaldar(almacen: AlmacenSqliteLocal, destino = carpetaDeRespaldos(almacen), ahora = new Date()) {
  mkdirSync(destino, { recursive: true, mode: 0o700 });
  const caducados = caducarRespaldos(destino, ahora.getTime());
  const base = `${PREFIJO}${almacen.inquilino.replace(/[^a-z0-9-]/gi, '-')}-${sello(ahora)}`;
  let nombre = base;
  for (let i = 2; existsSync(join(destino, nombre)); i++) nombre = `${base}-${i}`;
  const parcial = join(destino, `.${nombre}.parcial`);
  mkdirSync(join(parcial, 'archivos'), { recursive: true, mode: 0o700 });
  try {
    const db = join(parcial, 'empresa.sqlite');
    almacen.db.exec(`VACUUM INTO '${db.replaceAll("'", "''")}'`);
    compruebaIntegridad(db);
    if (existsSync(almacen.rutaBlobs)) for (const f of readdirSync(almacen.rutaBlobs)) copyFileSync(join(almacen.rutaBlobs, f), join(parcial, 'archivos', f));
    if (existsSync(rutaConfiguracion(almacen))) copyFileSync(rutaConfiguracion(almacen), join(parcial, 'configuracion.json'));
    const manifiesto: ManifiestoRespaldo = {
      formato: FORMATO_RESPALDO, oraculo: versionDelOraculo(), inquilino: almacen.inquilino, fecha: ahora.toISOString(),
      conteos: conteosDe(almacen), archivos: listaArchivos(parcial), fuera: ['reportes/ de atender (AISIA: no se respaldan)'],
    };
    writeFileSync(join(parcial, MANIFIESTO_RESPALDO), JSON.stringify(manifiesto, null, 1), { mode: 0o600 });
    renameSync(parcial, join(destino, nombre));
    return { ruta: join(destino, nombre), manifiesto, caducados };
  } catch (e) {
    rmSync(parcial, { recursive: true, force: true });
    throw e;
  }
}

function compruebaIntegridad(ruta: string): void {
  const db = new DatabaseSync(ruta, { readOnly: true });
  try {
    const fila = db.prepare('PRAGMA integrity_check').get() as { integrity_check?: string } | undefined;
    if (fila?.integrity_check !== 'ok') throw new Error('La copia de la base no pasó la comprobación de integridad');
  } finally { db.close(); }
}

/** Cada archivo de la carpeta (salvo el manifiesto), en modo 600, con su tamaño y su SHA-256. */
function listaArchivos(dir: string, prefijo = ''): ArchivoRespaldado[] {
  return readdirSync(join(dir, prefijo), { withFileTypes: true }).flatMap((e) => {
    const rel = prefijo ? `${prefijo}/${e.name}` : e.name;
    if (e.isDirectory()) return listaArchivos(dir, rel);
    if (rel === MANIFIESTO_RESPALDO) return [];
    chmodSync(join(dir, rel), 0o600);
    return [{ ruta: rel, bytes: statSync(join(dir, rel)).size, sha256: sha(join(dir, rel)) }];
  });
}

/** Lee el manifiesto y comprueba cada archivo. Un fallo nombra el archivo, nunca su contenido. */
export function verificarRespaldo(ruta: string): ManifiestoRespaldo {
  const archivo = join(ruta, MANIFIESTO_RESPALDO);
  if (!existsSync(archivo)) throw new Error(`${resolve(ruta)} no es un respaldo del Oráculo (no tiene ${MANIFIESTO_RESPALDO})`);
  const m = JSON.parse(readFileSync(archivo, 'utf8')) as ManifiestoRespaldo;
  if (m.formato !== FORMATO_RESPALDO) throw new Error(`Formato de respaldo ${m.formato}: esta versión lee el ${FORMATO_RESPALDO}`);
  if (!m.archivos.some((a) => a.ruta === 'empresa.sqlite')) throw new Error('El respaldo no trae la base');
  for (const a of m.archivos) {
    const r = join(ruta, a.ruta);
    if (!existsSync(r) || statSync(r).size !== a.bytes || sha(r) !== a.sha256) throw new Error(`El respaldo está dañado: ${a.ruta} no coincide con su huella`);
  }
  return m;
}

const mayor = (a: string, b: string) => {
  const [x, y] = [a, b].map((v) => v.split('.').map((n) => parseInt(n, 10) || 0));
  for (let i = 0; i < 3; i++) if ((x![i] ?? 0) !== (y![i] ?? 0)) return (x![i] ?? 0) > (y![i] ?? 0);
  return false;
};

/**
 * Restaura un respaldo verificado en la casa de `almacen`, que queda cerrado. Con datos en la casa exige `forzar`, y
 * entonces respalda antes lo de ahora. Devuelve los conteos de la base restaurada, ya comprobados contra el respaldo.
 */
export function restaurar(almacen: AlmacenSqliteLocal, origen: string, opciones: { forzar?: boolean } = {}) {
  const m = verificarRespaldo(origen);
  if (m.inquilino !== almacen.inquilino) throw new Error(`El respaldo es del inquilino «${m.inquilino}» y la casa es de «${almacen.inquilino}» (ORACULO_INQUILINO)`);
  if (mayor(m.oraculo, versionDelOraculo())) throw new Error(`El respaldo es de la ${m.oraculo}, más nueva que esta ${versionDelOraculo()}: actualiza el Oráculo antes`);
  if (Date.now() - Date.parse(m.fecha) > RETENCION_DIAS * DIA) throw new Error(`El respaldo pasa de los ${RETENCION_DIAS} días de retención: no se restaura (AISIA)`);
  const conDatos = tieneDatos(conteosDe(almacen));
  if (conDatos && !opciones.forzar) throw new Error('La casa ya tiene datos: restaurar los reemplaza. Repite con --forzar (antes se respalda lo de ahora)');
  const previo = conDatos ? respaldar(almacen).ruta : null;
  const { rutaDb, rutaBlobs, inquilino } = almacen;
  const config = rutaConfiguracion(almacen);
  almacen.db.close();
  for (const sufijo of ['', '-wal', '-shm']) rmSync(`${rutaDb}${sufijo}`, { force: true });
  copyFileSync(join(origen, 'empresa.sqlite'), rutaDb);
  chmodSync(rutaDb, 0o600);
  mkdirSync(rutaBlobs, { recursive: true });
  for (const f of readdirSync(rutaBlobs)) rmSync(join(rutaBlobs, f), { recursive: true, force: true });
  for (const a of m.archivos.filter((x) => x.ruta.startsWith('archivos/'))) copyFileSync(join(origen, a.ruta), join(rutaBlobs, a.ruta.slice('archivos/'.length)));
  if (existsSync(join(origen, 'configuracion.json'))) { copyFileSync(join(origen, 'configuracion.json'), config); chmodSync(config, 0o600); }
  const restaurada = new AlmacenSqliteLocal({ rutaDb, rutaBlobs, inquilino });
  try {
    const conteos = conteosDe(restaurada);
    if (JSON.stringify(conteos) !== JSON.stringify(m.conteos)) throw new Error('La base restaurada no tiene los conteos del respaldo: restauración NO verificada');
    return { origen: resolve(origen), fecha: m.fecha, conteos, previo };
  } finally { restaurada.db.close(); }
}

/** Borra los respaldos de `dir` que pasan de `RETENCION_DIAS`, y lo que quedó a medias. Devuelve cuántos borró. */
export function caducarRespaldos(dir: string, ahora = Date.now()): number {
  return podaRespaldos(dir, (ruta) => {
    const m = join(ruta, MANIFIESTO_RESPALDO);
    const fecha = existsSync(m) ? Date.parse((JSON.parse(readFileSync(m, 'utf8')) as ManifiestoRespaldo).fecha) : statSync(ruta).mtimeMs;
    return ahora - fecha > RETENCION_DIAS * DIA;
  });
}

/** Todos los respaldos de la carpeta de la casa, borrados (`limpiar`). Los que se copiaron a otro sitio, no. */
export const borrarRespaldos = (almacen: AlmacenSqliteLocal): number =>
  almacen.rutaDb === ':memory:' ? 0 : podaRespaldos(carpetaDeRespaldos(almacen), () => true);

function podaRespaldos(dir: string, borra: (ruta: string) => boolean): number {
  if (!existsSync(dir)) return 0;
  let n = 0;
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const ruta = join(dir, e.name);
    const aMedias = e.name.startsWith(`.${PREFIJO}`) && e.name.endsWith('.parcial');
    if (!e.isDirectory() || !(e.name.startsWith(PREFIJO) || aMedias)) continue;
    if (aMedias || borra(ruta)) { rmSync(ruta, { recursive: true, force: true }); n++; }
  }
  return n;
}

/** Los respaldos de una carpeta, del más nuevo al más viejo. */
export function listarRespaldos(dir: string): Array<{ ruta: string; fecha: string; oraculo: string }> {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((n) => n.startsWith(PREFIJO) && existsSync(join(dir, n, MANIFIESTO_RESPALDO)))
    .map((n) => { const m = JSON.parse(readFileSync(join(dir, n, MANIFIESTO_RESPALDO), 'utf8')) as ManifiestoRespaldo; return { ruta: join(dir, n), fecha: m.fecha, oraculo: m.oraculo }; })
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}
