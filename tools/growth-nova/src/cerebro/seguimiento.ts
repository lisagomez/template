/**
 * El seguimiento de las órdenes abiertas (PRP-025, fase 6). Con el export de las semanas que siguen a una orden, dice:
 *
 *  - **si se ve aplicada**, leído del export y nunca de la palabra de nadie. Un anuncio pausado deja de tener
 *    impresiones; un presupuesto cambiado se ve en el gasto diario. Lo que el export no muestra (la agenda de la clínica,
 *    un estudio con grupo de control, qué celda quedó activa) es «no se puede saber con este export», sin suponer nada;
 *  - **el resultado frente a su regla**: la que la propuesta fijó bajo su huella antes de aprobarse, tal cual. Es la
 *    métrica en la semana de revisión, con su rango al nivel del catálogo (`metodo.nivelDelSeguimiento`):
 *    - se sostiene si el rango entero queda del lado de la regla;
 *    - se refuta si queda entero del otro lado;
 *    - no es concluyente si cruza el umbral. Un efecto menor que el ruido de una semana no decide nada.
 *    Lo observado sin muestreo (el MER) se compara tal cual. Antes de que el export llegue a esa semana, está pendiente;
 *  - **«antes y después, no causa»**, en todos: ninguno sale de una prueba con reparto al azar.
 *
 * La regla es la de la orden: el seguimiento no mueve la meta. Cada cifra de los textos se escribe con `Cifras`, y el
 * supervisor la exige en sus lecturas, como en las propuestas.
 */
import { actualizaBeta, actualizaGamma, cuantil, muestreador, PRIOR_LLEGADA_DEBIL, PRIOR_TASA_DEBIL, type Beta, type Distribucion, type Gamma } from '../bayes/distribuciones.js';
import { Cifras } from './cifras.js';
import { calidadDe, semanaMas, type Opciones } from './medidas.js';
import type { OrdenAbierta } from './propone.js';
import { pasosDeCorregir, type LecturasDelCerebro } from './reglas.js';
import { ANTES_Y_DESPUES, type Seguimiento } from './salida.js';

type Aplicacion = Pick<Seguimiento, 'aplicada' | 'comoSeSabe'>;
type Juicio = Pick<Seguimiento, 'resultado' | 'observado' | 'texto'>;
interface Contexto { readonly l: LecturasDelCerebro; readonly o: OrdenAbierta; readonly semana: string; readonly revisa: string; readonly c: Cifras; readonly op: Opciones; readonly nivel: number }
type Rango = [number, number, number];


const NO_SE_PUEDE = 'no se puede saber con este export';
const DICE = { se_sostiene: 'Se sostiene.', refutada: 'Se refuta.', no_concluyente: 'No es concluyente: el rango cruza el umbral.' } as const;

const suma = <T>(xs: readonly T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
const rangoDe = (d: Distribucion, nivel: number): Rango => [cuantil(d, (1 - nivel) / 2), cuantil(d, 0.5), cuantil(d, (1 + nivel) / 2)];
/** Los cuantiles del rango de unas muestras, con el mismo criterio que `cuantiles` de los componentes. */
function rangoDeMuestras(xs: readonly number[], nivel: number): Rango {
  const s = [...xs].sort((a, b) => a - b);
  const q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))]!;
  return [q((1 - nivel) / 2), q(0.5), q((1 + nivel) / 2)];
}
const noSePuede = (por: string): Aplicacion & Juicio => ({ aplicada: 'no_se_puede_saber', comoSeSabe: `${por}: ${NO_SE_PUEDE}.`, resultado: 'no_se_puede_saber', observado: null, texto: `${por}: ${NO_SE_PUEDE}.` });

/** El veredicto de un rango frente al umbral de la regla. Con el rango en un punto (lo observado), nunca es «no concluyente». */
export function veredicto(rango: readonly [number, number, number], umbral: number, seRefutaSi: 'menor_que' | 'mayor_que'): 'se_sostiene' | 'refutada' | 'no_concluyente' {
  const [lo, , hi] = rango;
  if (seRefutaSi === 'menor_que') return hi < umbral ? 'refutada' : lo >= umbral ? 'se_sostiene' : 'no_concluyente';
  return lo > umbral ? 'refutada' : hi <= umbral ? 'se_sostiene' : 'no_concluyente';
}

/** Pendiente mientras el export no llegue a la semana en que se revisa la regla. */
function pendiente(x: Contexto): Juicio | null {
  return x.l.hasta < x.revisa ? { resultado: 'pendiente', observado: null, texto: `Su regla se revisa con la semana del ${x.revisa}, que el export todavía no trae.` } : null;
}

/** El juicio de una métrica con su rango frente a la regla de la orden. `f` escribe cada cifra; `que` dice qué se midió. */
function juzga(x: Contexto, rango: Rango, f: (y: number) => string, que: string): Juicio {
  const r = x.o.refutacion, u = r.umbral!;
  const v = veredicto(rango, u, r.seRefutaSi as 'menor_que' | 'mayor_que');
  const punto = rango[0] === rango[2];
  const cifra = punto ? f(rango[1]) : `de ${f(rango[0])} a ${f(rango[2])}, con ${f(rango[1])} en la mediana (rango del ${x.c.porcentaje('nivel del rango', x.nivel)})`;
  return {
    resultado: v, observado: { metrica: r.metrica, objeto: r.objeto, semana: x.revisa, rango, umbral: u },
    texto: `En la semana del ${x.revisa}, ${que}: ${cifra}. La regla: ${r.seRefutaSi === 'menor_que' ? 'no bajar de' : 'no pasar de'} ${f(u)}. ${DICE[v]}`,
  };
}

/** Las semanas del export después de la de la orden, en orden, entre las filas dadas. */
const despues = (filas: readonly { readonly semana: string }[], semana: string) => [...new Set(filas.filter((f) => f.semana > semana).map((f) => f.semana))].sort();

function pausar(x: Contexto): Aplicacion & Juicio {
  const anuncio = x.o.objeto, conjunto = x.o.refutacion.objeto, filas = x.l.semanas ?? [];
  const del = filas.filter((s) => s.conjunto === conjunto);
  const semanas = despues(del, x.semana);
  const parada = semanas.find((w) => !(filas.find((s) => s.anuncio === anuncio && s.semana === w)?.impresiones));
  const a: Aplicacion = !semanas.length ? { aplicada: 'todavia_no', comoSeSabe: `El export todavía no trae semanas después de la del ${x.semana}.` }
    : parada ? { aplicada: 'si', comoSeSabe: `El anuncio ${anuncio} no tiene impresiones desde la semana del ${parada}.` }
    : { aplicada: 'no', comoSeSabe: `El anuncio ${anuncio} sigue con impresiones en las semanas después de la orden, hasta la del ${semanas.at(-1)}.` };
  const p = pendiente(x);
  if (p) return { ...a, ...p };
  const rev = del.filter((s) => s.semana === x.revisa), gasto = suma(rev, (s) => s.gasto);
  if (!rev.length || gasto <= 0 || rev.some((s) => s.contactos == null)) return { ...a, resultado: 'no_se_puede_saber', observado: null, texto: `El conjunto ${conjunto} no trae gasto o contactos en la semana del ${x.revisa}: ${NO_SE_PUEDE}.` };
  const g = actualizaGamma(PRIOR_LLEGADA_DEBIL.distribucion as Gamma, suma(rev, (s) => s.contactos!), gasto / 1000);
  return { ...a, ...juzga(x, rangoDe(g, x.nivel), (y) => x.c.numero('contactos por cada mil del conjunto', y, 1), `el conjunto ${conjunto} trae por cada mil gastados`) };
}

/** Si el gasto diario de cada objeto, en alguna semana después, queda más cerca del valor nuevo que del anterior. */
function presupuesto(x: Contexto, diario: (objeto: string, semana: string) => number | null, semanas: readonly string[]): Aplicacion {
  const cambios = x.o.cambios.filter((k) => k.campo === 'presupuesto_diario' && typeof k.de === 'number' && typeof k.para === 'number');
  if (!semanas.length) return { aplicada: 'todavia_no', comoSeSabe: `El export todavía no trae semanas después de la del ${x.semana}.` };
  const cerca = (w: string) => cambios.every((k) => { const g = diario(k.objeto, w); return g != null && Math.abs(g - (k.para as number)) < Math.abs(g - (k.de as number)); });
  const w = semanas.find(cerca);
  const quien = cambios.map((k) => k.objeto).join(' y ');
  return w ? { aplicada: 'si', comoSeSabe: `Desde la semana del ${w}, el gasto diario de ${quien} queda más cerca del valor nuevo que del anterior.` }
    : { aplicada: 'no', comoSeSabe: `Hasta la semana del ${semanas.at(-1)}, el gasto diario de ${quien} sigue más cerca del valor anterior.` };
}

function mover(x: Contexto): Aplicacion & Juicio {
  const filas = x.l.semanas ?? [], destino = x.o.refutacion.objeto;
  const diario = (conjunto: string, w: string) => { const fs = filas.filter((s) => s.conjunto === conjunto && s.semana === w); return fs.length ? suma(fs, (s) => s.gasto) / 7 : null; };
  const a = presupuesto(x, diario, despues(filas.filter((s) => x.o.cambios.some((k) => k.objeto === s.conjunto)), x.semana));
  const p = pendiente(x);
  if (p) return { ...a, ...p };
  const rev = filas.filter((s) => s.conjunto === destino && s.semana === x.revisa), gasto = suma(rev, (s) => s.gasto);
  const q = rev.length ? calidadDe(rev[0]!, rev, x.l.embudo, { desde: x.revisa, hasta: x.revisa, semanas: 1 }, x.l.clinica) : null;
  if (!q || gasto <= 0) return { ...a, resultado: 'no_se_puede_saber', observado: null, texto: `El conjunto ${destino} no trae gasto, contactos o pacientes en la semana del ${x.revisa}: ${NO_SE_PUEDE}.` };
  // Lo cobrado por cada mil: contactos por mil (Gamma-Poisson) × pacientes por contacto (Beta-Binomial) × lo cobrado por paciente.
  const llegada = actualizaGamma(PRIOR_LLEGADA_DEBIL.distribucion as Gamma, q.contactos, gasto / 1000);
  const conversion = actualizaBeta(PRIOR_TASA_DEBIL.distribucion as Beta, q.pacientes, q.contactos - q.pacientes);
  const s = muestreador(x.op.semilla + 7);
  const r = rangoDeMuestras(Array.from({ length: x.op.muestras }, () => s.muestra(llegada) * s.muestra(conversion) * q.porPaciente), x.nivel);
  return { ...a, ...juzga(x, r, (y) => x.c.pesos('cobrado por cada mil del conjunto', y), `cada mil pesos en el conjunto ${destino} traen cobrados`) };
}

function bajar(x: Contexto): Aplicacion & Juicio {
  const filas = x.l.semanas ?? [];
  const diario = (_: string, w: string) => { const fs = filas.filter((s) => s.semana === w); return fs.length ? suma(fs, (s) => s.gasto) / 7 : null; };
  const a = presupuesto(x, diario, despues(filas, x.semana));
  const p = pendiente(x);
  if (p) return { ...a, ...p };
  const mer = x.l.clinica?.semanas.find((s) => s.semana === x.revisa)?.mer;
  if (mer == null) return { ...a, resultado: 'no_se_puede_saber', observado: null, texto: `La lectura de la clínica no trae el MER de la semana del ${x.revisa}: ${NO_SE_PUEDE}.` };
  return { ...a, ...juzga(x, [mer, mer, mer], (y) => x.c.numero('MER de la semana', y, 2), 'el MER de la cuenta, observado, es') };
}

function asistencia(x: Contexto): Aplicacion & Juicio {
  const a: Aplicacion = { aplicada: 'no_se_puede_saber', comoSeSabe: `La clínica lo hace con su agenda, y el export no la muestra: ${NO_SE_PUEDE}.` };
  const p = pendiente(x);
  if (p) return { ...a, ...p };
  const fs = (x.l.embudo?.filas ?? []).filter((f) => f.semana === x.revisa);
  const agendadas = suma(fs, (f) => f.agendadas), llegaron = suma(fs, (f) => f.llegaron);
  if (!agendadas) return { ...a, resultado: 'no_se_puede_saber', observado: null, texto: `El embudo no trae citas agendadas en la semana del ${x.revisa}: ${NO_SE_PUEDE}.` };
  const b = actualizaBeta(PRIOR_TASA_DEBIL.distribucion as Beta, llegaron, agendadas - llegaron);
  // Truncada al décimo de punto, como la seguridad: un rango que llega a 99.96 % no se escribe «100 %».
  return { ...a, ...juzga(x, rangoDe(b, x.nivel), (y) => x.c.porcentaje('asistencia de la semana', Math.floor(y * 1000) / 1000, 1), 'la asistencia de la agenda') };
}

function corregir(x: Contexto): Aplicacion & Juicio {
  if (!x.l.clinica && x.l.embudoCuadra == null) return noSePuede('El pedido no trae la lectura de la clínica ni el embudo');
  if (x.l.hasta < x.revisa) return { aplicada: 'todavia_no', comoSeSabe: `Se ve con el lote de la semana del ${x.revisa}, que todavía no llega.`, ...pendiente(x)! };
  const quedan = pasosDeCorregir(x.l).length > 0;
  const t = quedan ? `La carga de la semana del ${x.l.hasta} sigue con avisos de medición.` : `La carga de la semana del ${x.l.hasta} ya no trae avisos de medición.`;
  return { aplicada: quedan ? 'no' : 'si', comoSeSabe: t, resultado: quedan ? 'refutada' : 'se_sostiene', observado: null, texto: `${t} ${quedan ? DICE.refutada : DICE.se_sostiene}` };
}

function lanzar(x: Contexto): Aplicacion & Juicio {
  const ab = x.l.pruebaAB;
  if (!ab) return noSePuede('El pedido no trae el export de una prueba A/B');
  if (x.l.hasta < x.revisa) return { aplicada: 'todavia_no', comoSeSabe: `Se ve con el export de la semana del ${x.revisa}, que todavía no llega.`, ...pendiente(x)! };
  const empieza = ab.evolucion.reduce<string | null>((m, p) => (m == null || p.fecha < m ? p.fecha : m), null);
  const aparece = empieza != null && empieza > x.semana;
  const t = aparece ? `El export trae una prueba A/B que empieza el ${empieza}, después de la orden.` : 'El export no trae una prueba A/B que empiece después de la orden.';
  return { aplicada: aparece ? 'si' : 'no', comoSeSabe: t, resultado: aparece ? 'se_sostiene' : 'refutada', observado: null, texto: `${t} ${aparece ? DICE.se_sostiene : DICE.refutada}` };
}

const SIGUE: Readonly<Partial<Record<OrdenAbierta['tipo'], (x: Contexto) => Aplicacion & Juicio>>> = {
  pausar_anuncio: pausar, mover_presupuesto: mover, bajar_gasto: bajar, mejorar_asistencia: asistencia, corregir_medicion: corregir, lanzar_prueba_ab: lanzar,
  medir_incrementalidad: () => noSePuede('Growth NOVA todavía no lee un estudio con grupo de control'),
  cerrar_prueba_ab: () => noSePuede('El export no dice qué celda quedó activa después de la prueba ni su costo'),
};

/**
 * El seguimiento de una orden abierta con estas lecturas, y las cifras que escribió. El nivel del rango es el del catálogo
 * (`metodo.nivelDelSeguimiento`); otro, solo para medir.
 */
export function sigue(o: OrdenAbierta, l: LecturasDelCerebro, op: Opciones, nivel: number): { readonly seguimiento: Seguimiento; readonly cifras: Cifras } {
  const f = SIGUE[o.tipo];
  if (!f) throw new Error(`${o.tipo} no da orden: no hay nada que seguir`);
  const c = new Cifras();
  const r = f({ l, o, semana: semanaMas(o.refutacion.revisaConSemana, -1), revisa: o.refutacion.revisaConSemana, c, op, nivel });
  return { seguimiento: { orden: o.orden, propuesta: o.propuesta, id: o.id, tipo: o.tipo, objeto: o.objeto, ...r, alcance: ANTES_Y_DESPUES }, cifras: c };
}
