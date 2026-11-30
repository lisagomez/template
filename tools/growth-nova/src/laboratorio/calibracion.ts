/**
 * La CALIBRACIÓN contra la verdad plantada (fase 9, lazo L6). El ÚNICO lugar, junto con el generador, que lee la
 * verdad: aquí se mide al kernel desde fuera.
 *
 *  - Cobertura (Cook, Gelman y Rubin, 2006; Talts et al., 2018): en cada réplica el mundo plantado genera lo que la
 *    dueña observaría; el kernel ajusta su posterior y se mira si el intervalo creíble del 90 % cubre el valor
 *    plantado. Con n réplicas, la banda binomial del 95 % de una cobertura real del 90 % es 90 % ± 1.96·√(0.09/n);
 *    para n = 1000, de 88.1 % a 91.9 %. El goal exige 85–95 %. Además: cuánto se estrecha el posterior frente al prior
 *    (un código que muestrea del prior cubriría «bien» y no aprendería nada).
 *  - Asignación: Thompson aprende 26 semanas desde priors débiles; el regret por semana tiene que bajar y el reparto
 *    converger al canal plantado como mejor.
 */
import { actualizaBeta, actualizaGamma, intervalo, media, PRIOR_LLEGADA_DEBIL, PRIOR_TASA_DEBIL, type Beta, type Gamma } from '../bayes/distribuciones.js';
import { decide, type PosteriorDeCanal } from '../bayes/decision.js';
import { VERDAD, textoSellado, observaBajas, observaCanales, eventosDeLaSemana, type CanalPlantado } from '../sinteticos/index.js';
import { huellaTexto } from '../comun/huella.js';

export interface CoberturaDeParametro {
  readonly parametro: string;
  readonly plantado: number;
  readonly cubiertas: number;
  readonly replicas: number;
  readonly cobertura: number;
  readonly errorRelativoMedio: number;
  readonly contraccion: number;
}

const ancho = (d: Beta | Gamma) => { const [a, b] = intervalo(d, 0.9); return b - a; };

/** `nivel` existe para la contraprueba: con un intervalo del 50 % la cobertura cae a ~50 % y el lazo se pone rojo. */
export function cobertura(replicas = 1000, semilla = VERDAD.semilla, nivel = 0.9): CoberturaDeParametro[] {
  const canales = Object.entries(VERDAD.canales) as [string, CanalPlantado][];
  const acum = new Map<string, { plantado: number; cubiertas: number; error: number; contraccion: number; prior: Beta | Gamma }>();
  const mide = (nombre: string, plantado: number, post: Beta | Gamma, prior: Beta | Gamma) => {
    const [lo, hi] = intervalo(post, nivel);
    const a = acum.get(nombre) ?? { plantado, cubiertas: 0, error: 0, contraccion: 0, prior };
    a.cubiertas += lo <= plantado && plantado <= hi ? 1 : 0;
    a.error += Math.abs(media(post) - plantado) / plantado;
    a.contraccion += 1 - ancho(post) / ancho(prior);
    acum.set(nombre, a);
  };
  for (let r = 0; r < replicas; r++) {
    const visto = observaCanales(semilla + 7919 * (r + 1));
    for (const [id, c] of canales) {
      const o = visto.find((v) => v.canal === id)!;
      mide(`conversión ${id}`, c.conversion, actualizaBeta(PRIOR_TASA_DEBIL.distribucion as Beta, o.clientes, o.leads - o.clientes), PRIOR_TASA_DEBIL.distribucion as Beta);
      mide(`leads por mil ${id}`, c.leadsPorMil, actualizaGamma(PRIOR_LLEGADA_DEBIL.distribucion as Gamma, o.leads, o.gastoCentavos / 100_000), PRIOR_LLEGADA_DEBIL.distribucion as Gamma);
    }
    const bajas = observaBajas(semilla + 104_729 * (r + 1), 3);
    for (const seg of ['CAF', 'SUS'] as const) mide(`bajas mensuales ${seg}`, VERDAD.churn[seg], actualizaBeta(PRIOR_TASA_DEBIL.distribucion as Beta, bajas[seg].bajas, bajas[seg].exposicion - bajas[seg].bajas), PRIOR_TASA_DEBIL.distribucion as Beta);
  }
  return [...acum.entries()].map(([parametro, a]) => ({ parametro, plantado: a.plantado, cubiertas: a.cubiertas, replicas, cobertura: a.cubiertas / replicas, errorRelativoMedio: a.error / replicas, contraccion: a.contraccion / replicas }));
}

export interface ReporteAsignacion {
  readonly semanas: number;
  readonly replicas: number;
  readonly regretPorSemana: readonly number[];
  readonly regretPrimerCuarto: number;
  readonly regretUltimoCuarto: number;
  readonly participacionDelMejorUltimaSemana: number;
  readonly replicasQueConvergen: number;
  readonly mejorPlantado: string;
}

/** Thompson desde priors débiles contra el mundo plantado. Regret en clientes esperados por semana. */
export function asignacion(replicas = 200, semanas = 26, presupuestoSemanalCentavos = 525_000, semilla = VERDAD.semilla): ReporteAsignacion {
  const canales = Object.entries(VERDAD.canales) as [string, CanalPlantado][];
  const theta = Object.fromEntries(canales.map(([id, c]) => [id, c.leadsPorMil * c.conversion]));
  const mejor = Math.max(...Object.values(theta));
  const regret = Array.from({ length: semanas }, () => 0);
  let participacion = 0;
  let convergen = 0;
  for (let r = 0; r < replicas; r++) {
    let post: PosteriorDeCanal[] = canales.map(([id]) => ({ canal: id, conversion: PRIOR_TASA_DEBIL.distribucion as Beta, llegada: PRIOR_LLEGADA_DEBIL.distribucion as Gamma }));
    let ultima: ReturnType<typeof decide> | null = null;
    for (let s = 0; s < semanas; s++) {
      const d = decide(post, { id: 'calibracion', umbral: 0, fuenteDelUmbral: 'calibración: nunca para', muestras: 400, semilla: semilla + r * 1000 + s }, presupuestoSemanalCentavos);
      const esperado = d.filas.reduce((a, f) => a + (f.asignacionCentavos / 100_000) * theta[f.canal]!, 0);
      regret[s]! += (presupuestoSemanalCentavos / 100_000) * mejor - esperado;
      for (const ev of eventosDeLaSemana(semilla + 31 * r + 977 * s, d.filas, `s${s + 1}`)) {
        post = post.map((p) => (p.canal !== ev.canal ? p : { canal: p.canal, conversion: actualizaBeta(p.conversion, ev.clientes, ev.leads - ev.clientes), llegada: actualizaGamma(p.llegada, ev.leads, ev.gastoCentavos / 100_000) }));
      }
      ultima = d;
    }
    const f = ultima!.filas.find((x) => x.canal === VERDAD.mejorCanal)!;
    participacion += f.asignacionCentavos / presupuestoSemanalCentavos;
    if (ultima!.filas.reduce((a, b) => (b.probMejor > a.probMejor ? b : a)).canal === VERDAD.mejorCanal) convergen += 1;
  }
  const medio = regret.map((x) => x / replicas);
  const cuarto = Math.floor(semanas / 4);
  const promedio = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;
  return {
    semanas, replicas, regretPorSemana: medio, regretPrimerCuarto: promedio(medio.slice(0, cuarto)), regretUltimoCuarto: promedio(medio.slice(-cuarto)),
    participacionDelMejorUltimaSemana: participacion / replicas, replicasQueConvergen: convergen, mejorPlantado: VERDAD.mejorCanal,
  };
}

/** Los dolores plantados que salen como casos de uso citados (normalizado: sin acentos ni mayúsculas). */
export function doloresRecuperados(impides: readonly string[]): { readonly plantados: number; readonly recuperados: readonly string[]; readonly faltan: readonly string[] } {
  const n = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const todo = n(impides.join(' · '));
  const recuperados = VERDAD.dolores.filter((d) => todo.includes(n(d.frase))).map((d) => d.id);
  return { plantados: VERDAD.dolores.length, recuperados, faltan: VERDAD.dolores.filter((d) => !recuperados.includes(d.id)).map((d) => d.id) };
}

/** El sello de la verdad contra la que se midió. */
export const selloDeLaVerdad = (): string => huellaTexto(textoSellado());
export const FALLA_PLANTADA = VERDAD.falla;
