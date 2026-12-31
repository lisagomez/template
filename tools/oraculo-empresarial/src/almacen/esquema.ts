/**
 * Esquema SQL del Almacén Elástico: entidades, libro de eventos, documentos, reglas, tablas elásticas,
 * El Freno y el índice FTS5. Separado de `sqlite-local.ts` para no pasar las 500 líneas por archivo.
 */
import type { DatabaseSync } from 'node:sqlite';

export function inicializarEsquema(db: DatabaseSync): void {
  db.exec(`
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
