/**
 * Activar y revertir una cápsula (spec 022, RF-15 a RF-17). Va FUERA del trío, porque en el trío aprobar no es
 * activar, y sigue el patrón de `copiaAprobada` de autocobertura:
 *
 *   1. la aprobación del trío tiene que estar vigente: el workspace conserva la huella que la persona aprobó (RF-17)
 *   2. se relee `capsula.json` del workspace: valida con su gene FIRMADO, es de este cliente y es, en forma canónica,
 *      la propuesta que quedó en el libro
 *   3. no está activa ni se revirtió; la estrategia del cliente admite su categoría (RF-9); no contradice otra cápsula
 *      activa (si la contradice, decide una persona)
 *   4. entra al libro como la versión n+1 de la capa, con el evento `activacion`: la tarea, la huella y quien la aprobó,
 *      leído de la traza del trío y no de quien llama (RF-15)
 *
 * Revertir escribe otra versión con el evento `reversion` y no borra ni edita nada (RF-16). Una cápsula revertida no
 * vuelve con la misma aprobación: su historia pudo cambiar, y se propone otra vez. Solo importa TIPOS del trío.
 *
 * Al activar y al revertir se avisa al conteo central de la regla de tres (`avisa`, inyectado): solo el cliente, la
 * clave y si vale (RF-18). Si el aviso falla, la activación ya quedó en el libro y el resultado lo dice.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { contradice } from '../estudio/capa.js'
import { admiteCategoria, estrategiaDe } from '../nucleo/estrategia.js'
import { RE_SEUDONIMO, type Capsula, type Dominio, type Estrategia, type Evento, type Gene } from '../nucleo/esquemas.js'
import { claveEquivalencia } from '../nucleo/clave.js'
import { activas, capsulaDe, versionCapa, type LibroCapa } from '../nucleo/libro.js'
import { canonico, revisaCapsula } from '../nucleo/revisa.js'
import { ARCHIVO_CAPSULA, inquilinoDe } from './departamento.js'
import type { TrioEvolucion } from './laboratorio.js'

export interface OpcionesActivacion {
  readonly trio: Pick<TrioEvolucion, 'orq' | 'volumen'>
  readonly libro: LibroCapa
  readonly genes: ReadonlyMap<string, Gene>
  readonly dominio: Dominio
  /** La estrategia que declaró el cliente; sin declarar, `balanced` (RF-10). */
  readonly estrategia?: unknown
  readonly reloj?: () => number
  /** El conteo central de la regla de tres (RF-18): solo cliente, clave y si vale. */
  readonly avisa?: (a: AvisoConteo) => Promise<void>
}

export interface AvisoConteo { readonly cliente: string; readonly clave: string; readonly ok: boolean }

/** `aviso`: por qué no se pudo avisar al conteo central, si falló. */
export type Activacion = { readonly ok: true; readonly capsula: Capsula; readonly version: number; readonly aviso?: string } | { readonly ok: false; readonly motivo: string }
export type Reversion = { readonly ok: true; readonly version: number; readonly aviso?: string } | { readonly ok: false; readonly motivo: string }

/**
 * Los formatos que el trío da a una tarea y a la huella con que su Supervisor juzgó el workspace (hex a secas, sin el
 * prefijo `sha256:` de las huellas de la evolución). Quien valida una aprobación desde fuera, como la app, usa estos:
 * una prueba los compara con lo que devuelve el trío de verdad.
 */
export const RE_TAREA_TRIO = /^t-[0-9a-f-]{4,40}$/
export const RE_HUELLA_TRIO = /^[0-9a-f]{64}$/

const no = (motivo: string) => ({ ok: false as const, motivo })
const ahora = (reloj?: () => number) => new Date((reloj ?? Date.now)()).toISOString()
const SIN_SEUDONIMO = 'quien aprueba o revierte firma con un seudónimo, nunca con su nombre'

/** Avisa al conteo central; un fallo no deshace lo que ya quedó en el libro: vuelve como texto. */
async function avisaConteo(avisa: OpcionesActivacion['avisa'], c: Pick<Capsula, 'cliente' | 'gene' | 'razon' | 'entidad'>, ok: boolean): Promise<{ aviso?: string }> {
  const clave = claveEquivalencia(c)
  if (!avisa || !clave) return {}
  try {
    await avisa({ cliente: c.cliente, clave, ok })
    return {}
  } catch (e) {
    return { aviso: `el conteo central no se enteró: ${e instanceof Error ? e.message : String(e)}` }
  }
}

/** La cápsula que dejó la tarea en su workspace, revisada con su gene firmado. */
async function capsulaDeTarea(o: OpcionesActivacion, taskId: string): Promise<{ c: Capsula; huella: string } | { motivo: string }> {
  const fila = await o.trio.orq.lee(inquilinoDe(o.libro.cliente), taskId)
  if (!fila?.resultado || !fila.huella) return { motivo: 'esa tarea no está en este trío o no dejó resultado' }
  let crudo: unknown
  try {
    crudo = JSON.parse(readFileSync(join(o.trio.volumen, fila.resultado.worktree, ARCHIVO_CAPSULA), 'utf8'))
  } catch {
    return { motivo: `no se puede leer ${ARCHIVO_CAPSULA} del workspace de la tarea` }
  }
  const r = revisaCapsula(crudo, o.genes, o.dominio, { exigeFirma: true })
  if (!r.ok) return { motivo: `la cápsula del workspace no valida: ${r.errores.map((e) => `${e.ruta}: ${e.mensaje}`).join(' · ')}` }
  if (r.valor.cliente !== o.libro.cliente) return { motivo: `la cápsula es de ${r.valor.cliente}, no de ${o.libro.cliente}` }
  return { c: r.valor, huella: fila.huella }
}

/** Lo que impide activar una cápsula ya leída, o `null`. */
function bloqueoDe(o: OpcionesActivacion, c: Capsula, eventos: readonly Evento[]): string | null {
  const propuesta = eventos.map(capsulaDe).find((x) => x?.id === c.id)
  if (!propuesta || canonico(propuesta) !== canonico(c)) return `${c.id} no es la cápsula que se propuso en el libro`
  if (!c.activable) return `${c.id} no es activable (RF-23)`
  if (eventos.some((e) => e.capsula === c.id && e.tipo === 'reversion')) return `${c.id} se revirtió: para volver hay que proponerla otra vez`
  const vigentes = activas(eventos)
  if (vigentes.some((x) => x.id === c.id)) return `${c.id} ya está activa`
  const gene = c.gene ? o.genes.get(c.gene) : undefined
  let estrategia: Estrategia
  try { estrategia = estrategiaDe(o.estrategia) } catch (e) { return e instanceof Error ? e.message : String(e) }
  if (gene && !admiteCategoria(estrategia, gene.categoria)) return `RF-9: ${c.cliente} está en harden y ${c.gene} es de ${gene.categoria}, no de reparación`
  const choca = vigentes.find((x) => contradice(x, c))
  return choca ? `contradice la cápsula activa ${choca.id} (${choca.entidad}): decide una persona` : null
}

/** Activa la cápsula de una tarea aprobada. Sin la aprobación vigente no hace nada y dice por qué. */
export async function activa(o: OpcionesActivacion, taskId: string): Promise<Activacion> {
  const inquilino = inquilinoDe(o.libro.cliente)
  const vigencia = await o.trio.orq.vigencia(inquilino, taskId)
  if (vigencia === 'revocada') return no('RF-17: la cápsula cambió después de aprobarla y no se activa. Hay que revisarla de nuevo')
  if (vigencia !== 'vigente') return no('sin aprobación: una persona la aprueba antes, sobre su huella')
  const t = await capsulaDeTarea(o, taskId)
  if ('motivo' in t) return no(t.motivo)
  const aprobo = (await o.trio.orq.traza(inquilino, taskId)).filter((e) => e.tipo === 'aprobada_por_persona').map((e) => e.detalle['persona']).at(-1)
  if (typeof aprobo !== 'string' || !RE_SEUDONIMO.test(aprobo)) return no(SIN_SEUDONIMO)
  const eventos = await o.libro.eventos()
  const bloqueo = bloqueoDe(o, t.c, eventos)
  if (bloqueo) return no(bloqueo)
  const version = versionCapa(eventos) + 1
  const cuando = ahora(o.reloj)
  await o.libro.agregaEvento({ tipo: 'activacion', capsula: t.c.id, actor: aprobo, vigente_desde: cuando, registrado: cuando, datos: { version, tarea: taskId, huella: t.huella, aprobada_por: aprobo } })
  return { ok: true, capsula: t.c, version, ...(await avisaConteo(o.avisa, t.c, true)) }
}

/**
 * La persona aprueba la huella en el trío, el libro asienta la aprobación y se activa. Si ya estaba aprobada, solo
 * activa; si cambió después de aprobarla, `activa` lo dice (RF-17). Con `capsula`, la tarea tiene que ser de esa
 * cápsula: quien aprueba vio una, y no se aprueba otra por error.
 */
export async function apruebaYActiva(o: OpcionesActivacion, taskId: string, huella: string, persona: string, capsula?: string): Promise<Activacion> {
  if (!RE_SEUDONIMO.test(persona)) return no(SIN_SEUDONIMO)
  const inquilino = inquilinoDe(o.libro.cliente)
  if ((await o.trio.orq.vigencia(inquilino, taskId)) === 'sin_aprobar') {
    const t = await capsulaDeTarea(o, taskId)
    if ('motivo' in t) return no(t.motivo)
    if (capsula !== undefined && t.c.id !== capsula) return no(`la tarea ${taskId} es de la cápsula ${t.c.id}, no de ${capsula}`)
    const r = await o.trio.orq.aprueba(inquilino, taskId, huella, persona)
    if (!r.ok) return no(r.motivo)
    const cuando = ahora(o.reloj)
    await o.libro.agregaEvento({ tipo: 'aprobacion', capsula: t.c.id, actor: persona, vigente_desde: cuando, registrado: cuando, datos: { tarea: taskId, huella } })
  }
  return activa(o, taskId)
}

/** Revierte una cápsula activa: otra versión de la capa, sin tocar ninguna anterior (RF-16). */
export async function revierte(o: Pick<OpcionesActivacion, 'libro' | 'reloj' | 'avisa'>, capsula: string, persona: string): Promise<Reversion> {
  if (!RE_SEUDONIMO.test(persona)) return no(SIN_SEUDONIMO)
  const eventos = await o.libro.eventos()
  const activa = activas(eventos).find((x) => x.id === capsula)
  if (!activa) return no(`${capsula} no está activa: no hay nada que revertir`)
  const version = versionCapa(eventos) + 1
  const cuando = ahora(o.reloj)
  await o.libro.agregaEvento({ tipo: 'reversion', capsula, actor: persona, vigente_desde: cuando, registrado: cuando, datos: { version } })
  return { ok: true, version, ...(await avisaConteo(o.avisa, activa, false)) }
}
