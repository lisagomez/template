/**
 * Conector Elástico para Cloudflare D1 (SQLite Serverless) y Cloudflare R2.
 * Permite que la base de datos local SQLite (.oraculo/empresa.sqlite) se sincronice
 * o consulte directamente contra la cuenta de Cloudflare del cliente cuando se
 * configuran sus credenciales:
 *   - CLOUDFLARE_ACCOUNT_ID
 *   - CLOUDFLARE_API_TOKEN
 *   - CLOUDFLARE_D1_DATABASE_ID
 *   - CLOUDFLARE_R2_BUCKET (opcional)
 */
import type { ConfigCloudflare } from './tipos.ts';
import type { AlmacenSqliteLocal } from './sqlite-local.ts';

export function leerConfigCloudflare(): ConfigCloudflare | null {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const apiToken = process.env.CLOUDFLARE_API_TOKEN?.trim();
  const d1DatabaseId = process.env.CLOUDFLARE_D1_DATABASE_ID?.trim();
  const r2BucketName = process.env.CLOUDFLARE_R2_BUCKET?.trim();

  if (!accountId || !apiToken || !d1DatabaseId) return null;
  return { accountId, apiToken, d1DatabaseId, r2BucketName };
}

export class ClienteCloudflareD1 {
  private readonly cfg: ConfigCloudflare;

  constructor(cfg: ConfigCloudflare) {
    this.cfg = cfg;
  }

  async ejecutarSql(sql: string, params: unknown[] = []): Promise<unknown[]> {
    const url = `https://api.cloudflare.com/client/v4/accounts/${this.cfg.accountId}/d1/database/${this.cfg.d1DatabaseId}/query`;
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.cfg.apiToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ sql, params }),
    });

    if (!res.ok) {
      const detalle = await res.text().catch(() => '');
      throw new Error(`Error Cloudflare D1 (${res.status}): ${detalle}`);
    }

    const cuerpo = (await res.json()) as {
      success: boolean;
      result?: { results?: unknown[] }[];
      errors?: { message: string }[];
    };
    if (!cuerpo.success) {
      throw new Error(`Fallo en D1: ${cuerpo.errors?.map((e) => e.message).join(', ') ?? 'desconocido'}`);
    }
    return cuerpo.result?.[0]?.results ?? [];
  }

  /**
   * Sincroniza las tablas principales del almacén SQLite local hacia Cloudflare D1.
   * Como D1 usa exactamente el mismo motor SQLite, el esquema es 100% compatible.
   */
  async sincronizarDesdeLocal(almacenLocal: AlmacenSqliteLocal): Promise<{
    sincronizado: boolean;
    entidadesEnviadas: number;
    eventosEnviados: number;
    documentosEnviados: number;
    reglasEnviadas: number;
  }> {
    await this.ejecutarSql(`
      CREATE TABLE IF NOT EXISTS entidades (
        id TEXT PRIMARY KEY, inquilino TEXT, tipo TEXT, clave TEXT, nombre TEXT,
        estado TEXT, datos_json TEXT, origen_archivo TEXT, actualizado_en TEXT
      );
      CREATE TABLE IF NOT EXISTS eventos (
        id TEXT PRIMARY KEY, inquilino TEXT, dominio TEXT, tipo TEXT, fecha TEXT,
        entidad_id TEXT, entidad_nombre TEXT, monto_centavos INTEGER, moneda TEXT,
        concepto TEXT, datos_json TEXT, origen_archivo TEXT, huella_previa TEXT, huella TEXT, creado_en TEXT
      );
      CREATE TABLE IF NOT EXISTS documentos (
        id TEXT PRIMARY KEY, inquilino TEXT, tipo TEXT, nombre_archivo TEXT, ruta_original TEXT,
        hash_archivo TEXT UNIQUE, tamano_bytes INTEGER, fecha_documento TEXT, emisor_rfc TEXT,
        receptor_rfc TEXT, total_centavos INTEGER, moneda TEXT, resumen TEXT, extraido_json TEXT, ingestado_en TEXT
      );
      CREATE TABLE IF NOT EXISTS reglas (
        id TEXT PRIMARY KEY, inquilino TEXT, dominio TEXT, codigo TEXT, titulo TEXT,
        condicion TEXT, veredicto TEXT, explicacion TEXT, cita_textual TEXT, origen_archivo TEXT
      );
    `);

    const entidades = almacenLocal.consultarSqlSoloLectura('SELECT * FROM entidades');
    const eventos = almacenLocal.consultarSqlSoloLectura('SELECT * FROM eventos');
    const documentos = almacenLocal.consultarSqlSoloLectura('SELECT * FROM documentos');
    const reglas = almacenLocal.consultarSqlSoloLectura('SELECT * FROM reglas');

    for (const e of entidades) {
      await this.ejecutarSql(
        'INSERT OR REPLACE INTO entidades VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [e.id, e.inquilino, e.tipo, e.clave, e.nombre, e.estado, e.datos_json, e.origen_archivo, e.actualizado_en]
      );
    }
    for (const ev of eventos) {
      await this.ejecutarSql(
        'INSERT OR REPLACE INTO eventos VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          ev.id, ev.inquilino, ev.dominio, ev.tipo, ev.fecha, ev.entidad_id, ev.entidad_nombre,
          ev.monto_centavos, ev.moneda, ev.concepto, ev.datos_json, ev.origen_archivo,
          ev.huella_previa, ev.huella, ev.creado_en,
        ]
      );
    }
    for (const d of documentos) {
      await this.ejecutarSql(
        'INSERT OR REPLACE INTO documentos VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          d.id, d.inquilino, d.tipo, d.nombre_archivo, d.ruta_original, d.hash_archivo,
          d.tamano_bytes, d.fecha_documento, d.emisor_rfc, d.receptor_rfc, d.total_centavos,
          d.moneda, d.resumen, d.extraido_json, d.ingestado_en,
        ]
      );
    }
    for (const r of reglas) {
      await this.ejecutarSql(
        'INSERT OR REPLACE INTO reglas VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [
          r.id, r.inquilino, r.dominio, r.codigo, r.titulo, r.condicion,
          r.veredicto, r.explicacion, r.cita_textual, r.origen_archivo,
        ]
      );
    }

    return {
      sincronizado: true,
      entidadesEnviadas: entidades.length,
      eventosEnviados: eventos.length,
      documentosEnviados: documentos.length,
      reglasEnviadas: reglas.length,
    };
  }
}
