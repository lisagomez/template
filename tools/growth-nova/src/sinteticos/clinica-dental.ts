/**
 * Una clínica dental sintética con la verdad plantada (PRP-025, fase 1). Cuatro campañas por tratamiento, cada una con
 * un conjunto y dos anuncios (A y B), y lo que pasa en el consultorio:
 *
 *  - Meta: cada anuncio trae contactos (lead del formulario o conversación de WhatsApp) por cada mil gastados, con su
 *    tasa real. La tasa de clics baja con la frecuencia en el anuncio que se cansa, y sus contactos con ella;
 *  - la clínica: de cada contacto sale una cita con su probabilidad, de cada cita una llegada (la asistencia), de cada
 *    llegada un inicio de tratamiento y de cada inicio lo cobrado. En recepción, una parte dice que llegó por el anuncio;
 *  - pacientes sin campaña (los que no vienen de un anuncio): el registro los cuenta y el embudo los pone sin campaña.
 *
 * El caso del prototipo está plantado: en limpieza y revisión el anuncio A es el más barato por cita **y** el que se
 * cansa. Mandarle más presupuesto sube su frecuencia y acelera el cansancio.
 *
 * Salen tres archivos con la forma de lo que el cliente entrega: el export diario por conjunto (la conciliación), el
 * export semanal por anuncio (alcance, frecuencia, clics únicos) y el embudo semanal por campaña, más el registro de
 * RF-104. La frecuencia que «da Meta» lleva un ruido de muestreo propio: no es impresiones ÷ alcance, como en Meta.
 * `cambios` planta lo que la clínica hizo (pausar un anuncio, cambiar el presupuesto de una campaña, mejorar la
 * asistencia) y lo que nadie ordenó (la temporada), cada uno desde un día. Sin cambios, la salida es la de siempre.
 * Misma semilla, misma salida.
 */
import { muestreador, type Muestreador } from '../bayes/distribuciones.js';

export const ACCION_LEAD = 'lead';
export const ACCION_MENSAJE = 'onsite_conversion.messaging_conversation_started_7d';

export interface AnuncioPlantado {
  readonly id: string; readonly nombre: string;
  /** Contactos por cada mil gastados, antes del cansancio. */
  readonly contactosPorMil: number;
  readonly ctr: number;
  /** Lo que sube la frecuencia semanal, semana a semana (desde 1.6). */
  readonly ritmo: number;
  /** Cuánto baja la tasa de clics por cada vista de más sobre 2 por persona y semana: 0 = no se cansa. */
  readonly cansancio: number;
}
export interface CampanaPlantada {
  readonly id: string; readonly nombre: string; readonly conjunto: string;
  readonly accion: typeof ACCION_LEAD | typeof ACCION_MENSAJE;
  readonly gastoPorDia: number;
  readonly cita: number; readonly asistencia: number; readonly inicio: number; readonly ticket: number; readonly dijeronAnuncio: number;
  readonly anuncios: readonly [AnuncioPlantado, AnuncioPlantado];
}

const anuncio = (id: string, nombre: string, contactosPorMil: number, ctr: number, ritmo = 0.06, cansancio = 0): AnuncioPlantado => ({ id, nombre, contactosPorMil, ctr, ritmo, cansancio });

export const CAMPANAS_CLINICA: readonly CampanaPlantada[] = [
  { id: '120230000000030001', nombre: 'Limpieza y revisión', conjunto: '120230000000031001', accion: ACCION_MENSAJE, gastoPorDia: 420, cita: 0.38, asistencia: 0.55, inicio: 0.83, ticket: 780, dijeronAnuncio: 0.72,
    anuncios: [anuncio('120240000000030011', 'Limpieza · A', 32, 0.02, 0.25, 0.15), anuncio('120240000000030012', 'Limpieza · B', 17, 0.0135)] },
  { id: '120230000000030002', nombre: 'Ortodoncia', conjunto: '120230000000031002', accion: ACCION_LEAD, gastoPorDia: 580, cita: 0.38, asistencia: 0.63, inicio: 0.2, ticket: 23_750, dijeronAnuncio: 0.72,
    anuncios: [anuncio('120240000000030021', 'Ortodoncia · A', 10.6, 0.012), anuncio('120240000000030022', 'Ortodoncia · B', 12.3, 0.013)] },
  { id: '120230000000030003', nombre: 'Implantes', conjunto: '120230000000031003', accion: ACCION_MENSAJE, gastoPorDia: 430, cita: 0.38, asistencia: 0.72, inicio: 0.26, ticket: 18_000, dijeronAnuncio: 0.72,
    anuncios: [anuncio('120240000000030031', 'Implantes · A', 16.6, 0.014), anuncio('120240000000030032', 'Implantes · B', 25.3, 0.016)] },
  { id: '120230000000030004', nombre: 'Blanqueamiento', conjunto: '120230000000031004', accion: ACCION_LEAD, gastoPorDia: 290, cita: 0.38, asistencia: 0.78, inicio: 0.42, ticket: 3_600, dijeronAnuncio: 0.72,
    anuncios: [anuncio('120240000000030041', 'Blanqueamiento · A', 17.5, 0.015), anuncio('120240000000030042', 'Blanqueamiento · B', 20.6, 0.016)] },
];

/** El caso del prototipo: el anuncio más barato por cita es el que se cansa. */
export const CASO_DEL_PROTOTIPO = { campana: '120230000000030001', barato: '120240000000030011', cansado: '120240000000030011', otro: '120240000000030012' } as const;
/** Pacientes que no vienen de un anuncio, por día. */
export interface SinCampana { readonly citasPorDia: number; readonly asistencia: number; readonly inicio: number; readonly ticket: number }
export const SIN_CAMPANA: SinCampana = { citasPorDia: 1.5, asistencia: 0.8, inicio: 0.4, ticket: 2_500 };
export const MARGEN_CLINICA = 0.45;
const CPM = 110;

export type Cambio =
  /** Pausar un anuncio: su presupuesto se queda en el conjunto, para los otros anuncios, como en Meta. */
  | { readonly tipo: 'pausa'; readonly anuncio: string; readonly desde: string }
  /** El presupuesto diario de una campaña (su conjunto) desde ese día. */
  | { readonly tipo: 'presupuesto'; readonly campana: string; readonly gastoPorDia: number; readonly desde: string }
  /** La asistencia de toda la agenda desde ese día: la clínica cambió sus recordatorios. */
  | { readonly tipo: 'asistencia'; readonly valor: number; readonly desde: string }
  /** La temporada, que nadie ordena: los contactos y los clics por cada mil de todos los anuncios, por `factor`. */
  | { readonly tipo: 'temporada'; readonly factor: number; readonly desde: string };

/** El último cambio de ese tipo que ya rige ese día (los cambios van en el orden en que se plantan). */
function vigente<T extends Cambio['tipo']>(cambios: readonly Cambio[], tipo: T, dia: string, de: (x: Extract<Cambio, { tipo: T }>) => boolean = () => true): Extract<Cambio, { tipo: T }> | undefined {
  return cambios.filter((x): x is Extract<Cambio, { tipo: T }> => x.tipo === tipo && x.desde <= dia && de(x as Extract<Cambio, { tipo: T }>)).at(-1);
}
/** Lo que la temporada multiplica ese día: el producto de las que ya empezaron. */
const temporada = (cambios: readonly Cambio[], dia: string) =>
  cambios.reduce((f, x) => (x.tipo === 'temporada' && x.desde <= dia ? f * x.factor : f), 1);

const DIA = 864e5;
const fecha = (inicio: string, d: number) => new Date(Date.parse(inicio) + d * DIA).toISOString().slice(0, 10);
const centavos = (x: number) => Math.round(x * 100) / 100;
const binomial = (s: Muestreador, n: number, p: number) => { let x = 0; for (let i = 0; i < n; i++) if (s.uniforme() < p) x += 1; return x; };

/** La frecuencia y la tasa de clics del anuncio en la semana w (desde 0). */
export function semanaPlantada(a: AnuncioPlantado, w: number): { frecuencia: number; ctr: number; contactosPorMil: number } {
  const frecuencia = 1.6 + a.ritmo * w;
  const factor = Math.exp(-a.cansancio * Math.max(0, frecuencia - 2));
  return { frecuencia, ctr: a.ctr * factor, contactosPorMil: a.contactosPorMil * factor };
}

/** El gasto del día de cada anuncio, con lo plantado aplicado: el presupuesto de la campaña y los anuncios pausados. */
function gastosDelDia(s: Muestreador, c: CampanaPlantada, dia: string, cambios: readonly Cambio[]): Map<string, number> {
  const porDia = vigente(cambios, 'presupuesto', dia, (x) => x.campana === c.id)?.gastoPorDia ?? c.gastoPorDia;
  const g = new Map(c.anuncios.map((a) => [a.id, centavos((porDia / 2) * (0.8 + 0.4 * s.uniforme()))]));
  const pausados = new Set(cambios.filter((x) => x.tipo === 'pausa' && x.desde <= dia && g.has(x.anuncio)).map((x) => (x as { anuncio: string }).anuncio));
  const activos = c.anuncios.filter((a) => !pausados.has(a.id));
  if (pausados.size) {
    const libre = [...pausados].reduce((t, a) => t + g.get(a)!, 0);
    for (const a of pausados) g.set(a, 0);
    for (const a of activos) g.set(a.id, centavos(g.get(a.id)! + libre / activos.length));
  }
  return g;
}

interface Fila { campana: string | null; semana: string; agendadas: number; llegaron: number; iniciaron: number; cobrado: number; dijeronAnuncio: number }

/**
 * La clínica de `semanas` semanas desde el lunes 7 de septiembre de 2026. Devuelve lo que entregaría el cliente (los dos
 * exports de Meta, el registro de RF-104 y el embudo) y la verdad plantada, que nunca entra al núcleo (L2).
 */
export function clinicaPlantada(o: { semilla: number; semanas?: number; cambios?: readonly Cambio[]; campanas?: readonly CampanaPlantada[]; sinCampana?: SinCampana }) {
  const s = muestreador(o.semilla + 31_337);
  const inicio = INICIO_CLINICA, semanas = o.semanas ?? 12, cambios = o.cambios ?? [];
  const campanas = o.campanas ?? CAMPANAS_CLINICA, sinCampana = o.sinCampana ?? SIN_CAMPANA;
  const diario: Record<string, unknown>[] = [], semanal: Record<string, unknown>[] = [];
  const ventas = new Map<string, { total: number; pedidos: number }>();
  const embudo = new Map<string, Fila>();
  const fila = (campana: string | null, semana: string) => {
    const k = `${semana}|${campana ?? ''}`;
    if (!embudo.has(k)) embudo.set(k, { campana, semana, agendadas: 0, llegaron: 0, iniciaron: 0, cobrado: 0, dijeronAnuncio: 0 });
    return embudo.get(k)!;
  };
  const consultorio = (f: Fila, dia: string, citas: number, p: { asistencia: number; inicio: number; ticket: number; dijeronAnuncio: number }) => {
    const llegaron = binomial(s, citas, p.asistencia), iniciaron = binomial(s, llegaron, p.inicio);
    let cobrado = 0;
    for (let i = 0; i < iniciaron; i++) cobrado += centavos(p.ticket * (0.8 + 0.4 * s.uniforme()));
    f.agendadas += citas; f.llegaron += llegaron; f.iniciaron += iniciaron; f.cobrado = centavos(f.cobrado + cobrado); f.dijeronAnuncio += binomial(s, llegaron, p.dijeronAnuncio);
    if (iniciaron) { const v = ventas.get(dia) ?? { total: 0, pedidos: 0 }; ventas.set(dia, { total: centavos(v.total + cobrado), pedidos: v.pedidos + iniciaron }); }
  };
  for (let w = 0; w < semanas; w++) {
    const lunes = fecha(inicio, 7 * w);
    for (const c of campanas) {
      const acum = new Map(c.anuncios.map((a) => [a.id, { gasto: 0, impresiones: 0, clics: 0, unicos: 0, contactos: 0 }]));
      for (let d = 0; d < 7; d++) {
        const dia = fecha(lunes, d);
        const gastos = gastosDelDia(s, c, dia, cambios);
        let gastoConjunto = 0, contactosConjunto = 0;
        const t = temporada(cambios, dia), asiste = vigente(cambios, 'asistencia', dia)?.valor;
        for (const a of c.anuncios) {
          const p = semanaPlantada(a, w), gasto = gastos.get(a.id)!;
          const impresiones = Math.round((gasto / CPM) * 1000), clics = s.poisson(impresiones * p.ctr * t);
          const contactos = s.poisson((gasto / 1000) * p.contactosPorMil * t);
          const x = acum.get(a.id)!;
          x.gasto = centavos(x.gasto + gasto); x.impresiones += impresiones; x.clics += clics; x.unicos += Math.round(clics * (0.8 + 0.1 * s.uniforme())); x.contactos += contactos;
          gastoConjunto += gasto; contactosConjunto += contactos;
          consultorio(fila(c.id, lunes), dia, binomial(s, contactos, c.cita), asiste == null ? c : { ...c, asistencia: asiste });
        }
        const f: Record<string, unknown> = { date_start: dia, date_stop: dia, campaign_id: c.id, campaign_name: c.nombre, adset_id: c.conjunto, adset_name: c.nombre, spend: centavos(gastoConjunto).toFixed(2) };
        if (contactosConjunto) f.actions = [{ action_type: c.accion, value: String(contactosConjunto) }];
        diario.push(f);
      }
      for (const a of c.anuncios) {
        const x = acum.get(a.id)!, p = semanaPlantada(a, w);
        const alcance = x.impresiones ? Math.max(1, Math.round(x.impresiones / p.frecuencia)) : 0;
        const f: Record<string, unknown> = {
          date_start: lunes, date_stop: fecha(lunes, 6), campaign_id: c.id, campaign_name: c.nombre, adset_id: c.conjunto, adset_name: c.nombre, ad_id: a.id, ad_name: a.nombre,
          spend: x.gasto.toFixed(2), impressions: String(x.impresiones), reach: String(alcance),
          // Meta la estima por muestreo: no es exactamente impresiones ÷ alcance.
          frequency: alcance ? (p.frecuencia * (0.98 + 0.04 * s.uniforme())).toFixed(6) : '0', clicks: String(x.clics), unique_inline_link_clicks: String(x.unicos),
        };
        if (x.contactos) f.actions = [{ action_type: c.accion, value: String(x.contactos) }];
        semanal.push(f);
      }
    }
    for (let d = 0; d < 7; d++) {
      const dia = fecha(lunes, d), asiste = vigente(cambios, 'asistencia', dia)?.valor;
      consultorio(fila(null, lunes), dia, s.poisson(sinCampana.citasPorDia), { ...sinCampana, ...(asiste == null ? {} : { asistencia: asiste }), dijeronAnuncio: 0 });
    }
  }
  const hasta = fecha(inicio, 7 * semanas - 1);
  return {
    diario: { data: diario },
    semanal: { data: semanal },
    registro: { desde: inicio, hasta, ventas: [...ventas.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([f, v]) => ({ fecha: f, total: v.total, pedidos: v.pedidos })) },
    embudo: { desde: inicio, hasta, filas: [...embudo.values()] },
    verdad: { campanas, sinCampana, margen: MARGEN_CLINICA, caso: CASO_DEL_PROTOTIPO, cambios },
  };
}

/** El lunes en que empieza la clínica sintética. */
export const INICIO_CLINICA = '2026-09-07';

/**
 * La verdad plantada de una semana (PRP-025, fase 6), con lo plantado aplicado día por día: los contactos por cada mil de
 * cada conjunto (con el gasto esperado de cada anuncio, la temporada y los pausados) y la asistencia de toda la agenda
 * (con las citas esperadas de cada fuente). Es el valor del parámetro, no lo que sale en el export: el seguimiento se
 * juzga contra esto. Solo para medir (L2).
 */
export function verdadDeLaSemana(o: { campanas?: readonly CampanaPlantada[]; sinCampana?: SinCampana; cambios?: readonly Cambio[] }, lunes: string): { readonly contactosPorMil: ReadonlyMap<string, number>; readonly asistencia: number } {
  const campanas = o.campanas ?? CAMPANAS_CLINICA, sinCampana = o.sinCampana ?? SIN_CAMPANA, cambios = o.cambios ?? [];
  const w = Math.round((Date.parse(lunes) - Date.parse(INICIO_CLINICA)) / (7 * DIA));
  const porConjunto = new Map<string, { gasto: number; contactos: number }>();
  let citas = 0, llegan = 0;
  for (let d = 0; d < 7; d++) {
    const dia = fecha(lunes, d), t = temporada(cambios, dia), asiste = vigente(cambios, 'asistencia', dia)?.valor;
    for (const c of campanas) {
      const porDia = vigente(cambios, 'presupuesto', dia, (x) => x.campana === c.id)?.gastoPorDia ?? c.gastoPorDia;
      const activos = c.anuncios.filter((a) => !cambios.some((x) => x.tipo === 'pausa' && x.desde <= dia && x.anuncio === a.id));
      const acum = porConjunto.get(c.conjunto) ?? { gasto: 0, contactos: 0 };
      for (const a of activos) {
        const gasto = porDia / activos.length, contactos = (gasto / 1000) * semanaPlantada(a, w).contactosPorMil * t;
        acum.gasto += gasto; acum.contactos += contactos;
        citas += contactos * c.cita; llegan += contactos * c.cita * (asiste ?? c.asistencia);
      }
      porConjunto.set(c.conjunto, acum);
    }
    citas += sinCampana.citasPorDia; llegan += sinCampana.citasPorDia * (asiste ?? sinCampana.asistencia);
  }
  return { contactosPorMil: new Map([...porConjunto].map(([k, v]) => [k, v.gasto ? (v.contactos / v.gasto) * 1000 : 0])), asistencia: llegan / citas };
}

/** Lo cobrado por cada mil gastados, en el centro, de las clínicas aleatorias: los conjuntos quedan cerca unos de otros. */
export const COBRADO_POR_MIL_ALEATORIA = 8_000;

/**
 * Una clínica con otros parámetros plantados, para calibrar (PRP-025, fase 3): las mismas cuatro campañas y sus ids, y
 * en cada una:
 *  - el anuncio A con U(12, 30) contactos por cada mil, y el B, entre 35 % menos y 35 % más que el A: casos claros y casos
 *    casi iguales;
 *  - el A se cansa la mitad de las veces y el B, una de cada cuatro (cansancio U(0.1, 0.3)), con ritmos U(0.02, 0.3):
 *    anuncios cansados, frescos y algunos que apenas empiezan a cansarse;
 *  - la asistencia U(0.55, 0.9), alrededor de una meta del 75 %;
 *  - el gasto diario entre el 5 % y el 120 % del de la clínica base: hay campañas chicas, sin los datos mínimos;
 *  - lo cobrado por paciente, para que cada mil gastados dejen `COBRADO_POR_MIL_ALEATORIA` × U(0.7, 1.3) sin cansancio.
 * La verdad son los parámetros: quien calibra la calcula de ellos, nunca del export.
 */
export function clinicaAleatoria(semilla: number): { readonly campanas: readonly CampanaPlantada[]; readonly sinCampana: SinCampana } {
  const s = muestreador(semilla + 5_003);
  const u = (a: number, b: number) => a + (b - a) * s.uniforme();
  const campanas = CAMPANAS_CLINICA.map((c): CampanaPlantada => {
    const a = u(12, 30), b = a * (1 + u(-0.35, 0.35));
    const [pa, pb] = c.anuncios;
    const cansaA = s.uniforme() < 0.5, cansaB = s.uniforme() < 0.25;
    const anuncios: [AnuncioPlantado, AnuncioPlantado] = [
      { ...pa, contactosPorMil: a, ctr: u(0.01, 0.02), ritmo: u(0.02, 0.3), cansancio: cansaA ? u(0.1, 0.3) : 0 },
      { ...pb, contactosPorMil: b, ctr: u(0.01, 0.02), ritmo: u(0.02, 0.3), cansancio: cansaB ? u(0.1, 0.3) : 0 },
    ];
    const asistencia = u(0.55, 0.9);
    const porContacto = c.cita * asistencia * c.inicio;
    const ticket = Math.round((COBRADO_POR_MIL_ALEATORIA * u(0.7, 1.3)) / (((a + b) / 2) * porContacto));
    return { ...c, gastoPorDia: Math.round(c.gastoPorDia * u(0.05, 1.2)), asistencia, ticket, anuncios };
  });
  return { campanas, sinCampana: { ...SIN_CAMPANA, asistencia: u(0.55, 0.9) } };
}

/** La meta de asistencia de la clínica sintética, por escrito y con su base, como la pide el embudo. */
export const META_ASISTENCIA_CLINICA = { valor: 0.75, base: 'acuerdo escrito con la clínica' } as const;

/**
 * Los tres lotes del cerebro de una clínica sintética (PRP-025, fase 4), como los cargaría el laboratorio: el export
 * semanal por anuncio, la clínica (export diario, registro y margen con su base, con las etapas declaradas) y el embudo
 * con la meta de asistencia. Devuelve las entradas de `preparaLote`, sin leerlas: la lectura es del núcleo.
 */
export function entradasDeClinica(c: ReturnType<typeof clinicaPlantada>, o: { readonly ahora: Date; readonly plazoDias?: number; readonly baseMargen?: string; readonly metaAsistencia?: { readonly valor: number; readonly base: string } }) {
  const bytes = (x: unknown) => new TextEncoder().encode(JSON.stringify(x));
  const acciones = [ACCION_LEAD, ACCION_MENSAJE];
  const comunes = { plazoDias: o.plazoDias ?? 30, cargadoPor: 'laboratorio', ahora: o.ahora };
  return {
    semanas: { ...comunes, lectura: { tipo: 'semanas', acciones, ausenteEsCero: true }, export: bytes(c.semanal) },
    clinica: {
      ...comunes, lectura: { tipo: 'clinica', acciones, etapaMeta: 'contacto', etapaRegistro: 'paciente_nuevo', ausenteEsCero: true },
      export: bytes(c.diario), registro: bytes(c.registro), margen: String(MARGEN_CLINICA), baseMargen: o.baseMargen ?? 'sobre lo cobrado, sin IVA',
    },
    embudo: { ...comunes, lectura: { tipo: 'embudo' }, export: bytes({ ...c.embudo, metaAsistencia: o.metaAsistencia ?? META_ASISTENCIA_CLINICA }) },
  };
}
