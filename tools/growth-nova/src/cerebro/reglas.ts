/**
 * Las reglas del catálogo (PRP-025, fase 2): cada tipo mira sus medidas y da candidatas que alcanzan su regla o se
 * acercan sin alcanzarla. Cada cifra de cada texto se escribe con `Cifras`, así que el supervisor puede exigir que esté
 * en las lecturas. Los textos dicen ids, nunca nombres de anuncios ni textos del cliente.
 *
 * Al escribir: nada de «el mejor» ni «garantiza» (promesa), nada de «porque», «gracias a» ni «subirá» (causa), nada de
 * «incremental», y ningún número en palabras: el supervisor lee los mismos patrones que el kernel.
 */
import { DIAS_MINIMOS_META, UMBRAL_META, type AnalisisDePruebaAB } from '../creativos/estudio-ab.js';
import type { AnalisisDeComponentes } from '../creativos/componentes.js';
import { umbral, type Catalogo, type TipoDePropuesta } from './catalogo.js';
import { Cifras, seguridadDe } from './cifras.js';
import type { LecturaDeClinica } from './clinica.js';
import type { Embudo } from './embudo.js';
import { asistencia, cansancio, comparaAnuncios, comparaConjuntos, semanaMas, type Opciones, type Rango, type Ventana } from './medidas.js';
import type { NombreDeLectura, Propuesta } from './salida.js';
import type { SemanaDeAnuncio } from './semanas.js';

export interface LecturasDelCerebro {
  /** El lunes de la última semana que entra. */
  readonly hasta: string;
  readonly semanas: readonly SemanaDeAnuncio[] | null;
  readonly clinica: LecturaDeClinica | null;
  readonly embudo: Embudo | null;
  /** Si el embudo cuadra con el registro de RF-104 (`cuadraConRegistro`); null sin embudo. */
  readonly embudoCuadra: boolean | null;
  readonly componentes: AnalisisDeComponentes | null;
  readonly pruebaAB: AnalisisDePruebaAB | null;
}

export interface Candidata {
  readonly tipo: TipoDePropuesta;
  readonly objeto: Propuesta['objeto'];
  /** false: se acerca sin alcanzar (pasa alguna de sus condiciones, no todas). */
  readonly alcanza: boolean;
  readonly motivo: string;
  readonly accion: string;
  readonly cambios: Propuesta['cambios'];
  readonly objetos: Propuesta['objetos'];
  readonly sostienen: readonly NombreDeLectura[];
  readonly efecto: Propuesta['efecto'];
  readonly seguridad: Propuesta['seguridad'];
  readonly banderas: Propuesta['banderas'];
  readonly refutacion: Propuesta['refutacion'];
  readonly cifras: Cifras;
}

export interface Contexto { readonly l: LecturasDelCerebro; readonly cat: Catalogo; readonly v: Ventana; readonly o: Opciones; readonly revisa: string }
export type Regla = (x: Contexto) => Candidata[] | string;

const NINGUNO = { recibe: [], pausa: [], prueba: [], cansado: [] };
const r3 = (xs: Rango): [number, number, number] => [xs[0], xs[1], xs[2]];
const sobre = (a: number, b: number | null) => b != null && a >= b;

function efecto(metrica: string, unidad: string, rango: Rango, supuesto: string | null, f: (x: number) => string, cola: string): NonNullable<Propuesta['efecto']> {
  const [p05, p50, p95] = rango;
  // Un techo que depende de un supuesto se dice «hasta», con el supuesto en la misma línea (nunca «(estimado)» a secas).
  const fijo = p05 === p95;
  const rango90 = `de ${f(p05)} a ${f(p95)}, con ${f(p50)} en la mediana`;
  const texto = !supuesto ? `${metrica[0]!.toUpperCase()}${metrica.slice(1)}: ${fijo ? f(p50) : rango90}.`
    : fijo ? `${f(p50)} ${cola}: ${supuesto}.` : `Hasta ${f(p95)} ${cola} (${rango90}): ${supuesto}.`;
  return { metrica, unidad, rango: r3(rango), supuesto, texto };
}

const pausar: Regla = ({ l, cat, v, o, revisa }) => {
  if (!l.semanas) return 'sin el export semanal por anuncio';
  const u = umbral(cat, 'pausar_anuncio', 'probMejor')!;
  return comparaAnuncios(l.semanas, v, o).filter((x) => x.datosMinimos && (x.decidido || sobre(x.probGanador, u))).map((x) => {
    const c = new Cifras();
    const n = (y: number) => c.numero('contactos por semana', y, 1);
    const supuesto = 'supone que el anuncio que queda rinde igual con el presupuesto del otro';
    return {
      tipo: 'pausar_anuncio', objeto: { nivel: 'anuncio', id: x.perdedor }, alcanza: x.decidido && sobre(x.probGanador, u),
      motivo: `En el conjunto ${x.conjunto}, en las últimas ${c.numero('semanas de la ventana', v.semanas)} semanas, el anuncio ${x.ganador} trae ${c.numero('contactos por mil del ganador', x.contactosPorMil.ganador, 1)} contactos por cada mil gastados y el ${x.perdedor}, ${c.numero('contactos por mil del perdedor', x.contactosPorMil.perdedor, 1)}. Correlacional: Meta reparte cada anuncio a quien predice que responderá.`,
      accion: `Pausar el anuncio ${x.perdedor} en el Administrador de anuncios. Su presupuesto se queda en el conjunto ${x.conjunto}, para ${x.otros.join(', ')}.`,
      cambios: [{ objeto: x.perdedor, campo: 'estado', de: 'activo', para: 'pausado' }],
      objetos: { ...NINGUNO, recibe: [...x.otros], pausa: [x.perdedor] }, sostienen: ['semanas'],
      efecto: efecto('contactos por semana en el conjunto', 'contactos por semana', x.efecto, supuesto, n, 'contactos más por semana'),
      seguridad: seguridadDe(c, `Que el anuncio ${x.ganador} traiga más contactos por cada mil gastados que el ${x.perdedor}`, x.probGanador, o.muestras),
      banderas: ['correlacional', 'reversible', 'techo_optimista'],
      refutacion: { metrica: 'contactos por cada mil gastados del conjunto', objeto: x.conjunto, seRefutaSi: 'menor_que', umbral: Math.round(x.contactosPorMil.conjunto * 10) / 10, revisaConSemana: revisa,
        texto: `Se refuta si en la semana del ${revisa} el conjunto ${x.conjunto} trae menos de ${c.numero('contactos por mil del conjunto', x.contactosPorMil.conjunto, 1)} contactos por cada mil gastados, lo que trae hoy con sus anuncios.` },
      cifras: c,
    } satisfies Candidata;
  });
};

const mover: Regla = ({ l, cat, v, o, revisa }) => {
  if (!l.semanas) return 'sin el export semanal por anuncio';
  if (!l.embudo && !l.clinica) return 'sin embudo ni lectura de la clínica: no hay pacientes por contacto';
  const x = comparaConjuntos(l.semanas, l.embudo, l.clinica, v, o);
  if (!x) return 'menos de dos conjuntos activos con pacientes medidos';
  const [up, ud] = [umbral(cat, 'mover_presupuesto', 'probMejor')!, umbral(cat, 'mover_presupuesto', 'diferencia')!];
  const pasan = [sobre(x.probDestino, up), sobre(x.diferencia, ud)];
  if (!x.datosMinimos || x.monto < 1 || !pasan.some(Boolean)) return [];
  const c = new Cifras();
  const pesos = (y: number) => c.pesos('cobrado por semana', y);
  const calidad = x.calidad === 'campana' ? 'con los pacientes y lo cobrado de su campaña' : 'con los pacientes por contacto y lo cobrado de toda la clínica: la calidad del contacto por conjunto no se midió';
  return [{
    tipo: 'mover_presupuesto', objeto: { nivel: 'conjunto', id: x.origen }, alcanza: pasan.every(Boolean),
    motivo: `En las últimas ${c.numero('semanas de la ventana', v.semanas)} semanas, cada mil pesos en el conjunto ${x.destino} trajo ${c.pesos('cobrado por mil del destino', x.cobradoPorMil.destino)} cobrados y en el ${x.origen}, ${c.pesos('cobrado por mil del origen', x.cobradoPorMil.origen)}, ${calidad}. Lo cobrado es el del periodo: el valor de vida del paciente no entra.`,
    accion: `Mover ${c.pesos('monto diario', x.monto)} diarios del presupuesto del conjunto ${x.origen} al ${x.destino}, sin cambiar el total. Si el presupuesto vive en la campaña y no en el conjunto, se mueve ahí.`,
    cambios: [
      { objeto: x.origen, campo: 'presupuesto_diario', de: Math.round(x.gastoDiario.origen), para: Math.round(x.gastoDiario.origen) - x.monto },
      { objeto: x.destino, campo: 'presupuesto_diario', de: Math.round(x.gastoDiario.destino), para: Math.round(x.gastoDiario.destino) + x.monto },
    ],
    objetos: { ...NINGUNO, recibe: [x.destino, ...x.anunciosDelDestino] }, sostienen: ['semanas', x.calidad === 'campana' ? 'embudo' : 'clinica'],
    efecto: efecto('lo cobrado por semana', 'pesos por semana', x.efecto, 'supone que el costo por contacto del conjunto que recibe no sube al escalar', pesos, 'más cobrado por semana'),
    seguridad: seguridadDe(c, `Que cada mil pesos en el conjunto ${x.destino} traigan más cobrado que en el ${x.origen}`, x.probDestino, o.muestras),
    banderas: ['rf77_sube_un_presupuesto', 'techo_optimista', 'valor_del_periodo', 'reversible', x.calidad === 'campana' ? 'calidad_del_contacto_de_la_campana' : 'calidad_del_contacto_no_medida'],
    refutacion: { metrica: 'lo cobrado por cada mil gastados en el conjunto', objeto: x.destino, seRefutaSi: 'menor_que', umbral: Math.round(x.cobradoPorMil.pisoDestino), revisaConSemana: revisa,
      texto: `Se refuta si en la semana del ${revisa} cada mil pesos en el conjunto ${x.destino} traen menos de ${c.pesos('piso del destino', x.cobradoPorMil.pisoDestino)} cobrados, el piso de su rango de hoy.` },
    cifras: c,
  }];
};

const renovar: Regla = ({ l, cat, o, revisa }) => {
  if (!l.semanas) return 'sin el export semanal por anuncio';
  const [uf, up] = [umbral(cat, 'renovar_anuncio', 'frecuencia')!, umbral(cat, 'renovar_anuncio', 'probCaida')!];
  return cansancio(l.semanas, l.hasta, cat.metodo.semanasPorLado, o).filter((x) => sobre(x.frecuencia, uf) || sobre(x.probCaida, up)).map((x) => {
    const c = new Cifras();
    const lado = c.numero('semanas por lado', cat.metodo.semanasPorLado);
    const pct = (y: number) => c.porcentaje('cambio de la tasa de clics', y);
    return {
      tipo: 'renovar_anuncio', objeto: { nivel: 'anuncio', id: x.anuncio }, alcanza: sobre(x.frecuencia, uf) && sobre(x.probCaida, up),
      motivo: `El anuncio ${x.anuncio} tiene una frecuencia de ${c.numero('frecuencia de la última semana', x.frecuencia, 1)} en la semana del ${l.hasta}, la que da Meta, y su tasa de clics de las últimas ${lado} semanas es ${c.porcentaje('tasa de clics de las últimas semanas', x.ctr.ultimas, 2)} contra ${c.porcentaje('tasa de clics de las primeras semanas', x.ctr.primeras, 2)} en sus primeras ${lado}. La temporada también mueve los clics.`,
      accion: `Renovar la imagen o el texto del anuncio ${x.anuncio}: lo hace la clínica o la agencia, con la regulación sanitaria de la publicidad. El cerebro no lo genera. Mientras tanto no se le manda más presupuesto.`,
      cambios: [], objetos: { ...NINGUNO, cansado: [x.anuncio] }, sostienen: ['semanas'],
      efecto: efecto('tasa de clics de las últimas semanas frente a las primeras', 'proporción', x.cambio, null, pct, 'de cambio en la tasa de clics'),
      seguridad: seguridadDe(c, `Que la tasa de clics del anuncio ${x.anuncio} en sus últimas semanas sea menor que en las primeras`, x.probCaida, o.muestras),
      banderas: ['temporada', 'regulacion_sanitaria'],
      refutacion: { metrica: 'tasa de clics del anuncio renovado', objeto: x.anuncio, seRefutaSi: 'menor_que', umbral: Math.round(x.ctr.pisoPrimeras * 1e4) / 1e4, revisaConSemana: revisa,
        texto: `Se refuta si, ya renovado, su tasa de clics de la semana del ${revisa} queda por debajo de ${c.porcentaje('piso de la tasa de clics', x.ctr.pisoPrimeras, 2)}, el piso de la de sus primeras semanas.` },
      cifras: c,
    } satisfies Candidata;
  });
};

const mejorarAsistencia: Regla = ({ l, cat, v, o, revisa }) => {
  if (!l.embudo) return 'sin el embudo de la clínica';
  if (!l.embudo.metaAsistencia) return 'la clínica no declaró por escrito su meta de asistencia';
  const x = asistencia(l.embudo, v, o);
  const u = umbral(cat, 'mejorar_asistencia', 'probBajoMeta')!;
  if (!x || (!sobre(x.probBajoMeta, u) && x.mediana >= x.meta)) return [];
  const c = new Cifras();
  const meta = c.porcentaje('meta de asistencia', x.meta);
  return [{
    tipo: 'mejorar_asistencia', objeto: { nivel: 'clinica', id: 'clinica' }, alcanza: sobre(x.probBajoMeta, u),
    motivo: `En las últimas ${c.numero('semanas de la ventana', v.semanas)} semanas llegaron ${c.numero('llegaron', x.llegaron)} de ${c.numero('agendadas', x.agendadas)} citas agendadas; la meta que la clínica dio por escrito es ${meta}.`,
    accion: 'Proponer a la clínica cómo subir la asistencia con su agenda: recordatorio un día antes, confirmar por mensaje o pedir anticipo. Ella elige y lo hace; el cerebro no le manda nada a ningún paciente.',
    cambios: [], objetos: NINGUNO, sostienen: ['embudo'],
    efecto: efecto('pacientes nuevos por semana', 'pacientes por semana', x.efecto, `si se alcanza la meta del ${meta}`, (y) => c.numero('pacientes por semana', y, 1), 'pacientes nuevos más por semana'),
    seguridad: seguridadDe(c, `Que la asistencia esté por debajo de la meta de ${meta}`, x.probBajoMeta, o.muestras),
    banderas: ['supone_la_meta', 'fuera_de_meta'],
    refutacion: { metrica: 'asistencia de la agenda', objeto: 'clinica', seRefutaSi: 'menor_que', umbral: Math.round(x.mediana * 1000) / 1000, revisaConSemana: revisa,
      texto: `Se refuta si la asistencia de la semana del ${revisa} queda por debajo de ${c.porcentaje('asistencia de hoy', x.mediana, 1)}, la de hoy. Es antes y después: la temporada también la mueve.` },
    cifras: c,
  }];
};

function equilibrioDe(l: LecturasDelCerebro) {
  const k = l.clinica?.concluyente, mer = l.clinica?.total.mer;
  return k && mer != null ? { k, mer } : null;
}

const bajarGasto: Regla = ({ l, revisa }) => {
  const e = equilibrioDe(l);
  if (!e) return 'sin la lectura de la clínica con su margen';
  const ultima = l.clinica!.semanas.at(-1);
  if (e.k.tipo !== 'no-se-paga' || !ultima?.gasto) return [];
  const c = new Cifras();
  const de = Math.round(ultima.gasto / 7), para = Math.round((de * e.mer) / e.k.equilibrio);
  const ahorro = (de - para) * 7;
  return [{
    tipo: 'bajar_gasto', objeto: { nivel: 'cuenta', id: 'cuenta' }, alcanza: true,
    motivo: `Con lo cobrado en el periodo, el MER es ${c.numero('MER', e.mer, 2)} y el equilibrio, ${c.numero('equilibrio', e.k.equilibrio, 2)} con el margen que declaró la clínica: no se paga ni contando como de Meta a todos los pacientes nuevos.`,
    accion: `Bajar el presupuesto diario de la cuenta de ${c.pesos('gasto diario de hoy', de)} a ${c.pesos('gasto diario propuesto', para)}: lo gastado por día en la última semana, llevado al equilibrio con el MER de hoy.`,
    cambios: [{ objeto: 'cuenta', campo: 'presupuesto_diario', de, para }],
    objetos: NINGUNO, sostienen: ['clinica'],
    efecto: efecto('gasto por semana', 'pesos por semana', [ahorro, ahorro, ahorro], 'supone que lo cobrado se mantiene al bajar el gasto; si baja con él, hace falta bajar más', (y) => c.pesos('ahorro por semana', y), 'menos de gasto por semana'),
    seguridad: null, banderas: ['reduce_alcance', 'lo_gastado_no_vuelve'],
    refutacion: { metrica: 'ingreso por cada peso en anuncios (MER)', objeto: 'cuenta', seRefutaSi: 'menor_que', umbral: Math.round(e.mer * 100) / 100, revisaConSemana: revisa,
      texto: `Se refuta si el MER de la semana del ${revisa} queda por debajo de ${c.numero('MER de hoy', e.mer, 2)}, el de hoy.` },
    cifras: c,
  }];
};

const medirIncrementalidad: Regla = ({ l, revisa }) => {
  const e = equilibrioDe(l);
  if (!e) return 'sin la lectura de la clínica con su margen';
  if (e.k.tipo !== 'sin-veredicto') return [];
  const c = new Cifras();
  return [{
    tipo: 'medir_incrementalidad', objeto: { nivel: 'cuenta', id: 'cuenta' }, alcanza: true,
    motivo: `El MER del periodo (${c.numero('MER', e.mer, 2)}) pasa el equilibrio (${c.numero('equilibrio', e.k.equilibrio, 2)}) solo si todos los pacientes nuevos se cuentan como de Meta, y no todos vienen de Meta: falta saber cuántos trae de verdad.`,
    accion: 'Diseñar un estudio con grupo de control: una parte del público no ve los anuncios y se compara con la que sí. La duración y el tamaño se calculan antes de empezar, con la tasa de pacientes de esta entrega, y lo que decide queda escrito antes de ver el resultado.',
    cambios: [], objetos: NINGUNO, sostienen: ['clinica'], efecto: null, seguridad: null,
    banderas: ['no_mide_hasta_el_estudio', 'usa_presupuesto_existente'],
    refutacion: { metrica: 'el estudio con grupo de control en el export', objeto: 'cuenta', seRefutaSi: 'no_aparece', umbral: null, revisaConSemana: revisa,
      texto: `Se sigue con el export de la semana del ${revisa}: si el estudio no aparece, no se midió nada.` },
    cifras: c,
  }];
};

/** Los avisos de la carga que piden corregir la medición, y qué hacer con cada uno. Lo demás es informativo. */
export const AVISOS_DE_MEDICION: readonly (readonly [RegExp, string])[] = [
  [/sin fila de Meta/, 'volver a bajar el export diario por conjunto del periodo completo, un día por fila'],
  [/no trae la compra/, 'declarar si la acción de contacto estuvo medida todo el periodo (entonces un hueco es cero) o volver a bajar el export con sus acciones'],
  [/se atribuye más de lo registrado/, 'revisar qué cuenta de más: un contacto que llega dos veces, o un paciente que el registro no cuenta'],
];
export const AVISOS_INFORMATIVOS: readonly RegExp[] = [/son etapas distintas/, /fuera del periodo del registro/];
/** Un aviso que no está en ninguna lista se trata como de medición: lo nuevo no se calla. */
export const queHacerCon = (aviso: string): string | null =>
  AVISOS_INFORMATIVOS.some((r) => r.test(aviso)) ? null : AVISOS_DE_MEDICION.find(([r]) => r.test(aviso))?.[1] ?? 'revisar el aviso de la carga antes de decidir con este lote';

const corregir: Regla = ({ l, revisa }) => {
  if (!l.clinica && l.embudoCuadra == null) return 'sin la lectura de la clínica ni el embudo';
  const pasos = [...new Set([...(l.clinica?.avisos ?? []).map(queHacerCon).filter((x): x is string => x != null),
    ...(l.embudoCuadra === false ? ['corregir el embudo para que cada semana cuadre con el registro: pacientes que iniciaron y lo cobrado'] : [])])];
  if (!pasos.length) return [];
  return [{
    tipo: 'corregir_medicion', objeto: { nivel: 'cuenta', id: 'cuenta' }, alcanza: true,
    motivo: 'La carga de esta semana trae avisos de medición: decidir con ellos sería decidir con cifras cortas o de más.',
    accion: `${pasos.map((p) => p[0]!.toUpperCase() + p.slice(1)).join('. ')}.`,
    cambios: [], objetos: NINGUNO, sostienen: [...(l.clinica ? ['clinica' as const] : []), ...(l.embudoCuadra === false ? ['embudo' as const] : [])],
    efecto: null, seguridad: null, banderas: [],
    refutacion: { metrica: 'los avisos de medición de la carga', objeto: 'cuenta', seRefutaSi: 'sigue_el_aviso', umbral: null, revisaConSemana: revisa,
      texto: `Se sigue con el lote de la semana del ${revisa}: si trae el mismo aviso, no se corrigió.` },
    cifras: new Cifras(),
  }];
};

const cerrarPrueba: Regla = ({ l, o, revisa }) => {
  const p = l.pruebaAB;
  if (!p) return 'sin una prueba A/B en las lecturas';
  if (p.dias < DIAS_MINIMOS_META) return 'la prueba A/B lleva menos días de los que recomienda Meta';
  const g = p.ganador;
  if (!g || !(g.reglaMeta || g.reglaKernel)) return [];
  const celda = p.celdas.find((x) => x.componente === g.celda)!;
  const c = new Cifras();
  const sostenida = g.reglaMeta && g.reglaKernel && p.diaDecisionKernel != null && p.diaDecisionMeta != null;
  const reglas = [p.diaDecisionKernel != null ? `desde el día ${c.numero('día de la regla del kernel', p.diaDecisionKernel)} con la regla del kernel` : null, p.diaDecisionMeta != null ? `desde el día ${c.numero('día de la regla de Meta', p.diaDecisionMeta)} con la de Meta (${c.porcentaje('umbral de Meta', UMBRAL_META)})` : null].filter(Boolean);
  const rango = celda.cambioCostoVsControl ?? celda.costoPorConversion;
  if (!rango || !celda.costoPorConversion) return [];
  const conControl = celda.cambioCostoVsControl != null;
  return [{
    tipo: 'cerrar_prueba_ab', objeto: { nivel: 'celda', id: g.celda }, alcanza: sostenida,
    motivo: `En ${c.numero('días de prueba', p.dias)} días de prueba, la celda ${g.celda} ${reglas.length ? `sostiene la decisión ${reglas.join(' y ')}` : 'no sostiene la decisión hasta el final'}. Dentro de la prueba, Meta reparte el público al azar.`,
    accion: `Terminar la prueba en el Administrador de anuncios y dejar activa la celda ${g.celda}.`,
    cambios: [{ objeto: g.celda, campo: 'prueba', de: 'activa', para: 'terminada' }],
    objetos: { ...NINGUNO, recibe: [g.celda], pausa: p.celdas.filter((x) => x.componente !== g.celda).map((x) => x.componente) }, sostienen: ['prueba_ab'],
    efecto: conControl
      ? efecto('costo por resultado frente al control', 'proporción', rango, null, (y) => c.porcentaje('cambio de costo frente al control', y), 'de cambio en el costo por resultado frente al control')
      : efecto('costo por resultado de la celda', 'pesos', rango, null, (y) => c.pesos('costo por resultado', y), 'por resultado'),
    seguridad: seguridadDe(c, `Que la celda ${g.celda} tenga el menor costo por resultado de la prueba`, g.probMejor, o.muestras),
    banderas: ['causal_en_la_prueba'],
    refutacion: { metrica: 'costo por resultado de la celda', objeto: g.celda, seRefutaSi: 'mayor_que', umbral: Math.round(celda.costoPorConversion[2] * 100) / 100, revisaConSemana: revisa,
      texto: `Se refuta si en la semana del ${revisa} el costo por resultado de la celda pasa de ${c.pesos('techo del costo por resultado', celda.costoPorConversion[2])}, el techo de su rango en la prueba.` },
    cifras: c,
  }];
};

const lanzarPrueba: Regla = ({ l, cat, o, revisa }) => {
  const k = l.componentes;
  if (!k) return 'sin el desglose por componente';
  const medidos = k.componentes.filter((x) => x.estado === 'medido' && x.probMejor != null && x.costoPorConversion);
  if (medidos.length < 2) return [];
  const top = medidos.reduce((a, x) => (x.probMejor! > a.probMejor! ? x : a));
  const seg = medidos.filter((x) => x !== top).reduce((a, x) => (x.costoPorConversion![1] < a.costoPorConversion![1] ? x : a));
  const dif = seg.costoPorConversion![1] / top.costoPorConversion![1] - 1;
  const [up, ud] = [umbral(cat, 'lanzar_prueba_ab', 'probMejor')!, umbral(cat, 'lanzar_prueba_ab', 'diferencia')!];
  const pasan = [sobre(top.probMejor!, up), sobre(dif, ud)];
  if (!pasan.some(Boolean)) return [];
  const c = new Cifras();
  return [{
    tipo: 'lanzar_prueba_ab', objeto: { nivel: 'componente', id: top.componente }, alcanza: pasan.every(Boolean),
    motivo: `En el desglose por ${k.dimension}, el componente ${top.componente} cuesta ${c.pesos('costo del primero', top.costoPorConversion![1])} por conversión y el ${seg.componente}, ${c.pesos('costo del segundo', seg.costoPorConversion![1])}: ${c.porcentaje('diferencia', dif)} de diferencia, correlacional. Meta reparte cada componente a quien predice que responderá.`,
    accion: `Crear una prueba A/B con reparto al azar entre ${top.componente} y ${seg.componente}, con el presupuesto que ya existe y al menos ${c.numero('días mínimos de Meta', DIAS_MINIMOS_META)} días, como recomienda Meta.`,
    cambios: [], objetos: { ...NINGUNO, prueba: [top.componente, seg.componente] }, sostienen: ['componentes'], efecto: null,
    seguridad: seguridadDe(c, `Que el componente ${top.componente} tenga el menor costo por conversión del desglose`, top.probMejor!, o.muestras),
    banderas: ['correlacional', 'usa_presupuesto_existente'],
    refutacion: { metrica: 'la prueba A/B en el export', objeto: top.componente, seRefutaSi: 'no_aparece', umbral: null, revisaConSemana: revisa,
      texto: `Se sigue con el export de la semana del ${revisa}: si la prueba no aparece, no se lanzó.` },
    cifras: c,
  }];
};

/** Las reglas de cada tipo, salvo `seguir_midiendo`, que sale cuando nada se puede aprobar. */
export const REGLAS: Readonly<Record<Exclude<TipoDePropuesta, 'seguir_midiendo'>, Regla>> = {
  corregir_medicion: corregir, bajar_gasto: bajarGasto, cerrar_prueba_ab: cerrarPrueba, renovar_anuncio: renovar, pausar_anuncio: pausar,
  mover_presupuesto: mover, mejorar_asistencia: mejorarAsistencia, medir_incrementalidad: medirIncrementalidad, lanzar_prueba_ab: lanzarPrueba,
};

export const revisaCon = (hasta: string): string => semanaMas(hasta, 1);
