/**
 * El comando de estado (lazo `l-estado`): de SOLO LECTURA y sin red. Lee del disco local el registro,
 * el libro y el último latido del vigilante que dejó el conductor; no enseña clips, miniaturas ni
 * nombres de archivo (no rompe la ceguera) y no llama a nada que cobre.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { FilaGasto } from '../../trio/dist/index.js';
import { tomas, type ArchivoEscenas, type ArchivoMotores } from './escenas.js';
import type { Leido } from './registro.js';
import { AVISO_USD, SUPUESTO_SIN_DATO_USD, TOPE_USD, gastadoConocido, gastadoParaTope, proyeccionDe } from './tope.js';
import { claveToma, type Toma } from './tipos.js';

export interface Latido { readonly cuando: string | null; readonly leido: string }
export const RUTA_LATIDO = (dirEstado: string) => join(dirEstado, 'latido.json');

export function leeLatido(dirEstado: string): Latido | null {
  const r = RUTA_LATIDO(dirEstado);
  return existsSync(r) ? (JSON.parse(readFileSync(r, 'utf8')) as Latido) : null;
}

export interface EntradaEstado {
  readonly escenas: ArchivoEscenas;
  readonly motores: ArchivoMotores;
  readonly leido: Leido;
  readonly filas: readonly FilaGasto[];
  readonly latido: Latido | null;
  readonly ahora: number;
  readonly estimados: Readonly<Record<string, number>>;
}

function porEscena(todas: readonly Toma[], cerradas: ReadonlyMap<string, string>): string[] {
  const grupos = [...new Set(todas.map((t) => `${t.escena}-${t.formato}`))];
  return grupos.map((g) => {
    const de = todas.filter((t) => `${t.escena}-${t.formato}` === g);
    const marcas = de.map((t) => `${t.motor}:${cerradas.get(claveToma(t)) ?? 'pendiente'}`);
    return `  ${g}  ${de.filter((t) => cerradas.has(claveToma(t))).length}/${de.length}  ${marcas.join('  ')}`;
  });
}

function ultimosFallos(l: Leido): string[] {
  return l.juicios.filter((j) => !j.valido).slice(-5).map((j) => {
    const i = l.intentos.find((x) => x.task_id === j.task_id && x.intento === j.intento);
    return `  ${j.task_id}#${j.intento} ${i ? claveToma(i.toma) : '?'}: ${(i?.motivo ?? j.hallazgos[0] ?? 'rechazado').slice(0, 90)}`;
  });
}

export function estado(o: EntradaEstado): string {
  const todas = tomas(o.escenas, o.motores);
  const cerradas = new Map(o.leido.cierres.map((c) => [claveToma(c.toma), c.cierre]));
  const siguiente = todas.find((t) => !cerradas.has(claveToma(t)));
  const g = gastadoParaTope(o.filas);
  const conocido = gastadoConocido(o.filas);
  const proy = siguiente ? proyeccionDe(o.filas, siguiente.motor, o.estimados[siguiente.motor] ?? 0).usd : null;
  const edad = o.latido?.cuando ? Math.round((o.ahora - Date.parse(o.latido.cuando)) / 1000) : null;
  const fallos = ultimosFallos(o.leido);
  return [
    `Estado de la prueba (solo lectura, sin red) — ${new Date(o.ahora).toISOString()}`,
    `Tomas: ${cerradas.size}/${todas.length} cerradas; siguiente: ${siguiente ? claveToma(siguiente) : 'ninguna'}`,
    ...porEscena(todas, cerradas),
    `Gasto para el tope: US$${g.toFixed(4)} de US$${TOPE_USD} (aviso a US$${AVISO_USD}); conocido US$${conocido.usd.toFixed(4)}, ${conocido.sinCosto} asientos sin costo (cuentan US$${SUPUESTO_SIN_DATO_USD} cada uno)`,
    !siguiente ? 'Proyección del siguiente clip: no queda ninguno'
      : `Proyección del siguiente clip (${siguiente.motor}): ${proy === null ? `desconocida (cuenta US$${SUPUESTO_SIN_DATO_USD})` : `US$${proy.toFixed(4)}`} → US$${(g + (proy ?? SUPUESTO_SIN_DATO_USD)).toFixed(4)}`,
    `Vigilante del pod: ${o.latido?.cuando ? `último latido hace ${edad} s (${o.latido.cuando})` : 'sin latido registrado'}`,
    `Últimos fallos:${fallos.length ? `\n${fallos.join('\n')}` : ' ninguno'}`,
  ].join('\n');
}
