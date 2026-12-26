/**
 * EL CONTEXTO GUARDADO de cada cliente, y para qué sirve guardarlo: volver a derivar.
 *
 * La pregunta que no se podía contestar antes de esta tabla: el catálogo estrena un módulo — **¿a qué clientes les
 * tocaría?**. El contexto vivía en markdowns, así que había que reabrirlos uno a uno. Ahora se pregunta.
 *
 * QUÉ SE GUARDA Y QUÉ NO (migración 010): entra lo que DECIDE —los roles y los tres booleanos— y CUÁNTAS decisiones
 * recurrentes hay, porque las reglas solo miran si hay al menos una. No entra el texto: las decisiones en palabras del
 * cliente y su giro viven en el documento firmado del alta. Consecuencia que hay que tener presente y no esconder:
 *
 *   **Una derivación hecha desde la base explica en términos de CONTEO, no con las palabras del cliente.** El set que
 *   sale es idéntico —las reglas no leen el texto—, pero el «por qué» es más pobre que el de la entrevista. Para el
 *   «por qué» bueno está el documento. Por eso `aContexto` rellena con marcadores opacos y no inventa frases: un
 *   motivo inventado que suena a la entrevista es peor que uno que se nota incompleto.
 */
import { derivaIndice, type Catalogo, type ContextoCliente, type Rol } from './contexto.js'
import { registraComoDueno } from '../control/plano.js'
import type { Base } from '../base/tipos.js'

export interface ContextoGuardado {
  readonly workspace: string
  readonly tenant: string
  readonly pregunta: readonly Rol[]
  readonly leenTableros: readonly Rol[]
  /** CUÁNTAS, no cuáles. El texto está en `documento`. */
  readonly decisionesRecurrentes: number
  readonly quiereDiagnostico: boolean
  readonly datosSalenDelPerimetro: boolean
  readonly pideAgenteSinPersona: boolean
  readonly documento: string | null
}

/** Guarda el contexto de un alta, dejando fuera el texto libre. Lo que se deja fuera se deja a propósito. */
export async function guardaContexto(base: Base, c: ContextoCliente, documento: string | null = null): Promise<void> {
  await base.consulta(
    `insert into t25.workspace_contexto
       (workspace_id, tenant_id, pregunta, leen_tableros, decisiones_recurrentes,
        quiere_diagnostico, datos_salen_del_perimetro, pide_agente_sin_persona, documento)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     on conflict (workspace_id) do update set
       pregunta = excluded.pregunta, leen_tableros = excluded.leen_tableros,
       decisiones_recurrentes = excluded.decisiones_recurrentes, quiere_diagnostico = excluded.quiere_diagnostico,
       datos_salen_del_perimetro = excluded.datos_salen_del_perimetro,
       pide_agente_sin_persona = excluded.pide_agente_sin_persona, documento = excluded.documento,
       entrevistado_en = now()`,
    [c.workspace, c.agencia, c.pregunta, c.leenTableros, c.decisionesRecurrentes.length,
     c.quiereDiagnostico, c.datosSalenDelPerimetro, c.pideAgenteSinPersona, documento],
  )
  // Deja constancia SIEMPRE, no solo en el alta: reentrevistar a un cliente cambia lo que justifica sus herramientas,
  // y sin esta línea ese cambio no lo registraba nada —el alta se anota una vez, el contexto se puede reescribir.
  // En el detalle va la FORMA del contexto, nunca el texto: lo que no se guarda en la tabla tampoco se guarda aquí.
  await registraComoDueno(base, c.agencia, 'plataforma', 'workspace:contexto:guardado', {
    workspace: c.workspace,
    pregunta: c.pregunta,
    leenTableros: c.leenTableros,
    decisionesRecurrentes: c.decisionesRecurrentes.length,
    quiereDiagnostico: c.quiereDiagnostico,
    datosSalenDelPerimetro: c.datosSalenDelPerimetro,
    pideAgenteSinPersona: c.pideAgenteSinPersona,
    documento,
  })
}

interface Fila {
  workspace_id: string; tenant_id: string; pregunta: string[]; leen_tableros: string[]
  decisiones_recurrentes: number; quiere_diagnostico: boolean; datos_salen_del_perimetro: boolean
  pide_agente_sin_persona: boolean; documento: string | null
}
const deFila = (f: Fila): ContextoGuardado => ({
  workspace: f.workspace_id, tenant: f.tenant_id,
  pregunta: f.pregunta as Rol[], leenTableros: f.leen_tableros as Rol[],
  decisionesRecurrentes: Number(f.decisiones_recurrentes),
  quiereDiagnostico: f.quiere_diagnostico, datosSalenDelPerimetro: f.datos_salen_del_perimetro,
  pideAgenteSinPersona: f.pide_agente_sin_persona, documento: f.documento,
})

/** Los contextos guardados de una agencia. Camino de ADMINISTRACIÓN: lo corre el laboratorio, no una superficie. */
export async function contextosDeLaAgencia(base: Base, tenant: string): Promise<readonly ContextoGuardado[]> {
  const filas = await base.consulta<Fila>(
    `select workspace_id, tenant_id, pregunta, leen_tableros, decisiones_recurrentes, quiere_diagnostico,
            datos_salen_del_perimetro, pide_agente_sin_persona, documento
       from t25.workspace_contexto where tenant_id = $1 order by workspace_id`,
    [tenant],
  )
  return filas.map(deFila)
}

/**
 * Rehidrata un contexto guardado al que pide `derivaIndice`. Los marcadores de `decisionesRecurrentes` son OPACOS a
 * propósito: las reglas solo cuentan, y el motivo que salga dirá «3 decisiones recurrentes» en vez de nombrarlas. Eso
 * es honesto; fabricar frases parecidas a las de la entrevista, no.
 */
export function aContexto(g: ContextoGuardado, nombre = g.workspace): ContextoCliente {
  return {
    workspace: g.workspace, nombre, agencia: g.tenant,
    // El giro no se guarda (no decide nada y describe al negocio del cliente): aquí se declara ausente, no se inventa.
    giro: '(no guardado: vive en el documento del alta)',
    pregunta: g.pregunta, leenTableros: g.leenTableros,
    decisionesRecurrentes: Array.from({ length: g.decisionesRecurrentes }, (_, i) => `decisión recurrente ${i + 1}`),
    quiereDiagnostico: g.quiereDiagnostico,
    datosSalenDelPerimetro: g.datosSalenDelPerimetro,
    pideAgenteSinPersona: g.pideAgenteSinPersona,
  }
}

export interface Diferencia {
  readonly workspace: string
  readonly aplicacion: string
  readonly modulo: string
  /** `entraria`: hoy le tocaría y no lo tiene. `sobra`: lo tiene encendido y ya no le tocaría. */
  readonly estado: 'entraria' | 'sobra'
  readonly porque: string
  /** Si entra, ¿espera la aprobación del admin del tenant? (RF-65) */
  readonly exigeAprobacion: boolean
}

/**
 * Vuelve a derivar los workspaces de una agencia con el catálogo de HOY y dice qué cambiaría. No escribe nada: es la
 * respuesta a «estrenamos un módulo, ¿a quién le toca?», y aplicarlo sigue siendo una decisión con firma.
 */
export async function reDeriva(base: Base, tenant: string, catalogo: Catalogo): Promise<readonly Diferencia[]> {
  const guardados = await contextosDeLaAgencia(base, tenant)
  const diferencias: Diferencia[] = []
  for (const g of guardados) {
    const d = derivaIndice(aContexto(g), catalogo)
    const encendidosHoy = await base.consulta<{ aplicacion_id: string; modulo_id: string }>(
      `select aplicacion_id, modulo_id from t25.indice_modulos
        where tenant_id = $1 and workspace_id = $2 and encendido`,
      [tenant, g.workspace],
    )
    const tiene = new Set(encendidosHoy.map((f) => `${f.aplicacion_id}/${f.modulo_id}`))
    const tocan = new Set(d.modulos.filter((m) => m.encendido).map((m) => `${m.aplicacion}/${m.modulo}`))

    for (const m of d.modulos) {
      const clave = `${m.aplicacion}/${m.modulo}`
      // Lo que exige aprobación nunca está «encendido» en la derivación, así que se compara contra lo que tiene.
      if (!tiene.has(clave) && (m.encendido || m.exigeAprobacion)) {
        diferencias.push({ workspace: g.workspace, aplicacion: m.aplicacion, modulo: m.modulo, estado: 'entraria', porque: m.porque, exigeAprobacion: m.exigeAprobacion })
      }
    }
    for (const clave of tiene) {
      if (!tocan.has(clave)) {
        const [aplicacion = '', modulo = ''] = clave.split('/')
        diferencias.push({ workspace: g.workspace, aplicacion, modulo, estado: 'sobra', porque: 'el contexto guardado ya no lo justifica', exigeAprobacion: false })
      }
    }
  }
  return diferencias
}
