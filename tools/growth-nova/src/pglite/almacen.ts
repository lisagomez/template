/**
 * El almacén del análisis de anuncios (PRP-024) en PGlite, con RLS forzada en dos niveles: la agencia y el workspace.
 * Reusa el mecanismo del trío (`enInquilino`), no su interfaz: un lote y una entrega no tienen la forma de una tarea.
 * Cada operación corre con su rol, sin bypass ni DELETE, y con `app.agencia` y `app.espacio` del ámbito que le pasa
 * quien resolvió el token; nunca de la petición. La migración es `migraciones/propuesta-anuncios.sql`.
 */
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { enInquilino } from '../../../trio/dist/pglite/index.js';
import type { Ambito } from '../marca/inquilinos.js';
import type { DatosDelLote, Lectura, LoteListo, TipoDeLote } from '../anuncios/lotes.js';
import type { RegistroDeVentas } from '../creativos/conciliacion.js';

export const ROL_ANALISIS = 'growth_nova_analisis';
export const ROL_CARGA = 'growth_nova_carga';

/** La migración que acompaña al paquete. Se aplica en el laboratorio sobre la base de `GROWTH_NOVA_HOME`. */
export const MIGRACION_ANUNCIOS = new URL('../../migraciones/propuesta-anuncios.sql', import.meta.url);
export const aplicaMigracion = async (db: PGlite): Promise<void> => { await db.exec(readFileSync(MIGRACION_ANUNCIOS, 'utf8')); };

const SLUG = /^[a-z0-9-]+$/;
const ajustes = (a: Ambito): Record<string, string> => {
  if (!SLUG.test(a.agencia) || !SLUG.test(a.espacio)) throw new Error('ámbito inválido: la agencia y el workspace son ids de inquilino');
  return { 'app.agencia': a.agencia, 'app.espacio': a.espacio };
};

/** Lo que el agente lee de un lote vivo. La llave del margen no sale nunca de la base. */
export interface LoteGuardado {
  readonly lote: string;
  readonly tipo: TipoDeLote;
  readonly lectura: Lectura;
  readonly datos: DatosDelLote;
  readonly registro: RegistroDeVentas | null;
  readonly margen: string | null;
  readonly baseMargen: string | null;
  readonly huellaExport: string;
  readonly huellaRegistro: string | null;
  readonly huellaMargen: string | null;
  readonly cargadoEn: string;
  readonly venceEn: string;
}

interface Crudo {
  lote: string; tipo: TipoDeLote; lectura: Lectura; filas: DatosDelLote; registro: RegistroDeVentas | null; margen: string | null; base_margen: string | null;
  huella_export: string; huella_registro: string | null; huella_margen: string | null; cargado_en: Date; vence_en: Date;
}

export class AlmacenDeAnuncios {
  private readonly db: PGlite;
  constructor(db: PGlite) { this.db = db; }

  /** El CLI del laboratorio guarda un lote ya leído y validado (`preparaLote`). */
  async carga(a: Ambito, l: LoteListo): Promise<void> {
    await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query(
      `insert into gn_lotes (agencia, espacio, lote, tipo, lectura, filas, registro, margen, base_margen, llave,
         huella_export, huella_registro, huella_margen, cargado_en, cargado_por, vence_en)
       values ($1,$2,$3,$4,$5::jsonb,$6::jsonb,$7::jsonb,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [a.agencia, a.espacio, l.lote, l.tipo, JSON.stringify(l.lectura), JSON.stringify(l.datos), l.registro ? JSON.stringify(l.registro) : null,
        l.margen, l.baseMargen, l.llave, l.huellaExport, l.huellaRegistro, l.huellaMargen, l.cargadoEn, l.cargadoPor, l.venceEn],
    ));
  }

  /** El agente lee un lote vivo de su workspace. Uno ajeno, borrado o que no existe es lo mismo: `null`. */
  async lee(a: Ambito, lote: string): Promise<LoteGuardado | null> {
    const r = await enInquilino(this.db, ajustes(a), ROL_ANALISIS, (tx) => tx.query<Crudo>(
      `select lote, tipo, lectura, filas, registro, margen, base_margen, huella_export, huella_registro, huella_margen, cargado_en, vence_en
       from gn_lotes where lote = $1`, [lote],
    ));
    const x = r.rows[0];
    if (!x) return null;
    return {
      lote: x.lote, tipo: x.tipo, lectura: x.lectura, datos: x.filas, registro: x.registro, margen: x.margen, baseMargen: x.base_margen,
      huellaExport: x.huella_export, huellaRegistro: x.huella_registro, huellaMargen: x.huella_margen,
      cargadoEn: new Date(x.cargado_en).toISOString(), venceEn: new Date(x.vence_en).toISOString(),
    };
  }
}
