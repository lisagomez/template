/**
 * Implementación Local del Almacén Elástico sobre SQLite nativo (node:sqlite).
 * - Cero dependencias externas.
 * - Mismo dialecto SQL que Cloudflare D1.
 * - Incluye FTS5 (Full-Text Search sin acentos), cadena de hashes SHA-256 para eventos
 *   y creación dinámica de tablas SQL a partir de cualquier CSV/JSON de la empresa.
 */
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomUUID } from 'node:crypto';
import { mkdirSync, existsSync, copyFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { casaPorDefecto } from '../casa.ts';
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
    this.inicializarEsquema();
  }

  private inicializarEsquema(): void {
    this.db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA foreign_keys = ON;

      -- 1. Entidades maestras elásticas (clientes, proveedores, productos, empleados, activos, etc.)
      CREATE TABLE IF NOT EXISTS entidades (
        id TEXT PRIMARY KEY,
        inquilino TEXT NOT NULL,
        tipo TEXT NOT NULL,
        clave TEXT NOT NULL,
        nombre TEXT NOT NULL,
        estado TEXT NOT NULL DEFAULT 'ACTIVO',
        datos_json TEXT NOT NULL DEFAULT '{}',
        origen_archivo TEXT NOT NULL DEFAULT '',
        actualizado_en TEXT NOT NULL,
        UNIQUE(inquilino, tipo, clave)
      );
      CREATE INDEX IF NOT EXISTS idx_entidades_tipo ON entidades(inquilino, tipo);
      CREATE INDEX IF NOT EXISTS idx_entidades_nombre ON entidades(inquilino, nombre);

      -- 2. Libro inmutable de eventos con cadena criptográfica SHA-256
      CREATE TABLE IF NOT EXISTS eventos (
        id TEXT PRIMARY KEY,
        inquilino TEXT NOT NULL,
        dominio TEXT NOT NULL,
        tipo TEXT NOT NULL,
        fecha TEXT NOT NULL,
        entidad_id TEXT,
        entidad_nombre TEXT,
        monto_centavos INTEGER NOT NULL DEFAULT 0,
        moneda TEXT NOT NULL DEFAULT 'MXN',
        concepto TEXT NOT NULL,
        datos_json TEXT NOT NULL DEFAULT '{}',
        origen_archivo TEXT NOT NULL DEFAULT '',
        huella_previa TEXT NOT NULL,
        huella TEXT NOT NULL,
        creado_en TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_eventos_dominio_tipo ON eventos(inquilino, dominio, tipo);
      CREATE INDEX IF NOT EXISTS idx_eventos_fecha ON eventos(inquilino, fecha);
      CREATE INDEX IF NOT EXISTS idx_eventos_entidad ON eventos(inquilino, entidad_id);

      -- 3. Documentos y archivos ingestados (CFDI XML, PDF, Markdown, Contratos, CSV)
      CREATE TABLE IF NOT EXISTS documentos (
        id TEXT PRIMARY KEY,
        inquilino TEXT NOT NULL,
        tipo TEXT NOT NULL,
        nombre_archivo TEXT NOT NULL,
        ruta_original TEXT NOT NULL,
        hash_archivo TEXT NOT NULL UNIQUE,
        tamano_bytes INTEGER NOT NULL DEFAULT 0,
        fecha_documento TEXT,
        emisor_rfc TEXT,
        receptor_rfc TEXT,
        total_centavos INTEGER,
        moneda TEXT,
        resumen TEXT NOT NULL,
        extraido_json TEXT NOT NULL DEFAULT '{}',
        ingestado_en TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_documentos_tipo ON documentos(inquilino, tipo);
      CREATE INDEX IF NOT EXISTS idx_documentos_rfc ON documentos(inquilino, emisor_rfc, receptor_rfc);

      -- 4. Grafo de reglas y políticas empresariales con cita textual
      CREATE TABLE IF NOT EXISTS reglas (
        id TEXT PRIMARY KEY,
        inquilino TEXT NOT NULL,
        dominio TEXT NOT NULL,
        codigo TEXT NOT NULL,
        titulo TEXT NOT NULL,
        condicion TEXT NOT NULL,
        veredicto TEXT NOT NULL,
        explicacion TEXT NOT NULL,
        cita_textual TEXT NOT NULL,
        origen_archivo TEXT NOT NULL,
        UNIQUE(inquilino, codigo)
      );
      CREATE INDEX IF NOT EXISTS idx_reglas_dominio ON reglas(inquilino, dominio);

      -- 5. Catálogo de tablas elásticas creadas dinámicamente desde CSV/TSV/JSON
      CREATE TABLE IF NOT EXISTS tablas_elasticas (
        nombre_tabla TEXT PRIMARY KEY,
        inquilino TEXT NOT NULL,
        nombre_original TEXT NOT NULL,
        origen_archivo TEXT NOT NULL,
        columnas_json TEXT NOT NULL,
        total_filas INTEGER NOT NULL DEFAULT 0,
        ingestado_en TEXT NOT NULL
      );

      -- 6. El Freno: Compuerta humana para acciones de escritura propuestas por el agente
      CREATE TABLE IF NOT EXISTS propuestas_freno (
        id TEXT PRIMARY KEY,
        inquilino TEXT NOT NULL,
        accion TEXT NOT NULL,
        descripcion TEXT NOT NULL,
        datos_json TEXT NOT NULL,
        cita_requerida TEXT NOT NULL,
        huella TEXT NOT NULL,
        estado TEXT NOT NULL DEFAULT 'PENDIENTE',
        creado_en TEXT NOT NULL,
        resuelto_en TEXT
      );

      -- 7. Índice FTS5 (Full-Text Search insensible a acentos y mayúsculas)
      CREATE VIRTUAL TABLE IF NOT EXISTS indice_busqueda USING fts5(
        inquilino,
        origen_id,
        tipo,
        titulo,
        contenido,
        origen_archivo,
        tokenize='unicode61 remove_diacritics 2'
      );
    `);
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

  /**
   * Borra todo lo cargado, de todos los inquilinos: filas, tablas elásticas, índice de búsqueda y las copias de los
   * documentos. Borrar filas no basta (medido el 2026-11-16 con la demo): sin `VACUUM`, el RFC 69-B seguía 11 veces en
   * las páginas libres del archivo; y con la base abierta, sin vaciar el WAL, seguía 214 veces en `-wal`. En
   * `archivos/` solo se borra lo que tiene nombre de copia (hash + extensión): lo demás no es del Oráculo.
   */
  vaciarTodo(): { tablasBorradas: number; copiasBorradas: number } {
    const tablas = this.consultarSqlSoloLectura('SELECT nombre_tabla FROM tablas_elasticas');
    this.db.exec(`
      DELETE FROM entidades;
      DELETE FROM eventos;
      DELETE FROM documentos;
      DELETE FROM reglas;
      DELETE FROM propuestas_freno;
      DELETE FROM indice_busqueda;
    `);
    for (const t of tablas) this.db.exec(`DROP TABLE IF EXISTS "${String(t.nombre_tabla)}";`);
    this.db.exec('DELETE FROM tablas_elasticas;');
    this.db.exec('VACUUM;');
    this.db.exec('PRAGMA wal_checkpoint(TRUNCATE);');

    let copiasBorradas = 0;
    if (this.rutaDb !== ':memory:' && existsSync(this.rutaBlobs)) {
      for (const nombre of readdirSync(this.rutaBlobs)) {
        if (!/^[0-9a-f]{64}\.[a-z0-9]{1,10}$/.test(nombre)) continue;
        rmSync(join(this.rutaBlobs, nombre));
        copiasBorradas++;
      }
    }
    return { tablasBorradas: tablas.length, copiasBorradas };
  }

  /** Verifica si un archivo con ese hash SHA-256 ya fue ingestado previamente. */
  documentoYaIngestado(hashArchivo: string): DocumentoEmpresa | null {
    const fila = this.db
      .prepare('SELECT * FROM documentos WHERE hash_archivo = ? LIMIT 1')
      .get(hashArchivo) as Record<string, unknown> | undefined;
    if (!fila) return null;
    return this.mapearDocumento(fila);
  }

  /** Inserta o actualiza una entidad en el catálogo maestro y la indexa en FTS5. */
  guardarEntidad(entrada: {
    tipo: string;
    clave: string;
    nombre: string;
    estado?: string;
    datos?: Record<string, unknown>;
    origenArchivo: string;
  }): EntidadEmpresa {
    const ahora = new Date().toISOString();
    const claveLimpia = entrada.clave.trim().toUpperCase();
    const existente = this.db
      .prepare('SELECT id, datos_json FROM entidades WHERE inquilino = ? AND tipo = ? AND clave = ?')
      .get(this.inquilino, entrada.tipo, claveLimpia) as { id: string; datos_json: string } | undefined;

    const id = existente?.id ?? `ent_${randomUUID().slice(0, 12)}`;
    const datosPrevios = existente ? (JSON.parse(existente.datos_json) as Record<string, unknown>) : {};
    const datosCombinados = { ...datosPrevios, ...(entrada.datos ?? {}) };
    const datosStr = JSON.stringify(datosCombinados);

    this.db
      .prepare(`
        INSERT INTO entidades (id, inquilino, tipo, clave, nombre, estado, datos_json, origen_archivo, actualizado_en)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(inquilino, tipo, clave) DO UPDATE SET
          nombre = excluded.nombre,
          estado = excluded.estado,
          datos_json = excluded.datos_json,
          origen_archivo = excluded.origen_archivo,
          actualizado_en = excluded.actualizado_en
      `)
      .run(
        id,
        this.inquilino,
        entrada.tipo,
        claveLimpia,
        entrada.nombre.trim(),
        entrada.estado ?? 'ACTIVO',
        datosStr,
        entrada.origenArchivo,
        ahora
      );

    this.indexarBusqueda({
      origenId: id,
      tipo: `entidad:${entrada.tipo}`,
      titulo: `${entrada.tipo.toUpperCase()}: ${entrada.nombre} (${claveLimpia})`,
      contenido: `${entrada.nombre} ${claveLimpia} ${ Object.entries(datosCombinados).map(([k, v]) => `${k}: ${String(v)}`).join(' | ') }`,
      origenArchivo: entrada.origenArchivo,
    });

    return {
      id,
      inquilino: this.inquilino,
      tipo: entrada.tipo,
      clave: claveLimpia,
      nombre: entrada.nombre.trim(),
      estado: entrada.estado ?? 'ACTIVO',
      datos: datosCombinados,
      origenArchivo: entrada.origenArchivo,
      actualizadoEn: ahora,
    };
  }

  /** Registra un evento en el libro append-only encadenando su huella SHA-256 con el evento anterior. */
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
    const id = entrada.id ?? `evt_${randomUUID().slice(0, 12)}`;
    const existente = this.db
      .prepare('SELECT * FROM eventos WHERE id = ? LIMIT 1')
      .get(id) as Record<string, unknown> | undefined;
    if (existente) {
      return this.mapearEvento(existente);
    }

    const ultimo = this.db
      .prepare('SELECT huella FROM eventos WHERE inquilino = ? ORDER BY rowid DESC LIMIT 1')
      .get(this.inquilino) as { huella: string } | undefined;

    const huellaPrevia = ultimo?.huella ?? 'GENESIS_00000000000000000000000000000000000000000000000000000000';
    const ahora = new Date().toISOString();
    const montoCentavos = Math.round(entrada.montoCentavos ?? 0);
    const moneda = (entrada.moneda ?? 'MXN').toUpperCase();
    const datosStr = JSON.stringify(entrada.datos ?? {});

    const materialHuella = [
      this.inquilino,
      id,
      entrada.dominio,
      entrada.tipo,
      entrada.fecha,
      entrada.entidadId ?? '',
      String(montoCentavos),
      moneda,
      entrada.concepto,
      datosStr,
      huellaPrevia,
    ].join('|');
    const huella = sha256(materialHuella);

    this.db
      .prepare(`
        INSERT INTO eventos (
          id, inquilino, dominio, tipo, fecha, entidad_id, entidad_nombre,
          monto_centavos, moneda, concepto, datos_json, origen_archivo,
          huella_previa, huella, creado_en
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        id,
        this.inquilino,
        entrada.dominio,
        entrada.tipo,
        entrada.fecha,
        entrada.entidadId ?? null,
        entrada.entidadNombre ?? null,
        montoCentavos,
        moneda,
        entrada.concepto,
        datosStr,
        entrada.origenArchivo,
        huellaPrevia,
        huella,
        ahora
      );

    this.indexarBusqueda({
      origenId: id,
      tipo: `evento:${entrada.tipo}`,
      titulo: `${entrada.tipo.toUpperCase()} (${entrada.fecha}) - ${entrada.entidadNombre ?? ''} ${formateaMoneda(montoCentavos, moneda)}`,
      contenido: `${entrada.concepto} | Entidad: ${entrada.entidadNombre ?? 'N/A'} (${entrada.entidadId ?? ''}) | Monto: ${formateaMoneda(montoCentavos, moneda)} | Dominio: ${entrada.dominio} | ${datosStr}`,
      origenArchivo: entrada.origenArchivo,
    });

    return {
      id,
      inquilino: this.inquilino,
      dominio: entrada.dominio,
      tipo: entrada.tipo,
      fecha: entrada.fecha,
      entidadId: entrada.entidadId ?? null,
      entidadNombre: entrada.entidadNombre ?? null,
      montoCentavos,
      moneda,
      concepto: entrada.concepto,
      datos: entrada.datos ?? {},
      origenArchivo: entrada.origenArchivo,
      huellaPrevia,
      huella,
      creadoEn: ahora,
    };
  }

  /** Registra un documento ingestado y sus fragmentos de texto en el buscador FTS5. */
  guardarDocumento(
    entrada: Omit<DocumentoEmpresa, 'id' | 'inquilino' | 'ingestadoEn'>,
    fragmentosTexto: { titulo: string; contenido: string }[] = []
  ): DocumentoEmpresa {
    const id = `doc_${entrada.hashArchivo.slice(0, 16)}`;
    const ahora = new Date().toISOString();
    const extraidoStr = JSON.stringify(entrada.extraido ?? {});

    this.db
      .prepare(`
        INSERT INTO documentos (
          id, inquilino, tipo, nombre_archivo, ruta_original, hash_archivo,
          tamano_bytes, fecha_documento, emisor_rfc, receptor_rfc,
          total_centavos, moneda, resumen, extraido_json, ingestado_en
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(hash_archivo) DO UPDATE SET
          resumen = excluded.resumen,
          extraido_json = excluded.extraido_json,
          ingestado_en = excluded.ingestado_en
      `)
      .run(
        id,
        this.inquilino,
        entrada.tipo,
        entrada.nombreArchivo,
        entrada.rutaOriginal,
        entrada.hashArchivo,
        entrada.tamanoBytes,
        entrada.fechaDocumento,
        entrada.emisorRfc,
        entrada.receptorRfc,
        entrada.totalCentavos,
        entrada.moneda,
        entrada.resumen,
        extraidoStr,
        ahora
      );

    this.indexarBusqueda({
      origenId: id,
      tipo: `documento:${entrada.tipo}`,
      titulo: `${entrada.nombreArchivo} (${entrada.tipo})`,
      contenido: `${entrada.resumen} ${entrada.emisorRfc ?? ''} ${entrada.receptorRfc ?? ''}`,
      origenArchivo: entrada.rutaOriginal,
    });

    fragmentosTexto.forEach((frag, idx) => {
      this.indexarBusqueda({
        origenId: `${id}_frag_${idx + 1}`,
        tipo: 'fragmento_documento',
        titulo: `${entrada.nombreArchivo} › ${frag.titulo}`,
        contenido: frag.contenido,
        origenArchivo: entrada.rutaOriginal,
      });
    });

    return {
      id,
      inquilino: this.inquilino,
      ...entrada,
      ingestadoEn: ahora,
    };
  }

  /** Registra una regla o política determinista en el grafo de la empresa. */
  guardarRegla(entrada: Omit<ReglaEmpresa, 'id' | 'inquilino'>): ReglaEmpresa {
    const id = `reg_${sha256(`${this.inquilino}:${entrada.codigo}`).slice(0, 12)}`;
    this.db
      .prepare(`
        INSERT INTO reglas (
          id, inquilino, dominio, codigo, titulo, condicion,
          veredicto, explicacion, cita_textual, origen_archivo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(inquilino, codigo) DO UPDATE SET
          dominio = excluded.dominio,
          titulo = excluded.titulo,
          condicion = excluded.condicion,
          veredicto = excluded.veredicto,
          explicacion = excluded.explicacion,
          cita_textual = excluded.cita_textual,
          origen_archivo = excluded.origen_archivo
      `)
      .run(
        id,
        this.inquilino,
        entrada.dominio,
        entrada.codigo,
        entrada.titulo,
        entrada.condicion,
        entrada.veredicto,
        entrada.explicacion,
        entrada.citaTextual,
        entrada.origenArchivo
      );

    this.indexarBusqueda({
      origenId: id,
      tipo: `regla:${entrada.dominio}`,
      titulo: `[${entrada.codigo}] ${entrada.titulo} (${entrada.veredicto})`,
      contenido: `${entrada.titulo} | Condición: ${entrada.condicion} | Veredicto: ${entrada.veredicto} | Explicación: ${entrada.explicacion} | Cita: ${entrada.citaTextual}`,
      origenArchivo: entrada.origenArchivo,
    });

    return { id, inquilino: this.inquilino, ...entrada };
  }

  /**
   * Crea una tabla SQL elástica en vivo a partir de cualquier CSV, TSV o arreglo JSON
   * para que el Oráculo pueda correr agregaciones SQL exactas (SUM, COUNT, GROUP BY)
   * sobre cualquier archivo nuevo que el cliente ponga en su carpeta.
   */
  crearTablaElastica(
    nombreBase: string,
    origenArchivo: string,
    filas: Record<string, string | number | boolean | null>[]
  ): TablaElasticaMeta | null {
    if (filas.length === 0) return null;
    const slug = nombreBase
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    const nombreTabla = `tabla_${slug || 'datos'}`;

    const nombresColsOriginales = Object.keys(filas[0]);
    if (nombresColsOriginales.length === 0) return null;

    const columnas = nombresColsOriginales.map((colOrig, idx) => {
      const limpio = colOrig
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
      const nombreCol = limpio && !/^\d/.test(limpio) ? limpio : `col_${idx + 1}`;

      let esNumero = true;
      let esEntero = true;
      let vistos = 0;
      let ejemplo = '';

      for (const f of filas.slice(0, 50)) {
        const val = f[colOrig];
        if (val === null || val === undefined || String(val).trim() === '') continue;
        const txt = String(val).trim();
        if (!ejemplo) ejemplo = txt;
        vistos++;
        const limpioNum = txt.replace(/[$,\s]/g, '');
        if (!/^-?\d+(\.\d+)?$/.test(limpioNum)) {
          esNumero = false;
          esEntero = false;
          break;
        }
        if (limpioNum.includes('.')) {
          esEntero = false;
        }
      }

      const tipoSql: 'TEXT' | 'REAL' | 'INTEGER' =
        vistos === 0 ? 'TEXT' : esEntero ? 'INTEGER' : esNumero ? 'REAL' : 'TEXT';

      return { colOrig, nombre: nombreCol, tipoSql, ejemplo };
    });

    // Asegurar nombres de columna únicos
    const usados = new Set<string>();
    for (const c of columnas) {
      let candidato = c.nombre;
      let sufijo = 2;
      while (usados.has(candidato)) {
        candidato = `${c.nombre}_${sufijo++}`;
      }
      c.nombre = candidato;
      usados.add(candidato);
    }

    const definicionCols = columnas.map((c) => `"${c.nombre}" ${c.tipoSql}`).join(', ');
    this.db.exec(`DROP TABLE IF EXISTS "${nombreTabla}";`);
    this.db.exec(`CREATE TABLE "${nombreTabla}" (_fila_id INTEGER PRIMARY KEY AUTOINCREMENT, ${definicionCols});`);

    const placeholders = columnas.map(() => '?').join(', ');
    const listaCols = columnas.map((c) => `"${c.nombre}"`).join(', ');
    const stmtInsert = this.db.prepare(`INSERT INTO "${nombreTabla}" (${listaCols}) VALUES (${placeholders})`);

    this.db.exec('BEGIN');
    try {
      for (const f of filas) {
        const valores = columnas.map((c) => {
          const bruto = f[c.colOrig];
          if (bruto === null || bruto === undefined || String(bruto).trim() === '') return null;
          if (c.tipoSql === 'INTEGER' || c.tipoSql === 'REAL') {
            const num = Number(String(bruto).replace(/[$,\s]/g, ''));
            return Number.isFinite(num) ? num : null;
          }
          return String(bruto).trim();
        });
        stmtInsert.run(...valores);
      }
      this.db.exec('COMMIT');
    } catch (err) {
      this.db.exec('ROLLBACK');
      throw err;
    }

    const ahora = new Date().toISOString();
    const metaCols = columnas.map((c) => ({ nombre: c.nombre, tipoSql: c.tipoSql, ejemplo: c.ejemplo }));

    this.db
      .prepare(`
        INSERT INTO tablas_elasticas (nombre_tabla, inquilino, nombre_original, origen_archivo, columnas_json, total_filas, ingestado_en)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(nombre_tabla) DO UPDATE SET
          nombre_original = excluded.nombre_original,
          origen_archivo = excluded.origen_archivo,
          columnas_json = excluded.columnas_json,
          total_filas = excluded.total_filas,
          ingestado_en = excluded.ingestado_en
      `)
      .run(nombreTabla, this.inquilino, nombreBase, origenArchivo, JSON.stringify(metaCols), filas.length, ahora);

    return {
      nombreTabla,
      nombreOriginal: nombreBase,
      origenArchivo,
      columnas: metaCols,
      totalFilas: filas.length,
      ingestadoEn: ahora,
    };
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
      .replace(/[\u0300-\u036f]/g, '')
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

  /** Verifica de punta a punta la cadena criptográfica SHA-256 de los eventos. */
  verificarCadenaEventos(): { integra: boolean; eventosVerificados: number; ultimaHuella: string; falloEnId?: string } {
    const filas = this.db
      .prepare('SELECT * FROM eventos WHERE inquilino = ? ORDER BY rowid ASC')
      .all(this.inquilino) as Record<string, unknown>[];

    let huellaEsperadaPrevia = 'GENESIS_00000000000000000000000000000000000000000000000000000000';
    for (const f of filas) {
      if (String(f.huella_previa) !== huellaEsperadaPrevia) {
        return {
          integra: false,
          eventosVerificados: filas.length,
          ultimaHuella: huellaEsperadaPrevia,
          falloEnId: String(f.id),
        };
      }
      const material = [
        String(f.inquilino),
        String(f.id),
        String(f.dominio),
        String(f.tipo),
        String(f.fecha),
        String(f.entidad_id ?? ''),
        String(f.monto_centavos),
        String(f.moneda),
        String(f.concepto),
        String(f.datos_json),
        huellaEsperadaPrevia,
      ].join('|');
      const calculada = sha256(material);
      if (calculada !== String(f.huella)) {
        return {
          integra: false,
          eventosVerificados: filas.length,
          ultimaHuella: calculada,
          falloEnId: String(f.id),
        };
      }
      huellaEsperadaPrevia = calculada;
    }

    return {
      integra: true,
      eventosVerificados: filas.length,
      ultimaHuella: huellaEsperadaPrevia,
    };
  }

  /** Crea una propuesta en El Freno para que ninguna escritura ocurra sin confirmación humana. */
  crearPropuestaFreno(entrada: {
    accion: string;
    descripcion: string;
    datosPropuestos: Record<string, unknown>;
  }): PropuestaFreno {
    const id = `freno_${randomUUID().slice(0, 8)}`;
    const ahora = new Date().toISOString();
    const citaRequerida = `CONFIRMAR ${id}`;
    const datosStr = JSON.stringify(entrada.datosPropuestos);
    const huella = sha256(`${this.inquilino}|${id}|${entrada.accion}|${datosStr}|${ahora}`);

    this.db
      .prepare(`
        INSERT INTO propuestas_freno (
          id, inquilino, accion, descripcion, datos_json, cita_requerida, huella, estado, creado_en
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDIENTE', ?)
      `)
      .run(id, this.inquilino, entrada.accion, entrada.descripcion, datosStr, citaRequerida, huella, ahora);

    return {
      id,
      inquilino: this.inquilino,
      accion: entrada.accion,
      descripcion: entrada.descripcion,
      datosPropuestos: entrada.datosPropuestos,
      citaRequerida,
      huella,
      estado: 'PENDIENTE',
      creadoEn: ahora,
      resueltoEn: null,
    };
  }

  /** Confirma y ejecuta una propuesta de El Freno verificando la cita textual exacta. */
  confirmarPropuestaFreno(idPropuesta: string, citaUsuario: string): {
    confirmada: boolean;
    motivo: string;
    eventoGenerado?: EventoEmpresa;
  } {
    const fila = this.db
      .prepare('SELECT * FROM propuestas_freno WHERE inquilino = ? AND id = ?')
      .get(this.inquilino, idPropuesta) as Record<string, unknown> | undefined;

    if (!fila) {
      return { confirmada: false, motivo: `No existe la propuesta ${idPropuesta}.` };
    }
    if (String(fila.estado) !== 'PENDIENTE') {
      return { confirmada: false, motivo: `La propuesta ${idPropuesta} ya está en estado ${String(fila.estado)}.` };
    }
    const citaEsperada = String(fila.cita_requerida);
    if (citaUsuario.trim() !== citaEsperada) {
      return {
        confirmada: false,
        motivo: `Cita de confirmación incorrecta. Para autorizar esta acción debes indicar exactamente: "${citaEsperada}"`,
      };
    }

    const ahora = new Date().toISOString();
    const datos = JSON.parse(String(fila.datos_json)) as Record<string, unknown>;
    const accion = String(fila.accion);

    // Ejecutar acción y sellar evento en la cadena
    if (accion === 'registrar_regla' && typeof datos.codigo === 'string') {
      this.guardarRegla({
        dominio: String(datos.dominio ?? 'general'),
        codigo: String(datos.codigo),
        titulo: String(datos.titulo ?? datos.codigo),
        condicion: String(datos.condicion ?? 'Siempre'),
        veredicto: (datos.veredicto as ReglaEmpresa['veredicto']) ?? 'OBLIGATORIO',
        explicacion: String(datos.explicacion ?? ''),
        citaTextual: String(datos.citaTextual ?? fila.descripcion),
        origenArchivo: 'aprobado_por_freno',
      });
    } else if (accion === 'registrar_entidad' && typeof datos.clave === 'string') {
      this.guardarEntidad({
        tipo: String(datos.tipo ?? 'general'),
        clave: String(datos.clave),
        nombre: String(datos.nombre ?? datos.clave),
        datos,
        origenArchivo: 'aprobado_por_freno',
      });
    }

    const evento = this.registrarEvento({
      dominio: String(datos.dominio ?? 'operacion'),
      tipo: accion,
      fecha: String(datos.fecha ?? ahora.slice(0, 10)),
      entidadId: typeof datos.entidadId === 'string' ? datos.entidadId : null,
      entidadNombre: typeof datos.entidadNombre === 'string' ? datos.entidadNombre : null,
      montoCentavos: typeof datos.montoPesos === 'number' ? Math.round(datos.montoPesos * 100) : 0,
      moneda: typeof datos.moneda === 'string' ? datos.moneda : 'MXN',
      concepto: String(fila.descripcion),
      datos: { ...datos, frenoId: idPropuesta, huellaPropuesta: String(fila.huella) },
      origenArchivo: 'freno_humano',
    });

    this.db
      .prepare("UPDATE propuestas_freno SET estado = 'CONFIRMADA', resuelto_en = ? WHERE id = ?")
      .run(ahora, idPropuesta);

    return {
      confirmada: true,
      motivo: `Propuesta ${idPropuesta} confirmada y sellada en la cadena con huella ${evento.huella.slice(0, 16)}…`,
      eventoGenerado: evento,
    };
  }

  /** Devuelve la radiografía completa y determinista del estado actual de la empresa. */
  obtenerRadiografia(): RadiografiaEmpresa {
    const contar = (tabla: string, extraWhere = '') => {
      const r = this.db
        .prepare(`SELECT COUNT(*) AS n FROM ${tabla} WHERE inquilino = ? ${extraWhere}`)
        .get(this.inquilino) as { n: number };
      return Number(r?.n ?? 0);
    };

    const entidadesPorTipo = this.db
      .prepare('SELECT tipo, COUNT(*) AS cantidad FROM entidades WHERE inquilino = ? GROUP BY tipo ORDER BY cantidad DESC')
      .all(this.inquilino) as { tipo: string; cantidad: number }[];

    const documentosPorTipo = this.db
      .prepare('SELECT tipo, COUNT(*) AS cantidad FROM documentos WHERE inquilino = ? GROUP BY tipo ORDER BY cantidad DESC')
      .all(this.inquilino) as { tipo: string; cantidad: number }[];

    const dominioReglas = this.db
      .prepare('SELECT dominio, COUNT(*) AS cantidad FROM reglas WHERE inquilino = ? GROUP BY dominio ORDER BY cantidad DESC')
      .all(this.inquilino) as { dominio: string; cantidad: number }[];

    const sumasFinanzas = this.db
      .prepare(`
        SELECT
          COALESCE(SUM(CASE WHEN tipo IN ('cfdi_ingreso', 'venta', 'ingreso', 'cobro') THEN monto_centavos ELSE 0 END), 0) AS ingresos,
          COALESCE(SUM(CASE WHEN tipo IN ('cfdi_egreso', 'gasto', 'compra', 'egreso', 'pago', 'nomina') THEN monto_centavos ELSE 0 END), 0) AS egresos,
          COUNT(CASE WHEN tipo IN ('cfdi_ingreso', 'venta', 'ingreso') THEN 1 END) AS num_ingresos,
          COUNT(CASE WHEN tipo IN ('cfdi_egreso', 'gasto', 'compra', 'egreso', 'nomina') THEN 1 END) AS num_egresos
        FROM eventos
        WHERE inquilino = ?
      `)
      .get(this.inquilino) as {
        ingresos: number;
        egresos: number;
        num_ingresos: number;
        num_egresos: number;
      };

    const monedas = (
      this.db
        .prepare('SELECT DISTINCT moneda FROM eventos WHERE inquilino = ?')
        .all(this.inquilino) as { moneda: string }[]
    ).map((m) => m.moneda);

    const topClientes = (
      this.db
        .prepare(`
          SELECT
            COALESCE(entidad_id, 'SIN_ID') AS clave,
            COALESCE(entidad_nombre, 'Cliente General') AS nombre,
            ROUND(SUM(monto_centavos) / 100.0, 2) AS totalPesos,
            COUNT(*) AS operaciones
          FROM eventos
          WHERE inquilino = ? AND tipo IN ('cfdi_ingreso', 'venta', 'ingreso')
          GROUP BY clave, nombre
          ORDER BY totalPesos DESC
          LIMIT 5
        `)
        .all(this.inquilino) as { clave: string; nombre: string; totalPesos: number; operaciones: number }[]
    );

    const topProveedores = (
      this.db
        .prepare(`
          SELECT
            COALESCE(entidad_id, 'SIN_ID') AS clave,
            COALESCE(entidad_nombre, 'Proveedor General') AS nombre,
            ROUND(SUM(monto_centavos) / 100.0, 2) AS totalPesos,
            COUNT(*) AS operaciones
          FROM eventos
          WHERE inquilino = ? AND tipo IN ('cfdi_egreso', 'gasto', 'compra', 'egreso')
          GROUP BY clave, nombre
          ORDER BY totalPesos DESC
          LIMIT 5
        `)
        .all(this.inquilino) as { clave: string; nombre: string; totalPesos: number; operaciones: number }[]
    );

    const tablasDisponibles = (
      this.db
        .prepare('SELECT * FROM tablas_elasticas WHERE inquilino = ? ORDER BY nombre_tabla ASC')
        .all(this.inquilino) as Record<string, unknown>[]
    ).map((t) => ({
      nombreTabla: String(t.nombre_tabla),
      nombreOriginal: String(t.nombre_original),
      origenArchivo: String(t.origen_archivo),
      columnas: JSON.parse(String(t.columnas_json)) as TablaElasticaMeta['columnas'],
      totalFilas: Number(t.total_filas),
      ingestadoEn: String(t.ingestado_en),
    }));

    const ingresosCentavos = Number(sumasFinanzas.ingresos ?? 0);
    const egresosCentavos = Number(sumasFinanzas.egresos ?? 0);
    const balanceNetoCentavos = ingresosCentavos - egresosCentavos;
    const cadena = this.verificarCadenaEventos();

    return {
      inquilino: this.inquilino,
      modoAlmacen: (process.env.ORACULO_MODO as 'local' | 'cloudflare') || 'local',
      rutaBaseDatos: this.rutaDb,
      resumenGeneral: {
        totalDocumentos: contar('documentos'),
        totalEntidades: contar('entidades'),
        totalEventos: contar('eventos'),
        totalReglas: contar('reglas'),
        totalTablasElasticas: contar('tablas_elasticas'),
        propuestasPendientesFreno: contar('propuestas_freno', "AND estado = 'PENDIENTE'"),
      },
      entidadesPorTipo,
      documentosPorTipo,
      finanzas: {
        ingresosCentavos,
        egresosCentavos,
        balanceNetoCentavos,
        ingresosFormateados: formateaMoneda(ingresosCentavos),
        egresosFormateados: formateaMoneda(egresosCentavos),
        balanceFormateado: formateaMoneda(balanceNetoCentavos),
        totalFacturasIngreso: Number(sumasFinanzas.num_ingresos ?? 0),
        totalFacturasEgreso: Number(sumasFinanzas.num_egresos ?? 0),
        monedasDetectadas: monedas.length > 0 ? monedas : ['MXN'],
      },
      topClientes,
      topProveedores,
      tablasDisponibles,
      dominioReglas,
      integridadCadenaEventos: {
        integra: cadena.integra,
        eventosVerificados: cadena.eventosVerificados,
        ultimaHuella: cadena.ultimaHuella,
      },
    };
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

  private mapearDocumento(f: Record<string, unknown>): DocumentoEmpresa {
    return {
      id: String(f.id),
      inquilino: String(f.inquilino),
      tipo: String(f.tipo),
      nombreArchivo: String(f.nombre_archivo),
      rutaOriginal: String(f.ruta_original),
      hashArchivo: String(f.hash_archivo),
      tamanoBytes: Number(f.tamano_bytes),
      fechaDocumento: f.fecha_documento ? String(f.fecha_documento) : null,
      emisorRfc: f.emisor_rfc ? String(f.emisor_rfc) : null,
      receptorRfc: f.receptor_rfc ? String(f.receptor_rfc) : null,
      totalCentavos: f.total_centavos !== null && f.total_centavos !== undefined ? Number(f.total_centavos) : null,
      moneda: f.moneda ? String(f.moneda) : null,
      resumen: String(f.resumen),
      extraido: JSON.parse(String(f.extraido_json || '{}')) as Record<string, unknown>,
      ingestadoEn: String(f.ingestado_en),
    };
  }

  private mapearEvento(f: Record<string, unknown>): EventoEmpresa {
    return {
      id: String(f.id),
      inquilino: String(f.inquilino),
      dominio: String(f.dominio),
      tipo: String(f.tipo),
      fecha: String(f.fecha),
      entidadId: f.entidad_id ? String(f.entidad_id) : null,
      entidadNombre: f.entidad_nombre ? String(f.entidad_nombre) : null,
      montoCentavos: Number(f.monto_centavos),
      moneda: String(f.moneda),
      concepto: String(f.concepto),
      datos: JSON.parse(String(f.datos_json || '{}')) as Record<string, unknown>,
      origenArchivo: String(f.origen_archivo),
      huellaPrevia: String(f.huella_previa),
      huella: String(f.huella),
      creadoEn: String(f.creado_en),
    };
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
