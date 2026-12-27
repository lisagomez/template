/**
 * El departamento `evolucion` del trío (spec 022): una cápsula candidata entra como solicitud y su `avanza`, sin
 * modelo, decide el siguiente paso. Es el único que escribe la propuesta en el libro de la capa (RF-2, RF-3).
 *
 *   cápsula mal formada o de otro cliente   rechazo, y no se anota (no hay capa segura donde anotarla)
 *   ya propuesta, o el tope del día         rechazo, sin anotar: una avalancha no llena el libro
 *   sin gene que la cubra (RF-23)           propuesta + rechazo: queda registrada y no cambia nada
 *   `harden` y no es reparación (RF-9)      propuesta + rechazo
 *   mismo código y entidad tras activar     propuesta + escalada, y pregunta a una persona (RF-11)
 *   lo demás                                propuesta + una tarea, con un solo intento: el motor es determinista
 *
 * Solo importa TIPOS del trío: el Estudio no carga el trío en tiempo de ejecución por usar este archivo.
 */
import type { Departamento, PasoDepartamento, Solicitud, TareaNueva } from '../../../../trio/dist/index.js'
import { activas, type LibroCapa } from '../nucleo/libro.js'
import { admiteCategoria, estrategiaDe } from '../nucleo/estrategia.js'
import { revisaCapsula } from '../nucleo/revisa.js'
import type { Capsula, Dominio, Gene } from '../nucleo/esquemas.js'

export const DEPARTAMENTO = 'evolucion'
export const ARCHIVO_CAPSULA = 'capsula.json'
/** Candidatas por cliente y día que entran al libro; las demás se rechazan sin anotar. */
export const TOPE_DIARIO = 20

/** El inquilino del trío no admite `_`: golfo_norte es golfo-norte allá. */
export const inquilinoDe = (cliente: string): string => cliente.replace(/_/g, '-')

export interface OpcionesDepartamento {
  readonly libroDe: (cliente: string) => LibroCapa
  readonly genes: ReadonlyMap<string, Gene>
  readonly dominio: Dominio
  /** La estrategia que declaró el cliente; sin declarar, `balanced` (RF-10). */
  readonly estrategiaDe?: (cliente: string) => unknown
  readonly reloj?: () => number
  readonly topeDiario?: number
}

const rechazo = (motivo: string): PasoDepartamento => ({ tipo: 'rechazo', motivo })

export function criterios(c: Capsula): string[] {
  return [
    `${ARCHIVO_CAPSULA} es la cápsula ${c.id} tal como quedó en el libro, y su gene ${c.gene} está firmado`,
    'sin código ni datos personales; cumple las precondiciones del gene',
    'el radio queda dentro del tope del cliente y no contradice una cápsula activa',
    'no cambia ninguna respuesta esperada del set del paquete ni ninguna vuelta aplicada del cliente',
  ]
}

export function departamentoEvolucion(o: OpcionesDepartamento): Departamento {
  const reloj = o.reloj ?? Date.now
  const topeDiario = o.topeDiario ?? TOPE_DIARIO
  return {
    nombre: DEPARTAMENTO,
    async avanza(s: Solicitud, entrada: Record<string, unknown>): Promise<PasoDepartamento> {
      const r = revisaCapsula(entrada['capsula'], o.genes, o.dominio)
      if (!r.ok) return rechazo(`cápsula inválida: ${r.errores.map((e) => `${e.ruta}: ${e.mensaje}`).join(' · ')}`)
      const c = r.valor
      if (inquilinoDe(c.cliente) !== s.inquilino) return rechazo(`la cápsula es de ${c.cliente}, no de este inquilino`)
      const libro = o.libroDe(c.cliente)
      const eventos = await libro.eventos()
      if (eventos.some((e) => e.capsula === c.id)) return rechazo(`la cápsula ${c.id} ya se propuso`)
      const ahora = new Date(reloj()).toISOString()
      const hoy = eventos.filter((e) => e.tipo === 'propuesta' && e.registrado.slice(0, 10) === ahora.slice(0, 10)).length
      if (hoy >= topeDiario) return rechazo(`tope de ${topeDiario} candidatas por día para ${c.cliente}: no se anota`)
      const anota = (tipo: 'propuesta' | 'rechazo' | 'escalada', datos: Record<string, unknown>) =>
        libro.agregaEvento({ tipo, capsula: c.id, actor: tipo === 'propuesta' ? c.autor : 'trio-evolucion', vigente_desde: c.vigente_desde, registrado: ahora, datos })
      await anota('propuesta', { capsula: c, solicitud: s.id })
      const gene = c.gene ? o.genes.get(c.gene) : undefined
      if (!gene) {
        const motivo = 'RF-23: ningún gene del paquete cubre esta corrección; queda registrada como no activable y no cambia nada'
        await anota('rechazo', { motivo })
        return rechazo(motivo)
      }
      const estrategia = estrategiaDe(o.estrategiaDe?.(c.cliente))
      if (!admiteCategoria(estrategia, gene.categoria)) {
        const motivo = `RF-9: ${c.cliente} está en harden y ${c.gene} es de ${gene.categoria}, no de reparación`
        await anota('rechazo', { motivo })
        return rechazo(motivo)
      }
      const previa = activas(eventos).find((a) => a.razon === c.razon && a.entidad === c.entidad)
      if (previa) {
        const pregunta = `RF-11: el código ${c.razon} vuelve sobre ${c.entidad} después de activar ${previa.id}. No se propone otra cápsula igual: ¿qué está pasando?`
        await anota('escalada', { motivo: pregunta, previa: previa.id })
        return { tipo: 'pregunta', fase: 'recurrencia', pregunta, datos: { capsula: c.id, previa: previa.id } }
      }
      const tarea: TareaNueva = {
        objetivo: `Cápsula ${c.id}: ${c.gene} sobre ${c.entidad}`,
        contexto: { cliente: c.cliente, capsula: c },
        criterios_aceptacion: criterios(c),
        limites: { intentos_max: 1 },
      }
      return { tipo: 'tareas', fase: 'en_revision', datos: { capsula: c.id }, tareas: [tarea] }
    },
  }
}
