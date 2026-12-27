/**
 * La evolución del lienzo (spec 022, fase 2; solo laboratorio y solo golfo_norte). La persona corrige una vuelta con
 * su código de razón; sale la cápsula candidata, el trío la juzga en este mismo proceso y el lienzo enseña el veredicto
 * con el radio. Aprobar y activar son de la fase 3: aquí nada cambia la conducta del agente.
 *
 *   - Cada vuelta que responde el agente queda pendiente en memoria, con su huella: la persona la aplica (entra a la
 *     historia como aplicada) o la corrige (entra como no aplicada y cita la cápsula). Un reinicio las olvida.
 *   - La capa del cliente vive FUERA del repo, junto al almacén de versiones. La primera vez se siembra con la historia
 *     del laboratorio (las 30 vueltas de desarrollo de la corrida del 2026-12-27), para que la sombra tenga con qué.
 *   - El gene del repo va sin firma hasta que el laboratorio lo firme: hasta entonces, el Supervisor rechaza.
 *   - Los datos personales se buscan con `anonimiza` de Soporte SAP y los validadores del extractor documental.
 */
import { cpSync, existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  cargaGenes, corrige, DOMINIO_ESTUDIO, huellaVuelta, libroEnArchivos, type Capsula, type Gene, type LibroCapa, type VueltaNueva,
} from '../../../../../tools/estudio-dashboards/dist/evolucion/index.js';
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
const PENDIENTES_MAX = 50;

type Pendiente = Omit<VueltaNueva, 'aplicada'>;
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
    raiz: resolve(/*turbopackIgnore: true*/ ALMACEN, 'trio-evolucion'), genes, dominio: DOMINIO_ESTUDIO, clientes: [CLIENTE], libroDe,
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
      capsula: resumen(capsula), fase: s.fase, rechazo: s.rechazo, estado: fila?.estado ?? null, motivo: fila?.motivo ?? null,
      veredicto: fila?.veredicto?.veredicto ?? null, gates: fila?.veredicto?.gates ?? [],
    },
  };
}
