/**
 * Implementación Local del Almacén Elástico sobre SQLite nativo (node:sqlite).
 * - Cero dependencias externas.
 * - Mismo dialecto SQL que Cloudflare D1.
 * - Incluye FTS5 (Full-Text Search sin acentos), cadena de hashes SHA-256 para eventos
 *   y creación dinámica de tablas SQL a partir de cualquier CSV/JSON de la empresa.
 * El esquema, las escrituras, El Freno y la radiografía viven en archivos aparte (esquema.ts,
 * escrituras.ts, freno.ts, tabla-elastica.ts, radiografia.ts) para no pasar las 500 líneas por archivo;
 * esta clase solo es la fachada pública que ya usaba el resto del Oráculo.
 */
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { mkdirSync, existsSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { casaPorDefecto } from '../casa.ts';
import { inicializarEsquema } from './esquema.ts';
import {
  documentoYaIngestado as implDocumentoYaIngestado,
  guardarDocumento as implGuardarDocumento,
  guardarEntidad as implGuardarEntidad,
  guardarRegla as implGuardarRegla,
  registrarEvento as implRegistrarEvento,
} from './escrituras.ts';
import {
  confirmarPropuestaFreno as implConfirmarPropuestaFreno,
  crearPropuestaFreno as implCrearPropuestaFreno,
  vaciarTodo as implVaciarTodo,
  verificarCadenaEventos as implVerificarCadenaEventos,
} from './freno.ts';
import { crearTablaElastica as implCrearTablaElastica } from './tabla-elastica.ts';
import { obtenerRadiografia as implObtenerRadiografia } from './radiografia.ts';
import type {
  DocumentoEmpresa,
  EntidadEmpresa,
  EventoEmpresa,
  ImpactoBusqueda,
  PropuestaFreno,
  RadiografiaEmpresa,
  ReglaEmpresa,
  TablaElasticaMeta,
} from './tipos.ts';

export function sha256(contenido: string | Buffer): string {
  return createHash('sha256').update(contenido).digest('hex');
}

const RE_IDENTIFICADOR_SQL = /^[A-Za-z_][A-Za-z0-9_]*$/;

/**
 * Valida que `nombre` sea un identificador SQL seguro (nombre de tabla o columna) antes de interpolarlo en
 * una sentencia: SQLite no permite parametrizar nombres de tabla/columna, así que la única interpolación
 * permitida pasa por aquí (CWE-89).
 */
export function identificador(nombre: string): string {
  if (!RE_IDENTIFICADOR_SQL.test(nombre)) {
    throw new Error(`Identificador SQL inválido: "${nombre}"`);
  }
  return nombre;
}

export function formateaMoneda(centavos: number, moneda = 'MXN'): string {
  const monto = centavos / 100;
  return new Intl.NumberFormat('es-MX', {
    style: 'currency',
    currency: moneda.length === 3 ? moneda : 'MXN',
    minimumFractionDigits: 2,
  }).format(monto);
}

export class AlmacenSqliteLocal {
  readonly db: DatabaseSync;
  readonly rutaDb: string;
  readonly rutaBlobs: string;
  readonly inquilino: string;

  constructor(opciones?: { rutaDb?: string; rutaBlobs?: string; inquilino?: string }) {
    const raizPropuesta = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
    // En la distribución, fuera del paquete (`casa.ts`); en el repo, `.oraculo/` como siempre.
    const baseDir = process.env.ORACULO_HOME || casaPorDefecto(raizPropuesta);
    this.rutaDb = opciones?.rutaDb || process.env.ORACULO_DB_PATH || join(baseDir, 'empresa.sqlite');
    this.rutaBlobs = opciones?.rutaBlobs || process.env.ORACULO_BLOBS_PATH || join(baseDir, 'archivos');
    this.inquilino = opciones?.inquilino || process.env.ORACULO_INQUILINO || 'empresa-principal';

    if (this.rutaDb !== ':memory:') {
      mkdirSync(dirname(this.rutaDb), { recursive: true });
      mkdirSync(this.rutaBlobs, { recursive: true });
    }

    this.db = new DatabaseSync(this.rutaDb);
    inicializarEsquema(this.db);
  }

  /** Guarda una copia inmutable del archivo en el almacén de blobs (equivalente local a Cloudflare R2). */
  guardarBlob(rutaOrigen: string, hashArchivo: string, extension: string): string {
    if (this.rutaDb === ':memory:' || !existsSync(rutaOrigen)) return rutaOrigen;
    const nombreDestino = `${hashArchivo}${extension.startsWith('.') ? extension : `.${extension}`}`;
    const rutaDestino = join(this.rutaBlobs, nombreDestino);
    if (!existsSync(rutaDestino)) {
      copyFileSync(rutaOrigen, rutaDestino);
    }
    return rutaDestino;
  }

  vaciarTodo(): { tablasBorradas: number; copiasBorradas: number } {
    return implVaciarTodo(this);
  }

  documentoYaIngestado(hashArchivo: string): DocumentoEmpresa | null {
    return implDocumentoYaIngestado(this, hashArchivo);
  }

  guardarEntidad(entrada: {
    tipo: string;
    clave: string;
    nombre: string;
    estado?: string;
    datos?: Record<string, unknown>;
    origenArchivo: string;
  }): EntidadEmpresa {
    return implGuardarEntidad(this, entrada);
  }

  registrarEvento(entrada: {
    id?: string;
    dominio: string;
    tipo: string;
    fecha: string;
    entidadId?: string | null;
    entidadNombre?: string | null;
    montoCentavos?: number;
    moneda?: string;
    concepto: string;
    datos?: Record<string, unknown>;
    origenArchivo: string;
  }): EventoEmpresa {
    return implRegistrarEvento(this, entrada);
  }

  guardarDocumento(
    entrada: Omit<DocumentoEmpresa, 'id' | 'inquilino' | 'ingestadoEn'>,
    fragmentosTexto: { titulo: string; contenido: string }[] = []
  ): DocumentoEmpresa {
    return implGuardarDocumento(this, entrada, fragmentosTexto);
  }

  guardarRegla(entrada: Omit<ReglaEmpresa, 'id' | 'inquilino'>): ReglaEmpresa {
    return implGuardarRegla(this, entrada);
  }

  crearTablaElastica(
    nombreBase: string,
    origenArchivo: string,
    filas: Record<string, string | number | boolean | null>[]
  ): TablaElasticaMeta | null {
    return implCrearTablaElastica(this, nombreBase, origenArchivo, filas);
  }

  /** Indexa o actualiza una entrada en la tabla virtual FTS5. */
  indexarBusqueda(entrada: {
    origenId: string;
    tipo: string;
    titulo: string;
    contenido: string;
    origenArchivo: string;
  }): void {
    this.db
      .prepare('DELETE FROM indice_busqueda WHERE inquilino = ? AND origen_id = ?')
      .run(this.inquilino, entrada.origenId);
    this.db
      .prepare(
        'INSERT INTO indice_busqueda (inquilino, origen_id, tipo, titulo, contenido, origen_archivo) VALUES (?, ?, ?, ?, ?, ?)'
      )
      .run(
        this.inquilino,
        entrada.origenId,
        entrada.tipo,
        entrada.titulo,
        entrada.contenido,
        entrada.origenArchivo
      );
  }

  /** Búsqueda Full-Text (FTS5) tolerante a lenguaje natural y sin acentos. */
  buscarTexto(consulta: string, limite = 15): ImpactoBusqueda[] {
    const palabras = consulta
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((p) => p.length >= 2 && !STOPWORDS_ES.has(p));

    if (palabras.length === 0) return [];

    // Primero intentamos OR ponderado por BM25 de FTS5
    const exprFts = palabras.map((p) => `"${p}"*`).join(' OR ');
    const filas = this.db
      .prepare(`
        SELECT
          origen_id,
          tipo,
          titulo,
          snippet(indice_busqueda, 4, '[', ']', ' … ', 32) AS fragmento,
          origen_archivo,
          bm25(indice_busqueda) AS score
        FROM indice_busqueda
        WHERE inquilino = ? AND indice_busqueda MATCH ?
        ORDER BY score ASC
        LIMIT ?
      `)
      .all(this.inquilino, exprFts, limite) as Record<string, unknown>[];

    return filas.map((f) => ({
      origenId: String(f.origen_id),
      tipo: String(f.tipo),
      titulo: String(f.titulo),
      fragmento: String(f.fragmento),
      origenArchivo: String(f.origen_archivo),
      relevancia: Math.round(Math.abs(Number(f.score ?? 0)) * 100) / 100,
    }));
  }

  /** Ejecuta una consulta SQL de solo lectura sobre la base elástica. */
  consultarSqlSoloLectura(sql: string, parametros: (string | number | null)[] = []): Record<string, unknown>[] {
    const limpio = sql.trim();
    if (!/^(SELECT|WITH|PRAGMA\s+table_info)/i.test(limpio)) {
      throw new Error('Por seguridad (C7 / El Freno), consultarSqlSoloLectura solo permite sentencias SELECT o WITH.');
    }
    if (/\b(INSERT|UPDATE|DELETE|DROP|ALTER|CREATE|ATTACH|DETACH|REPLACE)\b/i.test(limpio)) {
      throw new Error('Sentencia de escritura detectada en consulta de solo lectura.');
    }
    return this.db.prepare(limpio).all(...parametros) as Record<string, unknown>[];
  }

  verificarCadenaEventos(): { integra: boolean; eventosVerificados: number; ultimaHuella: string; falloEnId?: string } {
    return implVerificarCadenaEventos(this);
  }

  crearPropuestaFreno(entrada: {
    accion: string;
    descripcion: string;
    datosPropuestos: Record<string, unknown>;
  }): PropuestaFreno {
    return implCrearPropuestaFreno(this, entrada);
  }

  confirmarPropuestaFreno(idPropuesta: string, citaUsuario: string): {
    confirmada: boolean;
    motivo: string;
    eventoGenerado?: EventoEmpresa;
  } {
    return implConfirmarPropuestaFreno(this, idPropuesta, citaUsuario);
  }

  obtenerRadiografia(): RadiografiaEmpresa {
    return implObtenerRadiografia(this);
  }

  listarReglas(dominio?: string): ReglaEmpresa[] {
    const filas = dominio
      ? (this.db
          .prepare('SELECT * FROM reglas WHERE inquilino = ? AND dominio = ? ORDER BY codigo ASC')
          .all(this.inquilino, dominio) as Record<string, unknown>[])
      : (this.db
          .prepare('SELECT * FROM reglas WHERE inquilino = ? ORDER BY dominio ASC, codigo ASC')
          .all(this.inquilino) as Record<string, unknown>[]);

    return filas.map((r) => ({
      id: String(r.id),
      inquilino: String(r.inquilino),
      dominio: String(r.dominio),
      codigo: String(r.codigo),
      titulo: String(r.titulo),
      condicion: String(r.condicion),
      veredicto: String(r.veredicto) as ReglaEmpresa['veredicto'],
      explicacion: String(r.explicacion),
      citaTextual: String(r.cita_textual),
      origenArchivo: String(r.origen_archivo),
    }));
  }
}

const STOPWORDS_ES = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'al', 'a', 'en',
  'con', 'por', 'para', 'sin', 'sobre', 'que', 'quien', 'como', 'cuando', 'donde',
  'cual', 'cuales', 'cuanto', 'cuantos', 'cuanta', 'cuantas', 'es', 'son', 'fue',
  'ha', 'han', 'hay', 'este', 'esta', 'estos', 'estas', 'ese', 'esa', 'esos', 'esas',
  'mi', 'tu', 'su', 'nuestro', 'nuestra', 'empresa', 'negocio', 'dime', 'mostrar',
  'ver', 'saber', 'tiene', 'tienen', 'mas', 'menos', 'muy', 'pero', 'si', 'no', 'o', 'y',
]);
