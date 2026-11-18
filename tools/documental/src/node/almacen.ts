/**
 * Almacén local del estudio (fuera del repo): tareas, credenciales y aprobaciones.
 * - Las credenciales se guardan por la huella de su secreto; el secreto se muestra una vez y nunca se guarda.
 * - Las aprobaciones son un registro solo-agregar; solo una credencial de PERSONA decide, y sobre la huella exacta.
 * - Ningún rol de servicio ni agente tiene camino para escribir una aprobación (el método lo rechaza).
 */
import { randomBytes } from 'node:crypto';
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { decide, type Aprobacion, type Rol } from '../gobierno.js';
import { cambiaEstado, marcaPaso, nuevaTarea, type Estacion, type EstadoEstacion, type EstadoTarea, type Tarea } from '../tareas.js';
import { escribeJson, huella, leeJsonSiExiste } from './archivos.js';
import { huellaActualDelPaquete } from './huella-paquete.js';

export interface Credencial { readonly nombre: string; readonly rol: Rol; readonly creada: string; readonly revocada?: string }

export interface Almacen {
  readonly base: string;
  creaCredencial(nombre: string, rol: Rol): Promise<{ secreto: string; huella: string }>;
  revoca(huellaSecreto: string): Promise<void>;
  quien(secreto: string | null | undefined): Promise<(Credencial & { huella: string }) | null>;
  creaTarea(id: string, contexto: string, encargo: unknown, solicitante: string): Promise<Tarea>;
  lee(id: string): Promise<Tarea | null>;
  guarda(t: Tarea): Promise<void>;
  paso(id: string, estacion: Estacion, estado: EstadoEstacion, nota?: string): Promise<Tarea>;
  estado(id: string, estado: EstadoTarea, mensaje?: string, extra?: Partial<Pick<Tarea, 'huellaPaquete' | 'artefactos'>>): Promise<Tarea>;
  carpetaDe(id: string): string;
  aprueba(secreto: string, tarea: string, huellaVista: string, decision: Aprobacion['decision'], motivo?: string): Promise<Aprobacion>;
  aprobaciones(tarea: string): Promise<Aprobacion[]>;
}

const ahora = () => new Date().toISOString();
const valido = (id: string) => /^[A-Za-z0-9_-]{6,80}$/.test(id);

export function creaAlmacen(base: string): Almacen {
  const rutaCred = join(/*turbopackIgnore: true*/ base, 'credenciales.json');
  const rutaAprob = join(/*turbopackIgnore: true*/ base, 'aprobaciones.jsonl');
  const rutaTarea = (id: string) => { if (!valido(id)) throw new Error('id de tarea inválido'); return join(/*turbopackIgnore: true*/ base, 'tareas', `${id}.json`); };
  const credenciales = async () => (await leeJsonSiExiste<Record<string, Credencial>>(rutaCred)) ?? {};
  const a: Almacen = {
    base,
    async creaCredencial(nombre, rol) {
      const secreto = `doc_${rol === 'persona' ? 'pe' : 'ag'}_${randomBytes(32).toString('base64url')}`;
      const h = huella(secreto);
      await escribeJson(rutaCred, { ...(await credenciales()), [h]: { nombre, rol, creada: ahora() } });
      return { secreto, huella: h };
    },
    async revoca(h) {
      const c = await credenciales();
      if (c[h]) await escribeJson(rutaCred, { ...c, [h]: { ...c[h], revocada: ahora() } });
    },
    async quien(secreto) {
      if (!secreto) return null;
      const h = huella(secreto);
      const c = (await credenciales())[h];
      return c && !c.revocada ? { ...c, huella: h } : null;
    },
    async creaTarea(id, contexto, encargo, solicitante) {
      const t = nuevaTarea(id, contexto, encargo, solicitante, ahora());
      await escribeJson(rutaTarea(id), t);
      return t;
    },
    lee: (id) => leeJsonSiExiste<Tarea>(rutaTarea(id)),
    guarda: (t) => escribeJson(rutaTarea(t.id), t),
    async paso(id, estacion, estado, nota) {
      const t = await a.lee(id);
      if (!t) throw new Error(`no existe la tarea ${id}`);
      const n = marcaPaso(t, estacion, estado, ahora(), nota);
      await a.guarda(n);
      return n;
    },
    async estado(id, estado, mensaje, extra = {}) {
      const t = await a.lee(id);
      if (!t) throw new Error(`no existe la tarea ${id}`);
      const n = { ...cambiaEstado(t, estado, ahora(), mensaje), ...extra };
      await a.guarda(n);
      return n;
    },
    carpetaDe: (id) => { if (!valido(id)) throw new Error('id de tarea inválido'); return join(/*turbopackIgnore: true*/ base, 'producciones', id); },
    async aprueba(secreto, tarea, huellaVista, decision, motivo) {
      const c = await a.quien(secreto);
      if (!c) throw new Error('credencial inválida o revocada');
      const t = await a.lee(tarea);
      if (!t || t.estado !== 'input-required') throw new Error('la tarea no está esperando una aprobación');
      const actual = await huellaActualDelPaquete(join(a.carpetaDe(tarea), 'paquete'));
      const ap = decide(c.rol, c.nombre, tarea, huellaVista, actual, decision, ahora(), motivo);
      await mkdir(base, { recursive: true });
      await appendFile(rutaAprob, `${JSON.stringify(ap)}\n`);
      await a.estado(tarea, decision === 'aprobado' ? 'completed' : 'rejected', decision === 'aprobado' ? `aprobado por ${c.nombre}` : `rechazado por ${c.nombre}${motivo ? `: ${motivo}` : ''}`);
      return ap;
    },
    async aprobaciones(tarea) {
      const texto = await readFile(rutaAprob, 'utf8').catch(() => '');
      return texto.split('\n').filter(Boolean).map((l) => JSON.parse(l) as Aprobacion).filter((x) => x.tarea === tarea);
    },
  };
  return a;
}
