/**
 * Los tipos de lote y la huella del margen (PRP-024 y PRP-025, fase 4). Viven aparte de la carga (`lotes.ts`) para que
 * el análisis no arrastre los lectores del cerebro: lo que el análisis importa entra en la huella de su código.
 *
 * Los tres del análisis, y los tres que solo lee el cerebro de propuestas: el export semanal por anuncio, la clínica
 * (contactos de Meta por día, el registro de RF-104 y el margen, con sus etapas declaradas) y el embudo agregado por
 * semana y campaña (pregunta 1 del PRP-025).
 */
import { createHmac } from 'node:crypto';

export type TipoDelAnalisis = 'componentes' | 'prueba_ab' | 'conciliacion';
export type TipoDeLote = TipoDelAnalisis | 'semanas' | 'clinica' | 'embudo';
export const TIPOS_DEL_ANALISIS: readonly TipoDelAnalisis[] = ['componentes', 'prueba_ab', 'conciliacion'];
export const TIPOS_DEL_CEREBRO = ['semanas', 'clinica', 'embudo'] as const;
export const esDelAnalisis = (t: TipoDeLote): t is TipoDelAnalisis => (TIPOS_DEL_ANALISIS as readonly string[]).includes(t);

/** El margen tiene poca entropía: su sha256 se invierte probando mil valores. Va con HMAC y una llave por lote. */
export const huellaDelMargen = (margen: string, llave: Uint8Array): string => `hmac-sha256:${createHmac('sha256', llave).update(margen).digest('hex')}`;
