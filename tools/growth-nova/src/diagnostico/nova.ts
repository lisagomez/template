/**
 * El DIAGNÓSTICO NOVA por inquilino (fase 9): Nicho, Oferta, Vehículo y Adquisición, cada letra con sus hechos
 * citados, sus casos de uso, su probabilidad posterior y su viabilidad económica — o con el hueco dicho y la
 * siguiente pregunta para cerrarlo (lazo L8). El agente estructura; las cifras y la decisión las da el kernel.
 */
import { CAMPOS, campo as campoDe, type Letra } from '../expediente/campos.js';
import { ausentes, type Expediente } from '../expediente/expediente.js';
import type { Hecho } from '../hechos/hecho.js';
import type { CasosDelInquilino } from '../casos-uso/casos.js';
import type { EstimacionDeCanal } from '../bayes/canales.js';
import type { Decision } from '../bayes/decision.js';
import type { UnitEconomics } from '../finanzas/unidad.js';
import { conMarca, type InquilinoGrowth } from '../marca/inquilinos.js';

export type LetraNova = 'N' | 'O' | 'V' | 'A';

export interface Letradiagnostico {
  readonly letra: LetraNova;
  readonly nombre: string;
  readonly hechos: readonly string[];
  readonly casos: readonly string[];
  readonly posterior: readonly string[];
  readonly viabilidad: readonly string[];
  readonly huecos: readonly { readonly campo: string; readonly pregunta: string }[];
  readonly estado: 'con-evidencia' | 'hueco';
}

export interface DiagnosticoNova { readonly inquilino: string; readonly letras: readonly Letradiagnostico[] }

const NOMBRES: Record<LetraNova, string> = { N: 'Nicho', O: 'Oferta', V: 'Vehículo', A: 'Adquisición' };
const CAMPOS_DE: Record<LetraNova, readonly Letra[]> = { N: ['N'], O: ['O'], V: ['V'], A: ['A'] };

export interface EntradaDiagnostico {
  readonly e: Expediente;
  readonly inquilino: InquilinoGrowth;
  readonly hechos: readonly Hecho[];
  readonly casos: CasosDelInquilino;
  readonly canales: readonly EstimacionDeCanal[];
  readonly decision: Decision | null;
  readonly unidad: UnitEconomics;
  /** El resumen de los términos de la red (Vehículo de socio de marca blanca): escogidos, o propuestos sin escoger. */
  readonly terminos: readonly string[];
}

function huecosDe(x: EntradaDiagnostico, l: LetraNova) {
  const faltan = ausentes(x.e).filter((c) => CAMPOS_DE[l].includes(campoDe(c).letra));
  const noSabe = Object.values(x.e.datos).filter((d) => d.estado === 'no_sabe' && CAMPOS_DE[l].includes(campoDe(d.campo).letra)).map((d) => d.campo);
  return [...faltan, ...noSabe].map((c) => ({ campo: c, pregunta: conMarca(x.inquilino, campoDe(c).pregunta) }));
}

/** De qué letra es una fuente del inventario, por lo que afirma: promesas y nichos (N, O), productos (V), reuniones (N). */
const LETRAS_DE_FUENTE: Readonly<Record<string, readonly LetraNova[]>> = { promesas: ['N', 'O'], indice: ['V'], manifiesto: ['V'], reunion: ['N'] };

const hechosDeLetra = (x: EntradaDiagnostico, l: LetraNova) => {
  const campos = new Set(CAMPOS.filter((c) => CAMPOS_DE[l].includes(c.letra)).map((c) => c.id));
  const tipoDe = new Map<string, string>(x.e.fuentes.map((f) => [`inventario:${f.id}`, f.tipo]));
  return x.hechos.filter((h) => (h.pieza === 'entrevista' && campos.has(h.id.replace(/^entrevista:/, '')))
    || (h.pieza === 'inventario' && (LETRAS_DE_FUENTE[tipoDe.get(h.id) ?? ''] ?? []).includes(l))
    || (l === 'N' && h.pieza === 'asesor-ventas') || (l === 'O' && h.pieza === 'oraculo')).map((h) => h.id);
};

function viabilidadDe(x: EntradaDiagnostico, l: LetraNova): string[] {
  if (l !== 'N' && l !== 'A') return [];
  return Object.entries(x.unidad.porSegmento).flatMap(([seg, ids]) => [ids.ltvCac, ids.payback].filter(Boolean).map((id) => {
    const d = x.unidad.derivaciones.find((z) => z.id === id)!;
    return d.valor ? `${seg}: ${d.cifra} = ${(d.valor.num / d.valor.den).toFixed(2)} (derivación ${d.id})` : `${seg}: ${d.cifra} no medido (${d.noMedido})`;
  }));
}

function posteriorDe(x: EntradaDiagnostico, l: LetraNova): string[] {
  if (l !== 'A') return [];
  const lineas = x.canales.map((c) => `${c.canal}: conversión ${c.conversion.estado === 'medido' ? `media ${(c.conversion.media * 100).toFixed(1)} %, IC90 [${(c.conversion.intervalo90[0] * 100).toFixed(1)}, ${(c.conversion.intervalo90[1] * 100).toFixed(1)}] %` : `no medido (${c.conversion.motivo})`}`);
  if (x.decision) lineas.push(`decisión: ${x.decision.tipo} — ${x.decision.porque}`);
  return lineas;
}

export function diagnostica(x: EntradaDiagnostico): DiagnosticoNova {
  const letras = (['N', 'O', 'V', 'A'] as const).map((l): Letradiagnostico => {
    const hechos = hechosDeLetra(x, l);
    const casos = l === 'N' || l === 'O' ? x.casos.casos.map((c) => c.id) : [];
    const posterior = posteriorDe(x, l);
    const viabilidad = viabilidadDe(x, l);
    const extra = l === 'V' ? x.terminos : [];
    const huecos = huecosDe(x, l);
    const conEvidencia = hechos.length > 0 || casos.length > 0 || posterior.length > 0 || extra.length > 0;
    return { letra: l, nombre: NOMBRES[l], hechos, casos, posterior: [...posterior, ...extra], viabilidad, huecos, estado: conEvidencia ? 'con-evidencia' : 'hueco' };
  });
  return { inquilino: x.e.inquilino, letras };
}

/** L8: cada letra con al menos un hecho citado, o su hueco dicho con la siguiente pregunta. */
export function letrasSinSustento(d: DiagnosticoNova): string[] {
  return d.letras.filter((l) => l.estado === 'hueco' && l.huecos.length === 0).map((l) => l.letra);
}
