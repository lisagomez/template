/**
 * La evolución del lienzo (spec 022, fases 2 y 3; solo laboratorio y solo golfo_norte). La persona corrige una vuelta
 * con su código de razón; sale la cápsula candidata, el trío la juzga en este mismo proceso y el lienzo enseña el
 * veredicto con el radio. Si pasó, una persona la aprueba sobre su huella y se activa: desde ahí, cada vuelta del
 * agente pasa por la capa vigente (`ajustaPlan`), y revertirla devuelve la conducta de antes.
 *
 *   - Cada vuelta que responde el agente queda pendiente en memoria, con su huella: la persona la aplica (entra a la
 *     historia como aplicada) o la corrige (entra como no aplicada y cita la cápsula). Un reinicio las olvida.
 *   - La capa del cliente vive FUERA del repo, junto al almacén de versiones. La primera vez se siembra con la historia
 *     del laboratorio (las 30 vueltas de desarrollo de la corrida del 2026-12-27), para que la sombra tenga con qué.
 *   - Solo cambia la conducta lo que tiene su gene firmado (el laboratorio firmó `sustituye-metrica@1` el 2026-12-27).
 *   - La estrategia la declara el cliente en su capa (`estrategia.json`); sin archivo es `balanced`. La leen el trío al
 *     proponer y el activador al activar (fase 4).
 *   - Quien aprueba y revierte en el laboratorio es un seudónimo fijo: el lienzo no autentica a nadie, y la credencial
 *     de quien aprueba es una duda abierta de la spec. El trío vive en memoria: un reinicio olvida sus tareas, y una
 *     cápsula que pasó y no se aprobó hay que corregirla otra vez. El libro de la capa sí queda.
 *   - Los datos personales se buscan con `anonimiza` de Soporte SAP y los validadores del extractor documental.
 */
import { cpSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  capaVigente, cargaGenes, corrige, DOMINIO_ESTUDIO, estrategiaDe, estrategiaDeclarada, huellaVuelta, libroEnArchivos, type CapaEstudio, type Capsula, type Gene, type LibroCapa, type VueltaNueva,
} from '../../../../../tools/estudio-dashboards/dist/evolucion/index.js';
import { apruebaYActiva, revierte } from '../../../../../tools/estudio-dashboards/dist/evolucion/trio/activa.js';
import { detectorDePersonales } from '../../../../../tools/estudio-dashboards/dist/evolucion/trio/chequeos.js';
import { inquilinoDe } from '../../../../../tools/estudio-dashboards/dist/evolucion/trio/departamento.js';
import { armaTrioEvolucion, type TrioEvolucion } from '../../../../../tools/estudio-dashboards/dist/evolucion/trio/laboratorio.js';
import type { Pregunta } from '../../../../../tools/estudio-dashboards/dist/index.js';
import { anonimiza } from '../../../../../tools/soporte-sap/dist/anonimiza.js';
import { validaCurp, validaNss, validaRfc } from '../../../../../tools/extractor-documental/dist/identificadores-mx.js';
import { ALMACEN, CAPA_META, TABLEROS, runtime } from './runtime';

const HERRAMIENTA = resolve(/*turbopackIgnore: true*/ process.cwd(), 'tools', 'estudio-dashboards');
const CLIENTE = 'golfo_norte';
const REGION = 'local';
const AUTOR = 'persona-laboratorio';
const APRUEBA = 'admin-laboratorio';
const PENDIENTES_MAX = 50;

type Pendiente = Omit<VueltaNueva, 'aplicada'>;

const capaDe = (cliente: string) => ({ raiz: resolve(/*turbopackIgnore: true*/ ALMACEN, 'capa'), region: REGION, cliente });
/** Lo que declaró el cliente en su capa; lo valida quien lo use (RF-10, RF-20). */
const estrategiaDelCliente = (cliente: string = CLIENTE): unknown => estrategiaDeclarada(capaDe(cliente));
const pendientes = new Map<string, Pendiente>();

/** Guarda la vuelta que acaba de responder el agente y devuelve su huella. */
export function pendiente(v: Pendiente): string {
  const huella = huellaVuelta(v);
  pendientes.set(huella, v);
  while (pendientes.size > PENDIENTES_MAX) pendientes.delete(pendientes.keys().next().value!);
  return huella;
}

interface Evolucion { readonly libro: LibroCapa; readonly genes: Map<string, Gene>; readonly trio: TrioEvolucion }
let instancia: Promise<Evolucion> | null = null;

async function arma(): Promise<Evolucion> {
  const rt = await runtime();
  const capas = resolve(/*turbopackIgnore: true*/ ALMACEN, 'capa');
  const historia = resolve(/*turbopackIgnore: true*/ capas, REGION, CLIENTE, 'evolucion', 'historia.jsonl');
  if (!existsSync(/*turbopackIgnore: true*/ historia)) cpSync(/*turbopackIgnore: true*/ resolve(/*turbopackIgnore: true*/ HERRAMIENTA, 'laboratorio', 'capa'), capas, { recursive: true });
  const genes = cargaGenes(resolve(/*turbopackIgnore: true*/ HERRAMIENTA, 'genes'), DOMINIO_ESTUDIO);
  const libroDe = (cliente: string) => libroEnArchivos({ raiz: capas, region: REGION, cliente });
  const preguntas = (JSON.parse(readFileSync(/*turbopackIgnore: true*/ resolve(/*turbopackIgnore: true*/ HERRAMIENTA, 'evaluacion', 'set-referencia-v3.json'), 'utf8')) as { preguntas: Pregunta[] }).preguntas;
  const detecta = detectorDePersonales((t) => anonimiza(t, { rfc: (x) => validaRfc(x), curp: validaCurp, nss: validaNss }));
  const trio = armaTrioEvolucion({
    raiz: resolve(/*turbopackIgnore: true*/ ALMACEN, 'trio-evolucion'), genes, dominio: DOMINIO_ESTUDIO, clientes: [CLIENTE], libroDe, estrategiaDe: estrategiaDelCliente,
    referenciaDe: () => ({
      cat: rt.ctx.consultor.catalogo, preguntas, detectaPersonales: detecta, topeAdmin: null, alertas: [],
      tableros: TABLEROS.map((t) => ({ id: t, tablero: rt.ctx.tablerosBase![t] as unknown })),
    }),
  });
  return { libro: libroDe(CLIENTE), genes, trio };
}

function evolucion(): Promise<Evolucion> {
  instancia ??= arma().catch((e) => { instancia = null; throw e; });
  return instancia;
}

/** La persona aplicó la vuelta tal cual: entra a la historia como aplicada. */
export async function aplicada(huella: string): Promise<void> {
  const v = pendientes.get(huella);
  if (!v || CAPA_META) return;
  pendientes.delete(huella);
  await (await evolucion()).libro.agregaVuelta({ ...v, aplicada: true });
}

export interface Correccion { readonly vuelta: string; readonly razon: string; readonly de?: string; readonly a?: string; readonly termino?: string }

const resumen = (c: Capsula) => ({ id: c.id, gene: c.gene, razon: c.razon, entidad: c.entidad, activable: c.activable, parametros: c.parametros });

/** Corrige una vuelta pendiente, propone la cápsula y espera el veredicto del Supervisor (milisegundos: no hay modelo). */
export async function corrigeVuelta(k: Correccion): Promise<{ status: number; cuerpo: unknown }> {
  if (CAPA_META) return { status: 409, cuerpo: { error: 'la evolución del laboratorio es de golfo_norte' } };
  const v = pendientes.get(k.vuelta);
  if (!v) return { status: 404, cuerpo: { error: 'esa vuelta ya no está pendiente: vuelve a pedirla' } };
  const ev = await evolucion();
  const rt = await runtime();
  const { capsula } = await corrige(ev.libro, ev.genes, DOMINIO_ESTUDIO, rt.ctx.consultor.catalogo, {
    cliente: CLIENTE, vuelta: v, razon: k.razon, autor: AUTOR, ...(k.de ? { de: k.de } : {}), ...(k.a ? { a: k.a } : {}), ...(k.termino ? { termino: k.termino } : {}),
  });
  pendientes.delete(k.vuelta);
  const s = await ev.trio.propone(capsula);
  await ev.trio.orq.quietas();
  const taskId = s.tareas[0]?.task_id;
  const fila = taskId ? await ev.trio.orq.lee(inquilinoDe(CLIENTE), taskId) : null;
  if (taskId) await ev.trio.asienta(capsula, taskId);
  return {
    status: 200,
    cuerpo: {
      capsula: resumen(capsula), fase: s.fase, rechazo: s.rechazo, pregunta: s.pregunta, estado: fila?.estado ?? null, motivo: fila?.motivo ?? null,
      veredicto: fila?.veredicto?.veredicto ?? null, gates: fila?.veredicto?.gates ?? [],
      tarea: fila?.estado === 'aprobada' ? fila.task_id : null, huella: fila?.estado === 'aprobada' ? fila.huella : null,
    },
  };
}

/** La capa vigente de golfo_norte, la que pasa por cada vuelta del agente. Fuera de golfo_norte no hay capa. */
export async function capaDeLaVuelta(): Promise<CapaEstudio | null> {
  if (CAPA_META) return null;
  const [ev, rt] = [await evolucion(), await runtime()];
  return capaVigente(ev.libro, { genes: ev.genes, cat: rt.ctx.consultor.catalogo });
}

export interface EstadoCapa { readonly version: number; readonly estrategia: 'balanced' | 'harden' | 'inválida'; readonly activas: readonly { readonly id: string; readonly gene: string | null; readonly entidad: string | null; readonly termino: string | null }[] }

function estrategiaVigente(): EstadoCapa['estrategia'] {
  try { return estrategiaDe(estrategiaDelCliente()); } catch { return 'inválida'; }
}

export async function estadoCapa(): Promise<EstadoCapa | null> {
  const capa = await capaDeLaVuelta();
  return capa && { version: capa.version, estrategia: estrategiaVigente(), activas: capa.cliente.map((c) => ({ id: c.id, gene: c.gene, entidad: c.entidad, termino: c.parametros['termino'] ?? null })) };
}

/** Una persona aprueba la cápsula que vio, sobre la huella que juzgó el Supervisor, y se activa (RF-15, RF-17). */
export async function apruebaCapsula(k: { readonly capsula: string; readonly tarea: string; readonly huella: string }): Promise<{ status: number; cuerpo: unknown }> {
  if (CAPA_META) return { status: 409, cuerpo: { error: 'la evolución del laboratorio es de golfo_norte' } };
  const ev = await evolucion();
  const r = await apruebaYActiva({ trio: ev.trio, libro: ev.libro, genes: ev.genes, dominio: DOMINIO_ESTUDIO, estrategia: estrategiaDelCliente() }, k.tarea, k.huella, APRUEBA, k.capsula);
  return { status: 200, cuerpo: { ok: r.ok, ...(r.ok ? { version: r.version } : { motivo: r.motivo }), capsula: k.capsula, capa: await estadoCapa() } };
}

/** Revierte una cápsula activa: otra versión de la capa, sin borrar nada (RF-16). */
export async function revierteCapsula(capsula: string): Promise<{ status: number; cuerpo: unknown }> {
  if (CAPA_META) return { status: 409, cuerpo: { error: 'la evolución del laboratorio es de golfo_norte' } };
  const r = await revierte({ libro: (await evolucion()).libro }, capsula, APRUEBA);
  return { status: 200, cuerpo: { ...r, capsula, capa: await estadoCapa() } };
}
