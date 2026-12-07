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
import { verificaEntrega, type Entrega, type LoteDeEntrega, type RegistroDeEntregas, type Verificacion } from '../anuncios/entrega.js';
import { SKILL_PROPUESTAS, verificaPropuestas, type LectorDePropuestas } from '../anuncios/propuestas.js';
import { cargaCatalogo, type Catalogo } from '../cerebro/catalogo.js';
import { conteoDe, deContenido, hallaEnArchivos, testigosDe } from '../anuncios/borrado.js';
import { prorrogado, type Prorroga, type Vencimiento } from '../anuncios/plazos.js';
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
  lote: string; tipo: TipoDeLote; lectura: Lectura; filas: string; registro: string | null; margen: string | null; base_margen: string | null;
  huella_export: string; huella_registro: string | null; huella_margen: string | null; cargado_en: Date; vence_en: Date;
}

export class AlmacenDeAnuncios implements LectorDeLotes, LectorDePropuestas, RegistroDeEntregas {
  private readonly db: PGlite;
  /** La carpeta de la base, si vive en disco: sin ella no se puede verificar un borrado. */
  private readonly dir: string | null;
  constructor(db: PGlite, dir: string | null = null) { this.db = db; this.dir = dir; }

  /** El CLI del laboratorio guarda un lote ya leído y validado (`preparaLote`). */
  async carga(a: Ambito, l: LoteListo): Promise<void> {
    await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query(
      `insert into gn_lotes (agencia, espacio, lote, tipo, lectura, filas, registro, margen, base_margen, llave,
         huella_export, huella_registro, huella_margen, cargado_en, cargado_por, vence_en)
       values ($1,$2,$3,$4,$5::jsonb,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,
      [a.agencia, a.espacio, l.lote, l.tipo, JSON.stringify(l.lectura), JSON.stringify(l.datos), l.registro ? JSON.stringify(l.registro) : null,
        l.margen, l.baseMargen, l.llave, l.huellaExport, l.huellaRegistro, l.huellaMargen, l.cargadoEn, l.cargadoPor, l.venceEn],
    ));
  }

  /** El agente lee un lote vivo de su workspace. Uno ajeno, borrado o que no existe es lo mismo: `null`. */
  async lee(a: Ambito, lote: string): Promise<LoteGuardado | null> {
    const r = await enInquilino(this.db, ajustes(a), ROL_ANALISIS, (tx) => tx.query<Crudo>(`select ${COLUMNAS} from gn_lotes where lote = $1`, [lote]));
    return r.rows[0] ? deCrudo(r.rows[0]) : null;
  }

  /** El cerebro lee varios lotes vivos de su workspace en una consulta. Los ajenos, borrados o que no existen no salen. */
  async leeVarios(a: Ambito, lotes: readonly string[]): Promise<LoteGuardado[]> {
    const r = await enInquilino(this.db, ajustes(a), ROL_ANALISIS, (tx) => tx.query<Crudo>(`select ${COLUMNAS} from gn_lotes where lote = any($1::text[]) order by lote`, [[...lotes]]));
    return r.rows.map(deCrudo);
  }

  /**
   * Las órdenes abiertas del workspace: vigentes y sin anular. El agente las lee para no volver a proponer lo que ya se
   * sigue; la política le esconde las borradas, y no puede escribir ninguna.
   */
  async ordenesAbiertas(a: Ambito, ahora: Date): Promise<{ orden: string; contenido: string }[]> {
    const r = await enInquilino(this.db, ajustes(a), ROL_ANALISIS, (tx) => tx.query<{ orden: string; contenido: string }>(
      `select o.orden, o.contenido from gn_ordenes o where o.vence_en > $1
         and not exists (select 1 from gn_decisiones d where d.propuesta = o.propuesta and d.accion = 'anula') order by o.orden`, [ahora]));
    return r.rows;
  }

  /** El agente anota cada entrega antes de responder. Solo puede agregar: no lee, no edita ni borra el registro. */
  async anota(a: Ambito, e: Entrega): Promise<void> {
    await enInquilino(this.db, ajustes(a), ROL_ANALISIS, (tx) => tx.query(
      `insert into gn_entregas (agencia, espacio, entrega, skill, lote, huella_export, huella_registro, huella_margen, version,
         huella_codigo, huella_glosario, node, semilla, muestras, huella_resultado, cuando, huella_catalogo, lotes, ordenes)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18::jsonb,$19::jsonb)`,
      [a.agencia, a.espacio, e.entrega, e.skill, e.lote, e.huellaExport, e.huellaRegistro, e.huellaMargen, e.version,
        e.huellaCodigo, e.huellaGlosario, e.node, e.semilla, e.muestras, e.huellaResultado, e.cuando,
        e.huellaCatalogo, e.lotes ? JSON.stringify(e.lotes) : null, e.ordenes ? JSON.stringify(e.ordenes) : null],
    ));
  }

  /** El laboratorio lee el registro de su workspace, en el orden en que se anotó. */
  async entregas(a: Ambito, lote?: string): Promise<Entrega[]> {
    const r = await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query<CrudoDeEntrega>(
      `select ${COLUMNAS_ENTREGA} from gn_entregas ${lote ? `where ${DEL_LOTE} ` : ''}order by n`, lote ? [lote] : [],
    ));
    return r.rows.map(deEntrega);
  }

  /**
   * `verifica`: re-ejecuta una entrega desde su lote, con la llave del lote para la huella del margen. Lo corre el rol
   * de carga, que es el del laboratorio. `null` si la entrega no es de este workspace o su lote ya se borró. Una de
   * propuestas se re-ejecuta con todos sus lotes, las órdenes que leyó y el catálogo del repo (o el que se pase).
   */
  async verifica(a: Ambito, entrega: string, codigo?: string, catalogo?: Catalogo): Promise<Verificacion | null> {
    return enInquilino(this.db, ajustes(a), ROL_CARGA, async (tx) => {
      const crudo = (await tx.query<CrudoDeEntrega>(`select ${COLUMNAS_ENTREGA} from gn_entregas where entrega = $1`, [entrega])).rows[0];
      if (!crudo) return null;
      const e = deEntrega(crudo);
      const ids = e.lotes ? e.lotes.map((x) => x.lote) : [e.lote];
      const vivos = (await tx.query<Crudo & { llave: Uint8Array | null }>(`select ${COLUMNAS}, llave from gn_lotes where lote = any($1::text[]) and borrado_en is null order by lote`, [ids])).rows;
      if (e.skill !== SKILL_PROPUESTAS) return vivos[0] ? verificaEntrega(e, deCrudo(vivos[0]), { llave: vivos[0].llave, codigo }) : null;
      if (!vivos.some((l) => l.lote === e.lote)) return null; // el lote ancla se borró: como en el análisis
      const ordenes = (await tx.query<{ orden: string; contenido: string | null }>('select orden, contenido from gn_ordenes where orden = any($1::text[])', [[...(e.ordenes ?? [])]])).rows;
      return verificaPropuestas(e, vivos.map(deCrudo), ordenes, catalogo ?? cargaCatalogo(), { codigo, llaves: new Map(vivos.map((l) => [l.lote, l.llave])) });
    });
  }

  /** Lo que el laboratorio ve de un lote vivo antes de borrarlo: su tipo y cuántas filas tiene. Sin una cifra. */
  async resumen(a: Ambito, lote: string): Promise<{ tipo: TipoDeLote; filas: number; venceEn: string } | null> {
    const r = await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query<Crudo>(`select ${COLUMNAS} from gn_lotes where lote = $1 and borrado_en is null`, [lote]));
    const x = r.rows[0];
    if (!x) return null;
    const l = deCrudo(x);
    return { tipo: l.tipo, filas: conteoDe(l.datos, l.registro?.ventas.length ?? 0), venceEn: l.venceEn };
  }

  /**
   * Borra un lote con constancia: toma los testigos de su contenido, lo vacía con el rol de carga, corre como dueño
   * `VACUUM FULL` y tres cambios de segmento del WAL con su CHECKPOINT, y busca los testigos en cada archivo de la base.
   * La constancia dice cuántos se buscaron y cuántos se hallaron (0, o el borrado no se verificó), sin contenido.
   * `null` si el lote no existe en este workspace o ya se borró.
   */
  async borra(a: Ambito, lote: string, o: { motivo: 'plazo' | 'peticion'; persona: string; ahora?: Date }): Promise<Constancia | null> {
    if (!this.dir) throw new Error('el borrado se verifica en los archivos de la base: ábrela en disco con abreBase');
    const ahora = o.ahora ?? new Date();
    const x = await enInquilino(this.db, ajustes(a), ROL_CARGA, async (tx) =>
      (await tx.query<Crudo & { cargado_por: string }>(`select ${COLUMNAS}, cargado_por from gn_lotes where lote = $1 and borrado_en is null`, [lote])).rows[0]);
    if (!x) return null;
    const l = deCrudo(x);
    // Lo que queda del lote tras vaciarlo (su id, sus huellas, quién lo cargó y la lectura) no prueba nada: sigue ahí.
    const queda = [JSON.stringify(x.lectura), x.lote, x.huella_export, x.huella_registro, x.huella_margen, x.cargado_por].filter(Boolean).join('\n');
    const propios = testigosDe([x.filas, ...(x.registro ? [x.registro] : [])], queda);
    await this.db.exec('checkpoint'); // lo reciente de otras tablas, a sus archivos: si no, solo estaría en el WAL
    const rel = (await this.db.query<{ r: string; t: string | null }>(
      `select pg_relation_filepath(oid) as r, pg_relation_filepath(nullif(reltoastrelid, 0)) as t from pg_class where relname = 'gn_lotes'`)).rows[0]!;
    const contenido = deContenido(this.dir, [rel.r, ...(rel.t ? [rel.t] : [])]);
    const fuera = new Set(hallaEnArchivos(this.dir, propios, (f) => !contenido(f)));
    const testigos: string[] = [];
    // Los que otra fila de la tabla también tiene, viva o borrada y en cualquier columna de texto (una huella hex puede
    // traer un número de cinco cifras), no prueban nada. Como dueño, sin leerlos.
    for (const t of propios.filter((x) => !fuera.has(x))) {
      const otro = await this.db.query(`select 1 from gn_lotes where lote <> $1 and strpos(concat_ws(' ', filas, registro, lote, huella_export, huella_registro,
        huella_margen, cargado_por, margen, base_margen, lectura::text), $2) > 0 limit 1`, [lote, t]);
      if (!otro.rows.length) testigos.push(t);
    }
    await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query(
      `update gn_lotes set filas = null, registro = null, margen = null, base_margen = null, llave = null, borrado_en = $2 where lote = $1`, [lote, ahora]));
    await this.db.exec('vacuum full gn_lotes');
    for (let i = 0; i < 3; i++) { await this.db.query('select pg_switch_wal()'); await this.db.exec('checkpoint'); }
    const hallados = hallaEnArchivos(this.dir, testigos).length;
    const c: Constancia = {
      lote, motivo: o.motivo, huellaExport: l.huellaExport, huellaRegistro: l.huellaRegistro,
      filas: conteoDe(l.datos, l.registro?.ventas.length ?? 0), testigos: testigos.length, hallados, persona: o.persona, en: ahora.toISOString(),
    };
    await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query(
      `insert into gn_constancias (agencia, espacio, lote, motivo, huella_export, huella_registro, filas, testigos, hallados, persona, en)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [a.agencia, a.espacio, c.lote, c.motivo, c.huellaExport, c.huellaRegistro, c.filas, c.testigos, c.hallados, c.persona, c.en]));
    return c;
  }

  /**
   * Los ids de las entregas de un lote, también las de propuestas que lo leyeron: al borrarlo, sus paquetes salen
   * también de la carpeta del workspace.
   */
  async entregasDelLote(a: Ambito, lote: string): Promise<string[]> {
    const r = await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query<{ entrega: string }>(`select entrega from gn_entregas where ${DEL_LOTE} order by n`, [lote]));
    return r.rows.map((x) => x.entrega);
  }

  /** Las constancias de borrado del workspace, en orden. */
  async constancias(a: Ambito): Promise<Constancia[]> {
    const r = await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query<{ lote: string; motivo: 'plazo' | 'peticion'; huella_export: string; huella_registro: string | null; filas: number; testigos: number; hallados: number; persona: string; en: Date }>(
      `select lote, motivo, huella_export, huella_registro, filas, testigos, hallados, persona, en from gn_constancias order by n`));
    return r.rows.map((x) => ({ lote: x.lote, motivo: x.motivo, huellaExport: x.huella_export, huellaRegistro: x.huella_registro, filas: x.filas, testigos: x.testigos, hallados: x.hallados, persona: x.persona, en: new Date(x.en).toISOString() }));
  }

  /** Los lotes vivos del workspace con su vencimiento, del más próximo al más lejano. Sin contenido. */
  async vencimientos(a: Ambito): Promise<Vencimiento[]> {
    const r = await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query<{ lote: string; tipo: TipoDeLote; vence_en: Date }>(
      'select lote, tipo, vence_en from gn_lotes where borrado_en is null order by vence_en, lote'));
    return r.rows.map((x) => ({ lote: x.lote, tipo: x.tipo, venceEn: new Date(x.vence_en).toISOString() }));
  }

  /**
   * Alarga el plazo de un lote vivo que no ha vencido. La prórroga y el cambio van en la misma transacción, y la base
   * rechaza un cambio de plazo sin su prórroga. `null` si el lote no existe en este workspace o ya se borró.
   */
  async prorroga(a: Ambito, lote: string, o: { dias: number; huellaPeticion: string; persona: string; confirmadaPor: string; ahora?: Date }): Promise<Prorroga | 'vencido' | null> {
    const ahora = o.ahora ?? new Date();
    return enInquilino(this.db, ajustes(a), ROL_CARGA, async (tx) => {
      const x = (await tx.query<{ vence_en: Date }>('select vence_en from gn_lotes where lote = $1 and borrado_en is null', [lote])).rows[0];
      if (!x) return null;
      const venceAntes = new Date(x.vence_en).toISOString();
      const venceDespues = prorrogado(venceAntes, o.dias, ahora);
      if (!venceDespues) return 'vencido';
      const p: Prorroga = { lote, venceAntes, venceDespues, huellaPeticion: o.huellaPeticion, persona: o.persona, confirmadaPor: o.confirmadaPor, en: ahora.toISOString() };
      await tx.query(
        `insert into gn_prorrogas (agencia, espacio, lote, vence_antes, vence_despues, huella_peticion, persona, confirmada_por, en)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [a.agencia, a.espacio, lote, p.venceAntes, p.venceDespues, p.huellaPeticion, p.persona, p.confirmadaPor, p.en]);
      await tx.query('update gn_lotes set vence_en = $2 where lote = $1', [lote, p.venceDespues]);
      return p;
    });
  }

  /** Las prórrogas del workspace, en orden. */
  async prorrogas(a: Ambito): Promise<Prorroga[]> {
    const r = await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query<{ lote: string; vence_antes: Date; vence_despues: Date; huella_peticion: string; persona: string; confirmada_por: string; en: Date }>(
      'select lote, vence_antes, vence_despues, huella_peticion, persona, confirmada_por, en from gn_prorrogas order by n'));
    return r.rows.map((x) => ({ lote: x.lote, venceAntes: new Date(x.vence_antes).toISOString(), venceDespues: new Date(x.vence_despues).toISOString(), huellaPeticion: x.huella_peticion, persona: x.persona, confirmadaPor: x.confirmada_por, en: new Date(x.en).toISOString() }));
  }
}

/** Lo que queda de un lote borrado: huellas y conteos, sin contenido. */
export interface Constancia {
  readonly lote: string;
  readonly motivo: 'plazo' | 'peticion';
  readonly huellaExport: string;
  readonly huellaRegistro: string | null;
  readonly filas: number;
  readonly testigos: number;
  readonly hallados: number;
  readonly persona: string;
  readonly en: string;
}

const COLUMNAS = 'lote, tipo, lectura, filas, registro, margen, base_margen, huella_export, huella_registro, huella_margen, cargado_en, vence_en';

const deCrudo = (x: Crudo): LoteGuardado => ({
  lote: x.lote, tipo: x.tipo, lectura: x.lectura, datos: JSON.parse(x.filas) as DatosDelLote,
  registro: x.registro == null ? null : (JSON.parse(x.registro) as RegistroDeVentas), margen: x.margen, baseMargen: x.base_margen,
  huellaExport: x.huella_export, huellaRegistro: x.huella_registro, huellaMargen: x.huella_margen,
  cargadoEn: new Date(x.cargado_en).toISOString(), venceEn: new Date(x.vence_en).toISOString(),
});

interface CrudoDeEntrega {
  entrega: string; skill: string; lote: string; huella_export: string; huella_registro: string | null; huella_margen: string | null;
  version: string; huella_codigo: string; huella_glosario: string; node: string; semilla: number; muestras: number;
  huella_resultado: string; cuando: Date; huella_catalogo: string | null; lotes: LoteDeEntrega[] | null; ordenes: string[] | null;
}

const COLUMNAS_ENTREGA = `entrega, skill, lote, huella_export, huella_registro, huella_margen, version, huella_codigo, huella_glosario, node,
  semilla, muestras, huella_resultado, cuando, huella_catalogo, lotes, ordenes`;
/** Las entregas de un lote: las del análisis por su columna y las de propuestas que lo leyeron, por `lotes`. */
const DEL_LOTE = `(lote = $1 or lotes @> jsonb_build_array(jsonb_build_object('lote', $1::text)))`;

const deEntrega = (x: CrudoDeEntrega): Entrega => ({
  entrega: x.entrega, skill: x.skill, lote: x.lote, huellaExport: x.huella_export, huellaRegistro: x.huella_registro, huellaMargen: x.huella_margen,
  version: x.version, huellaCodigo: x.huella_codigo, huellaGlosario: x.huella_glosario, node: x.node, semilla: x.semilla, muestras: x.muestras,
  huellaResultado: x.huella_resultado, cuando: new Date(x.cuando).toISOString(),
  huellaCatalogo: x.huella_catalogo, lotes: x.lotes, ordenes: x.ordenes,
});
