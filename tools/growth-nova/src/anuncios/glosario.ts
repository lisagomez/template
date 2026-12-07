/**
 * El glosario de la entrega (RF-129 a RF-132 de la spec 019, PRP-024): cada cifra que sale del análisis apunta a una
 * entrada de `tools/glosario-meta` o se declara propia del análisis con su fórmula. La definición, la cita, la URL, la
 * fecha, la versión de la API y las trampas salen de la entrada, nunca de una copia. Lo que Meta se atribuye se rotula
 * «atribuido», y nada se llama incremental: ninguna de estas cifras sale de un estudio con grupo de control.
 *
 * `calculo` dice cómo se obtuvo la cifra: `observado` (la suma de lo que dio Meta o el registro), `estimado` (la
 * posterior del kernel sobre una métrica de Meta, con su intervalo del 90 %), `modelo` (una cantidad del kernel que Meta
 * no define) o `regla` (cómo compara o cuenta Meta).
 */
import { entrada, formulaTexto, type Clase } from '../../../glosario-meta/dist/index.js';
import { huella } from '../comun/huella.js';
import type { TipoDelAnalisis } from './tipos.js';

export type Calculo = 'observado' | 'estimado' | 'modelo' | 'regla';

interface Base { readonly campo: string; readonly etiqueta: string; readonly calculo: Calculo; readonly nota?: string }
export type Termino = (Base & { readonly glosario: string }) | (Base & { readonly formula: string });

export interface EntradaDeLaEntrega {
  readonly campo: string;
  readonly etiqueta: string;
  readonly calculo: Calculo;
  /** El id en `tools/glosario-meta`, o `null` si el término es propio del análisis. */
  readonly id: string | null;
  readonly nombre: string;
  readonly clase: Clase | 'propio';
  readonly definicion: { readonly texto: string; readonly url: string; readonly consultado: string } | null;
  readonly formula: string;
  readonly versionApi: string | null;
  readonly vigencia: string | null;
  readonly trampas: readonly string[];
  readonly nota: string | null;
}

const COMPRAS = /purchase/;
/** La entrada del tipo de acción si el glosario la tiene (`actions_offsite_conversion_fb_pixel_purchase`); si no, la genérica. */
const accionDe = (accion: string) => {
  const id = `actions_${accion.replace(/[^a-z0-9]+/gi, '_')}`;
  try { entrada(id); return id; } catch { return 'actions'; }
};

const roasDe = (accion: string, campo: string, etiqueta: string, calculo: Calculo): Termino => (COMPRAS.test(accion)
  ? { campo, etiqueta, calculo, glosario: 'purchase_roas' }
  : { campo, etiqueta, calculo, formula: 'valor atribuido ÷ gasto' });

/** Las cifras de una estimación por componente o por celda. */
const estimacion = (accion: string): Termino[] => [
  { campo: 'impresiones', etiqueta: 'Impresiones', calculo: 'observado', glosario: 'impressions' },
  { campo: 'clics', etiqueta: 'Clics (todos)', calculo: 'observado', glosario: 'clicks' },
  { campo: 'gasto', etiqueta: 'Gasto', calculo: 'observado', glosario: 'spend' },
  { campo: 'conversiones', etiqueta: 'Conversiones atribuidas por Meta', calculo: 'observado', glosario: accionDe(accion) },
  { campo: 'valor', etiqueta: 'Valor atribuido por Meta', calculo: 'observado', glosario: 'action_values' },
  { campo: 'ctr', etiqueta: 'CTR', calculo: 'estimado', glosario: 'ctr', nota: 'Proporción entre 0 y 1 (posterior Beta, intervalo del 90 %); Meta la da en porcentaje.' },
  { campo: 'conversionesPorMilImpresiones', etiqueta: 'Conversiones atribuidas por cada mil impresiones', calculo: 'estimado', formula: 'conversiones atribuidas ÷ impresiones × 1000 (posterior Beta, intervalo del 90 %)' },
  { campo: 'costoPorConversion', etiqueta: 'Costo por conversión atribuida', calculo: 'estimado', glosario: 'cost_per_action_type', nota: 'Posterior Gamma-Poisson del kernel, intervalo del 90 %.' },
  roasDe(accion, 'roas', 'ROAS atribuido', 'estimado'),
  { campo: 'probMejor', etiqueta: 'Probabilidad de ser el de menor costo', calculo: 'modelo', formula: 'proporción de muestras de la posterior en que tiene el menor costo por conversión atribuida' },
  { campo: 'perdidaEsperada', etiqueta: 'Pérdida esperada', calculo: 'modelo', formula: 'lo que se pierde en promedio, en conversiones atribuidas por cada mil gastados, si se elige este y no el mejor' },
  { campo: 'repartoSugerido', etiqueta: 'Reparto sugerido', calculo: 'modelo', formula: 'parte del presupuesto que le da el muestreo de Thompson' },
  { campo: 'umbral', etiqueta: 'Umbral de la regla del kernel', calculo: 'modelo', formula: 'pérdida esperada máxima, como parte del mejor, para dar por decidido' },
];

const terminosDe = (tipo: TipoDelAnalisis, accion: string): Termino[] => {
  if (tipo === 'componentes') return estimacion(accion);
  if (tipo === 'prueba_ab') {
    return [...estimacion(accion),
      { campo: 'porcentaje', etiqueta: 'Parte del público en la celda', calculo: 'observado', formula: 'el porcentaje de tratamiento que Meta declara para la celda (treatment_percentage)' },
      { campo: 'cambioCostoVsControl', etiqueta: 'Cambio del costo frente al control', calculo: 'modelo', formula: 'costo por conversión atribuida de la celda ÷ el del control − 1, intervalo del 90 %' },
      { campo: 'probMasBarataQueControl', etiqueta: 'Probabilidad de costar menos que el control', calculo: 'modelo', formula: 'proporción de muestras de la posterior en que la celda cuesta menos que el control' },
      { campo: 'reglaMeta', etiqueta: 'La regla con la que Meta compara celdas', calculo: 'regla', glosario: 'regla_evaluacion_split_test' },
      { campo: 'dia', etiqueta: 'Día de la prueba', calculo: 'observado', formula: 'días desde el inicio de la prueba, empezando en 1' },
      { campo: 'dias', etiqueta: 'Días de la prueba', calculo: 'observado', formula: 'número de días con datos' },
      { campo: 'diaDecisionKernel', etiqueta: 'Desde qué día se sostiene la decisión del kernel', calculo: 'modelo', formula: 'el primer día desde el que el mismo ganador cumple la regla del kernel hasta el final' },
      { campo: 'diaDecisionMeta', etiqueta: 'Desde qué día se sostiene la regla de Meta', calculo: 'modelo', formula: 'el primer día desde el que el mismo ganador pasa el umbral de confianza de Meta hasta el final' }];
  }
  return [
    { campo: 'gasto', etiqueta: 'Gasto en Meta', calculo: 'observado', glosario: 'spend' },
    { campo: 'comprasMeta', etiqueta: 'Compras atribuidas por Meta', calculo: 'observado', glosario: accionDe(accion) },
    { campo: 'valorMeta', etiqueta: 'Valor atribuido por Meta', calculo: 'observado', glosario: 'action_values' },
    roasDe(accion, 'roasMeta', 'ROAS atribuido por Meta', 'observado'),
    { campo: 'pedidos', etiqueta: 'Pedidos registrados', calculo: 'observado', formula: 'suma de los pedidos del registro de ventas del cliente' },
    { campo: 'ventas', etiqueta: 'Ventas registradas', calculo: 'observado', formula: 'suma del total del registro de ventas del cliente' },
    { campo: 'parteDePedidos', etiqueta: 'Parte de los pedidos que Meta se atribuye', calculo: 'observado', formula: 'compras atribuidas ÷ pedidos registrados (más de 1: Meta cuenta de más)' },
    { campo: 'parteDeVentas', etiqueta: 'Parte de las ventas que Meta se atribuye', calculo: 'observado', formula: 'valor atribuido ÷ ventas registradas' },
    { campo: 'mer', etiqueta: 'MER de Meta', calculo: 'observado', formula: 'ventas registradas ÷ gasto en Meta', nota: 'El MER de negocio del glosario (marketing_efficiency_ratio) divide entre todo el gasto de marketing; aquí solo entre el de Meta.' },
    { campo: 'dias', etiqueta: 'Días del periodo', calculo: 'observado', formula: 'días del periodo declarado' },
    { campo: 'diasConMeta', etiqueta: 'Días con fila de Meta', calculo: 'observado', formula: 'días del periodo con su fila de Meta' },
    { campo: 'margen', etiqueta: 'Margen de contribución', calculo: 'observado', glosario: 'contribution_margin_ratio', nota: 'Lo da el cliente por escrito, con su base (D-4).' },
    { campo: 'equilibrio', etiqueta: 'ROAS de equilibrio', calculo: 'observado', glosario: 'break_even_roas' },
    roasDe(accion, 'roas', 'ROAS atribuido del periodo', 'estimado'),
    { campo: 'probSobreEquilibrio', etiqueta: 'Probabilidad de estar arriba del equilibrio', calculo: 'modelo', formula: 'proporción de muestras del ROAS atribuido que pasan el ROAS de equilibrio' },
    { campo: 'contribucionPorMil', etiqueta: 'Contribución por cada mil gastados', calculo: 'modelo', formula: '1000 × (ROAS atribuido × margen − 1), intervalo del 90 %' },
    { campo: 'noMezclar', etiqueta: 'No se suman configuraciones de atribución distintas', calculo: 'regla', glosario: 'regla_no_mezclar_configuraciones_atribucion' },
    { campo: 'ventana', etiqueta: 'La ventana de atribución', calculo: 'regla', glosario: 'action_attribution_windows' },
    { campo: 'fecha', etiqueta: 'El día al que Meta imputa una compra', calculo: 'regla', glosario: 'action_report_time' },
  ];
};

const deTermino = (t: Termino): EntradaDeLaEntrega => {
  const comun = { campo: t.campo, etiqueta: t.etiqueta, calculo: t.calculo, nota: t.nota ?? null };
  if (!('glosario' in t)) {
    return { ...comun, id: null, nombre: t.etiqueta, clase: 'propio', definicion: null, formula: t.formula, versionApi: null, vigencia: null, trampas: [] };
  }
  const e = entrada(t.glosario);
  return {
    ...comun, id: e.id, nombre: e.nombre, clase: e.clase,
    definicion: e.definicion ? { texto: e.definicion.texto, url: e.definicion.url, consultado: e.definicion.consultado } : null,
    formula: formulaTexto(e), versionApi: e.vigencia?.versionApi ?? null, vigencia: e.vigencia?.estado ?? null, trampas: [...(e.trampas ?? [])],
  };
};

/** El glosario de unos términos propios (los del cerebro, PRP-025): cada uno con su entrada o su fórmula. */
export const glosarioDeTerminos = (ts: readonly Termino[]): EntradaDeLaEntrega[] => ts.map(deTermino);

/** Los términos de un análisis, para probar que cada cifra de la salida tiene el suyo. */
export const terminosDelAnalisis = (tipo: TipoDelAnalisis, accion: string): readonly Termino[] => terminosDe(tipo, accion);

/** El glosario que viaja con la entrega: una entrada por cifra, sacada del glosario o declarada propia. */
export const glosarioDeLaEntrega = (tipo: TipoDelAnalisis, accion: string): EntradaDeLaEntrega[] => terminosDe(tipo, accion).map(deTermino);

/** La huella del glosario de la entrega: si una definición cambia, cambia la entrega (va en el registro, fase 3). */
export const huellaDelGlosario = (tipo: TipoDelAnalisis, accion: string): string => huella(glosarioDeLaEntrega(tipo, accion));
