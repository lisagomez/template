/**
 * El contrato único de una herramienta: UNA definición (zod) de la que salen todas sus superficies —`tools/list`
 * del MCP (stdio y remoto), el `--help` del CLI y las skills de la Agent Card de A2A—. Si una superficie se escribe
 * a mano y diverge, la prueba de contrato lo caza (`compara.ts`).
 *
 * El efecto se declara, no se infiere: `lee` no cambia nada; `escribe` cambia el estado del tenant y va en seco por
 * defecto; `destructiva` es irreversible o saca datos del perímetro (confirmar un freno, sincronizar fuera) y exige
 * persona. Lo que mueve dinero es `destructiva` siempre (regla de los CLIs: su `readOnly` falso es un bug).
 */
import type { z } from 'zod'

export type Efecto = 'lee' | 'escribe' | 'destructiva'

export interface SuperficieCli {
  /** El subcomando que la expone (`preguntar`, `radiografia`…). `null`: solo MCP/A2A, y se declara. */
  readonly comando: string | null
  /** Los argumentos posicionales en orden, por nombre de campo de la entrada. */
  readonly posicionales?: readonly string[]
}

export interface HerramientaContrato {
  readonly nombre: string
  readonly titulo: string
  readonly descripcion: string
  readonly entrada: z.ZodType
  readonly efecto: Efecto
  /** El permiso del catálogo común que la habilita (`control/permisos.ts`). */
  readonly permiso: string
  readonly cli: SuperficieCli
  /** `true` si habla con algo fuera de la máquina (un servicio externo, un modelo): `openWorldHint` del MCP. */
  readonly mundoAbierto?: boolean
  /** Dónde se anuncia. Sin el campo: en todas (MCP, CLI, A2A). Una herramienta de orquestación puede ser solo A2A. */
  readonly superficies?: readonly ('mcp' | 'a2a')[]
}

export interface Contrato {
  readonly producto: string
  /** Versión del producto que implementa este contrato (semver exacto). */
  readonly version: string
  readonly titulo: string
  readonly descripcion: string
  readonly herramientas: readonly HerramientaContrato[]
}

/** Una herramienta tal como la anuncia `tools/list` (MCP 2025-06-18 y posteriores). */
export interface HerramientaMcp {
  readonly name: string
  readonly title: string
  readonly description: string
  readonly inputSchema: Record<string, unknown>
  readonly annotations: { readonly readOnlyHint: boolean; readonly destructiveHint: boolean; readonly openWorldHint: boolean }
}

/** Una skill de la Agent Card (A2A 1.0). */
export interface SkillA2A {
  readonly id: string
  readonly name: string
  readonly description: string
  readonly tags: string[]
  readonly examples: string[]
  readonly inputModes: string[]
  readonly outputModes: string[]
  readonly securityRequirements: []
}
