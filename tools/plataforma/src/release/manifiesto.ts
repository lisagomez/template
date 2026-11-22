/**
 * `release.json`: lo único que se firma. Fija por sha256 cada artefacto (productos, paquete semántico, migraciones,
 * SBOM, procedencia), así que un artefacto cambiado en el registro no pasa aunque la firma del manifiesto sea buena
 * (el patrón de The Update Framework: un manifiesto firmado que ancla todo lo demás).
 */
import { z } from 'zod'

const sha = z.string().regex(/^[0-9a-f]{64}$/)
const semver = z.string().regex(/^\d+\.\d+\.\d+$/)
export const artefacto = z.object({ archivo: z.string().regex(/^[\w.@+-]+$/), sha256: sha, bytes: z.number().int().nonnegative() }).strict()

export const esquemaRelease = z.object({
  esquema: z.literal('t25.release/v1'),
  version: semver,
  publicado: z.string(),
  /** El release más viejo desde el que se puede llegar a este (la ruta de actualización). */
  minimoInstalado: semver.nullable(),
  productos: z.record(z.string(), z.object({
    version: semver,
    contrato: z.object({ huella: sha, herramientas: z.number().int() }).strict(),
    artefacto,
  }).strict()),
  semantica: z.object({
    paquete: z.string(),
    version: semver,
    artefacto,
    /** Diferencias esperadas en consultas doradas, con su porqué. Sin explicación, una cifra distinta bloquea. */
    explicaciones: z.record(z.string(), z.string().min(20)),
  }).strict(),
  migraciones: z.array(z.object({ id: z.string().regex(/^\d{3}_[a-z0-9_]+$/), fase: z.enum(['expand', 'contract']), objeto: z.string(), sha256: sha, archivo: z.string() }).strict()),
  runtime: z.object({
    metricflow: z.object({ procesos: z.number().int().min(1).max(32) }).strict(),
    slo: z.object({ errorMax: z.number().min(0).max(1), p95Ms: z.number().positive().nullable(), memoriaMb: z.number().positive() }).strict(),
  }).strict(),
  modelos: z.record(z.string(), z.string()),
  protocolos: z.object({ mcp: z.array(z.string()), a2a: z.array(z.string()) }).strict(),
  validate: z.object({ commit: z.string(), gates: sha, resultado: z.enum(['verde', 'no_corrido']), fecha: z.string().nullable() }).strict(),
  sbom: artefacto,
  procedencia: artefacto,
  notas: z.string(),
  /** `arreglo`: lo único que entra a un anillo congelado por error budget. Sin el campo: normal. */
  tipo: z.enum(['normal', 'arreglo']).optional(),
}).strict()

export type Release = z.infer<typeof esquemaRelease>
export type Artefacto = z.infer<typeof artefacto>

export const CANALES = ['lab', 'canario', 'estable', 'lts'] as const
export type Canal = (typeof CANALES)[number]

/** El puntero de un canal: qué versión sirve y hasta cuándo vale (contra el ataque de congelar un canal viejo). */
export const esquemaPuntero = z.object({ esquema: z.literal('t25.canal/v1'), canal: z.enum(CANALES), version: semver, release: sha, publicado: z.string(), expira: z.string() }).strict()
export type Puntero = z.infer<typeof esquemaPuntero>

/** El estado de una celda, firmado por la plataforma: si su error budget se agotó, su anillo está congelado. */
export const esquemaCelda = z.object({ esquema: z.literal('t25.celda/v1'), celda: z.string(), congelada: z.boolean(), motivo: z.string(), desde: z.string(), expira: z.string() }).strict()
export type EstadoCelda = z.infer<typeof esquemaCelda>

export const comparaVersion = (a: string, b: string): number => {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number)) as [number[], number[]]
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i]! - y[i]!
  return 0
}
