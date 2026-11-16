/**
 * Carga una carpeta de Google Drive (con sus subcarpetas) como si fuera una carpeta local, por `gog` (ver `gog.ts`).
 *
 * Solo le pide a `gog` dos cosas, y la prueba lo vigila: listar (`drive ls`) y bajar (`drive download`). Nunca sube,
 * mueve, comparte ni borra en Drive. Cada archivo se cita como `drive://<carpeta>/<ruta>`, no por la temporal. Drive es
 * la carpeta de la empresa: se ingiere como fuente propia (sus políticas sí dan reglas).
 */
import { existsSync, mkdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { AlmacenSqliteLocal } from '../almacen/sqlite-local.ts';
import { conCarpetaTemporal, ejecutorGog, ID_GOOGLE, nombreSeguro, type EjecutaGog } from './gog.ts';
import { ingestarCarpetaEmpresa, type ReporteIngestaCarpeta } from './ingestar-carpeta.ts';

export interface ReporteDrive {
  carpeta: string;
  archivosBajados: number;
  omitidos: { nombre: string; motivo: string }[];
  reporteIngesta: ReporteIngestaCarpeta;
}

const CARPETA = 'application/vnd.google-apps.folder';
/** Los formatos propios de Google que se exportan a algo que el Oráculo lee. El resto de `vnd.google-apps` se omite. */
const EXPORTA: Readonly<Record<string, string>> = {
  'application/vnd.google-apps.document': 'md',
  'application/vnd.google-apps.spreadsheet': 'csv',
};
const BYTES_MAXIMOS = 50 * 1024 * 1024; // el mismo tope que la ingesta: más grande no se lee, así que no se baja
const ARCHIVOS_MAXIMOS = 5_000;
const PROFUNDIDAD_MAXIMA = 20;

interface ArchivoDrive { id: string; name: string; mimeType: string; size?: string }

/** El ID de la carpeta, a partir del ID o de su enlace (`…/folders/<id>`). */
export function idDeCarpeta(entrada: string): string {
  const limpia = entrada.trim();
  const id = /\/folders\/([A-Za-z0-9_-]+)/.exec(limpia)?.[1] ?? limpia;
  if (!ID_GOOGLE.test(id)) throw new Error(`«${entrada}» no es el ID ni el enlace de una carpeta de Drive`);
  return id;
}

function listar(gog: EjecutaGog, carpeta: string): ArchivoDrive[] {
  const archivos: ArchivoDrive[] = [];
  let pagina = '';
  do {
    const args = ['drive', 'ls', '--parent', carpeta, '--max', '200', '--fields', 'files(id,name,mimeType,size),nextPageToken', '--json', '--no-input'];
    if (pagina) args.push('--page', pagina);
    const r = JSON.parse(gog(args)) as { files?: ArchivoDrive[]; nextPageToken?: string };
    archivos.push(...(r.files ?? []));
    pagina = r.nextPageToken ?? '';
  } while (pagina);
  return archivos;
}

/** Baja la carpeta a `destino`, recorriendo subcarpetas; lo que no baja queda en `omitidos` con su motivo. */
function bajar(gog: EjecutaGog, carpeta: string, destino: string, profundidad: number, vistas: Set<string>, r: { bajados: number; omitidos: ReporteDrive['omitidos'] }): void {
  if (vistas.has(carpeta)) return;
  vistas.add(carpeta);
  mkdirSync(destino, { recursive: true });
  for (const a of listar(gog, carpeta)) {
    const nombre = nombreSeguro(a.name, a.id);
    if (!ID_GOOGLE.test(a.id)) { r.omitidos.push({ nombre, motivo: 'ID de Drive no reconocido' }); continue; }
    if (a.mimeType === CARPETA) {
      if (profundidad >= PROFUNDIDAD_MAXIMA) r.omitidos.push({ nombre, motivo: `más de ${PROFUNDIDAD_MAXIMA} niveles de subcarpetas` });
      else bajar(gog, a.id, join(destino, nombre), profundidad + 1, vistas, r);
      continue;
    }
    const formato = EXPORTA[a.mimeType];
    if (!formato && a.mimeType.startsWith('application/vnd.google-apps.')) {
      r.omitidos.push({ nombre, motivo: `formato de Google que el Oráculo no lee (${a.mimeType.slice(28)})` });
      continue;
    }
    if (Number(a.size ?? 0) > BYTES_MAXIMOS) { r.omitidos.push({ nombre, motivo: 'pesa más de 50 MB' }); continue; }
    if (r.bajados >= ARCHIVOS_MAXIMOS) { r.omitidos.push({ nombre, motivo: `pasa de ${ARCHIVOS_MAXIMOS} archivos` }); continue; }
    let ruta = join(destino, nombre);
    if (existsSync(ruta)) ruta = join(destino, `${a.id}_${nombre}`);
    gog(['drive', 'download', a.id, '--out', ruta, ...(formato ? ['--format', formato] : []), '--json', '--no-input']);
    r.bajados++;
  }
}

/** Baja la carpeta de Drive, la ingiere y borra la copia temporal. */
export function ingestarCarpetaDrive(almacen: AlmacenSqliteLocal, entrada: string, rfc?: string, gog: EjecutaGog = ejecutorGog()): ReporteDrive {
  const carpeta = idDeCarpeta(entrada);
  return conCarpetaTemporal((temporal) => {
    const r = { bajados: 0, omitidos: [] as ReporteDrive['omitidos'] };
    bajar(gog, carpeta, temporal, 0, new Set(), r);
    const etiquetaOrigen = (ruta: string) => `drive://${carpeta}/${relative(temporal, ruta).split(sep).join('/')}`.replace(/\/$/, '');
    const reporteIngesta = ingestarCarpetaEmpresa(almacen, temporal, rfc, { etiquetaOrigen });
    return { carpeta, archivosBajados: r.bajados, omitidos: r.omitidos, reporteIngesta };
  });
}
