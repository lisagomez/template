/**
 * El dominio del Estudio para la evolución (spec 022): sus códigos de razón (RF-14) y los nombres de sus operaciones,
 * precondiciones y validaciones. Aquí solo van los NOMBRES; lo que cada uno hace llega con el departamento del trío
 * (fase 2 del plan), y una prueba exige que cada nombre declarado tenga su implementación.
 *
 * Solo `metrica_equivocada` tiene gene en esta iteración; las demás razones dejan cápsulas no activables (RF-23).
 */
import type { Dominio } from '../nucleo/esquemas.js'

/** Una por cada parte de «lo que entendí» que la persona puede corregir. */
export const RAZONES_ESTUDIO = [
  'metrica_equivocada',
  'dimension_equivocada',
  'filtro_equivocado',
  'periodo_equivocado',
  'comparacion_equivocada',
  'tipo_equivocado',
] as const

export const DOMINIO_ESTUDIO: Dominio = {
  nombre: 'estudio',
  razones: RAZONES_ESTUDIO,
  operaciones: { sustituye_metrica: ['de', 'a', 'cuando_termino'] },
  precondiciones: ['metricas_existen', 'misma_unidad'],
  validaciones: ['valida_entendi', 'benchmark_paquete', 'sombra_cliente'],
}
