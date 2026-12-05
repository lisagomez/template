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
import type { DatosDelLote, LectorDeLotes, Lectura, LoteGuardado, LoteListo, TipoDeLote } from '../anuncios/lotes.js';
import { verificaEntrega, type Entrega, type RegistroDeEntregas, type Verificacion } from '../anuncios/entrega.js';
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

interface Crudo {
  lote: string; tipo: TipoDeLote; lectura: Lectura; filas: DatosDelLote; registro: RegistroDeVentas | null; margen: string | null; base_margen: string | null;
  huella_export: string; huella_registro: string | null; huella_margen: string | null; cargado_en: Date; vence_en: Date;
}

export class AlmacenDeAnuncios implements LectorDeLotes, RegistroDeEntregas {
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
    const r = await enInquilino(this.db, ajustes(a), ROL_ANALISIS, (tx) => tx.query<Crudo>(`select ${COLUMNAS} from gn_lotes where lote = $1`, [lote]));
    return r.rows[0] ? deCrudo(r.rows[0]) : null;
  }

  /** El agente anota cada entrega antes de responder. Solo puede agregar: no lee, no edita ni borra el registro. */
  async anota(a: Ambito, e: Entrega): Promise<void> {
    await enInquilino(this.db, ajustes(a), ROL_ANALISIS, (tx) => tx.query(
      `insert into gn_entregas (agencia, espacio, entrega, skill, lote, huella_export, huella_registro, huella_margen, version,
         huella_codigo, huella_glosario, node, semilla, muestras, huella_resultado, cuando)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [a.agencia, a.espacio, e.entrega, e.skill, e.lote, e.huellaExport, e.huellaRegistro, e.huellaMargen, e.version,
        e.huellaCodigo, e.huellaGlosario, e.node, e.semilla, e.muestras, e.huellaResultado, e.cuando],
    ));
  }

  /** El laboratorio lee el registro de su workspace, en el orden en que se anotó. */
  async entregas(a: Ambito, lote?: string): Promise<Entrega[]> {
    const r = await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query<CrudoDeEntrega>(
      `select entrega, skill, lote, huella_export, huella_registro, huella_margen, version, huella_codigo, huella_glosario, node,
         semilla, muestras, huella_resultado, cuando from gn_entregas ${lote ? 'where lote = $1 ' : ''}order by n`, lote ? [lote] : [],
    ));
    return r.rows.map(deEntrega);
  }

  /**
   * `verifica`: re-ejecuta una entrega desde su lote, con la llave del lote para la huella del margen. Lo corre el rol
   * de carga, que es el del laboratorio. `null` si la entrega no es de este workspace o su lote ya se borró.
   */
  async verifica(a: Ambito, entrega: string, codigo?: string): Promise<Verificacion | null> {
    return enInquilino(this.db, ajustes(a), ROL_CARGA, async (tx) => {
      const e = (await tx.query<CrudoDeEntrega>(`select * from gn_entregas where entrega = $1`, [entrega])).rows[0];
      if (!e) return null;
      const l = (await tx.query<Crudo & { llave: Uint8Array | null }>(`select ${COLUMNAS}, llave from gn_lotes where lote = $1 and borrado_en is null`, [e.lote])).rows[0];
      return l ? verificaEntrega(deEntrega(e), deCrudo(l), { llave: l.llave, codigo }) : null;
    });
  }
}

const COLUMNAS = 'lote, tipo, lectura, filas, registro, margen, base_margen, huella_export, huella_registro, huella_margen, cargado_en, vence_en';

const deCrudo = (x: Crudo): LoteGuardado => ({
  lote: x.lote, tipo: x.tipo, lectura: x.lectura, datos: x.filas, registro: x.registro, margen: x.margen, baseMargen: x.base_margen,
  huellaExport: x.huella_export, huellaRegistro: x.huella_registro, huellaMargen: x.huella_margen,
  cargadoEn: new Date(x.cargado_en).toISOString(), venceEn: new Date(x.vence_en).toISOString(),
});

interface CrudoDeEntrega {
  entrega: string; skill: string; lote: string; huella_export: string; huella_registro: string | null; huella_margen: string | null;
  version: string; huella_codigo: string; huella_glosario: string; node: string; semilla: number; muestras: number;
  huella_resultado: string; cuando: Date;
}

const deEntrega = (x: CrudoDeEntrega): Entrega => ({
  entrega: x.entrega, skill: x.skill, lote: x.lote, huellaExport: x.huella_export, huellaRegistro: x.huella_registro, huellaMargen: x.huella_margen,
  version: x.version, huellaCodigo: x.huella_codigo, huellaGlosario: x.huella_glosario, node: x.node, semilla: x.semilla, muestras: x.muestras,
  huellaResultado: x.huella_resultado, cuando: new Date(x.cuando).toISOString(),
});
