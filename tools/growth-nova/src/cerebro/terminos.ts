/**
 * Los términos de la lectura de la clínica y de su embudo (RF-129 y RF-130, PRP-025 fase 1): cada cifra apunta a su
 * entrada de `tools/glosario-meta` o lleva su fórmula, como las del PRP-024 (`anuncios/glosario.ts`). Lo que la clínica
 * registra es «observado»; lo que sale de una posterior, «estimado», con su intervalo del 90 %.
 */
import type { Termino } from '../anuncios/glosario.js';
import { ACCION_LEAD_GLOSARIO, ACCION_MENSAJE_GLOSARIO } from './acciones.js';

export const TERMINOS_SEMANA_DE_ANUNCIO: readonly Termino[] = [
  { campo: 'gasto', etiqueta: 'Gasto', calculo: 'observado', glosario: 'spend' },
  { campo: 'impresiones', etiqueta: 'Impresiones', calculo: 'observado', glosario: 'impressions' },
  { campo: 'alcance', etiqueta: 'Alcance', calculo: 'observado', glosario: 'reach', nota: 'El de Meta para esa semana y ese anuncio: no se suma entre semanas ni entre anuncios.' },
  { campo: 'frecuencia', etiqueta: 'Frecuencia', calculo: 'observado', glosario: 'frequency', nota: 'La de Meta para esa semana y ese anuncio: no se promedia ni se recalcula.' },
  { campo: 'clics', etiqueta: 'Clics (todos)', calculo: 'observado', glosario: 'clicks' },
  { campo: 'clicsUnicos', etiqueta: 'Personas que hicieron clic en el enlace', calculo: 'observado', glosario: 'unique_inline_link_clicks' },
  { campo: 'contactos', etiqueta: 'Contactos (leads del formulario y conversaciones)', calculo: 'observado', formula: `suma de ${ACCION_LEAD_GLOSARIO} y ${ACCION_MENSAJE_GLOSARIO} que cuenta Meta` },
];

export const TERMINOS_CLINICA: readonly Termino[] = [
  { campo: 'gasto', etiqueta: 'Gasto en Meta', calculo: 'observado', glosario: 'spend' },
  { campo: 'contactos', etiqueta: 'Contactos que cuenta Meta', calculo: 'observado', formula: `suma de ${ACCION_LEAD_GLOSARIO} y ${ACCION_MENSAJE_GLOSARIO} atribuidos por Meta` },
  { campo: 'pacientes', etiqueta: 'Pacientes nuevos', calculo: 'observado', formula: 'pacientes que empezaron tratamiento en el periodo, del registro de la clínica (vengan o no de Meta)' },
  { campo: 'cobrado', etiqueta: 'Lo cobrado', calculo: 'observado', formula: 'lo que la clínica cobró a esos pacientes en el periodo, de su registro' },
  { campo: 'costoPorContacto', etiqueta: 'Costo por contacto', calculo: 'observado', formula: 'gasto ÷ contactos que cuenta Meta' },
  { campo: 'costoPorPaciente', etiqueta: 'Costo por paciente nuevo', calculo: 'observado', formula: 'gasto en Meta ÷ pacientes nuevos, contando como de Meta a todos (el mejor caso para Meta)' },
  { campo: 'mer', etiqueta: 'Ingreso por cada peso en anuncios (MER)', calculo: 'observado', glosario: 'marketing_efficiency_ratio', nota: 'Es ingreso, no ganancia: la ganancia pide el margen.' },
  { campo: 'equilibrio', etiqueta: 'Equilibrio', calculo: 'regla', glosario: 'break_even_roas', nota: 'Con el margen de contribución que declara la clínica sobre lo cobrado (D-4).' },
  { campo: 'contribucionPorPaciente', etiqueta: 'Contribución por paciente nuevo', calculo: 'observado', formula: 'lo cobrado × margen de contribución ÷ pacientes nuevos' },
  { campo: 'pacientesPorContacto', etiqueta: 'Pacientes nuevos por contacto', calculo: 'estimado', formula: 'pacientes nuevos ÷ contactos que cuenta Meta (posterior Gamma-Poisson, intervalo del 90 %); no todos los pacientes vienen de Meta' },
];

export const TERMINOS_EMBUDO: readonly Termino[] = [
  { campo: 'gasto', etiqueta: 'Gasto en Meta', calculo: 'observado', glosario: 'spend' },
  { campo: 'clicsUnicos', etiqueta: 'Personas que hicieron clic en el enlace', calculo: 'observado', glosario: 'unique_inline_link_clicks', nota: 'Suma de semanas y anuncios: una persona que hizo clic dos semanas cuenta dos veces.' },
  { campo: 'contactos', etiqueta: 'Contactos que cuenta Meta', calculo: 'observado', formula: `suma de ${ACCION_LEAD_GLOSARIO} y ${ACCION_MENSAJE_GLOSARIO} atribuidos por Meta` },
  { campo: 'agendadas', etiqueta: 'Citas agendadas', calculo: 'observado', formula: 'citas que la clínica agendó y atribuyó a la campaña, de su embudo' },
  { campo: 'llegaron', etiqueta: 'Llegaron a su cita', calculo: 'observado', formula: 'personas que llegaron a la cita agendada, del embudo de la clínica' },
  { campo: 'iniciaron', etiqueta: 'Iniciaron tratamiento', calculo: 'observado', formula: 'pacientes nuevos que empezaron tratamiento, del embudo de la clínica' },
  { campo: 'cobrado', etiqueta: 'Lo cobrado', calculo: 'observado', formula: 'lo que la clínica cobró a esos pacientes, del embudo de la clínica' },
  { campo: 'dijeronAnuncio', etiqueta: 'Dijeron en recepción que fue por el anuncio', calculo: 'observado', formula: 'respuestas a «¿cómo se enteró de nosotros?» que nombran el anuncio: una aproximación, no causa' },
  { campo: 'costoPorCita', etiqueta: 'Costo por cita agendada', calculo: 'observado', formula: 'gasto ÷ citas agendadas de la campaña' },
  { campo: 'asistencia', etiqueta: 'Asistencia', calculo: 'estimado', formula: 'llegaron ÷ agendadas (posterior Beta, intervalo del 90 %)' },
  { campo: 'costoPorPaciente', etiqueta: 'Costo por paciente nuevo en tratamiento', calculo: 'observado', formula: 'gasto ÷ pacientes que iniciaron tratamiento' },
  { campo: 'ingresoPorPeso', etiqueta: 'Ingreso en tratamientos por cada peso en anuncios', calculo: 'observado', glosario: 'marketing_efficiency_ratio', nota: 'Es ingreso, no ganancia.' },
  { campo: 'parteQueDijoAnuncio', etiqueta: 'Parte que dijo que fue por el anuncio', calculo: 'estimado', formula: 'dijeron que fue por el anuncio ÷ llegaron (posterior Beta, intervalo del 90 %): una aproximación; lo riguroso es un grupo de control' },
];
