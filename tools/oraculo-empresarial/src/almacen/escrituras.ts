/**
 * Escrituras del Almacén Elástico: entidades, el libro de eventos (con su cadena SHA-256) y documentos y
 * reglas ingestados. Separado de `sqlite-local.ts` para no pasar las 500 líneas por archivo.
 */
import { randomUUID } from 'node:crypto';
import { formateaMoneda, sha256, type AlmacenSqliteLocal } from './sqlite-local.ts';
import type { DocumentoEmpresa, EntidadEmpresa, EventoEmpresa, ReglaEmpresa } from './tipos.ts';

export function mapearDocumento(f: Record<string, unknown>): DocumentoEmpresa {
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

export function mapearEvento(f: Record<string, unknown>): EventoEmpresa {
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

/** Verifica si un archivo con ese hash SHA-256 ya fue ingestado previamente. */
export function documentoYaIngestado(almacen: AlmacenSqliteLocal, hashArchivo: string): DocumentoEmpresa | null {
  const fila = almacen.db
    .prepare('SELECT * FROM documentos WHERE hash_archivo = ? LIMIT 1')
    .get(hashArchivo) as Record<string, unknown> | undefined;
  if (!fila) return null;
  return mapearDocumento(fila);
}

/** Inserta o actualiza una entidad en el catálogo maestro y la indexa en FTS5. */
export function guardarEntidad(
  almacen: AlmacenSqliteLocal,
  entrada: {
    tipo: string;
    clave: string;
    nombre: string;
    estado?: string;
    datos?: Record<string, unknown>;
    origenArchivo: string;
  }
): EntidadEmpresa {
  const ahora = new Date().toISOString();
  const claveLimpia = entrada.clave.trim().toUpperCase();
  const existente = almacen.db
    .prepare('SELECT id, datos_json FROM entidades WHERE inquilino = ? AND tipo = ? AND clave = ?')
    .get(almacen.inquilino, entrada.tipo, claveLimpia) as { id: string; datos_json: string } | undefined;

  const id = existente?.id ?? `ent_${randomUUID().slice(0, 12)}`;
  const datosPrevios = existente ? (JSON.parse(existente.datos_json) as Record<string, unknown>) : {};
  const datosCombinados = { ...datosPrevios, ...(entrada.datos ?? {}) };
  const datosStr = JSON.stringify(datosCombinados);

  almacen.db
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
      almacen.inquilino,
      entrada.tipo,
      claveLimpia,
      entrada.nombre.trim(),
      entrada.estado ?? 'ACTIVO',
      datosStr,
      entrada.origenArchivo,
      ahora
    );

  almacen.indexarBusqueda({
    origenId: id,
    tipo: `entidad:${entrada.tipo}`,
    titulo: `${entrada.tipo.toUpperCase()}: ${entrada.nombre} (${claveLimpia})`,
    contenido: `${entrada.nombre} ${claveLimpia} ${Object.entries(datosCombinados).map(([k, v]) => `${k}: ${String(v)}`).join(' | ')}`,
    origenArchivo: entrada.origenArchivo,
  });

  return {
    id,
    inquilino: almacen.inquilino,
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
export function registrarEvento(
  almacen: AlmacenSqliteLocal,
  entrada: {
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
  }
): EventoEmpresa {
  const id = entrada.id ?? `evt_${randomUUID().slice(0, 12)}`;
  const existente = almacen.db
    .prepare('SELECT * FROM eventos WHERE id = ? LIMIT 1')
    .get(id) as Record<string, unknown> | undefined;
  if (existente) {
    return mapearEvento(existente);
  }

  const ultimo = almacen.db
    .prepare('SELECT huella FROM eventos WHERE inquilino = ? ORDER BY rowid DESC LIMIT 1')
    .get(almacen.inquilino) as { huella: string } | undefined;

  const huellaPrevia = ultimo?.huella ?? 'GENESIS_00000000000000000000000000000000000000000000000000000000';
  const ahora = new Date().toISOString();
  const montoCentavos = Math.round(entrada.montoCentavos ?? 0);
  const moneda = (entrada.moneda ?? 'MXN').toUpperCase();
  const datosStr = JSON.stringify(entrada.datos ?? {});

  const materialHuella = [
    almacen.inquilino,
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

  almacen.db
    .prepare(`
      INSERT INTO eventos (
        id, inquilino, dominio, tipo, fecha, entidad_id, entidad_nombre,
        monto_centavos, moneda, concepto, datos_json, origen_archivo,
        huella_previa, huella, creado_en
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      id,
      almacen.inquilino,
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

  almacen.indexarBusqueda({
    origenId: id,
    tipo: `evento:${entrada.tipo}`,
    titulo: `${entrada.tipo.toUpperCase()} (${entrada.fecha}) - ${entrada.entidadNombre ?? ''} ${formateaMoneda(montoCentavos, moneda)}`,
    contenido: `${entrada.concepto} | Entidad: ${entrada.entidadNombre ?? 'N/A'} (${entrada.entidadId ?? ''}) | Monto: ${formateaMoneda(montoCentavos, moneda)} | Dominio: ${entrada.dominio} | ${datosStr}`,
    origenArchivo: entrada.origenArchivo,
  });

  return {
    id,
    inquilino: almacen.inquilino,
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
export function guardarDocumento(
  almacen: AlmacenSqliteLocal,
  entrada: Omit<DocumentoEmpresa, 'id' | 'inquilino' | 'ingestadoEn'>,
  fragmentosTexto: { titulo: string; contenido: string }[] = []
): DocumentoEmpresa {
  const id = `doc_${entrada.hashArchivo.slice(0, 16)}`;
  const ahora = new Date().toISOString();
  const extraidoStr = JSON.stringify(entrada.extraido ?? {});

  almacen.db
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
      almacen.inquilino,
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

  almacen.indexarBusqueda({
    origenId: id,
    tipo: `documento:${entrada.tipo}`,
    titulo: `${entrada.nombreArchivo} (${entrada.tipo})`,
    contenido: `${entrada.resumen} ${entrada.emisorRfc ?? ''} ${entrada.receptorRfc ?? ''}`,
    origenArchivo: entrada.rutaOriginal,
  });

  fragmentosTexto.forEach((frag, idx) => {
    almacen.indexarBusqueda({
      origenId: `${id}_frag_${idx + 1}`,
      tipo: 'fragmento_documento',
      titulo: `${entrada.nombreArchivo} › ${frag.titulo}`,
      contenido: frag.contenido,
      origenArchivo: entrada.rutaOriginal,
    });
  });

  return {
    id,
    inquilino: almacen.inquilino,
    ...entrada,
    ingestadoEn: ahora,
  };
}

/** Registra una regla o política determinista en el grafo de la empresa. */
export function guardarRegla(almacen: AlmacenSqliteLocal, entrada: Omit<ReglaEmpresa, 'id' | 'inquilino'>): ReglaEmpresa {
  const id = `reg_${sha256(`${almacen.inquilino}:${entrada.codigo}`).slice(0, 12)}`;
  almacen.db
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
      almacen.inquilino,
      entrada.dominio,
      entrada.codigo,
      entrada.titulo,
      entrada.condicion,
      entrada.veredicto,
      entrada.explicacion,
      entrada.citaTextual,
      entrada.origenArchivo
    );

  almacen.indexarBusqueda({
    origenId: id,
    tipo: `regla:${entrada.dominio}`,
    titulo: `[${entrada.codigo}] ${entrada.titulo} (${entrada.veredicto})`,
    contenido: `${entrada.titulo} | Condición: ${entrada.condicion} | Veredicto: ${entrada.veredicto} | Explicación: ${entrada.explicacion} | Cita: ${entrada.citaTextual}`,
    origenArchivo: entrada.origenArchivo,
  });

  return { id, inquilino: almacen.inquilino, ...entrada };
}
