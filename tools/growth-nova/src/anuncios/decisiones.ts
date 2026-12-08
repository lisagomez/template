/**
 * Decidir una propuesta (PRP-025, fase 5), sin base ni disco: qué se puede decidir, qué se registraría y qué se dice en
 * pantalla. Lo usan `anuncios-decide` y `anuncios-propuestas`, y la vista del laboratorio (fase 7) muestra el mismo seco.
 *
 * Las reglas:
 *  - una propuesta por vez, por su huella exacta, y solo de la última entrega del workspace que se reproduce: lo demás
 *    está superado y no tiene nada que decidir;
 *  - se aprueba o se rechaza solo lo que está para aprobar («actuar»), una vez;
 *  - la decisión va con el escrito del cliente, que cita el id corto de esa propuesta y no dice lo contrario: un escrito
 *    que rechaza no sirve para aprobar (hallazgo H3 del revisor de la fase 8). Se guarda la huella del escrito, nunca su
 *    texto; el motivo de un rechazo o una anulación es un código de una lista cerrada;
 *  - anular es para una orden vigente, sin anular y que el export no muestra aplicada (H4), también por escrito.
 * En pantalla van ids, huellas, códigos y estados: ninguna cifra ni nombre del cliente.
 */
import { MOTIVOS_DE_DECISION } from '../contrato.js';
import type { TipoDePropuesta } from '../cerebro/catalogo.js';
import { ordenDe, type Orden } from '../cerebro/orden.js';
import { ANTES_Y_DESPUES, type EntregaDePropuestas, type Propuesta } from '../cerebro/salida.js';
import { huellaDeBytes } from './lotes.js';

export const DECISIONES = ['aprueba', 'rechaza', 'anula'] as const;
export type AccionDeDecision = (typeof DECISIONES)[number];

/** Una fila de `gn_decisiones`: huellas y códigos, sin contenido. */
export interface DecisionDeLaClinica {
  readonly propuesta: string;
  readonly entrega: string;
  readonly tipo: TipoDePropuesta;
  readonly accion: AccionDeDecision;
  readonly motivo: string | null;
  readonly huellaEscrito: string;
  readonly persona: string;
  readonly confirmadaPor: string;
  readonly cuando: string;
}

/** Una fila de `gn_ordenes`. El contenido es la orden en JSON, o `null` si se vació con su lote. */
export interface OrdenGuardada {
  readonly orden: string;
  readonly propuesta: string;
  readonly lote: string;
  readonly contenido: string | null;
  readonly huellaContenido: string;
  readonly emitidaEn: string;
  readonly venceEn: string;
  readonly borradoEn: string | null;
}

/** La última entrega de propuestas del workspace, re-derivada: su lote ancla y cuándo vence. */
export interface UltimaEntrega {
  readonly entrega: string;
  readonly lote: string;
  readonly venceEn: string;
  readonly propuestas: EntregaDePropuestas;
}

export interface PedidoDeDecision {
  readonly propuesta: string;
  readonly accion: AccionDeDecision;
  readonly motivo: string | null;
  readonly escrito: Uint8Array;
  readonly persona: string;
}

export interface EstadoDelWorkspace {
  readonly ultima: UltimaEntrega | null;
  readonly decisiones: readonly DecisionDeLaClinica[];
  readonly ordenes: readonly OrdenGuardada[];
  readonly ahora: Date;
}

export type PlanDeDecision =
  | { readonly ok: true; readonly id: string; readonly decision: Omit<DecisionDeLaClinica, 'confirmadaPor' | 'cuando'>; readonly orden: Orden | null; readonly anula: string | null; readonly dice: AccionDeDecision | null }
  | { readonly ok: false; readonly codigo: string; readonly texto: string };

const GUIONES = /[‐-―−]/g;

/** Si el escrito cita el id corto: «Apruebo P-3f2a». Sin distinguir mayúsculas ni el tipo de guion; «P-3f2a0» no cita «P-3f2a». */
export function citaElId(escrito: Uint8Array, id: string): boolean {
  const texto = new TextDecoder('utf-8').decode(escrito).replace(GUIONES, '-');
  const hex = /^P-([0-9a-f]+)$/.exec(id)?.[1];
  return hex != null && new RegExp(`(^|[^0-9a-z])p-${hex}(?![0-9a-f])`, 'i').test(texto);
}

/** Las palabras con que un escrito decide, sin acentos. Una negación de aprobar («no la aprobamos») cuenta como rechazo. */
const DICE: readonly (readonly [AccionDeDecision, RegExp])[] = [
  ['rechaza', /\bno\s+(?:[a-z]+\s+){0,2}?(?:aprob|aprueb|autoriz)[a-z]*|\brechaz[a-z]*/],
  ['anula', /\b(?:anul|cancel)[a-z]*/],
  ['aprueba', /\b(?:aprob|aprueb|autoriz)[a-z]*/],
];
const SIN_ACENTOS = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ID_CORTO = /(^|[^0-9a-z])p-[0-9a-f]{4,16}(?![0-9a-f])/g;

/**
 * Qué dice el escrito sobre el id corto: el tramo que le toca es el de su oración, desde el id anterior (o el inicio)
 * hasta el siguiente. Entre dos ids, lo que va antes de la primera coma o «y» es del anterior («P-3f2a apruebo, P-91c0
 * rechazo») y el resto, del siguiente («Apruebo P-3f2a y rechazo P-91c0»). `null` si no dice ninguna de las tres, y
 * `'varias'` si dice más de una: un escrito así no decide por nadie.
 */
export function loQueDice(escrito: Uint8Array, id: string): AccionDeDecision | 'varias' | null {
  const texto = SIN_ACENTOS(new TextDecoder('utf-8').decode(escrito).replace(GUIONES, '-'));
  const propio = id.toLowerCase();
  const tramos: string[] = [];
  for (const oracion of texto.split(/[.;!?\n]+/)) {
    const ids = [...oracion.matchAll(ID_CORTO)].map((m) => ({ id: m[0].slice(m[1]!.length), desde: m.index! + m[1]!.length }));
    ids.forEach((x, i) => {
      if (x.id !== propio) return;
      const antes = oracion.slice(i === 0 ? 0 : ids[i - 1]!.desde + ids[i - 1]!.id.length, x.desde);
      const despues = oracion.slice(x.desde + x.id.length, i + 1 < ids.length ? ids[i + 1]!.desde : oracion.length);
      // sin coma ni «y» entre dos ids, lo de en medio es del siguiente: «Apruebo P-3f2a rechazo P-91c0»
      const corte = (t: string) => t.search(/,|\sy\s|\se\s/);
      const suyoAntes = i === 0 || corte(antes) < 0 ? antes : antes.slice(corte(antes));
      const suyoDespues = i + 1 === ids.length ? despues : corte(despues) < 0 ? '' : despues.slice(0, corte(despues));
      tramos.push(`${suyoAntes} ${suyoDespues}`);
    });
  }
  const dice = new Set<AccionDeDecision>();
  for (let t of tramos) {
    for (const [accion, re] of DICE) {
      if (re.test(t)) dice.add(accion);
      t = t.replace(new RegExp(re.source, 'g'), ' '); // «no la aprobamos» ya contó como rechazo: no cuenta otra vez como aprobación
    }
  }
  return dice.size === 0 ? null : dice.size > 1 ? 'varias' : [...dice][0]!;
}

/** Un escrito que dice otra cosa (o varias) sobre esa propuesta no sirve para decidirla. */
function escritoContrario(p: PedidoDeDecision, id: string): PlanDeDecision | null {
  const dice = loQueDice(p.escrito, id);
  if (dice == null || dice === p.accion) return null;
  return dice === 'varias'
    ? no('escrito-ambiguo', `el escrito dice más de una cosa sobre ${id}: la decisión va con un escrito que la diga sin ambigüedad`)
    : no('escrito-contrario', `el escrito ${dice} ${id}, no lo ${p.accion}: la decisión va con lo que escribió el cliente`);
}

const no = (codigo: string, texto: string): PlanDeDecision => ({ ok: false, codigo, texto });

function motivoInvalido(accion: AccionDeDecision, motivo: string | null): PlanDeDecision | null {
  if (accion === 'aprueba') return motivo == null ? null : no('motivo-de-mas', 'aprobar no lleva motivo');
  const lista: readonly string[] = MOTIVOS_DE_DECISION[accion];
  return motivo != null && lista.includes(motivo) ? null : no('motivo-invalido', `${accion === 'rechaza' ? 'rechazar' : 'anular'} lleva --motivo de la lista cerrada: ${lista.join(', ')}`);
}

const decidida = (ds: readonly DecisionDeLaClinica[], propuesta: string) => ds.find((d) => d.propuesta === propuesta && d.accion !== 'anula') ?? null;

/** Aprobar o rechazar: una propuesta «actuar» de la última entrega, sin decidir, con el escrito que la cita. */
function planDeAprobacion(p: PedidoDeDecision, e: EstadoDelWorkspace): PlanDeDecision {
  if (!e.ultima) return no('sin-entrega', 'no hay una entrega de propuestas en este workspace: nada que decidir');
  if (Date.parse(e.ultima.venceEn) <= e.ahora.getTime()) return no('lote-vencido', `el lote de la última entrega (${e.ultima.lote}) venció: se borra, y con el export nuevo se piden las propuestas otra vez`);
  const x: Propuesta | undefined = e.ultima.propuestas.propuestas.find((y) => y.huella === p.propuesta);
  if (!x) return no('superada', `la propuesta no está en la última entrega (${e.ultima.entrega}): está superada, o no es de este workspace. Nada que decidir`);
  if (x.semaforo !== 'actuar') return no('no-se-aprueba', `${x.id} está en «${x.semaforo}»: solo se decide lo que está para aprobar`);
  const antes = decidida(e.decisiones, x.huella);
  if (antes) return no('ya-decidida', `${x.id} ya se decidió (${antes.accion}): una decisión no se cambia ni se repite`);
  if (!citaElId(p.escrito, x.id)) return no('escrito-no-cita', `el escrito no cita ${x.id}: la decisión va con el escrito del cliente que nombra esa propuesta`);
  const contrario = escritoContrario(p, x.id);
  if (contrario) return contrario;
  return {
    ok: true, id: x.id, anula: null, orden: p.accion === 'aprueba' ? ordenDe(x) : null, dice: loQueDice(p.escrito, x.id) as AccionDeDecision | null,
    decision: { propuesta: x.huella, entrega: e.ultima.entrega, tipo: x.tipo, accion: p.accion, motivo: p.motivo, huellaEscrito: huellaDeBytes(p.escrito), persona: p.persona },
  };
}

/**
 * Anular: la orden vigente y sin anular de una propuesta aprobada, con el escrito que cita su id. Si la última entrega
 * ya la ve aplicada en el export, no se anula: anularla escondería lo que dio, y deshacerla en Meta es otra orden (H4).
 */
function planDeAnulacion(p: PedidoDeDecision, e: EstadoDelWorkspace): PlanDeDecision {
  const o = e.ordenes.find((y) => y.propuesta === p.propuesta);
  const aprobada = e.decisiones.find((d) => d.propuesta === p.propuesta && d.accion === 'aprueba');
  if (!o || !aprobada || o.contenido == null || o.borradoEn != null || Date.parse(o.venceEn) <= e.ahora.getTime()) {
    return no('sin-orden', 'esa propuesta no tiene una orden vigente que anular');
  }
  if (e.decisiones.some((d) => d.propuesta === p.propuesta && d.accion === 'anula')) return no('ya-anulada', `la orden ${o.orden} ya se anuló`);
  const id = (JSON.parse(o.contenido) as { id: string }).id;
  if (e.ultima?.propuestas.seguimiento.some((s) => s.orden === o.orden && s.aplicada === 'si')) {
    return no('orden-aplicada', `la orden ${o.orden} ya se ve aplicada en el export: no se anula; su seguimiento sigue hasta que vence con su lote`);
  }
  if (!citaElId(p.escrito, id)) return no('escrito-no-cita', `el escrito no cita ${id}: anular va con el escrito del cliente que nombra esa propuesta`);
  const contrario = escritoContrario(p, id);
  if (contrario) return contrario;
  return {
    ok: true, id, anula: o.orden, orden: null, dice: loQueDice(p.escrito, id) as AccionDeDecision | null,
    decision: { propuesta: p.propuesta, entrega: aprobada.entrega, tipo: aprobada.tipo, accion: 'anula', motivo: p.motivo, huellaEscrito: huellaDeBytes(p.escrito), persona: p.persona },
  };
}

/** Qué se registraría con este pedido, o por qué no. Puro: lo mismo da en seco que al aplicar. */
export function planDeDecision(p: PedidoDeDecision, e: EstadoDelWorkspace): PlanDeDecision {
  const m = motivoInvalido(p.accion, p.motivo);
  if (m) return m;
  return p.accion === 'anula' ? planDeAnulacion(p, e) : planDeAprobacion(p, e);
}

const VERBO = { aprueba: ['aprobaría', 'Aprobada'], rechaza: ['rechazaría', 'Rechazada'], anula: ['anularía la orden de', 'Anulada la orden de'] } as const;

/** Las líneas de un plan: las mismas en seco y al aplicar, con ids, huellas y códigos. */
function lineas(plan: Extract<PlanDeDecision, { ok: true }>): string[] {
  const d = plan.decision;
  return [
    `  propuesta ${d.propuesta}`,
    `  entrega   ${d.entrega}`,
    `  escrito   ${d.huellaEscrito} (cita ${plan.id}${plan.dice ? ` y dice: ${plan.dice}` : '; no dice si aprueba, rechaza o anula: léalo antes de confirmar'})`,
    ...(d.motivo ? [`  motivo    ${d.motivo}`] : []),
    ...(plan.anula ? [`  orden     ${plan.anula}: deja de estar abierta; el cerebro vuelve a poder proponer sobre su objeto`] : []),
    ...(plan.orden ? [`  orden     ${plan.orden.orden}, en modo manual, a la carpeta del workspace${plan.orden.rf77 ? ' · RF-77: sube un presupuesto' : ''}`] : []),
  ];
}

/** El seco de `anuncios-decide`: qué se registraría y cómo aplicarlo. */
export function secoDe(plan: Extract<PlanDeDecision, { ok: true }>, espacio: string): string {
  const d = plan.decision;
  return [`EN SECO: ${d.persona} ${VERBO[d.accion][0]} ${plan.id} (${d.tipo}) en ${espacio}.`, ...lineas(plan), 'Para registrarla: --aplicar --confirmada-por <persona>.'].join('\n');
}

/** Lo que dice `anuncios-decide` al aplicar. */
export function aplicadaDe(plan: Extract<PlanDeDecision, { ok: true }>, confirmadaPor: string, ruta: string | null): string {
  const d = plan.decision;
  return [`${VERBO[d.accion][1]} ${plan.id} (${d.tipo}), confirmada por ${confirmadaPor}.`, ...lineas(plan), ...(ruta ? [`  ruta      ${ruta}`] : [])].join('\n');
}

/** En qué está una orden guardada, a la hora dada. */
export function estadoDeOrden(o: OrdenGuardada, ds: readonly DecisionDeLaClinica[], ahora: Date): 'vigente' | 'anulada' | 'vencida' | 'vaciada' {
  if (o.contenido == null || o.borradoEn != null) return 'vaciada';
  if (ds.some((d) => d.propuesta === o.propuesta && d.accion === 'anula')) return 'anulada';
  return Date.parse(o.venceEn) > ahora.getTime() ? 'vigente' : 'vencida';
}

/** Lo decidido de una propuesta, a la hora dada: lo comparten `anuncios-propuestas` y la vista del laboratorio (fase 7). */
export type EstadoDePropuesta =
  | { readonly es: 'sin_decidir' | 'no_se_aprueba' }
  | { readonly es: 'rechazada'; readonly motivo: string | null }
  | { readonly es: 'aprobada'; readonly orden: string | null; readonly estadoDeLaOrden: ReturnType<typeof estadoDeOrden> | null };

export function estadoDePropuesta(p: Propuesta, ds: readonly DecisionDeLaClinica[], os: readonly OrdenGuardada[], ahora: Date): EstadoDePropuesta {
  const d = decidida(ds, p.huella);
  if (!d) return { es: p.semaforo === 'actuar' ? 'sin_decidir' : 'no_se_aprueba' };
  if (d.accion === 'rechaza') return { es: 'rechazada', motivo: d.motivo };
  const o = os.find((x) => x.propuesta === p.huella);
  return { es: 'aprobada', orden: o?.orden ?? null, estadoDeLaOrden: o ? estadoDeOrden(o, ds, ahora) : null };
}

/** El estado en una línea, en códigos: «sin decidir», «rechazada (motivo)», «aprobada · orden O-… vigente». */
export function textoDeEstado(e: EstadoDePropuesta): string {
  switch (e.es) {
    case 'sin_decidir': return 'sin decidir';
    case 'no_se_aprueba': return 'no se aprueba';
    case 'rechazada': return `rechazada (${e.motivo})`;
    case 'aprobada': return `aprobada · orden ${e.orden ?? '?'} ${e.estadoDeLaOrden ?? ''}`.trim();
  }
}

/**
 * `anuncios-propuestas`: cada propuesta con su id, semáforo, tipo, huella, banderas y lo decidido; y las órdenes, con su
 * seguimiento en la última entrega (si se ve aplicada y el resultado frente a su regla, en códigos). Sin cifras.
 */
export function lineasDePropuestas(espacio: string, u: UltimaEntrega, ds: readonly DecisionDeLaClinica[], os: readonly OrdenGuardada[], ahora: Date): string[] {
  const estado = (p: Propuesta): string => textoDeEstado(estadoDePropuesta(p, ds, os, ahora));
  const tipoDe = (propuesta: string) => ds.find((d) => d.propuesta === propuesta)?.tipo ?? '?';
  const sigue = (orden: string) => {
    const x = u.propuestas.seguimiento.find((s) => s.orden === orden);
    return x ? `  · aplicada: ${x.aplicada} · regla: ${x.resultado}` : '';
  };
  return [
    `Propuestas de ${espacio}, de la última entrega (${u.entrega}; catálogo ${u.propuestas.catalogo.huella}):`,
    ...u.propuestas.propuestas.map((p) => `  ${p.id}  ${p.semaforo.padEnd(7)}  ${p.tipo.padEnd(21)}  ${p.huella}  [${p.banderas.join(', ')}]  ${estado(p)}`),
    ...(os.length ? ['Órdenes del workspace:', ...os.map((o) => `  ${o.orden}  ${tipoDe(o.propuesta).padEnd(21)}  ${o.propuesta}  ${estadoDeOrden(o, ds, ahora)}${sigue(o.orden)}`)] : []),
    'Decidir una: anuncios-decide --propuesta <huella> --decision aprueba|rechaza|anula --escrito <archivo> --persona <id>. El detalle de cada una está en el paquete.',
  ];
}

/**
 * El mensaje para la clínica (pregunta 8): una línea por propuesta para aprobar, con su id corto, y cómo contestar; y lo
 * aprobado antes, con su seguimiento. Va en el paquete, en la carpeta del workspace; la agencia lo manda a mano por su
 * canal. Nunca un «Sí» a todo.
 */
export function mensajeDeLaEntrega(e: EntregaDePropuestas): string {
  const actuar = e.propuestas.filter((p) => p.semaforo === 'actuar');
  const vigilar = e.propuestas.filter((p) => p.semaforo === 'vigilar');
  const seguimiento = e.seguimiento.length
    ? ['Lo que ya aprobó:', ...e.seguimiento.map((x) => `• ${x.id} (orden ${x.orden}): ${x.comoSeSabe} ${x.texto}`), ANTES_Y_DESPUES]
    : [];
  if (!actuar.length) return [`Semana del ${e.semana}: esta semana no hay nada para aprobar. ${e.propuestas.map((p) => p.accion).join(' ')}`, ...seguimiento].join('\n');
  return [
    `Semana del ${e.semana}: ${actuar.length === 1 ? 'una propuesta' : `${actuar.length} propuestas`} para aprobar, una por una.`,
    ...actuar.map((p) => `• ${p.id}: ${p.accion}${p.efecto ? ` ${p.efecto.texto}` : ''}`),
    ...(vigilar.length ? ['Para vigilar (no se aprueban todavía):', ...vigilar.map((p) => `• ${p.id}: ${p.accion}`)] : []),
    `Conteste una por una: «Apruebo ${actuar[0]!.id}» o «Rechazo ${actuar[0]!.id}» y por qué. Nada se aplica en Meta desde aquí: lo aprobado le llega como una orden con los pasos para el Administrador de anuncios.`,
    ...seguimiento,
  ].join('\n');
}
