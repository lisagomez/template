/**
 * Punto de entrada `./pglite`: el estado del trío en Postgres en proceso, con RLS forzada. Toda
 * operación corre con el rol `trio_orquestador`, sin bypass, y con `app.inquilino` fijado por
 * transacción: el aislamiento no depende de que el código se acuerde del `where`.
 */
import type { PGlite, Transaction } from '@electric-sql/pglite';
import type { Estado, Resultado, Tarea, Veredicto } from '../contrato.js';
import type { AlmacenTrio, Aprobacion, CambiosTarea, EventoTarea, FilaTarea, Solicitud } from '../orquestador/almacen.js';

interface Crudo {
  inquilino: string; task_id: string; solicitud_id: string | null; departamento: string; estado: Estado; intentos: number;
  tarea: Tarea; resultado: Resultado | null; veredicto: Veredicto | null; huella: string | null; motivo: string | null;
}

const COLUMNAS: Readonly<Record<keyof CambiosTarea, 'texto' | 'json' | 'numero'>> = {
  estado: 'texto', huella: 'texto', motivo: 'texto', intentos: 'numero', tarea: 'json', resultado: 'json', veredicto: 'json',
};

const aFila = (r: Crudo): FilaTarea => ({ ...r });

const IDENTIFICADOR = /^[a-z_][a-z0-9_.]*$/;

/**
 * El mecanismo de aislamiento, para quien guarde su propio estado en PGlite: abre una transacción, fija cada ajuste
 * (`app.inquilino`, o los que use quien llama) con `set_config(..., true)`, que vale solo para esa transacción, y
 * baja al rol dado con `set local role`. La política de cada tabla lee esos ajustes: el aislamiento no depende de que
 * el código se acuerde del `where`. Los nombres del rol y de los ajustes se validan: van dentro del SQL.
 */
export async function enInquilino<T>(db: PGlite, ajustes: Readonly<Record<string, string>>, rol: string, fn: (tx: Transaction) => Promise<T>): Promise<T> {
  for (const nombre of [rol, ...Object.keys(ajustes)]) {
    if (!IDENTIFICADOR.test(nombre)) throw new Error(`identificador inválido para la transacción: ${JSON.stringify(nombre)}`);
  }
  if (rol.includes('.')) throw new Error(`rol inválido: ${rol}`);
  return await db.transaction(async (tx) => {
    for (const [nombre, valor] of Object.entries(ajustes)) await tx.query(`select set_config($1, $2, true)`, [nombre, valor]);
    await tx.exec(`set local role ${rol}`);
    return fn(tx);
  }) as Promise<T>;
}

export class AlmacenPglite implements AlmacenTrio {
  private readonly db: PGlite;
  constructor(db: PGlite) { this.db = db; }

  private en<T>(inquilino: string, fn: (tx: Transaction) => Promise<T>): Promise<T> {
    return enInquilino(this.db, { 'app.inquilino': inquilino }, 'trio_orquestador', fn);
  }

  async creaTarea(f: FilaTarea): Promise<void> {
    await this.en(f.inquilino, (tx) => tx.query(
      `insert into trio_tareas (inquilino, task_id, solicitud_id, departamento, estado, intentos, tarea) values ($1,$2,$3,$4,$5,$6,$7::jsonb)`,
      [f.inquilino, f.task_id, f.solicitud_id, f.departamento, f.estado, f.intentos, JSON.stringify(f.tarea)],
    ));
  }

  async leeTarea(inquilino: string, taskId: string): Promise<FilaTarea | null> {
    const r = await this.en(inquilino, (tx) => tx.query<Crudo>('select * from trio_tareas where task_id = $1', [taskId]));
    return r.rows[0] ? aFila(r.rows[0]) : null;
  }

  async cambiaTarea(inquilino: string, taskId: string, c: CambiosTarea): Promise<void> {
    const claves = (Object.keys(c) as (keyof CambiosTarea)[]).filter((k) => k in COLUMNAS);
    if (claves.length === 0) return;
    const sets = claves.map((k, i) => `${k} = $${i + 2}${COLUMNAS[k] === 'json' ? '::jsonb' : ''}`).join(', ');
    const valores = claves.map((k) => (COLUMNAS[k] === 'json' ? JSON.stringify(c[k] ?? null) : (c[k] ?? null)));
    await this.en(inquilino, (tx) => tx.query(`update trio_tareas set ${sets} where task_id = $1`, [taskId, ...valores]));
  }

  async anotaEvento(inquilino: string, e: EventoTarea): Promise<void> {
    await this.en(inquilino, (tx) => tx.query(
      'insert into trio_eventos (inquilino, task_id, tipo, detalle, cuando) values ($1,$2,$3,$4::jsonb,$5)',
      [inquilino, e.task_id, e.tipo, JSON.stringify(e.detalle), e.cuando],
    ));
  }

  async eventos(inquilino: string, taskId: string): Promise<EventoTarea[]> {
    const r = await this.en(inquilino, (tx) => tx.query<{ task_id: string; tipo: string; detalle: Record<string, unknown>; cuando: Date }>(
      'select task_id, tipo, detalle, cuando from trio_eventos where task_id = $1 order by n', [taskId],
    ));
    return r.rows.map((x) => ({ ...x, cuando: new Date(x.cuando).toISOString() }));
  }

  async enVuelo(inquilino: string): Promise<FilaTarea[]> {
    const r = await this.en(inquilino, (tx) => tx.query<Crudo>(`select * from trio_tareas where estado in ('en_ejecucion','en_revision')`));
    return r.rows.map(aFila);
  }

  async guardaAprobacion(inquilino: string, a: Aprobacion): Promise<void> {
    await this.en(inquilino, (tx) => tx.query(
      'insert into trio_aprobaciones (inquilino, task_id, huella, persona, cuando) values ($1,$2,$3,$4,$5)',
      [inquilino, a.task_id, a.huella, a.persona, a.cuando],
    ));
  }

  async aprobacion(inquilino: string, taskId: string): Promise<Aprobacion | null> {
    const r = await this.en(inquilino, (tx) => tx.query<{ task_id: string; huella: string; persona: string; cuando: Date }>(
      'select task_id, huella, persona, cuando from trio_aprobaciones where task_id = $1 order by cuando desc limit 1', [taskId],
    ));
    const x = r.rows[0];
    return x ? { ...x, cuando: new Date(x.cuando).toISOString() } : null;
  }

  async guardaSolicitud(s: Solicitud): Promise<void> {
    await this.en(s.inquilino, (tx) => tx.query(
      `insert into trio_solicitudes (inquilino, id, departamento, fase, pregunta, vista_previa, datos, tareas, rechazo)
       values ($1,$2,$3,$4,$5,$6::jsonb,$7::jsonb,$8::jsonb,$9)
       on conflict (inquilino, id) do update set fase = excluded.fase, pregunta = excluded.pregunta, vista_previa = excluded.vista_previa,
         datos = excluded.datos, tareas = excluded.tareas, rechazo = excluded.rechazo`,
      [s.inquilino, s.id, s.departamento, s.fase, s.pregunta, JSON.stringify(s.vista_previa ?? null), JSON.stringify(s.datos), JSON.stringify(s.tareas), s.rechazo],
    ));
  }

  async leeSolicitud(inquilino: string, id: string): Promise<Solicitud | null> {
    const r = await this.en(inquilino, (tx) => tx.query<Solicitud>('select * from trio_solicitudes where id = $1', [id]));
    return r.rows[0] ?? null;
  }
}
