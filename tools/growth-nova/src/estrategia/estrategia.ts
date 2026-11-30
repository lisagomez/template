/**
 * La ESTRATEGIA de growth NOVA + GTM (fase 10). Estructura primero, texto después:
 *  - cada número del texto entra por `cifra()`, que lo escribe Y lo registra como permitido con su etiqueta; luego
 *    `verificaNarracion` de crecimiento-demostrado comprueba el texto entero (números ⊆ hechos, lazo L10);
 *  - el lenguaje causal solo vive en el bloque de hipótesis, cada una con su experimento y su regla de decisión;
 *  - la estrategia usa la opción que escogió quien decide; sin elección, los términos de la red quedan propuestos.
 * El narrador con modelo, si algún día se cablea (CDC), recibe la estructura y su texto pasa por el mismo filtro: con
 * el modelo apagado salen las mismas cifras y decisiones (lazo L9).
 */
import { verificaNarracion, type ValorVerificado, type Inclusion } from '../../../crecimiento-demostrado/dist/index.js';
import type { DiagnosticoNova } from '../diagnostico/nova.js';
import type { Decision } from '../bayes/decision.js';
import type { UnitEconomics } from '../finanzas/unidad.js';
import type { CasosDelInquilino } from '../casos-uso/casos.js';
import { lee, type Expediente } from '../expediente/expediente.js';
import type { SegmentoDeclarado } from '../expediente/campos.js';
import { huella } from '../comun/huella.js';
import type { InquilinoGrowth } from '../marca/inquilinos.js';

export interface ExperimentoNova { readonly id: string; readonly letra: 'N' | 'O' | 'V' | 'A'; readonly hipotesis: string; readonly metrica: string; readonly regla: string; readonly duracionSemanas: number }

export type TerminosDeLaEstrategia =
  | { readonly estado: 'escogida'; readonly opcion: string; readonly nombre: string; readonly cita: string; readonly huellaRegistro: string }
  | { readonly estado: 'propuestos'; readonly opciones: readonly string[]; readonly porque: string }
  | { readonly estado: 'sin-opciones'; readonly porque: string };

export interface EstructuraEstrategia {
  readonly inquilino: string;
  readonly marca: string;
  readonly posicionamiento: string;
  readonly motion: string;
  readonly decision: Decision | null;
  readonly presupuestoMensualCentavos: number | null;
  readonly meta: { readonly p05: number; readonly mediana: number; readonly p95: number } | null;
  readonly experimentos: readonly ExperimentoNova[];
  readonly terminos: TerminosDeLaEstrategia;
  readonly huecos: readonly string[];
}

export interface Estrategia extends EstructuraEstrategia {
  readonly texto: string;
  readonly textoHipotesis: string;
  readonly permitidos: readonly ValorVerificado[];
  readonly verificacion: { readonly texto: Inclusion; readonly hipotesis: Inclusion };
  readonly version: string;
}

/** Los ids del producto (CU-01, D-02, H1, pm1, A1…) no son cifras: se quitan antes de leer números. */
export const sinIds = (t: string): string => t.replace(/\b(?:CU|D)-\d{2,3}\b|\b(?:H|pm|A|AT|C|E|K|V)\d{1,2}\b|«[a-z0-9-]+»/g, (m) => ' '.repeat(m.length));

/** Los nombres propios (marca, cliente) pueden llevar dígitos («Turno 25»): no son cifras y se quitan antes de leer. */
export function verificaTexto(texto: string, permitidos: readonly ValorVerificado[], causal: boolean, nombres: readonly string[] = []): Inclusion {
  const limpio = nombres.filter(Boolean).reduce((t, n) => t.split(n).join(' '.repeat(n.length)), sinIds(texto));
  return verificaNarracion(limpio, permitidos, { causalPermitido: causal });
}

class Cifras {
  readonly permitidos: ValorVerificado[] = [];
  pesos(etiqueta: string, centavos: number): string {
    this.permitidos.push({ etiqueta, clase: 'pesos', num: BigInt(centavos), den: BigInt(100) });
    return `$${(centavos / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  cantidad(etiqueta: string, n: number): string {
    this.permitidos.push({ etiqueta, clase: 'cantidad', num: BigInt(n), den: BigInt(1) });
    return String(n);
  }
  razon(etiqueta: string, num: number, den: number): string {
    this.permitidos.push({ etiqueta, clase: 'proporcion', num: BigInt(num), den: BigInt(den) });
    return (num / den).toFixed(2);
  }
  porcentaje(etiqueta: string, num: number, den: number, decimales = 0): string {
    this.permitidos.push({ etiqueta, clase: 'proporcion', num: BigInt(num), den: BigInt(den) });
    return `${((num / den) * 100).toFixed(decimales)} %`;
  }
}

export interface EntradaEstrategia {
  readonly e: Expediente;
  readonly inquilino: InquilinoGrowth;
  readonly diagnostico: DiagnosticoNova;
  readonly casos: CasosDelInquilino;
  readonly decision: Decision | null;
  readonly meta: EstructuraEstrategia['meta'];
  readonly unidad: UnitEconomics;
  readonly terminos: TerminosDeLaEstrategia;
}

function experimentosDe(x: EntradaEstrategia): ExperimentoNova[] {
  const exps: ExperimentoNova[] = [];
  if (x.decision) {
    const regla = x.decision.tipo === 'decidido' ? 'ya decidido: la pérdida esperada del mejor canal bajó del umbral de cuidado' : 'se decide cuando la pérdida esperada del mejor canal baje del umbral de cuidado';
    exps.push({ id: 'H1', letra: 'A', hipotesis: 'Repartir el presupuesto con Thompson hará que suban los clientes nuevos por cada mil pesos frente al reparto de hoy.', metrica: 'clientes nuevos por mil pesos, por canal', regla, duracionSemanas: 4 });
  }
  x.casos.casos.slice(0, 3).forEach((c, i) => exps.push({
    id: `H${exps.length + 1}`, letra: i === 0 ? 'N' : 'O',
    hipotesis: `Resolver lo que le impide a ${c.quien} (el caso ${c.id}, con su cita en los casos de uso) hará que bajen sus bajas mensuales.`,
    metrica: 'bajas mensuales del segmento (Beta-Binomial)', regla: 'se adopta si la pérdida esperada de no adoptarlo baja del umbral de cuidado', duracionSemanas: 8,
  }));
  return exps;
}

function parrafos(x: EntradaEstrategia, k: Cifras, presupuesto: number | null): string[] {
  const p: string[] = [];
  const segs = lee<SegmentoDeclarado[]>(x.e, 'nicho.segmentos') ?? [];
  const ingreso = lee<number>(x.e, 'finanzas.ingresosMensuales');
  p.push(ingreso === null ? 'Ingresos: no medidos (ausentes, no en cero).' : `Ingreso neto mensual (promedio de ${k.cantidad('meses del promedio', 3)} meses en los CFDI): ${k.pesos('ingreso mensual', ingreso)}.`);
  for (const s of segs) {
    const ids = x.unidad.porSegmento[s.id] ?? {};
    const dv = (id?: string) => x.unidad.derivaciones.find((d) => d.id === id);
    const contrib = dv(ids.contribucion);
    const ltvCac = dv(ids.ltvCac);
    const partes = [`${k.cantidad(`activos de ${s.id}`, s.activos)} activos`, `ticket ${k.pesos(`ticket de ${s.id}`, s.ticketMensualCentavos)}`];
    if (contrib?.valor) partes.push(`contribución ${k.pesos(`contribución de ${s.id}`, contrib.valor.num)} por cliente al mes`);
    partes.push(ltvCac?.valor ? `LTV ÷ CAC ${k.razon(`LTV/CAC de ${s.id}`, ltvCac.valor.num, ltvCac.valor.den)}` : 'LTV ÷ CAC no medido');
    p.push(`${s.nombre}: ${partes.join(', ')}.`);
  }
  if (x.decision && presupuesto !== null) {
    const reparto = x.decision.filas.map((f) => `${f.canal} ${k.pesos(`asignación de ${f.canal}`, f.asignacionCentavos)}`).join(', ');
    p.push(`Adquisición del siguiente mes, ${k.pesos('presupuesto mensual', presupuesto)} repartidos así: ${reparto}. ${x.decision.tipo === 'decidido' ? 'El kernel ya decidió el canal.' : 'El kernel sigue probando: ningún canal cruzó el umbral de cuidado.'}`);
  }
  if (x.meta) p.push(`Meta del mes con ese reparto: entre ${k.cantidad('meta p05', x.meta.p05)} y ${k.cantidad('meta p95', x.meta.p95)} clientes nuevos (intervalo creíble del ${k.porcentaje('nivel del intervalo', 9, 10)}), mediana ${k.cantidad('meta mediana', x.meta.mediana)}.`);
  return p;
}

export function redactaEstrategia(x: EntradaEstrategia): Estrategia {
  const k = new Cifras();
  const cu = x.casos.casos[0];
  const solucion = lee<string>(x.e, 'negocio.solucion');
  const posicionamiento = cu && solucion ? `Para ${cu.quien} (el caso ${cu.id}: lo que le impide está citado con sus palabras en los casos de uso), ${x.inquilino.cliente.nombre} ofrece: ${solucion}` : 'Posicionamiento pendiente: faltan casos de uso citados o la frase de la solución.';
  const red = lee<{ tipo: string }[]>(x.e, 'red.eslabones') ?? [];
  const motion = !red.length ? 'Motion pendiente: falta la red (quién más gana con cada venta).' : red.some((r) => r.tipo === 'aliado_vertical') ? 'Motion con socios: el revendedor origina un segmento y la dueña vende directo los demás.' : 'Motion de venta directa, con la agencia que revende como vehículo.';
  const canales = lee<{ gastoCentavos: number }[]>(x.e, 'adquisicion.canales');
  const presupuesto = canales ? Math.floor(canales.reduce((a, c) => a + c.gastoCentavos, 0) / 3) : null;
  const cuerpo = parrafos(x, k, presupuesto);
  const t = x.terminos;
  const terminos = t.estado === 'escogida' ? `Términos de la red: quien decide escogió «${t.opcion}» (${t.nombre}) y lo dijo así: «${t.cita}».` : t.estado === 'propuestos' ? `Términos de la red: propuestos, no recomendados (${t.porque}).` : `Términos de la red: sin opciones (${t.porque}).`;
  const huecos = x.diagnostico.letras.flatMap((l) => l.huecos.map((h) => `${l.letra}: ${h.campo}`));
  const texto = [`Estrategia de ${x.inquilino.cliente.nombre}, con ${x.inquilino.marca.nombre}.`, posicionamiento, motion, ...cuerpo, terminos, huecos.length ? `Huecos dichos: ${huecos.length} campos sin dato.` : 'Sin huecos.'].join('\n');
  const experimentos = experimentosDe(x);
  const textoHipotesis = experimentos.map((h) => `${h.id} (${h.letra}). Hipótesis: ${h.hipotesis} Experimento: ${k.cantidad(`duración de ${h.id}`, h.duracionSemanas)} semanas; métrica: ${h.metrica}; regla: ${h.regla}`).join('\n');
  k.cantidad('campos sin dato', huecos.length);
  const estructura: EstructuraEstrategia = { inquilino: x.e.inquilino, marca: x.inquilino.marca.nombre, posicionamiento, motion, decision: x.decision, presupuestoMensualCentavos: presupuesto, meta: x.meta, experimentos, terminos: t, huecos };
  const nombres = [x.inquilino.marca.nombre, x.inquilino.cliente.nombre, x.inquilino.nombre];
  if (t.estado === 'sin-opciones') k.cantidad('datos que faltan para probar opciones', Number(/faltan (\d+)/.exec(t.porque)?.[1] ?? 0));
  const verificacion = { texto: verificaTexto(texto, k.permitidos, false, nombres), hipotesis: verificaTexto(textoHipotesis, k.permitidos, true, nombres) };
  return { ...estructura, texto, textoHipotesis, permitidos: k.permitidos, verificacion, version: huella({ estructura, texto, textoHipotesis }) };
}

/** Un narrador con modelo (CDC si algún día se cablea): recibe el texto de plantilla y devuelve su redacción. */
export type Narrador = (texto: string) => string;

/**
 * La estrategia redactada por un narrador: su texto pasa por el MISMO filtro (números ⊆ permitidos, sin causal). Si
 * el narrador mete una cifra o una causa, se bloquea y queda el texto de plantilla. La estructura (decisión, meta,
 * términos, huecos) no cambia nunca: el modelo redacta, el kernel decide (lazo L9).
 */
export function conNarrador(e: Estrategia, narrador: Narrador, nombres: readonly string[] = []): Estrategia & { readonly narrador: 'aceptado' | 'bloqueado' } {
  const propuesto = narrador(e.texto);
  const v = verificaTexto(propuesto, e.permitidos, false, nombres);
  return v.ok ? { ...e, texto: propuesto, verificacion: { ...e.verificacion, texto: v }, narrador: 'aceptado' } : { ...e, narrador: 'bloqueado' };
}
