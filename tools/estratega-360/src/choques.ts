/**
 * Choques de un escenario (spec 017, RF-45 a RF-47): lo que rompe una cadena de valor casi nunca es la demanda pareja,
 * sino un eslabón que se va, pide más margen o paga tarde. Un choque es un ajuste con fecha: vale desde su mes, solo
 * en la proyección, y lleva el motivo que lo originó (la respuesta del pre-mortem, o lo que agregó quien decide).
 */
import { z } from 'zod'
import { mesEsquema } from './metodo/contrato.js'

const id = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,39}$/)
const texto = z.string().min(1).max(400)
const comun = { id, mes: mesEsquema, motivo: texto }

/** Topes del esquema: un caso con cientos de escenarios o choques agotaría el cómputo (modelo de amenazas, plan 017). */
export const MAX_ESCENARIOS = 6
export const MAX_CHOQUES = 20

export const choqueEsquema = z.discriminatedUnion('tipo', [
  /** el aliado vertical se va: deja de originar su parte de los clientes nuevos y de cobrar rev share, comisión y honorario */
  z.strictObject({ ...comun, tipo: z.literal('sale-aliado'), parte: id }),
  /** un eslabón pide más margen: su fee, porcentaje, honorario, tope y rev share suben `pct` (0.2 = 20 % más) */
  z.strictObject({ ...comun, tipo: z.literal('pide-margen'), parte: id, pct: z.number().positive().max(2) }),
  /** un pagador paga más tarde: su curva de cobranza se corre `meses`, solo para los servicios desde el choque */
  z.strictObject({ ...comun, tipo: z.literal('paga-tarde'), pagador: id, meses: z.number().int().min(1).max(12) }),
  /** se va el cliente más grande de un segmento: el segmento pierde `pct` de sus clientes activos y de sus prospectos */
  z.strictObject({ ...comun, tipo: z.literal('pierde-cliente'), segmento: id, pct: z.number().positive().max(1) }),
  /** adquirir cuesta más: el costo de adquisición de cada cliente nuevo sube `pct` (1 = el doble) */
  z.strictObject({ ...comun, tipo: z.literal('sube-cac'), pct: z.number().positive().max(5) }),
])
export type Choque = z.infer<typeof choqueEsquema>
export type TipoChoque = Choque['tipo']

export const escenarioEsquema = z.strictObject({
  crec: z.number(), churn: z.number(), precio: z.number(), conv: z.number(),
  choques: z.array(choqueEsquema).max(MAX_CHOQUES).default([]),
})
export type Escenario = z.infer<typeof escenarioEsquema>

/** Lo que un eslabón ganaría en otra parte por el mismo aporte, al mes y con su fuente (RF-60). */
export const alternativaEsquema = z.strictObject({ mensual: z.number().nonnegative(), fuente: texto })
export type Alternativa = z.infer<typeof alternativaEsquema>
