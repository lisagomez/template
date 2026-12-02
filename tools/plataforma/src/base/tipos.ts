/** La base que el núcleo recibe inyectada (Postgres: PGlite en el laboratorio, `pg` en producción). */
export interface Sesion {
  consulta<T = Record<string, unknown>>(sql: string, params?: readonly unknown[]): Promise<T[]>
}

export interface Base extends Sesion {
  readonly motor: string
  transaccion<T>(fn: (s: Sesion) => Promise<T>): Promise<T>
  ejecuta(sql: string): Promise<void>
  cierra(): Promise<void>
}

/**
 * Los roles con los que se entra a la base. Ninguno es el dueño (C7): las superficies, el agente de sync y el trabajo
 * de plataforma de las fuentes externas (`t25_fuentes`, el único que toca la credencial cifrada de Jira).
 */
export type RolBase = 't25_superficie' | 't25_sync' | 't25_fuentes'

/**
 * Corre `fn` como `rol`, con los claims del token en `request.jwt.claims`: las políticas RLS leen de ahí el tenant y
 * los roles. Todo en una transacción con `set local`, así que nada se fuga a la siguiente petición del pool.
 */
export function comoRol<T>(base: Base, rol: RolBase, claims: Record<string, unknown>, fn: (s: Sesion) => Promise<T>): Promise<T> {
  return base.transaccion(async (s) => {
    await s.consulta(`select set_config('request.jwt.claims', $1, true)`, [JSON.stringify(claims)])
    await s.consulta(`set local role ${rol}`)
    return fn(s)
  })
}
