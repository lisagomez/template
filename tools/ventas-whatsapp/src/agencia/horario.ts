/**
 * El horario del cliente en su zona IANA (RF-110 y RF-111). Hasta la fase 3 del modo agencia el núcleo usaba un desfase
 * fijo de −6 h (`dominios/citas.ts`) y `Inquilino.zonaHoraria` se guardaba sin usarse: bien para Veracruz, mal para
 * Tijuana o para otro país. Aquí la cuenta la hace `Intl.DateTimeFormat` con la zona del cliente, sin dependencias.
 * Una franja no cruza la medianoche: «de 20:00 a 2:00» son dos franjas.
 */
import { DIA } from '../comun/base.js';
import type { FranjaAtencion } from '../modelo.js';

const DIAS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const NOMBRES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const formatos = new Map<string, Intl.DateTimeFormat>();

const formato = (zona: string) => {
  let f = formatos.get(zona);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', { timeZone: zona, hourCycle: 'h23', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    formatos.set(zona, f);
  }
  return f;
};

/** El reloj de pared en `zona` al instante `t`: la medianoche local como si fuera UTC, el día de la semana y el minuto. */
function local(zona: string, t: number): { medianoche: number; dia: number; minuto: number } {
  const p = Object.fromEntries(formato(zona).formatToParts(t).map((x) => [x.type, x.value]));
  const medianoche = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day));
  return { medianoche, dia: DIAS.indexOf(String(p.weekday)), minuto: Number(p.hour) * 60 + Number(p.minute) };
}

/** Cuánto va el reloj de `zona` adelante de UTC en `t` (negativo en México). */
const desfase = (zona: string, t: number) => { const l = local(zona, t); return l.medianoche + l.minuto * 60_000 - Math.floor(t / 60_000) * 60_000; };

/** El instante UTC en que el reloj de `zona` marca `pared` (una hora local escrita como si fuera UTC). */
const desdeLocal = (zona: string, pared: number) => pared - desfase(zona, pared - desfase(zona, pared));

const minutos = (hhmm: string) => { const m = HHMM.exec(hhmm)!; return Number(m[1]) * 60 + Number(m[2]); };

/** `null` si el horario sirve; si no, qué tiene mal. */
export function validaHorario(zona: string, franjas: FranjaAtencion[]): string | null {
  try { formato(zona); } catch { return `zona horaria desconocida: ${zona}`; }
  if (!franjas.length) return 'el horario necesita al menos una franja';
  for (const f of franjas) {
    if (!f.dias.length || f.dias.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) return 'los días van de 0 (domingo) a 6 (sábado)';
    if (!HHMM.test(f.abre) || !HHMM.test(f.cierra)) return 'las horas van como HH:MM';
    if (minutos(f.abre) >= minutos(f.cierra)) return `${f.abre}–${f.cierra}: una franja no cruza la medianoche; van dos`;
  }
  return null;
}

/** Las franjas de un día local, como intervalos UTC. */
function intervalos(zona: string, franjas: FranjaAtencion[], medianoche: number, dia: number): Array<[number, number]> {
  return franjas.filter((f) => f.dias.includes(dia))
    .map((f): [number, number] => [desdeLocal(zona, medianoche + minutos(f.abre) * 60_000), desdeLocal(zona, medianoche + minutos(f.cierra) * 60_000)]);
}

export function dentroDeHorario(zona: string, franjas: FranjaAtencion[], t: number): boolean {
  const l = local(zona, t);
  return intervalos(zona, franjas, l.medianoche, l.dia).some(([a, b]) => t >= a && t < b);
}

/** La próxima apertura después de `t`, en los próximos 7 días. */
export function siguienteApertura(zona: string, franjas: FranjaAtencion[], t: number): number | null {
  const l = local(zona, t);
  let mejor: number | null = null;
  for (let k = 0; k <= 7; k++) {
    for (const [a] of intervalos(zona, franjas, l.medianoche + k * DIA, (l.dia + k) % 7)) if (a > t && (mejor === null || a < mejor)) mejor = a;
    if (mejor !== null) return mejor;
  }
  return mejor;
}

/** Minutos de `desde` a `hasta` que caen dentro del horario (RF-111 los cuenta así). */
export function minutosDentro(zona: string, franjas: FranjaAtencion[], desde: number, hasta: number): number {
  if (hasta <= desde) return 0;
  const inicio = local(zona, desde);
  let total = 0;
  for (let k = 0; inicio.medianoche + k * DIA <= local(zona, hasta).medianoche; k++) {
    for (const [a, b] of intervalos(zona, franjas, inicio.medianoche + k * DIA, (inicio.dia + k) % 7)) total += Math.max(0, Math.min(b, hasta) - Math.max(a, desde));
  }
  return total / 60_000;
}

/** «hoy a partir de las 9:00», «mañana a partir de las 9:00» o «el lunes a partir de las 10:00», en la zona del cliente. */
export function cuandoAbre(zona: string, franjas: FranjaAtencion[], t: number): string | null {
  const a = siguienteApertura(zona, franjas, t);
  if (a === null) return null;
  const [hoy, entonces] = [local(zona, t), local(zona, a)];
  const dias = Math.round((entonces.medianoche - hoy.medianoche) / DIA);
  const hora = `${Math.floor(entonces.minuto / 60)}:${String(entonces.minuto % 60).padStart(2, '0')}`;
  return `${dias === 0 ? 'hoy' : dias === 1 ? 'mañana' : `el ${NOMBRES[entonces.dia]}`} a partir de las ${hora}`;
}
