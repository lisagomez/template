/**
 * Las superficies que salen del contrato. Son funciones puras y deterministas: la misma entrada da los mismos bytes,
 * así que la huella del contrato (que viaja en `release.json`) se puede recalcular en el tenant y comparar.
 */
import { createHash } from 'node:crypto'
import { z } from 'zod'
import type { Contrato, HerramientaContrato, HerramientaMcp, SkillA2A } from './tipos.js'

/** JSON con las llaves ordenadas: la base de toda huella del contrato y del release. */
export function canonico(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonico).join(',')}]`
  if (v && typeof v === 'object') {
    const o = v as Record<string, unknown>
    return `{${Object.keys(o).filter((k) => o[k] !== undefined).sort().map((k) => `${JSON.stringify(k)}:${canonico(o[k])}`).join(',')}}`
  }
  return JSON.stringify(v)
}

export const sha256 = (datos: string | Buffer): string => createHash('sha256').update(datos).digest('hex')

/** El JSON Schema de la entrada, sin `$schema` (MCP pide un objeto JSON Schema plano). */
export function esquemaEntrada(h: HerramientaContrato): Record<string, unknown> {
  const esquema = { ...(z.toJSONSchema(h.entrada, { target: 'draft-2020-12', io: 'input' }) as Record<string, unknown>) }
  delete esquema['$schema']
  return esquema
}

export function aHerramientaMcp(h: HerramientaContrato): HerramientaMcp {
  return {
    name: h.nombre,
    title: h.titulo,
    description: h.descripcion,
    inputSchema: esquemaEntrada(h),
    annotations: { readOnlyHint: h.efecto === 'lee', destructiveHint: h.efecto === 'destructiva', openWorldHint: h.mundoAbierto === true },
  }
}

/**
 * `tools/list`. Con `permisos`, solo las herramientas que ese rol puede usar: lo que no puedes llamar no se anuncia
 * (el filtro por rol del MCP remoto). Sin `permisos`, todas: la vista del laboratorio y del stdio local.
 */
export function aToolsList(c: Contrato, permisos?: ReadonlySet<string>): HerramientaMcp[] {
  return c.herramientas.filter((h) => (!h.superficies || h.superficies.includes('mcp')) && (!permisos || permisos.has(h.permiso))).map(aHerramientaMcp)
}

const ETIQUETA_EFECTO = { lee: 'lee', escribe: 'escribe: en seco salvo --aplicar', destructiva: 'DESTRUCTIVA: exige --aplicar y --confirmada-por' } as const

/** El bloque de herramientas del `--help`: una línea por herramienta, con su subcomando, argumentos y efecto. */
export function aAyuda(c: Contrato): string {
  const lineas = c.herramientas.map((h) => {
    const uso = h.cli.comando === null ? '(solo MCP/A2A)' : [h.cli.comando, ...(h.cli.posicionales ?? []).map((p) => `<${p}>`)].join(' ')
    return `  ${h.nombre.padEnd(32)} ${uso.padEnd(34)} [${ETIQUETA_EFECTO[h.efecto]}] ${h.titulo}`
  })
  return [`Herramientas del contrato ${c.producto}@${c.version} (huella ${huellaContrato(c).slice(0, 12)}):`, ...lineas].join('\n')
}

export function aSkills(c: Contrato, permisos?: ReadonlySet<string>): SkillA2A[] {
  return c.herramientas.filter((h) => (!h.superficies || h.superficies.includes('a2a')) && (!permisos || permisos.has(h.permiso))).map((h) => ({
    id: `${c.producto}.${h.nombre}`,
    name: h.titulo,
    description: h.descripcion,
    tags: [c.producto, h.efecto, h.permiso],
    examples: [],
    inputModes: ['application/json'],
    outputModes: ['application/json'],
    securityRequirements: [],
  }))
}

/** La huella del contrato: sha256 del `tools/list` completo, canónico. Cambia si cambia cualquier superficie. */
export function huellaContrato(c: Contrato): string {
  return sha256(canonico({ producto: c.producto, herramientas: aToolsList(c) }))
}

/** La huella sin el prefijo `sha256:` (los archivos generados lo llevan; los manifiestos comparan el hex). */
export const sinPrefijo = (h: string) => h.replace(/^sha256:/, '')

/** El archivo que el producto lee en lugar de escribir sus superficies a mano. Lleva banner y huella. */
export function aArchivoGenerado(c: Contrato): Record<string, unknown> {
  return {
    // El banner del registro `generados` de `.claude/gates.json` (D-SS-9): con otra clave, `verifica:generados` no lo veía.
    _ALTO: 'ALTO: ARTEFACTO AUTOGENERADO por tools/plataforma (node tools/plataforma/dist/cli.js genera-contratos --aplicar). No se edita a mano: `verifica:generados` y la prueba de contrato lo comparan con su fuente zod.',
    producto: c.producto,
    version: c.version,
    // Con prefijo `sha256:`: es un ancla pública, y la auditoría de secretos trata 64 hex sueltos como un token.
    huella: `sha256:${huellaContrato(c)}`,
    herramientas: aToolsList(c),
    cli: Object.fromEntries(c.herramientas.map((h) => [h.nombre, h.cli])),
    ayuda: aAyuda(c),
  }
}
