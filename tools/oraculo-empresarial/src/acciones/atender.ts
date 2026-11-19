/**
 * `atender`: corre a pedido las acciones por etiqueta (PRP-016). Lista por `gog`, en solo lectura, los correos que
 * llevan una etiqueta con acción, salta los que ya tienen reporte, baja cada uno (su texto y sus adjuntos) a una carpeta
 * temporal propia, se la pasa a la acción y escribe un reporte local por correo (modo 600). La carpeta temporal se
 * borra pase lo que pase.
 *
 * El correo NO entra en la base del Oráculo: `preguntar` y `buscar` no lo ven. Del correo solo queda lo que la acción
 * deja salir (para `triage-sap`, la huella técnica), y los reportes duran `RETENCION_DIAS`: `atender` borra los
 * vencidos al empezar y `limpiar` los borra todos. No se respaldan.
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { AlmacenSqliteLocal } from '../almacen/sqlite-local.ts';
import { leerConfiguracion } from '../configuracion.ts';
import { bajaAdjunto, correosEtiquetados, etiquetasPedidas, fechaDe, type MensajeGmail } from '../ingesta/gmail.ts';
import { conCarpetaTemporal, ejecutorGog, ID_GOOGLE, nombreSeguro, type EjecutaGog } from '../ingesta/gog.ts';
import { ACCIONES, type Accion } from './catalogo.ts';
import { FalloDelTriage, ejecutorTriage, enmascaraDelCliente, tipoPorExtension, validaInforme, type EjecutaTriage, type InformeValido, type NoLeido } from './triage-sap.ts';

/** Cuántos correos se analizan por corrida: un filtro amplio no dispara cientos de análisis de golpe. */
export const CORREOS_POR_CORRIDA = 25;
/** Los días que dura un reporte (decisión D del PRP-016, el plazo de la AISIA del Oráculo). */
export const RETENCION_DIAS = 90;
/** Lo que se baja de cada correo: lo mismo que lee `ss-triage`. */
export const BYTES_POR_ADJUNTO = 10 * 1024 * 1024;
export const ADJUNTOS_POR_CORREO = 20;
const DIA = 24 * 60 * 60 * 1000;
/** Un reporte del Oráculo: `<fecha>-<id de Gmail>.json`. En la carpeta de reportes, lo demás no es suyo y no se toca. */
const REPORTE = /^(?:\d{4}-\d{2}-\d{2}|sin-fecha)-([A-Za-z0-9_][A-Za-z0-9_@.-]*)\.json$/;
/** Lo que dice el resumen sobre lo que no dice (C1 reducido, PRP-016). */
export const AVISO_DEL_CLIENTE = 'Los nombres del cliente (Z, Y, /espacio/) van enmascarados en este resumen: el reporte entero se lee con «reporte <id>» en una terminal propia, fuera del agente.';

export interface Atendido { id: string; fecha: string; sistemas: string; modulo: string | null; transaccion: string | null; mensaje: string | null; caso: string; noLeidos: string; ocr: string; reporte: string }
/** La versión del reporte: la 2 (PRP-017) suma `motorOcr` y `ocrSinConfirmar` cuando hubo motor de OCR. Las 1 se leen igual. */
export const VERSION_DEL_REPORTE = 2;
export interface ResumenAtender {
  aviso: string; etiquetas: string[]; atendidos: Atendido[]; saltados: number; fueraDePlazo: number; caducados: number
  fallidos: Array<{ id: string; motivo: string }>; omitidos: Array<{ nombre: string; motivo: string }>; quedan: boolean
}
export interface OpcionesAtender { etiqueta?: string; rehacer?: boolean; gog?: EjecutaGog; triage?: EjecutaTriage }

export const casaDe = (almacen: AlmacenSqliteLocal): string => {
  if (almacen.rutaDb === ':memory:') throw new Error('Una base en memoria no guarda reportes');
  return dirname(almacen.rutaDb);
};

/** Recorre los reportes de cada acción y borra los que diga `borra`. Devuelve cuántos borró. */
function podaReportes(casa: string, borra: (ruta: string) => boolean): number {
  let n = 0;
  for (const accion of Object.keys(ACCIONES)) {
    const dir = join(casa, 'reportes', accion);
    if (!existsSync(dir)) continue;
    for (const f of readdirSync(dir)) if (REPORTE.test(f) && borra(join(dir, f))) { rmSync(join(dir, f)); n++; }
  }
  return n;
}
/** Los reportes que pasan de `RETENCION_DIAS`, borrados. */
export const caducarReportes = (casa: string, ahora = Date.now()): number => podaReportes(casa, (r) => ahora - statSync(r).mtimeMs > RETENCION_DIAS * DIA);
/** Todos los reportes, borrados (`limpiar`). */
export const borrarReportes = (almacen: AlmacenSqliteLocal): number => (almacen.rutaDb === ':memory:' ? 0 : podaReportes(casaDe(almacen), () => true));

/** Baja los adjuntos que `ss-triage` va a leer; lo que no se baja se dice con su tipo, nunca con su nombre. */
function bajaParaTriage(gog: EjecutaGog, m: MensajeGmail, dir: string): NoLeido[] {
  const noLeidos: NoLeido[] = [];
  for (const [i, a] of (m.attachments ?? []).entries()) {
    const tipo = tipoPorExtension(a.filename ?? '');
    if (i >= ADJUNTOS_POR_CORREO) { noLeidos.push({ tipo, motivo: 'demasiados' }); continue; }
    if (!Number.isInteger(a.attachmentIndex)) { noLeidos.push({ tipo, motivo: 'tipo-no-leido' }); continue; }
    if ((a.size ?? 0) > BYTES_POR_ADJUNTO) { noLeidos.push({ tipo, motivo: 'grande' }); continue; }
    // El índice delante: dos adjuntos con el mismo nombre no se pisan.
    bajaAdjunto(gog, m.id, a.attachmentIndex!, join(dir, `${String(i).padStart(2, '0')}-${nombreSeguro(a.filename ?? '', 'adjunto')}`));
  }
  return noLeidos;
}

/** Qué se leyó por OCR, sin nada del correo: el motor, cuántas imágenes y cuántas transacciones no confirmó el catálogo. */
function ocrDe(r: InformeValido): string {
  if (r.motorOcr === undefined) return 'apagado: sin TESSERACT_CMD, TESSDATA_PREFIX y LD_LIBRARY_PATH, las imágenes no se leen (README del Oráculo)';
  if (r.motorOcr === null) return r.noLeidos.some((n) => n.motivo === 'sin-aislamiento') ? 'sin aislamiento: no hay bwrap, y sin él las imágenes no se leen' : 'el motor no arrancó: las imágenes no se leyeron';
  const leidas = r.partes.filter((p) => p.tipo === 'imagen').length;
  return `${leidas} imagen(es) leída(s) con ${r.motorOcr}; ${r.ocrSinConfirmar ?? 0} transacción(es) sin confirmar por el catálogo`;
}

/** Lo que se dice por pantalla de un reporte: sin nada del correo, solo su huella y su caso, y los nombres del cliente enmascarados. */
function atendidoDe(r: InformeValido & { correo: { id: string; fecha: string } }, ruta: string): Atendido {
  const t = r.triage[0];
  const caso = r.lectura === 'nada técnico legible' ? 'nada técnico legible'
    : [...new Set(r.triage.map((x) => (x.matriz.tipo === 'sin_solucion' ? 'sin caso' : `${x.matriz.regla} (${x.matriz.grado}, caso sintético)`)))].join(' / ');
  return {
    id: r.correo.id, fecha: r.correo.fecha, sistemas: r.sistemas.join('+'), modulo: t?.modulo ?? null, transaccion: enmascaraDelCliente(t?.transaccion ?? null),
    mensaje: enmascaraDelCliente(t?.mensaje ?? null), caso, noLeidos: r.noLeidos.map((n) => `${n.tipo}: ${n.motivo}`).join(', ') || 'nada', ocr: ocrDe(r), reporte: ruta,
  };
}

/** Un correo: a su carpeta temporal, por la acción, validado y a su reporte. La carpeta se borra pase lo que pase. */
function atenderUno(gog: EjecutaGog, triage: EjecutaTriage, m: MensajeGmail, etiqueta: string, accion: Accion, dir: string): Atendido {
  return conCarpetaTemporal((tmp) => {
    writeFileSync(join(tmp, 'correo.txt'), `${m.headers?.subject ?? ''}\n\n${m.body ?? ''}`, { mode: 0o600 });
    mkdirSync(join(tmp, 'adjuntos'), { mode: 0o700 });
    const noBajados = bajaParaTriage(gog, m, join(tmp, 'adjuntos'));
    let salida: unknown;
    try { salida = JSON.parse(triage(tmp)); } catch (e) { throw e instanceof FalloDelTriage ? e : new FalloDelTriage('La salida de ss-triage no es JSON: no se guarda nada.'); }
    const informe = validaInforme(salida);
    const reporte = { version: VERSION_DEL_REPORTE, accion, etiqueta, correo: { id: m.id, fecha: fechaDe(m) }, ...informe, noLeidos: [...noBajados, ...informe.noLeidos] };
    const ruta = join(dir, `${reporte.correo.fecha}-${m.id}.json`);
    rmSync(ruta, { force: true });
    writeFileSync(ruta, `${JSON.stringify(reporte, null, 2)}\n`, { mode: 0o600 });
    return atendidoDe(reporte, ruta);
  });
}

/** Las etiquetas con acción que se atienden: todas, o la pedida. */
function porAtender(almacen: AlmacenSqliteLocal, pedida?: string): Array<[string, Accion]> {
  const acciones = Object.entries(leerConfiguracion(almacen).acciones ?? {});
  if (!acciones.length) throw new Error('Sin acciones: dale una a una etiqueta una vez (node src/cli.ts configurar accion "<etiqueta>" triage-sap).');
  if (!pedida) return acciones;
  const una = acciones.filter(([e]) => e.toLowerCase() === pedida.toLowerCase());
  if (!una.length) throw new Error(`«${pedida}» no tiene acción: configúrala con node src/cli.ts configurar accion "<etiqueta>" triage-sap.`);
  return una;
}

export function atender(almacen: AlmacenSqliteLocal, o: OpcionesAtender = {}): ResumenAtender {
  const gog = o.gog ?? ejecutorGog(), triage = o.triage ?? ejecutorTriage();
  const casa = casaDe(almacen), pedidas = porAtender(almacen, o.etiqueta);
  const r: ResumenAtender = { aviso: AVISO_DEL_CLIENTE, etiquetas: pedidas.map(([e]) => e), atendidos: [], saltados: 0, fueraDePlazo: 0, caducados: caducarReportes(casa), fallidos: [], omitidos: [], quedan: false };
  for (const [nombre, accion] of pedidas) {
    const dir = join(casa, 'reportes', accion);
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const hechos = new Set(readdirSync(dir).map((f) => REPORTE.exec(f)?.[1]).filter(Boolean));
    for (const { mensaje: m } of correosEtiquetados(gog, etiquetasPedidas(gog, [nombre]), r.omitidos, `newer_than:${RETENCION_DIAS}d`)) {
      if (Date.now() - Number(m.internalDate ?? Date.now()) > RETENCION_DIAS * DIA) { r.fueraDePlazo++; continue; }
      if (hechos.has(m.id) && !o.rehacer) { r.saltados++; continue; }
      if (r.atendidos.length + r.fallidos.length >= CORREOS_POR_CORRIDA) { r.quedan = true; break; }
      try { r.atendidos.push(atenderUno(gog, triage, m, nombre, accion, dir)); } catch (e) {
        r.fallidos.push({ id: m.id, motivo: e instanceof FalloDelTriage ? e.message : 'no se pudo bajar o analizar (el detalle no se muestra: podría citar el correo)' });
      }
    }
  }
  return r;
}

/**
 * El reporte entero de un correo, con los nombres del cliente que el resumen enmascara. Es para el laboratorio en su
 * terminal (C1 reducido): el CLI no lo muestra con la salida redirigida, que es como lo corre un agente.
 */
export function leerReporte(casa: string, id: string): string {
  if (!ID_GOOGLE.test(id)) throw new Error('Eso no es un ID de correo de Gmail: el resumen de «atender» lo da en «id».');
  for (const accion of Object.keys(ACCIONES)) {
    const dir = join(casa, 'reportes', accion);
    const f = existsSync(dir) ? readdirSync(dir).find((x) => REPORTE.exec(x)?.[1] === id) : undefined;
    if (f) return readFileSync(join(dir, f), 'utf8');
  }
  throw new Error(`No hay reporte del correo ${id}: no se atendió, o venció a los ${RETENCION_DIAS} días.`);
}
