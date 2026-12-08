/**
 * La vista del laboratorio del cerebro de anuncios (PRP-025, fase 7), sin React ni Next: una clínica dental sintética que
 * avanza semana a semana por el mismo camino que la skill.
 *
 *   los tres lotes de la semana (`preparaLote` y `carga`) → `growth-nova.anuncios_propuestas` en proceso (el mismo
 *   manejador que sirve el A2A, con su supervisor y su registro de entregas) → el tablero, desde las lecturas que la
 *   entrega cita por su huella → decidir una por una con `planDeDecision`: el mismo seco que `anuncios-decide`, y la
 *   misma escritura (`decide`) al confirmar.
 *
 * Solo clínicas sintéticas: cada una nace aquí con un inquilino ficticio, y la vista rechaza uno real antes que la skill.
 * Usa su propio almacén (en memoria en la app), nunca el del CLI: PGlite admite un proceso por carpeta.
 *
 * El tiempo de la vista es el de la clínica: la semana n se mira el lunes siguiente a mediodía, como en el lazo de la
 * fase 6. Se decide solo en el presente (la última semana a la que se llegó); las anteriores se miran con lo que existía
 * entonces. Lo que la clínica hace en Meta no lo hace el sistema: la vista lo simula a pedido del laboratorio, desde el
 * lunes de la semana en curso, y el export siguiente lo muestra.
 */
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { esReal } from '../a2a/anuncios.js';
import { manejadorPropuestas } from '../a2a/propuestas.js';
import {
  aplicadaDe, DECISIONES, estadoDeOrden, estadoDePropuesta, mensajeDeLaEntrega, planDeDecision, secoDe,
  type DecisionDeLaClinica, type EstadoDePropuesta, type OrdenGuardada, type PlanDeDecision, type UltimaEntrega,
} from '../anuncios/decisiones.js';
import { preparaLote } from '../anuncios/lotes.js';
import { lecturasDeLotes, lotesPorTipo, SKILL_PROPUESTAS } from '../anuncios/propuestas.js';
import { cargaCatalogo, type Catalogo } from '../cerebro/catalogo.js';
import type { Orden } from '../cerebro/orden.js';
import { esquemaEntregaDePropuestas, type EntregaDePropuestas, type Seguimiento } from '../cerebro/salida.js';
import { huella } from '../comun/huella.js';
import { rutaDesde } from '../comun/ruta.js';
import { MOTIVOS_DE_DECISION } from '../contrato.js';
import { ambitoDe, esquemaInquilinoGrowth, InquilinoDesconocido, type Ambito, type InquilinoGrowth, type RegistroDeInquilinos } from '../marca/inquilinos.js';
import type { AlmacenDeAnuncios } from '../pglite/almacen.js';
import { CAMPANAS_CLINICA, clinicaPlantada, entradasDeClinica, type Cambio, type CampanaPlantada } from '../sinteticos/clinica-dental.js';
import { ID_DE_PERSONA, SOLO_FICTICIOS } from './cerebro-cli.js';
import { lunesDeLaSemana, plantaDe } from './lazo-cerebro.js';
import { LecturaSinRastro, tableroDe, type Tablero } from './tablero-cerebro.js';

/** Las semanas que se miran: la 4 trae cuatro semanas de export, como el lazo; la 16, cuatro meses. */
export const SEMANAS_DE_LA_VISTA = { desde: 4, hasta: 16 } as const;
/** La clínica que abre la vista: con la semilla 2 sale el caso entero del prototipo (fase 2), el anuncio cansado incluido. */
export const CLINICA_DEL_PROTOTIPO = 2;
/** Quién decide en la vista: la clínica sintética escribe, el laboratorio confirma. Ids, no nombres. */
export const PERSONAS_DE_LA_VISTA = { clinica: 'clinica-sintetica', laboratorio: 'laboratorio' } as const;
const PLAZO_DIAS = 30;
const AGENCIA = 'laboratorio-cerebro';
const PLANTILLA = rutaDesde(import.meta.url, '../../datos/inquilinos/agencia-lumbre.json');

type Almacen = Pick<AlmacenDeAnuncios, 'carga' | 'leeVarios' | 'ordenesAbiertas' | 'anota' | 'ultimaDePropuestas' | 'decisiones' | 'ordenes' | 'decide'>;

export interface Rechazo { readonly ok: false; readonly codigo: string; readonly texto: string }
const no = (codigo: string, texto: string): Rechazo => ({ ok: false, codigo, texto });

/** Lo que pide la página para decidir: validado aquí, con zod, venga de donde venga. */
export const esquemaPedido = z.strictObject({
  semilla: z.number().int().min(1).max(99_999),
  semana: z.number().int(),
  propuesta: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  accion: z.enum(DECISIONES),
  motivo: z.string().regex(/^[a-z_]+$/).nullable(),
  escrito: z.string().min(1).max(2_000),
  persona: z.string().regex(ID_DE_PERSONA),
});
export type PedidoDeLaVista = z.output<typeof esquemaPedido>;

export interface OrdenDeLaVista {
  readonly orden: string;
  readonly propuesta: string;
  readonly id: string | null;
  readonly tipo: string;
  readonly objeto: string | null;
  readonly estado: ReturnType<typeof estadoDeOrden>;
  readonly emitidaEn: string;
  readonly venceEn: string;
  readonly donde: Orden['donde'] | null;
  readonly pasos: readonly string[];
  readonly rf77: boolean;
  readonly regla: string | null;
  /** La semana con cuyo export se revisa su regla. */
  readonly revisaCon: string | null;
  /** Si la clínica sintética la aplicó en su Meta simulado, y desde qué día. */
  readonly simulada: string | null;
  /** Si el export puede mostrarla: lo que no se ve en él (un estudio, una prueba, la medición) no se simula. */
  readonly seSimula: boolean;
  readonly seguimiento: Seguimiento | null;
}

export interface SemanaDeLaVista {
  readonly ok: true;
  readonly clinica: { readonly semilla: number; readonly espacio: string; readonly generacion: number };
  readonly semana: {
    readonly n: number; readonly lunes: string; readonly presente: number; readonly soloLectura: boolean; readonly ahora: string;
    readonly semanas: readonly { readonly n: number; readonly lunes: string }[];
  };
  readonly entrega: { readonly id: string; readonly huellaResultado: string };
  readonly propuestas: EntregaDePropuestas;
  readonly estados: Readonly<Record<string, EstadoDePropuesta>>;
  readonly ordenes: readonly OrdenDeLaVista[];
  readonly mensaje: string;
  readonly tablero: Tablero;
  /** La etiqueta de cada id del export (anuncio, conjunto y campaña), para leer las propuestas. */
  readonly nombres: Readonly<Record<string, string>>;
  readonly motivos: typeof MOTIVOS_DE_DECISION;
  readonly personas: typeof PERSONAS_DE_LA_VISTA;
  /** Lo que hay que recordar de esta semana: la columna derecha de la vista. */
  readonly recordatorios: readonly Recordatorio[];
}

/** Lo que la vista recuerda: qué decidir, qué falta aplicar, cuándo se revisa cada orden, qué dio y cuándo vence. */
export type Recordatorio =
  | { readonly que: 'decidir'; readonly id: string; readonly tipo: string }
  | { readonly que: 'aplicar'; readonly orden: string; readonly id: string | null; readonly tipo: string }
  | { readonly que: 'revisar'; readonly orden: string; readonly id: string | null; readonly semana: string }
  | { readonly que: 'resultado'; readonly orden: string; readonly id: string; readonly resultado: Seguimiento['resultado']; readonly aplicada: Seguimiento['aplicada'] }
  | { readonly que: 'vence'; readonly orden: string; readonly id: string | null; readonly dia: string };

/**
 * Los recordatorios de una semana, en el orden en que se atienden. Solo de lo que hay en ella: las propuestas para
 * aprobar sin decidir, y de cada orden vigente, si la clínica todavía no la aplica (donde el export puede mostrarlo),
 * cuándo se revisa o qué dio, y cuándo vence con su lote.
 */
export function recordatoriosDe(e: EntregaDePropuestas, estados: Readonly<Record<string, EstadoDePropuesta>>, ordenes: readonly OrdenDeLaVista[]): Recordatorio[] {
  const vigentes = ordenes.filter((o) => o.estado === 'vigente');
  const medido = (r: Seguimiento['resultado']) => r === 'se_sostiene' || r === 'refutada' || r === 'no_concluyente';
  return [
    ...e.propuestas.filter((p) => p.semaforo === 'actuar' && estados[p.huella]?.es === 'sin_decidir').map((p): Recordatorio => ({ que: 'decidir', id: p.id, tipo: p.tipo })),
    ...vigentes.filter((o) => o.seSimula && !o.simulada).map((o): Recordatorio => ({ que: 'aplicar', orden: o.orden, id: o.id, tipo: o.tipo })),
    ...vigentes.flatMap((o): Recordatorio[] => {
      const x = o.seguimiento;
      if (x && medido(x.resultado)) return [{ que: 'resultado', orden: o.orden, id: x.id, resultado: x.resultado, aplicada: x.aplicada }];
      return o.revisaCon ? [{ que: 'revisar', orden: o.orden, id: o.id, semana: o.revisaCon }] : [];
    }),
    ...vigentes.map((o): Recordatorio => ({ que: 'vence', orden: o.orden, id: o.id, dia: o.venceEn.slice(0, 10) })),
  ];
}

interface Clinica {
  readonly semilla: number;
  readonly generacion: number;
  readonly ambito: Ambito;
  presente: number;
  readonly aplicadas: { readonly orden: string; readonly desde: string; readonly cambios: readonly Cambio[] }[];
  readonly lotes: Map<string, string[]>;
}

/** La semana n se mira el lunes siguiente a mediodía, como en el lazo. */
export const ahoraDe = (n: number): Date => new Date(Date.parse(lunesDeLaSemana(n + 1)) + 12 * 3600e3);

/** El inquilino ficticio de una clínica de la vista, sobre la marca del inquilino ficticio del repo. */
export function inquilinoSintetico(espacio: string): unknown {
  const t = JSON.parse(readFileSync(PLANTILLA, 'utf8')) as Record<string, unknown>;
  return {
    ...t, _comentario: 'Inquilino FICTICIO de la vista del laboratorio del cerebro: una clínica dental sintética.',
    id: espacio, agencia: AGENCIA, nombre: 'Laboratorio del cerebro de anuncios (ficticio)', ficticio: true,
    cliente: { id: `cl-${espacio}`, nombre: 'Clínica dental sintética', ficticio: true },
  };
}

function registro(): RegistroDeInquilinos & { agrega(x: unknown): InquilinoGrowth } {
  const mapa = new Map<string, InquilinoGrowth>();
  return {
    agrega: (x) => { const i = esquemaInquilinoGrowth.parse(x); mapa.set(i.id, i); return i; },
    de: (id) => { const i = mapa.get(id); if (!i) throw new InquilinoDesconocido(id); return i; },
    ids: () => [...mapa.keys()].sort(),
  };
}

export interface OpcionesDeLaVista {
  /** El inquilino de cada clínica nueva. Se inyecta solo para que una prueba demuestre que uno real se rechaza. */
  readonly inquilino?: (espacio: string) => unknown;
  readonly catalogo?: Catalogo;
  readonly campanas?: readonly CampanaPlantada[];
}

export class VistaDelCerebro {
  private readonly almacen: Almacen;
  private readonly inquilinos = registro();
  private readonly clinicas = new Map<number, Clinica>();
  private readonly nuevo: (espacio: string) => unknown;
  private readonly catalogo: Catalogo;
  private readonly campanas: readonly CampanaPlantada[];
  private cola: Promise<unknown> = Promise.resolve();

  constructor(almacen: Almacen, o: OpcionesDeLaVista = {}) {
    this.almacen = almacen;
    this.nuevo = o.inquilino ?? inquilinoSintetico;
    this.catalogo = o.catalogo ?? cargaCatalogo();
    this.campanas = o.campanas ?? CAMPANAS_CLINICA;
  }

  /** Una cosa a la vez: dos pedidos a la vez cargarían los mismos lotes dos veces. */
  private enFila<T>(f: () => Promise<T>): Promise<T> {
    const r = this.cola.then(f, f);
    this.cola = r.catch(() => undefined);
    return r;
  }

  /** La semana a la que llegó la clínica de esa semilla: la primera, si no se ha abierto. */
  presente(semilla: number): number {
    return this.clinicas.get(semilla)?.presente ?? SEMANAS_DE_LA_VISTA.desde;
  }

  /** La semana n de la clínica de esa semilla: la entrega de ahora, el tablero, lo decidido y las órdenes. */
  semana(semilla: number, n: number): Promise<SemanaDeLaVista | Rechazo> {
    return this.enFila(() => this.mira(semilla, n));
  }

  /** El seco: qué se registraría con el pedido, o por qué no. No escribe nada. */
  seco(pedido: unknown): Promise<{ readonly ok: true; readonly texto: string } | Rechazo> {
    return this.enFila(async () => {
      const x = await this.planea(pedido);
      return x.ok ? { ok: true, texto: secoDe(x.plan, x.c.ambito.espacio) } : x;
    });
  }

  /** Confirma el pedido: la decisión y, si aprueba, su orden, con la misma escritura que `anuncios-decide --aplicar`. */
  aplica(pedido: unknown, confirmadaPor: string): Promise<{ readonly ok: true; readonly texto: string } | Rechazo> {
    return this.enFila(async () => {
      if (!ID_DE_PERSONA.test(confirmadaPor)) return no('persona-invalida', 'quien confirma es un id (letras, números, punto o guion), no un nombre');
      const x = await this.planea(pedido);
      if (!x.ok) return x;
      const orden = x.plan.orden && x.u ? { orden: x.plan.orden.orden, contenido: JSON.stringify(x.plan.orden), lote: x.u.lote, venceEn: x.u.venceEn } : null;
      await this.almacen.decide(x.c.ambito, { ...x.plan.decision, confirmadaPor, cuando: x.ahora.toISOString() }, orden);
      return { ok: true, texto: aplicadaDe(x.plan, confirmadaPor, null) };
    });
  }

  /** La clínica sintética aplica una orden vigente en su Meta, desde el lunes de la semana en curso. */
  simulaAplicada(semilla: number, orden: string): Promise<{ readonly ok: true; readonly texto: string } | Rechazo> {
    return this.enFila(async () => {
      const c = this.clinicas.get(semilla);
      if (!c) return no('sin-clinica', 'esa clínica no se ha abierto');
      const ahora = ahoraDe(c.presente);
      const o = (await this.almacen.ordenes(c.ambito)).find((x) => x.orden === orden);
      const ds = await this.almacen.decisiones(c.ambito);
      if (!o || o.contenido == null || estadoDeOrden(o, ds, ahora) !== 'vigente') return no('sin-orden', `${orden} no es una orden vigente`);
      if (c.aplicadas.some((x) => x.orden === orden)) return no('ya-aplicada', `la clínica ya aplicó ${orden}`);
      const desde = lunesDeLaSemana(c.presente + 1);
      const cambios = plantaDe(JSON.parse(o.contenido) as Orden, { decision: 'aprueba', aplica: true }, desde, this.campanas) ?? [];
      if (!cambios.length) return no('no-se-simula', 'el export de Meta no muestra esta orden (un estudio, una prueba o la medición): no hay nada que simular en él');
      c.aplicadas.push({ orden, desde, cambios });
      return { ok: true, texto: `La clínica sintética aplicó ${orden} desde el ${desde}. El export de la semana siguiente lo muestra.` };
    });
  }

  /** Empieza la clínica de cero: otro workspace, sin decisiones ni órdenes (la base no borra nada). */
  reinicia(semilla: number): Promise<{ readonly ok: true } | Rechazo> {
    return this.enFila(async () => {
      if (!Number.isInteger(semilla) || semilla < 1 || semilla > 99_999) return no('clinica-invalida', 'la clínica es una semilla entera');
      this.abre(semilla, (this.clinicas.get(semilla)?.generacion ?? 0) + 1);
      return { ok: true };
    });
  }

  private abre(semilla: number, generacion: number): Clinica {
    const i = this.inquilinos.agrega(this.nuevo(`clinica-sintetica-${semilla}-${generacion}`));
    const c: Clinica = { semilla, generacion, ambito: ambitoDe(i), presente: SEMANAS_DE_LA_VISTA.desde, aplicadas: [], lotes: new Map() };
    this.clinicas.set(semilla, c);
    return c;
  }

  /** La clínica de la semilla, o por qué no: solo una ficticia, y la vista lo comprueba antes que la skill. */
  private clinica(semilla: number): Clinica | Rechazo {
    if (!Number.isInteger(semilla) || semilla < 1 || semilla > 99_999) return no('clinica-invalida', 'la clínica es una semilla entera');
    const c = this.clinicas.get(semilla) ?? this.abre(semilla, 1);
    return esReal(this.inquilinos.de(c.ambito.espacio)) ? no('solo-ficticios', SOLO_FICTICIOS) : c;
  }

  private async mira(semilla: number, n: number): Promise<SemanaDeLaVista | Rechazo> {
    const c = this.clinica(semilla);
    if ('ok' in c) return c;
    if (!Number.isInteger(n) || n < SEMANAS_DE_LA_VISTA.desde || n > SEMANAS_DE_LA_VISTA.hasta) {
      return no('semana-invalida', `la semana va de la ${SEMANAS_DE_LA_VISTA.desde} a la ${SEMANAS_DE_LA_VISTA.hasta}`);
    }
    if (n > c.presente) c.presente = n;
    const ahora = ahoraDe(n);
    const ids = await this.lotes(c, n, ahora);
    const r = await manejadorPropuestas(this.almacen, this.inquilinos, undefined, { catalogo: this.catalogo, ahora: () => ahora })({
      inquilino: c.ambito.espacio, skill: SKILL_PROPUESTAS, datos: { lotes: ids }, taskId: randomUUID(), contextId: randomUUID(), persona: true,
    });
    const [propuestas, meta] = r.artefactos ?? [];
    if (r.estado !== 'completada' || !propuestas || !meta) return no(`skill-${r.estado}`, r.motivo ?? 'la skill no respondió');
    const e = esquemaEntregaDePropuestas.parse(propuestas.datos);
    const m = meta.datos as { entrega: string; huellaResultado: string };
    return this.arma(c, n, ahora, ids, e, m);
  }

  private async arma(c: Clinica, n: number, ahora: Date, ids: readonly string[], e: EntregaDePropuestas, m: { entrega: string; huellaResultado: string }): Promise<SemanaDeLaVista | Rechazo> {
    const porTipo = lotesPorTipo(await this.almacen.leeVarios(c.ambito, ids));
    if (typeof porTipo === 'string') return no('lotes', `los lotes de la semana no sirven: ${porTipo}`);
    const l = lecturasDeLotes(porTipo);
    const nombres: Record<string, string> = Object.fromEntries([
      ...this.campanas.flatMap((x) => [[x.id, x.nombre], [x.conjunto, x.nombre]] as const),
      ...(l.semanas ?? []).map((f) => [f.anuncio, f.nombre] as const),
    ]);
    let tablero: Tablero;
    try { tablero = tableroDe(l, e, this.catalogo, nombres); } catch (x) {
      if (x instanceof LecturaSinRastro) return no('sin-rastro', x.message);
      throw x;
    }
    const ds = (await this.almacen.decisiones(c.ambito)).filter((d) => Date.parse(d.cuando) <= ahora.getTime());
    const os = (await this.almacen.ordenes(c.ambito)).filter((o) => Date.parse(o.emitidaEn) <= ahora.getTime());
    const semanas = Array.from({ length: Math.min(c.presente + 1, SEMANAS_DE_LA_VISTA.hasta) - SEMANAS_DE_LA_VISTA.desde + 1 }, (_, i) => SEMANAS_DE_LA_VISTA.desde + i)
      .map((k) => ({ n: k, lunes: lunesDeLaSemana(k) }));
    const estados = Object.fromEntries(e.propuestas.map((p) => [p.huella, estadoDePropuesta(p, ds, os, ahora)]));
    const ordenes = os.map((o) => this.ordenDeLaVista(c, o, ds, e, ahora));
    return {
      ok: true,
      clinica: { semilla: c.semilla, espacio: c.ambito.espacio, generacion: c.generacion },
      semana: { n, lunes: lunesDeLaSemana(n), presente: c.presente, soloLectura: n !== c.presente, ahora: ahora.toISOString(), semanas },
      entrega: { id: m.entrega, huellaResultado: m.huellaResultado },
      propuestas: e,
      estados, ordenes, recordatorios: recordatoriosDe(e, estados, ordenes),
      mensaje: mensajeDeLaEntrega(e), tablero, nombres, motivos: MOTIVOS_DE_DECISION, personas: PERSONAS_DE_LA_VISTA,
    };
  }

  private ordenDeLaVista(c: Clinica, o: OrdenGuardada, ds: readonly DecisionDeLaClinica[], e: EntregaDePropuestas, ahora: Date): OrdenDeLaVista {
    const x = o.contenido == null ? null : (JSON.parse(o.contenido) as Orden);
    const simulada = c.aplicadas.find((y) => y.orden === o.orden && y.desde <= ahora.toISOString().slice(0, 10));
    return {
      orden: o.orden, propuesta: o.propuesta, id: x?.id ?? null, tipo: x?.tipo ?? ds.find((d) => d.propuesta === o.propuesta)?.tipo ?? '?',
      objeto: x?.objeto.id ?? null, estado: estadoDeOrden(o, ds, ahora), emitidaEn: o.emitidaEn, venceEn: o.venceEn,
      donde: x?.donde ?? null, pasos: x?.pasos ?? [], rf77: x?.rf77 ?? false, regla: x?.refutacion.texto ?? null, revisaCon: x?.refutacion.revisaConSemana ?? null,
      simulada: simulada?.desde ?? null,
      seSimula: x != null && (plantaDe(x, { decision: 'aprueba', aplica: true }, '2000-01-03', this.campanas) ?? []).length > 0,
      seguimiento: e.seguimiento.find((s) => s.orden === o.orden) ?? null,
    };
  }

  /** Los tres lotes de la semana, cargados una vez por cada conjunto de cambios que ya rigen en ella. */
  private async lotes(c: Clinica, n: number, ahora: Date): Promise<string[]> {
    const fin = lunesDeLaSemana(n + 1);
    const cambios = c.aplicadas.flatMap((x) => x.cambios).filter((x) => x.desde < fin);
    const k = `${n}|${huella(cambios)}`;
    const ya = c.lotes.get(k);
    if (ya) return ya;
    const e = entradasDeClinica(clinicaPlantada({ semilla: c.semilla, semanas: n, cambios, campanas: this.campanas }), { ahora, plazoDias: PLAZO_DIAS });
    const ids: string[] = [];
    for (const x of [e.semanas, e.clinica, e.embudo]) {
      const lote = preparaLote(x);
      await this.almacen.carga(c.ambito, lote);
      ids.push(lote.lote);
    }
    c.lotes.set(k, ids);
    return ids;
  }

  /** El plan de un pedido en el presente de su clínica, tras pedir otra vez sus propuestas: la última entrega es la de ahora. */
  private async planea(crudo: unknown): Promise<{ readonly ok: true; readonly c: Clinica; readonly plan: Extract<PlanDeDecision, { ok: true }>; readonly u: UltimaEntrega | null; readonly ahora: Date } | Rechazo> {
    const v = esquemaPedido.safeParse(crudo);
    if (!v.success) return no('pedido-invalido', v.error.issues.map((i) => `${i.path.join('.') || 'raíz'}: ${i.message}`).join('; '));
    const p = v.data;
    const c = this.clinicas.get(p.semilla);
    if (!c) return no('sin-clinica', 'esa clínica no se ha abierto');
    if (p.semana !== c.presente) return no('solo-el-presente', `solo se decide en la semana presente (la del ${lunesDeLaSemana(c.presente)}): las anteriores se miran, no se deciden`);
    const s = await this.mira(p.semilla, c.presente);
    if (!s.ok) return s;
    const ahora = ahoraDe(c.presente);
    // Anular no exige la última entrega, pero la lee: si el export ya muestra aplicada la orden, no se anula (H4).
    const x = await this.almacen.ultimaDePropuestas(c.ambito, this.catalogo);
    const u: UltimaEntrega | null = x?.reproduccion.propuestas ? { entrega: x.entrega.entrega, lote: x.entrega.lote, venceEn: x.venceEn, propuestas: x.reproduccion.propuestas } : null;
    if (!u && p.accion !== 'anula') return no('no-se-reproduce', 'la última entrega no se reproduce: lo que no se reproduce no se decide');
    const plan = planDeDecision(
      { propuesta: p.propuesta, accion: p.accion, motivo: p.motivo, escrito: new TextEncoder().encode(p.escrito), persona: p.persona },
      { ultima: u, decisiones: await this.almacen.decisiones(c.ambito), ordenes: await this.almacen.ordenes(c.ambito), ahora },
    );
    return plan.ok ? { ok: true, c, plan, u, ahora } : no(plan.codigo, plan.texto);
  }
}
