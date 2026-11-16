/**
 * Carga los eventos de un calendario (el de vencimientos y pagos que elija el laboratorio) como una tabla del Oráculo,
 * `tabla_agenda_<calendario>`, con cuatro columnas: `fecha_inicio`, `fecha_fin`, `titulo` y `descripcion`. Nada más:
 * ni invitados, ni organizador, ni lugar, ni enlaces de reunión. El motor la cruza con las facturas en PPD.
 *
 * Solo lee (`calendar events`). Es **fuente externa**: un evento puede venir de una invitación ajena.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { AlmacenSqliteLocal } from '../almacen/sqlite-local.ts';
import { conCarpetaTemporal, ejecutorGog, type EjecutaGog } from './gog.ts';
import { ingestarCarpetaEmpresa, type ReporteIngestaCarpeta } from './ingestar-carpeta.ts';

export interface ReporteAgenda {
  calendario: string;
  desde: string;
  hasta: string;
  eventos: number;
  reporteIngesta: ReporteIngestaCarpeta;
}

/** Un calendario por su ID (`…@group.calendar.google.com`) o por su nombre. Sin guion inicial: se leería como opción. */
const CALENDARIO = /^[\p{L}\p{N}_][\p{L}\p{N} _.@&-]{0,119}$/u;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

interface FechaGoogle { date?: string; dateTime?: string }
interface Evento { summary?: string; description?: string; start?: FechaGoogle; end?: FechaGoogle; status?: string }

const dia = (desplazamiento: number) => new Date(Date.now() + desplazamiento * 86_400_000).toISOString().slice(0, 10);
const celda = (x: string | undefined) => `"${(x ?? '').replace(/[\r\n]+/g, ' ').replace(/"/g, '""').trim()}"`;
const fechaDe = (f: FechaGoogle | undefined) => f?.dateTime ?? f?.date ?? '';

/** El nombre de la tabla: `agenda_` y el calendario en minúsculas, sin acentos ni signos. */
export function archivoDeAgenda(calendario: string): string {
  const base = calendario.split('@')[0]!.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '_');
  return `agenda_${base.replace(/^_+|_+$/g, '').slice(0, 40) || 'calendario'}.csv`;
}

/** Que el calendario exista en la cuenta, por su nombre o por su ID; devuelve el nombre tal como lo tiene Google. */
export function calendarioExistente(gog: EjecutaGog, calendario: string): string {
  if (!CALENDARIO.test(calendario)) throw new Error(`«${calendario}» no es el nombre ni el ID de un calendario`);
  const r = JSON.parse(gog(['calendar', 'calendars', '--json', '--results-only', '--no-input'])) as { id: string; summary?: string }[] | { calendars?: { id: string; summary?: string }[] };
  const todos = Array.isArray(r) ? r : (r.calendars ?? []);
  const c = todos.find((x) => x.id === calendario || x.summary?.toLowerCase() === calendario.toLowerCase());
  if (!c) throw new Error(`No existe el calendario «${calendario}» en la cuenta`);
  return c.summary ?? c.id;
}

/** Baja los eventos del calendario entre dos fechas (por defecto, de un año atrás a un año adelante) y los ingiere. */
export function ingestarAgenda(almacen: AlmacenSqliteLocal, calendario: string, desde = dia(-365), hasta = dia(365), gog: EjecutaGog = ejecutorGog()): ReporteAgenda {
  if (!CALENDARIO.test(calendario)) throw new Error(`«${calendario}» no es el nombre ni el ID de un calendario`);
  if (!FECHA.test(desde) || !FECHA.test(hasta) || desde > hasta) throw new Error('Las fechas van como AAAA-MM-DD, y «desde» antes de «hasta»');
  const r = JSON.parse(gog(['calendar', 'events', '--cal', calendario, '--from', desde, '--to', hasta, '--all-pages', '--max', '250', '--json', '--no-input'])) as { events?: Evento[] };
  const eventos = (r.events ?? []).filter((e) => e.status !== 'cancelled');
  return conCarpetaTemporal((temporal) => {
    const filas = eventos.map((e) => [fechaDe(e.start), fechaDe(e.end), e.summary, e.description].map(celda).join(','));
    const archivo = archivoDeAgenda(calendario);
    writeFileSync(join(temporal, archivo), ['fecha_inicio,fecha_fin,titulo,descripcion', ...filas].join('\n') + '\n');
    // La cita lleva el archivo: la tabla toma su nombre de ahí (`tabla_agenda_<calendario>`, la que cruza el motor).
    const etiquetaOrigen = (ruta: string) => (ruta === temporal ? `agenda://${calendario}` : `agenda://${calendario}/${archivo}`);
    const reporteIngesta = ingestarCarpetaEmpresa(almacen, temporal, undefined, { etiquetaOrigen, fuenteExterna: true });
    return { calendario, desde, hasta, eventos: eventos.length, reporteIngesta };
  });
}
