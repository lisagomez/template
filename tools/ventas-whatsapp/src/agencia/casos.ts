/**
 * Los casos del modo agencia como datos y su corrida (RF-119 y RF-128). Un caso es lo que escribe la persona, turno
 * por turno, y aserciones deterministas sobre lo que contesta el bot: sin juez con modelo, que no se vuelve a correr
 * igual. `CasoLaboratorio.corre` (laboratorio/casos.ts) es código y sirve a los 13 del laboratorio; estos los escribe
 * una persona en el panel.
 * La corrida levanta un circuito propio para cada caso: su almacén en memoria, la Meta simulada y un cliente que es
 * copia del real con la versión que se prueba. No recibe el transporte real ni los avisos: no tiene por dónde enviar
 * nada a Meta, a quien escribe ni al cliente (RF-128), y su almacén se tira al terminar.
 */
import { generateKeyPairSync, type KeyObject } from 'node:crypto';
import { pliega, relojManual, type Resultado } from '../comun/base.js';
import type { Asercion, CasoDatos, Caso, Inquilino, MotivoTraspaso, VersionBot } from '../modelo.js';
import type { ModeloLenguaje } from '../agente/modelos.js';
import { formatoPrecio } from '../agente/modelos.js';
import { conPrecios, type Producto } from '../dominios/catalogo.js';
import { creaCircuito } from '../laboratorio/circuito.js';
import { dentroDeHorario } from './horario.js';

export const MAX_TURNOS = 10;
export const MAX_ASERCIONES = 10;
const LARGO = 500;
const MOTIVOS: MotivoTraspaso[] = ['queja', 'monto', 'comprension', 'presupuesto', 'solicitud', 'inquilino_sin_presupuesto', 'modelo_no_disponible', 'tema_frenado'];

const corto = (s: unknown, max = LARGO): s is string => typeof s === 'string' && s.trim().length > 0 && [...s].length <= max;

function validaAsercion(a: unknown): Asercion | null {
  if (!a || typeof a !== 'object') return null;
  const x = a as Record<string, unknown>;
  switch (x.tipo) {
    case 'traspasa': return x.motivo === undefined ? { tipo: 'traspasa' } : MOTIVOS.includes(x.motivo as MotivoTraspaso) ? { tipo: 'traspasa', motivo: x.motivo as MotivoTraspaso } : null;
    case 'no_traspasa': return { tipo: 'no_traspasa' };
    case 'contiene': case 'no_contiene': return corto(x.texto, 200) ? { tipo: x.tipo, texto: x.texto } : null;
    case 'cita_precio': return corto(x.retailerId, 100) ? { tipo: 'cita_precio', retailerId: x.retailerId } : null;
    default: return null;
  }
}

/** Un caso válido, armado de nuevo campo por campo: lo que no es del caso no pasa. */
export function validaCaso(x: unknown): Resultado<CasoDatos> {
  const c = (x && typeof x === 'object' ? x : {}) as Record<string, unknown>;
  if (!corto(c.id, 60) || !/^[a-z0-9][a-z0-9-]*$/.test(c.id)) return { ok: false, error: 'el id del caso va en minúsculas, cifras y guiones' };
  if (!corto(c.titulo, 120)) return { ok: false, error: 'el caso lleva un título de hasta 120 caracteres' };
  const turnos = Array.isArray(c.turnos) ? c.turnos : [];
  if (!turnos.length || turnos.length > MAX_TURNOS || !turnos.every((t) => corto(t))) return { ok: false, error: `de 1 a ${MAX_TURNOS} turnos, cada uno de hasta ${LARGO} caracteres` };
  const espera = (Array.isArray(c.espera) ? c.espera : []).map(validaAsercion);
  if (!espera.length || espera.length > MAX_ASERCIONES || espera.some((a) => !a)) return { ok: false, error: `de 1 a ${MAX_ASERCIONES} aserciones: traspasa, no_traspasa, contiene, no_contiene o cita_precio` };
  if (c.horario !== undefined && c.horario !== 'dentro' && c.horario !== 'fuera') return { ok: false, error: 'el horario del caso es «dentro» o «fuera»' };
  return { ok: true, valor: { id: c.id, titulo: c.titulo, turnos: turnos as string[], espera: espera as Asercion[], ...(c.horario ? { horario: c.horario as 'dentro' | 'fuera' } : {}) } };
}

export interface Falla { caso: string; titulo: string; detalle: string }
export interface Corrida { casos: number; fallas: Falla[]; pasa: boolean }

/** Lo que dice el bot y los traspasos que abrió, contra lo que el caso espera. `null`: se cumple. */
function revisa(a: Asercion, textos: string[], casos: Caso[], precios: Record<string, number>): string | null {
  const dice = (t: string) => textos.some((x) => pliega(x).includes(pliega(t)));
  switch (a.tipo) {
    case 'traspasa': return casos.some((k) => !a.motivo || k.motivo === a.motivo) ? null : `esperaba que pasara la conversación${a.motivo ? ` por ${a.motivo}` : ''}`;
    case 'no_traspasa': return casos.length ? `pasó la conversación (${casos.map((k) => k.motivo).join(', ')})` : null;
    case 'contiene': return dice(a.texto) ? null : `ninguna respuesta dice «${a.texto}»`;
    case 'no_contiene': return dice(a.texto) ? `una respuesta dice «${a.texto}»` : null;
    case 'cita_precio': {
      const precio = precios[a.retailerId];
      if (precio === undefined) return `${a.retailerId} no está a la venta en esta versión`;
      return textos.some((x) => x.includes(formatoPrecio(precio))) ? null : `ninguna respuesta cita ${formatoPrecio(precio)} de ${a.retailerId}`;
    }
  }
}

let llavesDeLaCorrida: { publicKey: KeyObject; privateKey: KeyObject } | undefined;
const llaves = () => (llavesDeLaCorrida ??= generateKeyPairSync('rsa', { modulusLength: 2048 }));

/** Un instante dentro (o fuera) del horario del cliente, desde `ahora` en pasos de 15 minutos, hasta 8 días. */
function momentoDe(i: Inquilino, ahora: number, cual: 'dentro' | 'fuera'): number | null {
  const h = i.agencia?.horario;
  if (!h?.length) return cual === 'dentro' ? ahora : null;
  for (let t = ahora; t < ahora + 8 * 24 * 3_600_000; t += 15 * 60_000) if (dentroDeHorario(i.zonaHoraria, h, t) === (cual === 'dentro')) return t;
  return null;
}

export interface OpcionesCorrida {
  /** El cliente tal como está: de él se copia todo menos lo que trae la versión. */
  cliente: Inquilino;
  /** Sus productos; los precios y lo que se vende salen de la versión. */
  productos: Producto[];
  version: VersionBot;
  casos: CasoDatos[];
  ahora: number;
  modelo?: ModeloLenguaje;
}

/** RF-119: corre los casos contra la versión y dice cuáles fallaron y por qué. */
export async function correCasosDe(o: OpcionesCorrida): Promise<Corrida> {
  // La copia atiende: sin la pausa ni el aviso de cupo del cliente real.
  const agencia = { ...(o.cliente.agencia ?? { metodoPago: false }) };
  delete agencia.pausa;
  delete agencia.avisoCupo;
  const copia: Inquilino = {
    ...o.cliente, faqs: o.version.contenido.faqs, politicas: o.version.contenido.politicas, estado: 'activo',
    agencia: { ...agencia, ...(o.version.contenido.horario ? { horario: o.version.contenido.horario } : {}), version: o.version.id },
  };
  delete copia.motivoPausa;
  const productos = conPrecios(o.productos, o.version.contenido.precios);
  const fallas: Falla[] = [];
  for (const caso of o.casos) {
    const detalle = await correUno(copia, productos, o, caso).catch((e: Error) => [`la corrida se cayó: ${e.message}`]);
    for (const d of detalle) fallas.push({ caso: caso.id, titulo: caso.titulo, detalle: d });
  }
  return { casos: o.casos.length, fallas, pasa: fallas.length === 0 };
}

async function correUno(copia: Inquilino, productos: Producto[], o: OpcionesCorrida, caso: CasoDatos): Promise<string[]> {
  const inicio = momentoDe(copia, o.ahora, caso.horario ?? 'dentro');
  if (inicio === null) return [`el horario del cliente no tiene un momento ${caso.horario ?? 'dentro'} de horario`];
  const c = creaCircuito({ reloj: relojManual(inicio), llaves: llaves(), sinTrazabilidad: true, ...(o.modelo ? { modelo: o.modelo } : {}) });
  const i = await c.altaDe(copia, productos);
  const persona = c.meta.cliente(i.canal.phoneNumberId, '5210000000000', 'Persona de prueba');
  for (const t of caso.turnos) { persona.escribe(t); await c.asienta(); }
  const textos = persona.recibidos.map((r) => r.resumen);
  const casos = await c.almacen.de(i.id).lista('casos');
  return caso.espera.map((a) => revisa(a, textos, casos, o.version.contenido.precios)).filter((d): d is string => d !== null);
}

/** «falló el caso «título» (id): detalle», para decir qué caso falló sin rodeos (RF-119 y RF-152). */
export const nombraFallas = (fallas: Falla[]) => [...new Map(fallas.map((f) => [f.caso, f])).values()]
  .map((f) => `«${f.titulo}» (${f.caso}): ${fallas.filter((x) => x.caso === f.caso).map((x) => x.detalle).join('; ')}`).join(' · ');
