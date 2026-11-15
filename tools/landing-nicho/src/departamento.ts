/**
 * El departamento de landings, visto desde el Orquestador: sin modelo, en cuatro pasos. Revisa la
 * marca, lee el contexto, propone el mapa de nichos y reparte una tarea por página.
 *
 * El inquilino sale del token: aquí llega ya resuelto. Lo que manda quien pide es dato. Una liga solo
 * se abre si el proyecto inyectó `leeSitio`, y ahí vive su lista de lo permitido.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import type { Departamento, PasoDepartamento, Solicitud, TareaNueva } from '../../trio/dist/index.js';
import type { Pedido } from './chequeos/lector.js';
import type { Inquilino, MarcaResuelta, Nicho } from './contratos.js';
import { DISENOS, esquemaMarca } from './contratos.js';
import { contextoAusente, esquemaFuente, leeContexto, type ContextoFunnel } from './contexto.js';
import { DEFINICIONES, ETAPAS, type Etapa, type Perfil } from './etapas.js';
import { claimsDe, rutaDe } from './generador.js';
import { PREGUNTA_MARCA, capturaMarca, confirma, preguntaDeConfirmacion, resuelveMarca, vistaPrevia, type EntradaMarca } from './marca.js';

/** Lo que el Orquestador deja escrito y el Supervisor lee por su lado. El Ejecutor no lo toca. */
export class Expediente {
  private readonly raiz: string;
  constructor(raiz: string) { this.raiz = raiz; }
  private ruta(...partes: string[]) { return join(this.raiz, ...partes); }
  private escribe(ruta: string, o: unknown) { mkdirSync(dirname(ruta), { recursive: true }); writeFileSync(ruta, JSON.stringify(o)); }
  guardaMarca(inquilino: string, m: MarcaResuelta): void { this.escribe(this.ruta('marcas', `${inquilino}.json`), m); }
  leeMarca(inquilino: string): MarcaResuelta | null {
    const r = this.ruta('marcas', `${inquilino}.json`);
    return existsSync(r) ? esquemaMarca.parse(JSON.parse(readFileSync(r, 'utf8'))) : null;
  }
  guardaPedido(inquilino: string, taskId: string, p: Pedido): void { this.escribe(this.ruta('pedidos', inquilino, `${taskId}.json`), p); }
  leePedido(inquilino: string, taskId: string): Pedido | null {
    const r = this.ruta('pedidos', inquilino, `${taskId}.json`);
    return existsSync(r) ? (JSON.parse(readFileSync(r, 'utf8')) as Pedido) : null;
  }
}

const esquemaEntrada = z.looseObject({
  objetivo: z.string().max(400).optional(),
  etapas: z.array(z.enum(ETAPAS)).max(8).optional(),
  contexto: esquemaFuente.optional(),
  contextos: z.record(z.string(), esquemaFuente).optional(),
  anuncio: z.string().max(200).optional(),
  madre: z.boolean().optional(),
  /** Cómo se ve. Sin decirlo, mosaico: lo de siempre. */
  diseno: z.enum(DISENOS).optional(),
  respuesta: z.string().max(400).optional(),
  frase: z.string().max(200).optional(),
  liga: z.string().max(300).optional(),
  archivo: z.string().max(20_000).optional(),
  /** Plano (spec 016, RF-7): el brief ya trae los nichos, así que no se pregunta por el mapa ni se espera a nadie. */
  brief: z.strictObject({ nichos: z.array(z.string().regex(/^[a-z0-9-]{1,64}$/)).max(12) }).optional(),
});
type Entrada = z.output<typeof esquemaEntrada>;

/** RF-8: sin marca confirmada, un brief no genera y dice qué falta. */
export const faltaMarca = (inq: Pick<Inquilino, 'nombre'>, estado: 'ausente' | 'sin_confirmar') =>
  `Falta la marca de ${inq.nombre}: ${estado === 'ausente' ? 'todavía no tiene una' : 'está sin confirmar'}. Defínela en su página «Marca» y vuelve a entregar el brief.`;

export interface NichoDelMapa { readonly slug: string; readonly nombre: string; readonly promesa: string; readonly titulo: string; readonly url: string }
export interface Mapa {
  readonly madre: { readonly titulo: string; readonly promesa: string; readonly url: string } | null;
  readonly nichos: readonly NichoDelMapa[];
  readonly etapas: readonly Etapa[];
  readonly huecos: readonly string[];
}

export interface OpcionesDepartamento {
  readonly inquilino: (slug: string) => Inquilino | null;
  readonly expediente: Expediente;
  readonly perfiles: ReadonlyMap<string, Perfil>;
  /** Abre una liga. Sin esto, se pide una frase: abrir ligas es superficie y la decide el proyecto. */
  readonly leeSitio?: (url: string) => Promise<string>;
  readonly intentosMax?: number;
}

const SI = /^\s*(s[ií]|sip|va|ok|dale|adelante|as[ií] est[aá] bien|correcto)[\s.!]*$/i;

export function propuestaDeMapa(inq: Inquilino, etapas: readonly Etapa[], huecos: readonly string[], conMadre = true): Mapa {
  const nichos = inq.nichos.map((n) => ({ slug: n.slug, nombre: n.nombre, promesa: claimsDe(inq, n)[0]!.texto, titulo: `${n.nombre}: ${n.situacion}`, url: rutaDe(n, 'descubre') }));
  return { madre: conMadre ? { titulo: inq.nombre, promesa: inq.claims[0]!.texto, url: '/' } : null, nichos, etapas, huecos };
}

/** Corrige el mapa con una frase. Lo que no se entiende no se adivina. */
export function corrigeMapa(m: Mapa, frase: string): Mapa | null {
  const quita = /^\s*quita\s+(.+?)\s*\.?\s*$/i.exec(frase);
  const coincide = (n: NichoDelMapa, q: string) => n.slug === q.toLowerCase() || n.nombre.toLowerCase() === q.toLowerCase();
  if (quita) {
    const nichos = m.nichos.filter((n) => !coincide(n, quita[1]!));
    return nichos.length === m.nichos.length || nichos.length === 0 ? null : { ...m, nichos };
  }
  const renombra = /^\s*(?:renombra|cambia)\s+(.+?)\s+(?:a|por)\s+(.+?)\s*\.?\s*$/i.exec(frase);
  if (!renombra) return null;
  const hay = m.nichos.some((n) => coincide(n, renombra[1]!));
  return hay ? { ...m, nichos: m.nichos.map((n) => (coincide(n, renombra[1]!) ? { ...n, nombre: renombra[2]! } : n)) } : null;
}

const preguntaDeMapa = (m: Mapa) => `Este es el mapa: ${m.madre ? 'una página madre y ' : ''}${m.nichos.length === 1 ? 'un nicho' : `${m.nichos.length} nichos`}, en ${m.etapas.length === 1 ? 'una etapa' : `${m.etapas.length} etapas`}.${m.huecos.length ? ` Me faltó saber ${m.huecos.join(', ')}.` : ''} Dime «sí», o corrígelo con una frase: «quita Restaurantes» o «renombra Escuelas a Colegios».`;

const CRITERIOS = ['Cada promesa sale textual de la lista aprobada', 'Lo que falta queda POR CONFIRMAR', 'El paquete pasa las reglas del departamento'];

function contextoDe(entrada: Entrada, etapa: Etapa, perfil: Perfil): ContextoFunnel {
  const crudo = entrada.contextos?.[etapa] ?? entrada.contexto;
  return crudo ? { ...leeContexto(crudo, perfil), etapa } : { ...contextoAusente(), etapa };
}

/** Sin contexto no se inventa una etapa: página neutra de `descubre`. */
function etapasDe(entrada: Entrada): Etapa[] {
  const conContexto = entrada.contexto !== undefined || entrada.contextos !== undefined;
  return conContexto ? [...(entrada.etapas ?? ['descubre'])] : ['descubre'];
}

function huecosDe(entrada: Entrada, etapas: readonly Etapa[], perfil: Perfil): string[] {
  return [...new Set(etapas.flatMap((e) => contextoDe(entrada, e, perfil).huecos))];
}

interface DatosSolicitud { entrada: Entrada; mapa?: Mapa; marca?: MarcaResuelta }

class DepartamentoLanding implements Departamento {
  readonly nombre = 'landing';
  private readonly o: OpcionesDepartamento;
  private readonly intentos: number;

  constructor(o: OpcionesDepartamento) {
    this.o = o;
    this.intentos = o.intentosMax ?? 3;
  }

  private perfilDe(inq: Inquilino): Perfil {
    const p = this.o.perfiles.get(inq.funnel.perfil);
    if (!p) throw new Error(`perfil sin declarar: ${inq.funnel.perfil}`);
    return p;
  }

  private tarea(inq: Inquilino, marca: MarcaResuelta, nicho: Nicho | null, etapa: Etapa, entrada: Entrada): TareaNueva {
    const task_id = `lp-${etapa}-${nicho?.slug ?? 'madre'}-${randomUUID().slice(0, 6)}`;
    const funnel = contextoDe(entrada, etapa, this.perfilDe(inq));
    const hermanas = etapa === 'decide' ? [] : inq.nichos.filter((n) => n.slug !== nicho?.slug).map((n) => n.slug);
    const diseno = entrada.diseno ?? 'mosaico';
    this.o.expediente.guardaPedido(inq.slug, task_id, { pagina: nicho ? 'nicho' : 'madre', nicho: nicho?.slug ?? null, etapa, diseno, anuncio: funnel.anuncio ?? entrada.anuncio ?? null, hermanas });
    return {
      task_id, objetivo: `Landing de ${nicho?.nombre ?? 'la página madre'} para ${inq.nombre}, etapa ${etapa}: ${DEFINICIONES[etapa].trabajo}`, criterios_aceptacion: CRITERIOS,
      contexto: { inquilino: inq, marca, nicho: nicho?.slug ?? null, etapa, diseno, funnel }, limites: { intentos_max: this.intentos }, clasificacion: inq.clasificacion,
    };
  }

  /** El mapa aprobado manda: un nicho quitado no se genera y uno renombrado cambia su nombre. */
  private tareas(inq: Inquilino, marca: MarcaResuelta, mapa: Mapa, entrada: Entrada): TareaNueva[] {
    const nichos = inq.nichos.flatMap((n) => {
      const delMapa = mapa.nichos.find((x) => x.slug === n.slug);
      return delMapa ? [{ ...n, nombre: delMapa.nombre }] : [];
    });
    const ajustado: Inquilino = { ...inq, nichos };
    const porNicho = nichos.flatMap((n) => mapa.etapas.map((e) => this.tarea(ajustado, marca, n, e, entrada)));
    return [...(mapa.madre ? [this.tarea(ajustado, marca, null, 'descubre', entrada)] : []), ...porNicho];
  }

  private pasoDeMapa(s: Solicitud, inq: Inquilino, marca: MarcaResuelta, entrada: Entrada): PasoDepartamento {
    const etapas = etapasDe(entrada);
    const mapa = propuestaDeMapa(inq, etapas, huecosDe(entrada, etapas, this.perfilDe(inq)), entrada.madre !== false);
    return { tipo: 'pregunta', fase: 'espera_mapa', pregunta: preguntaDeMapa(mapa), vistaPrevia: mapa, datos: { ...s.datos, entrada, mapa, marca } };
  }

  /** El brief manda sobre el mapa: solo sus nichos, y la madre si la pidió. Sin marca confirmada, rechazo con lo que falta. */
  private pasoDeBrief(s: Solicitud, inq: Inquilino, e: ReturnType<typeof resuelveMarca>, entrada: Entrada, nichos: readonly string[]): PasoDepartamento {
    if (e.estado !== 'confirmada') return { tipo: 'rechazo', motivo: faltaMarca(inq, e.estado) };
    this.o.expediente.guardaMarca(inq.slug, e.marca);
    const etapas = etapasDe(entrada);
    const propuesto = propuestaDeMapa(inq, etapas, huecosDe(entrada, etapas, this.perfilDe(inq)), entrada.madre !== false);
    const mapa: Mapa = { ...propuesto, nichos: propuesto.nichos.filter((n) => nichos.includes(n.slug)) };
    return { tipo: 'tareas', fase: 'en_trio', datos: { ...s.datos, entrada, mapa, marca: e.marca }, tareas: this.tareas(inq, e.marca, mapa, entrada) };
  }

  private pasoDeMarca(s: Solicitud, inq: Inquilino, entrada: Entrada): PasoDepartamento {
    const e = resuelveMarca(inq.marca, this.o.expediente.leeMarca(inq.slug));
    if (entrada.brief) return this.pasoDeBrief(s, inq, e, entrada, entrada.brief.nichos);
    if (e.estado === 'ausente') return { tipo: 'pregunta', fase: 'espera_marca', pregunta: PREGUNTA_MARCA, datos: { entrada } };
    if (e.estado === 'sin_confirmar') return { tipo: 'pregunta', fase: 'espera_si_marca', pregunta: preguntaDeConfirmacion(e.marca), vistaPrevia: vistaPrevia(e.marca), datos: { entrada, marca: e.marca } };
    this.o.expediente.guardaMarca(inq.slug, e.marca);
    return this.pasoDeMapa(s, inq, e.marca, entrada);
  }

  private async capturaDe(e: Entrada, inq: Inquilino): Promise<MarcaResuelta> {
    const c: EntradaMarca = { ...(e.frase ? { frase: e.frase } : {}), ...(e.archivo ? { archivo: e.archivo } : {}) };
    if (!e.liga) return capturaMarca(c, inq);
    if (!this.o.leeSitio) throw new Error('Aquí no puedo abrir ligas. Descríbeme tu marca en una frase, como «verde bosque y crema».');
    return capturaMarca({ html: await this.o.leeSitio(e.liga), url: e.liga }, inq);
  }

  private async pasoCaptura(s: Solicitud, inq: Inquilino, e: Entrada): Promise<PasoDepartamento> {
    const d = s.datos as unknown as DatosSolicitud;
    try {
      const marca = await this.capturaDe(e, inq);
      return { tipo: 'pregunta', fase: 'espera_si_marca', pregunta: preguntaDeConfirmacion(marca), vistaPrevia: vistaPrevia(marca), datos: { ...s.datos, entrada: d.entrada, marca } };
    } catch (err) {
      return { tipo: 'pregunta', fase: 'espera_marca', pregunta: err instanceof Error && err.message.startsWith('Aquí') ? err.message : PREGUNTA_MARCA, datos: s.datos };
    }
  }

  private async pasoSiMarca(s: Solicitud, inq: Inquilino, e: Entrada): Promise<PasoDepartamento> {
    const d = s.datos as unknown as DatosSolicitud;
    if (SI.test(e.respuesta ?? '')) {
      const marca = confirma(d.marca!);
      this.o.expediente.guardaMarca(inq.slug, marca);
      return this.pasoDeMapa(s, inq, marca, d.entrada);
    }
    return this.pasoCaptura(s, inq, { ...e, frase: e.frase ?? e.respuesta });
  }

  private pasoMapa(s: Solicitud, inq: Inquilino, e: Entrada): PasoDepartamento {
    const d = s.datos as unknown as DatosSolicitud;
    const mapa = d.mapa!;
    if (SI.test(e.respuesta ?? '')) return { tipo: 'tareas', fase: 'en_trio', datos: s.datos, tareas: this.tareas(inq, d.marca!, mapa, d.entrada) };
    const corregido = corrigeMapa(mapa, e.respuesta ?? '');
    if (!corregido) return { tipo: 'pregunta', fase: 'espera_mapa', pregunta: `No entendí esa corrección. ${preguntaDeMapa(mapa)}`, vistaPrevia: mapa, datos: s.datos };
    return { tipo: 'pregunta', fase: 'espera_mapa', pregunta: preguntaDeMapa(corregido), vistaPrevia: corregido, datos: { ...s.datos, mapa: corregido } };
  }

  async avanza(s: Solicitud, crudo: Record<string, unknown>): Promise<PasoDepartamento> {
    const inq = this.o.inquilino(s.inquilino);
    if (!inq) return { tipo: 'rechazo', motivo: 'No tengo ese negocio dado de alta.' };
    const r = esquemaEntrada.safeParse(crudo);
    if (!r.success) return { tipo: 'rechazo', motivo: 'La solicitud no trae la forma esperada.' };
    if (s.fase === 'nueva') return this.pasoDeMarca(s, inq, r.data);
    if (s.fase === 'espera_marca') return this.pasoCaptura(s, inq, r.data);
    if (s.fase === 'espera_si_marca') return this.pasoSiMarca(s, inq, r.data);
    if (s.fase === 'espera_mapa') return this.pasoMapa(s, inq, r.data);
    return { tipo: 'rechazo', motivo: 'Esta solicitud ya no espera respuesta.' };
  }
}

export const departamentoLanding = (o: OpcionesDepartamento): Departamento => new DepartamentoLanding(o);
