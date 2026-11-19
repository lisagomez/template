/**
 * Adaptador de lectura: convierte el conocimiento ensamblado (el JSON de `@tu-scope/conocimiento`, con su versión
 * fijada por quien lo inyecta) en una consulta de reglas por clave. No evalúa ni infiere: busca la regla, su cita,
 * su vigencia y sus parámetros numéricos. Si el JSON no tiene la forma esperada, no hay reglas (y todo queda «regla
 * no disponible»), en vez de suponer.
 */
import { z } from 'zod'
import type { ConsultaReglas, ReglaCitada } from './cumplimiento.js'

const reglaEsquema = z.object({
  clave: z.string(), titulo: z.string(), fuente_cita: z.string(),
  fuente_url: z.string().nullable().optional(), vigente_desde: z.string().nullable().optional(), vigente_hasta: z.string().nullable().optional(),
  impactos: z.array(z.object({ parametros: z.record(z.string(), z.unknown()).optional() }).loose()).optional(),
}).loose()
const conocimientoEsquema = z.object({ version: z.string(), reglas: z.array(reglaEsquema) }).loose()

export function reglasDeConocimiento(x: unknown): ConsultaReglas | null {
  const r = conocimientoEsquema.safeParse(x)
  if (!r.success) return null
  const porClave = new Map<string, ReglaCitada>()
  for (const g of r.data.reglas) {
    const parametros: Record<string, number> = {}
    for (const i of g.impactos ?? []) for (const [k, v] of Object.entries(i.parametros ?? {})) if (typeof v === 'number') parametros[k] = v
    porClave.set(g.clave, { clave: g.clave, titulo: g.titulo, cita: g.fuente_cita, url: g.fuente_url ?? null, vigenteDesde: g.vigente_desde ?? null, vigenteHasta: g.vigente_hasta ?? null, parametros })
  }
  return { version: r.data.version, regla: (clave) => porClave.get(clave) ?? null }
}
