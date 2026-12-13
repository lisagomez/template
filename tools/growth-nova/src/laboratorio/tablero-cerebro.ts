/**
 * El tablero de la vista del laboratorio del cerebro (PRP-025, fase 7): las secciones del prototipo que el registro
 * permite (pregunta 1), sacadas de las lecturas que la entrega cita por su huella. Si una huella no coincide, no hay
 * tablero: una cifra que no se puede rastrear hasta la entrega no se enseña.
 *
 * Puro: sin base, sin React. Cada cifra sale ya escrita, en español de México, y ninguna dice «100 %» (con un tope de
 * «más de 99.9 %», como la seguridad de las propuestas). La página no escribe ni calcula una cifra: solo las coloca.
 */
import { valor } from '../../../glosario-meta/dist/index.js';
import type { Catalogo } from '../cerebro/catalogo.js';
import { resumeEmbudo, type EmbudoDeCampana, type Embudo, type Proporcion } from '../cerebro/embudo.js';
import { semanaMas, ventanaDe } from '../cerebro/medidas.js';
import { huellasDe } from '../cerebro/propone.js';
import type { LecturasDelCerebro } from '../cerebro/reglas.js';
import type { EntregaDePropuestas } from '../cerebro/salida.js';
import type { SemanaDeAnuncio } from '../cerebro/semanas.js';

/** Una cifra: su valor (para dibujarla) y cómo se lee. */
export interface Cifra { readonly valor: number; readonly texto: string }

const mx = (x: number, decimales: number) => x.toLocaleString('es-MX', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
const cifra = (valor: number, texto: string): Cifra => ({ valor, texto });

export const pesos = (x: number): Cifra => cifra(x, `$${mx(x, Math.abs(x) < 100 ? 2 : 0)}`);
export const entero = (x: number): Cifra => cifra(x, mx(Math.round(x), 0));
export const veces = (x: number): Cifra => cifra(x, mx(x, 1));

/** Una proporción entre 0 y 1, con un decimal. Nunca «100 %» ni «0 %» si no lo es. */
export function porcentaje(x: number, decimales = 1): Cifra {
  const tope = 0.5 * 10 ** -(decimales + 2);
  if (x >= 1) return cifra(x, 'todos');
  if (x > 1 - tope) return cifra(x, `más de ${mx(100 - 10 ** -decimales, decimales)} %`);
  if (x > 0 && x < tope) return cifra(x, `menos de ${mx(10 ** -decimales, decimales)} %`);
  return cifra(x, `${mx(x * 100, decimales)} %`);
}

/** El cambio relativo de `antes` a `ahora`, con signo. El doble o la nada se dicen con palabras. */
export function cambio(ahora: number, antes: number): Cifra | null {
  if (!antes) return null;
  const r = ahora / antes - 1;
  const t = mx(Math.abs(r) * 100, 1);
  if (t === mx(100, 1)) return cifra(r, r > 0 ? 'el doble' : 'a cero');
  return cifra(r, `${r >= 0 ? '+' : '−'}${t} %`);
}

/** La diferencia de dos proporciones, en puntos. */
const puntos = (ahora: number, antes: number): Cifra => {
  const d = (ahora - antes) * 100;
  return cifra(d, `${d >= 0 ? '+' : '−'}${mx(Math.abs(d), 1)} pts`);
};

const observada = (p: Proporcion | null): Cifra | null => (p && p.sobre ? porcentaje(p.de / p.sobre) : null);
const intervaloDe = (p: Proporcion | null): string | null => (p ? `entre ${porcentaje(p.intervalo[0]).texto} y ${porcentaje(p.intervalo[1]).texto}` : null);
const o = <T>(x: T | null, f: (y: T) => Cifra): Cifra | null => (x == null ? null : f(x));

export interface NumeroDelConsultorio {
  readonly clave: 'costo_por_cita' | 'asistencia' | 'costo_por_paciente' | 'ingreso_por_peso';
  readonly nombre: string;
  readonly nota: string;
  readonly actual: Cifra | null;
  readonly anterior: Cifra | null;
  readonly cambio: Cifra | null;
}

export interface EtapaDelEmbudo { readonly etapa: string; readonly fuente: 'Meta' | 'clínica'; readonly valor: Cifra | null; readonly sobreLaAnterior: Cifra | null }

export interface FilaDeCampana {
  readonly campana: string;
  readonly nombre: string;
  readonly gasto: Cifra;
  readonly contactos: Cifra | null;
  readonly citas: Cifra;
  readonly costoPorCita: Cifra | null;
  readonly asistencia: Cifra | null;
  readonly pacientes: Cifra;
  readonly costoPorPaciente: Cifra | null;
  readonly ingresoPorPeso: Cifra | null;
  readonly dijeronAnuncio: Cifra | null;
}

export interface SerieDeAnuncio {
  readonly anuncio: string;
  readonly nombre: string;
  readonly campana: string;
  readonly puntos: readonly { readonly semana: string; readonly frecuencia: Cifra | null; readonly ctr: Cifra | null }[];
}

export interface Tablero {
  readonly ventana: { readonly desde: string; readonly hasta: string; readonly semanas: Cifra };
  readonly anterior: { readonly desde: string; readonly hasta: string } | null;
  readonly numeros: readonly NumeroDelConsultorio[];
  /** Lo concluyente de la clínica en todo el periodo cargado (RF-105), tal como lo escribe su lectura. */
  readonly equilibrio: { readonly tipo: 'no-se-paga' | 'sin-veredicto'; readonly texto: string } | null;
  readonly alcanceClinica: string | null;
  readonly embudo: readonly EtapaDelEmbudo[];
  readonly meta: { readonly asistencia: Cifra; readonly base: string } | null;
  readonly campanas: readonly FilaDeCampana[];
  readonly atribucion: {
    readonly semanas: readonly { readonly semana: string; readonly llegaron: Cifra; readonly dijeron: Cifra }[];
    readonly parte: Cifra | null;
    readonly intervalo: string | null;
  } | null;
  readonly cansancio: readonly SerieDeAnuncio[];
}

/** Por qué no hay tablero: una lectura cuya huella no es la que cita la entrega. */
export class LecturaSinRastro extends Error {
  readonly lecturas: readonly string[];
  constructor(lecturas: readonly string[]) {
    super(`las lecturas no son las que cita la entrega: ${lecturas.join(', ')}`);
    this.name = 'LecturaSinRastro';
    this.lecturas = lecturas;
  }
}

/** Comprueba que cada lectura es la que la entrega cita por su huella; lanza si alguna no lo es. */
export function compruebaRastro(l: LecturasDelCerebro, e: EntregaDePropuestas): void {
  const h = huellasDe(l);
  const malas = (Object.keys(h) as (keyof typeof h)[]).filter((k) => h[k] !== e.lecturas[k]);
  if (malas.length) throw new LecturaSinRastro(malas);
}

function numeros(a: EmbudoDeCampana, b: EmbudoDeCampana | null): NumeroDelConsultorio[] {
  const par = (x: number | null, y: number | null, f: (n: number) => Cifra) => ({ actual: o(x, f), anterior: o(y, f), cambio: x != null && y != null ? cambio(x, y) : null });
  const asisA = a.asistencia ? a.llegaron / a.agendadas : null, asisB = b?.asistencia ? b.llegaron / b.agendadas : null;
  return [
    { clave: 'costo_por_cita', nombre: 'Costo por cita agendada', nota: 'gasto de Meta ÷ citas que agendaron, de las campañas', ...par(a.costoPorCita, b?.costoPorCita ?? null, pesos) },
    { clave: 'asistencia', nombre: 'Pacientes que sí llegan a su cita', nota: intervaloDe(a.asistencia) ?? 'sin citas agendadas', actual: o(asisA, porcentaje), anterior: o(asisB, porcentaje), cambio: asisA != null && asisB != null ? puntos(asisA, asisB) : null },
    { clave: 'costo_por_paciente', nombre: 'Costo por paciente nuevo en tratamiento', nota: 'gasto de Meta ÷ pacientes que iniciaron tratamiento', ...par(a.costoPorPaciente, b?.costoPorPaciente ?? null, pesos) },
    { clave: 'ingreso_por_peso', nombre: 'Ingreso en tratamientos por cada peso en anuncios', nota: 'es ingreso, no ganancia: el margen lo decide', ...par(a.ingresoPorPeso, b?.ingresoPorPeso ?? null, pesos) },
  ];
}

function embudo(a: EmbudoDeCampana): EtapaDelEmbudo[] {
  const etapas: [string, 'Meta' | 'clínica', number | null][] = [
    ['Personas que hicieron clic en el enlace (clics únicos, estimado de Meta)', 'Meta', a.clicsUnicos],
    ['Escribieron o llenaron el formulario', 'Meta', a.contactos],
    ['Agendaron una cita', 'clínica', a.agendadas],
    ['Llegaron a su cita', 'clínica', a.llegaron],
    ['Iniciaron tratamiento', 'clínica', a.iniciaron],
  ];
  return etapas.map(([etapa, fuente, x], i) => {
    const antes = i ? etapas[i - 1]![2] : null;
    return { etapa, fuente, valor: o(x, entero), sobreLaAnterior: x != null && antes ? porcentaje(x / antes) : null };
  });
}

function campanas(r: ReturnType<typeof resumeEmbudo>, nombres: Readonly<Record<string, string>>): FilaDeCampana[] {
  return r.campanas.map((c) => ({
    campana: c.campana!, nombre: nombres[c.campana!] ?? c.campana!,
    gasto: pesos(c.gasto), contactos: o(c.contactos, entero), citas: entero(c.agendadas), costoPorCita: o(c.costoPorCita, pesos),
    asistencia: observada(c.asistencia), pacientes: entero(c.iniciaron), costoPorPaciente: o(c.costoPorPaciente, pesos),
    ingresoPorPeso: o(c.ingresoPorPeso, pesos), dijeronAnuncio: observada(c.parteQueDijoAnuncio),
  }));
}

function atribucion(e: Embudo, hasta: string, r: ReturnType<typeof resumeEmbudo>): Tablero['atribucion'] {
  const porSemana = new Map<string, { llegaron: number; dijeron: number }>();
  for (const f of e.filas.filter((x) => x.campana !== null && x.semana <= hasta)) {
    const s = porSemana.get(f.semana) ?? { llegaron: 0, dijeron: 0 };
    porSemana.set(f.semana, { llegaron: s.llegaron + f.llegaron, dijeron: s.dijeron + f.dijeronAnuncio });
  }
  const semanas = [...porSemana].sort(([a], [b]) => a.localeCompare(b)).map(([semana, x]) => ({ semana, llegaron: entero(x.llegaron), dijeron: entero(x.dijeron) }));
  return { semanas, parte: observada(r.deAnuncios.parteQueDijoAnuncio), intervalo: intervaloDe(r.deAnuncios.parteQueDijoAnuncio) };
}

/** El CTR de la semana, del glosario (`ctr`: clicks ÷ impressions × 100), como proporción; sin impresiones, nulo. */
function ctrDe(f: SemanaDeAnuncio): Cifra | null {
  const ctr = valor('ctr', { clicks: f.clics, impressions: f.impresiones });
  return ctr === null ? null : porcentaje(ctr / 100, 2);
}

function cansancio(filas: readonly SemanaDeAnuncio[], nombres: Readonly<Record<string, string>>): SerieDeAnuncio[] {
  const porAnuncio = new Map<string, SemanaDeAnuncio[]>();
  for (const f of filas) porAnuncio.set(f.anuncio, [...(porAnuncio.get(f.anuncio) ?? []), f]);
  return [...porAnuncio].sort(([a], [b]) => a.localeCompare(b)).map(([anuncio, fs]) => ({
    anuncio, nombre: fs[0]!.nombre, campana: nombres[fs[0]!.campana] ?? fs[0]!.campana,
    puntos: [...fs].sort((a, b) => a.semana.localeCompare(b.semana)).map((f) => ({
      semana: f.semana,
      // La que da Meta para esa semana y ese anuncio: ni se promedia ni se rehace (glosario, `frequency`).
      frecuencia: o(f.frecuencia, veces),
      ctr: ctrDe(f),
    })),
  }));
}

/**
 * El tablero de una entrega: comprueba el rastro de cada lectura y arma las secciones. `nombres`: la etiqueta de cada
 * campaña (por su id del export), que la lectura semanal no guarda. La ventana es la del catálogo, contra la anterior.
 */
export function tableroDe(l: LecturasDelCerebro, e: EntregaDePropuestas, cat: Catalogo, nombres: Readonly<Record<string, string>>): Tablero {
  compruebaRastro(l, e);
  const v = ventanaDe(l.hasta, cat.metodo.ventanaSemanas);
  const hastaAnterior = semanaMas(v.desde, -1), va = ventanaDe(hastaAnterior, cat.metodo.ventanaSemanas);
  const semanas = l.semanas ?? [];
  const completa = semanas.some((f) => f.semana <= va.desde);
  const r = l.embudo ? resumeEmbudo(l.embudo, semanas, v) : null;
  const ra = l.embudo && completa ? resumeEmbudo(l.embudo, semanas, va) : null;
  return {
    ventana: { desde: v.desde, hasta: v.hasta, semanas: entero(v.semanas) },
    anterior: ra ? { desde: va.desde, hasta: va.hasta } : null,
    numeros: r ? numeros(r.deAnuncios, ra?.deAnuncios ?? null) : [],
    equilibrio: l.clinica?.concluyente ? { tipo: l.clinica.concluyente.tipo, texto: l.clinica.concluyente.texto } : null,
    alcanceClinica: l.clinica?.alcance ?? null,
    embudo: r ? embudo(r.deAnuncios) : [],
    meta: r?.metaAsistencia ? { asistencia: porcentaje(r.metaAsistencia.valor, 0), base: r.metaAsistencia.base } : null,
    campanas: r ? campanas(r, nombres) : [],
    atribucion: r && l.embudo ? atribucion(l.embudo, l.hasta, r) : null,
    cansancio: cansancio(semanas.filter((f) => f.semana <= l.hasta), nombres),
  };
}
