/**
 * El contrato del Estudio de dashboards. Su fuente zod YA existía (`HERRAMIENTAS` de `@tu-scope/estudio-dashboards`,
 * que el CLI y el agente del lienzo usan tal cual): aquí se le añade lo que el contrato común pide y el Estudio no
 * declaraba —título, permiso y subcomando—, sin copiar un solo esquema. Si el Estudio cambia una entrada, cambia la
 * huella de este contrato y el preflight lo clasifica.
 */
import { HERRAMIENTAS } from '../../../estudio-dashboards/dist/herramientas.js'
import type { Contrato, HerramientaContrato } from '../contrato/tipos.js'
import type { Permiso } from '../control/permisos.js'

const PERMISO: Readonly<Record<string, Permiso>> = {
  listar_metricas: 'datos:leer',
  describir_metrica: 'datos:leer',
  consultar_metricas: 'datos:leer',
  leer_dashboard: 'datos:leer',
  editar_dashboard: 'tablero:editar',
  analizar_variacion: 'datos:leer',
  ver_senales: 'datos:leer',
  crear_alerta: 'alerta:crear',
  proponer_metrica: 'metrica:proponer',
  comparar_versiones: 'datos:leer',
  volver_version: 'tablero:editar',
  fijar_oficial: 'metrica:aprobar',
}

const titulo = (nombre: string) => nombre.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())

export const VERSION_ESTUDIO = '0.1.0'

function aContrato(h: (typeof HERRAMIENTAS)[number]): HerramientaContrato {
  const permiso = PERMISO[h.nombre]
  if (!permiso) throw new Error(`la herramienta ${h.nombre} del Estudio no tiene permiso en el contrato: se niega por defecto`)
  return {
    nombre: h.nombre, titulo: titulo(h.nombre), descripcion: h.descripcion, entrada: h.entrada,
    efecto: h.escribe ? 'escribe' : 'lee', permiso, cli: { comando: h.nombre },
  }
}

export const CONTRATO_ESTUDIO: Contrato = {
  producto: 'estudio',
  version: VERSION_ESTUDIO,
  titulo: 'Estudio de dashboards (Turno 25)',
  descripcion: 'Regenera dashboards desde una frase; toda cifra sale de la capa semántica MetricFlow por nombre de métrica.',
  herramientas: HERRAMIENTAS.map(aContrato),
}
