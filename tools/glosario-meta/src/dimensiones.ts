/**
 * Las dimensiones por las que Meta desglosa los resultados de un anuncio por COMPONENTE (título, texto, imagen, video,
 * botón, URL, formato, tarjeta de carrusel): qué agrupa cada una, qué métricas admite y qué no se puede combinar. Cada
 * dato lleva su cita literal de la página de desgloses de Meta (comprobada por `scripts/verifica-citas.mjs`).
 *
 * No son métricas (no se suman ni se promedian): son el eje por el que se agrupan las métricas del glosario.
 * `revisaConsulta` dice, antes de pedirla, si una consulta de Insights choca con lo que Meta publica.
 */
import type { Cita } from './tipos.js'

export type GrupoDimension = 'componente-dinamico' | 'medio' | 'carrusel'

export interface Dimension {
  /** El valor de `breakdowns` en la API. */
  readonly id: string
  readonly nombre: string
  readonly grupo: GrupoDimension
  readonly definicion: Cita
  /** Las únicas métricas que Meta admite con este desglose; `null` si no publica un límite. */
  readonly metricas: readonly string[] | null
  readonly metricasCita: Cita | null
  /** ¿Aparece en la tabla de combinaciones de Meta? Si no, se pide sola. */
  readonly combinable: boolean
  readonly combinableCita: Cita
  /** Niveles de la API donde Meta dice que NO está disponible. */
  readonly sinNivel: readonly ('account' | 'campaign' | 'adset' | 'ad')[]
  readonly sinNivelCita: Cita | null
  readonly notas: string
}

const URL_DESGLOSES = 'https://developers.facebook.com/documentation/ads-commerce/marketing-api/insights/breakdowns.md'
const CONSULTADO = '2026-12-04'
const cita = (texto: string): Cita => ({ texto, url: URL_DESGLOSES, consultado: CONSULTADO, fuente: 'meta' })

const METRICAS_DC = ['impressions', 'clicks', 'spend', 'reach', 'actions', 'action_values'] as const
const CITA_METRICAS_DC = cita('All Dynamic Creative asset breakdowns only support a limited set of metrics:')
const CITA_COMBINACIONES = cita('Due to storage constraints, only some permutations of breakdowns are available.')
const CITA_SIN_CUENTA = cita('By design, `image_asset` and `video_asset` breakdowns are not available at the ad account level for assets used in Dynamic Creative.')
const NOTA_DC = 'Solo para anuncios con creativo dinámico (varios componentes que Meta combina). No aparece en la tabla de combinaciones de Meta: se pide sola, un componente por consulta (inferencia de esa ausencia, no una frase de Meta). Meta reparte cada componente a quien predice que responderá: comparar componentes es correlacional, no causal.'

function componente(id: string, nombre: string, que: string, sinCuenta = false): Dimension {
  return {
    id, nombre, grupo: 'componente-dinamico',
    definicion: cita(`The ID of the ${que} asset involved in impression, click, or action.`),
    metricas: METRICAS_DC, metricasCita: CITA_METRICAS_DC,
    combinable: false, combinableCita: CITA_COMBINACIONES,
    sinNivel: sinCuenta ? ['account'] : [], sinNivelCita: sinCuenta ? CITA_SIN_CUENTA : null,
    notas: NOTA_DC,
  }
}

export const DIMENSIONES: readonly Dimension[] = [
  componente('title_asset', 'Título', 'title'),
  componente('body_asset', 'Texto principal', 'body'),
  componente('description_asset', 'Descripción', 'description'),
  componente('image_asset', 'Imagen', 'image', true),
  componente('video_asset', 'Video', 'video', true),
  componente('call_to_action_asset', 'Botón de llamada a la acción', 'call to action'),
  componente('link_url_asset', 'URL de destino', 'URL'),
  componente('ad_format_asset', 'Formato', 'ad format'),
  {
    id: 'creative_automation_asset_id', nombre: 'Imagen o video entregado', grupo: 'medio',
    definicion: cita('The ID of the media asset used in your ad. Use this breakdown to group results by the image or video that was delivered.'),
    metricas: null, metricasCita: null, combinable: false, combinableCita: CITA_COMBINACIONES, sinNivel: [], sinNivelCita: null,
    notas: 'Agrupa por el medio que se mostró, también fuera del creativo dinámico. Meta no publica un límite de métricas para él; tampoco aparece en la tabla de combinaciones: se pide sola (inferencia).',
  },
  {
    id: 'action_carousel_card_id', nombre: 'Tarjeta de carrusel (ID)', grupo: 'carrusel',
    definicion: cita('The ID of the specific carousel card that people engaged with when they saw your ad.'),
    metricas: null, metricasCita: null, combinable: true, combinableCita: CITA_COMBINACIONES, sinNivel: [], sinNivelCita: null,
    notas: 'Cuenta la tarjeta con la que la gente interactuó, no la que vio. Se combina con edad, género, país o dispositivo de impresión según la tabla de combinaciones de Meta.',
  },
  {
    id: 'action_carousel_card_name', nombre: 'Tarjeta de carrusel (título)', grupo: 'carrusel',
    definicion: cita('The specific carousel card that people engaged with when they saw your ad. The cards are identified by their headlines.'),
    metricas: null, metricasCita: null, combinable: true, combinableCita: CITA_COMBINACIONES, sinNivel: [], sinNivelCita: null,
    notas: 'Igual que `action_carousel_card_id`, identificada por el título de la tarjeta.',
  },
]

const POR_ID = new Map(DIMENSIONES.map((d) => [d.id, d]))

export class DimensionInexistente extends Error {
  constructor(id: string) {
    super(`«${id}» no está en el catálogo de dimensiones del glosario`)
    this.name = 'DimensionInexistente'
  }
}

export function dimension(id: string): Dimension {
  const d = POR_ID.get(id)
  if (!d) throw new DimensionInexistente(id)
  return d
}

export interface Consulta {
  readonly breakdowns: readonly string[]
  readonly fields: readonly string[]
  readonly nivel?: 'account' | 'campaign' | 'adset' | 'ad'
}

/** Identificadores, nombres y fechas: no son métricas, Meta los devuelve con cualquier desglose (inferencia). */
const esIdentificador = (f: string) => /(^|_)(id|name)$/.test(f) || /^date_(start|stop)$/.test(f) || f === 'account_currency'

/** Lo que choca con la página de desgloses de Meta; vacío si la consulta se puede pedir así. */
export function revisaConsulta(c: Consulta, catalogo: readonly Dimension[] = DIMENSIONES): string[] {
  const problemas: string[] = []
  const del = c.breakdowns.map((b) => catalogo.find((d) => d.id === b)).filter((d): d is Dimension => d !== undefined)
  for (const d of del) {
    if (!d.combinable && c.breakdowns.length > 1) problemas.push(`${d.id} no está en la tabla de combinaciones de Meta: se pide solo, no junto con ${c.breakdowns.filter((b) => b !== d.id).join(', ')}`)
    if (d.metricas) for (const f of c.fields) if (!esIdentificador(f) && !d.metricas.includes(f)) problemas.push(`${f} no está entre las métricas que Meta admite con ${d.id} (${d.metricas.join(', ')})`)
    if (c.nivel && d.sinNivel.includes(c.nivel)) problemas.push(`${d.id} no está disponible en el nivel ${c.nivel} para el creativo dinámico`)
  }
  return problemas
}
