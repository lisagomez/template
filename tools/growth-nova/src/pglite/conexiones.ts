/**
 * Las conexiones con Meta de cada workspace (PRP-026, fase 2), en la misma base y con la misma RLS en dos niveles. Solo
 * el rol del laboratorio (`growth_nova_carga`) las lee y las escribe: el agente no tiene ningún permiso sobre la tabla.
 * La base no guarda el token, solo su huella. Una conexión desconectada no vuelve.
 */
import type { PGlite } from '@electric-sql/pglite';
import { enInquilino } from '../../../trio/dist/pglite/index.js';
import type { Ambito } from '../marca/inquilinos.js';
import { ROL_CARGA } from './almacen.js';

export const MOTIVOS_DE_DESCONEXION = ['peticion', 'token-invalido', 'revocada'] as const;
export type MotivoDeDesconexion = (typeof MOTIVOS_DE_DESCONEXION)[number];

export interface ConexionNueva {
  readonly conexion: string;
  readonly cuenta: string;
  readonly permisos: readonly string[];
  readonly huellaToken: string;
  readonly versionApi: string;
  readonly conectadaEn: Date;
  readonly conectadaPor: string;
  readonly confirmadaPor: string;
  /** El host contra el que se comprobó (`https://graph.facebook.com` o el simulado en 127.0.0.1). El token va solo ahí. */
  readonly host: string;
}

export interface Conexion extends Omit<ConexionNueva, 'host'> {
  /** `null` en una conexión anotada antes de que existiera la columna: se hizo contra Meta. */
  readonly host: string | null;
  readonly desconectadaEn: Date | null;
  readonly desconectadaPor: string | null;
  readonly desconexionConfirmadaPor: string | null;
  readonly motivoDesconexion: MotivoDeDesconexion | null;
  readonly tokenBorrado: boolean | null;
}

interface Crudo {
  conexion: string; cuenta: string; permisos: string[]; huella_token: string; version_api: string; conectada_en: Date; conectada_por: string; confirmada_por: string;
  desconectada_en: Date | null; desconectada_por: string | null; desconexion_confirmada_por: string | null; motivo_desconexion: MotivoDeDesconexion | null; token_borrado: boolean | null;
  host: string | null;
}
const COLUMNAS = 'conexion, cuenta, permisos, huella_token, version_api, conectada_en, conectada_por, confirmada_por, desconectada_en, desconectada_por, desconexion_confirmada_por, motivo_desconexion, token_borrado, host';
const deCrudo = (x: Crudo): Conexion => ({
  conexion: x.conexion, cuenta: x.cuenta, permisos: x.permisos, huellaToken: x.huella_token, versionApi: x.version_api, conectadaEn: x.conectada_en,
  conectadaPor: x.conectada_por, confirmadaPor: x.confirmada_por, desconectadaEn: x.desconectada_en, desconectadaPor: x.desconectada_por, desconexionConfirmadaPor: x.desconexion_confirmada_por,
  motivoDesconexion: x.motivo_desconexion, tokenBorrado: x.token_borrado, host: x.host,
});

const SLUG = /^[a-z0-9-]+$/;
const ajustes = (a: Ambito): Record<string, string> => {
  if (!SLUG.test(a.agencia) || !SLUG.test(a.espacio)) throw new Error('ámbito inválido: la agencia y el workspace son ids de inquilino');
  return { 'app.agencia': a.agencia, 'app.espacio': a.espacio };
};

export class AlmacenDeConexiones {
  private readonly db: PGlite;
  constructor(db: PGlite) { this.db = db; }

  /** Anota una conexión comprobada contra Meta. Si el workspace ya tiene una vigente, la base la rechaza. */
  async anota(a: Ambito, c: ConexionNueva): Promise<void> {
    await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query(
      `insert into gn_conexiones (agencia, espacio, conexion, cuenta, permisos, huella_token, version_api, conectada_en, conectada_por, confirmada_por, host)
       values ($1,$2,$3,$4,$5::text[],$6,$7,$8,$9,$10,$11)`,
      [a.agencia, a.espacio, c.conexion, c.cuenta, [...c.permisos], c.huellaToken, c.versionApi, c.conectadaEn, c.conectadaPor, c.confirmadaPor, c.host],
    ));
  }

  /** La conexión vigente del workspace, o `null`. Otro workspace no la ve. */
  async vigente(a: Ambito): Promise<Conexion | null> {
    const r = await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query<Crudo>(`select ${COLUMNAS} from gn_conexiones where desconectada_en is null`));
    return r.rows[0] ? deCrudo(r.rows[0]) : null;
  }

  /** Todas las conexiones del workspace, la más reciente primero. */
  async todas(a: Ambito): Promise<Conexion[]> {
    const r = await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query<Crudo>(`select ${COLUMNAS} from gn_conexiones order by conectada_en desc, conexion`));
    return r.rows.map(deCrudo);
  }

  /** La desconexión, con su constancia en la misma fila. `false` si no había esa conexión vigente en el workspace. */
  async desconecta(a: Ambito, conexion: string, d: { readonly cuando: Date; readonly persona: string; readonly confirmadaPor: string; readonly motivo: MotivoDeDesconexion; readonly tokenBorrado: boolean }): Promise<boolean> {
    const r = await enInquilino(this.db, ajustes(a), ROL_CARGA, (tx) => tx.query(
      `update gn_conexiones set desconectada_en = $2, desconectada_por = $3, desconexion_confirmada_por = $4, motivo_desconexion = $5, token_borrado = $6
       where conexion = $1 and desconectada_en is null`, [conexion, d.cuando, d.persona, d.confirmadaPor, d.motivo, d.tokenBorrado]));
    return (r.affectedRows ?? 0) > 0;
  }
}
