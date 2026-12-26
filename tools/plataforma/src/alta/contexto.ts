/**
 * ALTA DE UN CLIENTE POR SU CONTEXTO: de lo que el laboratorio averigua del cliente al set de herramientas que recibe.
 * En una agencia el cliente es un WORKSPACE, y el índice de cada uno va por separado (RF-106, RF-111).
 *
 * Qué resuelve: hasta ahora el set salía a mano — `laboratorio/indice-lab.ts` es una constante escrita a ojo — y en
 * ningún sitio quedaba POR QUÉ este cliente recibe `radiografia` y aquel no. Aquí el contexto es un dato tipado y la
 * derivación una función pura: el mismo contexto da el mismo set, y cada módulo trae su razón. Revisar un alta pasa a
 * ser leer razones, no adivinar la intención de quien la escribió.
 *
 * Lo que esta función NO hace, a propósito:
 *
 * - **No enciende nada que exija aprobación (RF-65).** Un módulo que actúa sin una persona (`sinPersona`) o que saca
 *   datos de la máquina de quien los produce (`sacaDatos`) sale como PROPUESTA: `encendido: false` y
 *   `exigeAprobacion: true`. Quien lo enciende es el admin del tenant y quien lo niega sin su firma es el disparador
 *   de la base. Esta función no es la guarda — solo se abstiene de pedir lo que no le toca. Y lo decide por el
 *   CATÁLOGO, no por la regla: si mañana un módulo se marca como `sacaDatos`, deja de encenderse solo, sin tocar nada
 *   de aquí.
 *
 * - **No mira más de un workspace.** Recibe UN contexto, nunca una lista. Así no hay forma de escribir desde aquí una
 *   comparativa, un promedio ni un ranking entre los clientes de una agencia (RF-118, RF-119): no es una regla que se
 *   respeta, es una firma que no lo permite.
 *
 * - **No elige la versión del release.** El índice la lleva (`EntradaIndice.version`), pero la pone el canal al
 *   aplicar: el release firmado es el mismo para todos y las diferencias viven en el índice, no al revés (RF-64).
 *
 * - **No escribe en la base ni en el índice declarado.** Devuelve la derivación; aplicarla es otro paso.
 *
 * - **No guarda lo que la agencia le cobra a su cliente (RF-121).** Por eso el contexto no tiene un solo campo de
 *   dinero: lo que se cobra sale del índice encendido (RF-120), no de aquí.
 */
import type { Aplicacion, Modulo } from '../control/indice.js'

/** Quién usa la herramienta. El alcance del índice sale de aquí, no se teclea aparte. */
export type Rol = 'direccion' | 'analista' | 'operacion'

/**
 * Lo que el laboratorio averigua del cliente. Dos clases de campo, y conviene no confundirlas:
 *
 * - **Los que DECIDEN** (`pregunta`, `leenTableros`, `decisionesRecurrentes`, y los tres booleanos): entran en alguna
 *   regla. Si añades uno aquí y no lo metes en `REGLAS`, `derivaIndice` lo ignorará en silencio.
 * - **Los que solo DESCRIBEN** (`nombre`, `giro`): no entran en ninguna regla y no cambian el set. Están para que el
 *   documento del alta diga de quién habla. Que no decidan es la razón de que `guardado.ts` no los lleve a la base.
 */
export interface ContextoCliente {
  readonly workspace: string
  readonly nombre: string
  /** El tenant que lo atiende (RF-106). Un workspace sin agencia no existe. */
  readonly agencia: string
  /** Solo DESCRIBE: ninguna regla lo mira. Vive en el documento del alta, no en la base (migración 010). */
  readonly giro: string
  /** Quién va a preguntarle a los datos en sus palabras. Vacío = nadie, y entonces no recibe el Oráculo. */
  readonly pregunta: readonly Rol[]
  /** Quién va a leer tableros. Vacío = nadie, y entonces no recibe el Estudio. */
  readonly leenTableros: readonly Rol[]
  /** Las decisiones que el cliente repite cada semana o cada mes, en sus palabras. Un tablero sirve a una de estas. */
  readonly decisionesRecurrentes: readonly string[]
  /** Quiere un diagnóstico periódico de su empresa, no solo respuestas sueltas. */
  readonly quiereDiagnostico: boolean
  /** Los datos tienen que salir del perímetro de quien los produce (RF-65, C4). */
  readonly datosSalenDelPerimetro: boolean
  /** Pide que un agente arme o mueva tableros sin que una persona apruebe cada vez (RF-65). */
  readonly pideAgenteSinPersona: boolean
}

export interface Catalogo {
  readonly aplicaciones: readonly Aplicacion[]
  readonly modulos: readonly Modulo[]
}

export interface ModuloDerivado {
  readonly aplicacion: string
  readonly modulo: string
  /** Falso siempre que `exigeAprobacion`: esta función nunca enciende lo que no le toca (RF-65). */
  readonly encendido: boolean
  readonly exigeAprobacion: boolean
  /** La razón, en los términos del contexto. Es lo que lee quien revisa el alta. */
  readonly porque: string
}

/** Lo que recibe el workspace de una aplicación. Mismo trato que `AplicacionDelTenant`, pero por workspace (RF-111). */
export interface AplicacionDelWorkspace {
  readonly aplicacion: string
  readonly alcance: string
  /** Solo los ENCENDIDOS. Lo que no se nombra está apagado: el defecto es apagado. */
  readonly encendidos: readonly string[]
}

export interface Derivacion {
  readonly workspace: string
  readonly agencia: string
  readonly aplicaciones: readonly AplicacionDelWorkspace[]
  readonly modulos: readonly ModuloDerivado[]
  /** Lo que el contexto NO alcanza a decidir. Vacío quiere decir que la entrevista llegó hasta el final. */
  readonly sinResolver: readonly string[]
}

interface Regla {
  readonly aplicacion: string
  readonly modulo: string
  readonly cuando: (c: ContextoCliente) => boolean
  readonly porque: (c: ContextoCliente) => string
}

const lista = (xs: readonly string[]) => xs.join(', ')

/**
 * Las reglas, como DATO y no como ifs sueltos: se leen de corrido y se prueban una por una. El orden fija el orden de
 * la salida, para que el mismo contexto dé siempre la misma derivación, carácter por carácter.
 */
const REGLAS: readonly Regla[] = [
  {
    aplicacion: 'oraculo',
    modulo: 'preguntar',
    cuando: (c) => c.pregunta.length > 0,
    porque: (c) => `pregunta a los datos en sus palabras: ${lista(c.pregunta)}`,
  },
  {
    aplicacion: 'oraculo',
    modulo: 'radiografia',
    cuando: (c) => c.quiereDiagnostico,
    porque: () => 'pidió un diagnóstico periódico de la empresa, no solo respuestas sueltas',
  },
  {
    aplicacion: 'oraculo',
    modulo: 'sincroniza_fuera',
    cuando: (c) => c.datosSalenDelPerimetro,
    porque: () => 'sus datos tienen que salir del perímetro de quien los produce',
  },
  {
    aplicacion: 'estudio',
    modulo: 'tableros',
    cuando: (c) => c.leenTableros.length > 0 && c.decisionesRecurrentes.length > 0,
    porque: (c) => `${lista(c.leenTableros)} leen tableros para decidir: ${lista(c.decisionesRecurrentes)}`,
  },
  {
    aplicacion: 'estudio',
    modulo: 'metricas',
    cuando: (c) => c.leenTableros.length >= 2 && c.decisionesRecurrentes.length > 0,
    porque: (c) => `más de un rol lee los mismos números (${lista(c.leenTableros)}): hay definiciones que acordar`,
  },
  {
    aplicacion: 'estudio',
    modulo: 'agente_tablero',
    cuando: (c) => c.pideAgenteSinPersona,
    porque: () => 'pidió que un agente arme o mueva tableros sin que una persona apruebe cada vez',
  },
]

/** El alcance sale de los roles: nombrar a quién sirve es más barato que mantener un campo aparte que se contradiga. */
function alcanceDe(roles: readonly Rol[]): string {
  if (roles.includes('operacion')) return 'toda la empresa'
  if (roles.includes('analista')) return 'dirección y analistas'
  return 'solo dirección'
}

/** Los roles que justifican una aplicación: de ahí sale su alcance. */
function rolesDe(c: ContextoCliente, aplicacion: string): readonly Rol[] {
  return aplicacion === 'oraculo' ? c.pregunta : aplicacion === 'estudio' ? c.leenTableros : []
}

/**
 * El contexto de un cliente → lo que recibe. Pura: ni reloj, ni azar, ni red. El catálogo entra como argumento para
 * que una regla no pueda nombrar una aplicación o un módulo que no existe — si lo hace, esto revienta aquí y no al
 * aplicar el alta sobre un cliente.
 */
export function derivaIndice(c: ContextoCliente, catalogo: Catalogo): Derivacion {
  if (c.agencia === '') throw new Error('un workspace sin agencia no existe (RF-106)')
  if (c.workspace === '') throw new Error('la derivación es de UN workspace: falta su id (RF-111)')

  const modulos: ModuloDerivado[] = []
  for (const r of REGLAS) {
    const delCatalogo = catalogo.modulos.find((m) => m.aplicacion === r.aplicacion && m.id === r.modulo)
    if (!delCatalogo) throw new Error(`la regla nombra un módulo que no está en el catálogo: ${r.aplicacion}/${r.modulo}`)
    if (!catalogo.aplicaciones.some((a) => a.id === r.aplicacion)) {
      throw new Error(`la regla nombra una aplicación que no está en el catálogo: ${r.aplicacion}`)
    }
    if (!r.cuando(c)) continue
    // Lo decide el catálogo, no la regla: así un módulo recién marcado deja de encenderse solo (RF-65).
    const exigeAprobacion = delCatalogo.sinPersona === true || delCatalogo.sacaDatos === true
    modulos.push({
      aplicacion: r.aplicacion,
      modulo: r.modulo,
      encendido: !exigeAprobacion,
      exigeAprobacion,
      porque: r.porque(c),
    })
  }

  const sinResolver: string[] = []
  const aplicaciones: AplicacionDelWorkspace[] = []
  // El orden del catálogo, no el de las reglas: dos catálogos iguales dan dos derivaciones iguales.
  for (const a of catalogo.aplicaciones) {
    const suyos = modulos.filter((m) => m.aplicacion === a.id)
    if (suyos.length === 0) continue
    const roles = rolesDe(c, a.id)
    const encendidos = suyos.filter((m) => m.encendido).map((m) => m.modulo)
    if (encendidos.length === 0) {
      sinResolver.push(
        `${a.nombre} entra al índice sin nada encendido: todo lo que lo justifica (${suyos.map((m) => m.modulo).join(', ')}) espera la aprobación del admin del tenant`,
      )
    }
    aplicaciones.push({ aplicacion: a.id, alcance: alcanceDe(roles), encendidos })
  }

  if (aplicaciones.length === 0) {
    sinResolver.push('el contexto no habilita ninguna aplicación: nadie pregunta, nadie lee tableros y no pidió diagnóstico')
  }
  if (c.leenTableros.length > 0 && c.decisionesRecurrentes.length === 0) {
    sinResolver.push(
      `hay quien lea tableros (${lista(c.leenTableros)}) pero ninguna decisión recurrente: la entrevista no dice para qué servirían`,
    )
  }
  if (c.decisionesRecurrentes.length > 0 && c.leenTableros.length === 0) {
    sinResolver.push(
      `hay decisiones recurrentes (${lista(c.decisionesRecurrentes)}) y nadie que lea tableros: o falta un rol, o esas decisiones se toman en otro lado`,
    )
  }

  return { workspace: c.workspace, agencia: c.agencia, aplicaciones, modulos, sinResolver }
}
