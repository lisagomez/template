#!/usr/bin/env node
/**
 * El CLI de Growth NOVA: lo que el laboratorio opera desde Claude Code Remote Control (el teléfono o la web siguiendo
 * la sesión local). No es un bot de chat: nada entra por Telegram, Slack ni WhatsApp. Su `--help` sale del contrato
 * (`aAyuda` de la plataforma), no se escribe a mano.
 *
 *   growth-nova cola --inquilino <id>                       lo que espera aprobación (nada se ejecutó)
 *   growth-nova aprueba <huella> --inquilino <id> --accion aprobar|rechazar --persona <id>
 *                       [--aplicar --confirmada-por <id>]   en seco salvo --aplicar; aprobar NO ejecuta
 *   anuncios-carga | anuncios-pide | anuncios-verifica | anuncios-borra | anuncios-prorroga | anuncios-vencidos
 *                       los corre el CLI del laboratorio (`dist/laboratorio/anuncios-cli.js`), que levanta el A2A
 *
 * El estado de la cola vive fuera del repo: `$GROWTH_NOVA_HOME` o `~/.growth-nova-lab/cola-<inquilino>.json`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { aAyuda } from '../../plataforma/dist/index.js';
import { COMANDOS_ANUNCIOS, CONTRATO_GROWTH_NOVA } from './contrato.js';
import { decideHil, pendientesSinDecidir, type ColaHil } from './operacion/hil.js';

export const casaDelLab = (): string => process.env.GROWTH_NOVA_HOME ?? join(homedir(), '.growth-nova-lab');
export const rutaDeCola = (inquilino: string): string => join(casaDelLab(), `cola-${inquilino}.json`);

export function guardaCola(c: ColaHil): string {
  mkdirSync(casaDelLab(), { recursive: true });
  const ruta = rutaDeCola(c.inquilino);
  writeFileSync(ruta, JSON.stringify(c, null, 2));
  return ruta;
}

export function leeCola(inquilino: string): ColaHil | null {
  const ruta = rutaDeCola(inquilino);
  return existsSync(ruta) ? (JSON.parse(readFileSync(ruta, 'utf8')) as ColaHil) : null;
}

function opcion(args: readonly string[], nombre: string): string | null {
  const i = args.indexOf(`--${nombre}`);
  return i >= 0 ? (args[i + 1] ?? null) : null;
}

export function ejecutaCli(args: readonly string[], ahora: () => string = () => new Date().toISOString()): { codigo: number; salida: string } {
  const [comando, ...resto] = args;
  if (!comando || comando === '--help' || comando === 'ayuda') return { codigo: 0, salida: aAyuda(CONTRATO_GROWTH_NOVA) };
  if ((COMANDOS_ANUNCIOS as readonly string[]).includes(comando)) {
    return { codigo: 2, salida: `${comando} es del laboratorio: node tools/growth-nova/dist/laboratorio/anuncios-cli.js ${comando} --inquilino <workspace> …` };
  }
  // El comando se reconoce antes de leer la cola: si no, uno que falta respondía «sin cola» y el L15 no lo veía.
  if (comando !== 'cola' && comando !== 'aprueba') return { codigo: 2, salida: `comando desconocido: ${comando}\n${aAyuda(CONTRATO_GROWTH_NOVA)}` };
  const inquilino = opcion(resto, 'inquilino');
  if (!inquilino) return { codigo: 2, salida: 'falta --inquilino <id>' };
  const cola = leeCola(inquilino);
  if (!cola) return { codigo: 1, salida: `sin cola para ${inquilino} (${rutaDeCola(inquilino)})` };
  if (comando === 'cola') {
    const p = pendientesSinDecidir(cola);
    const lineas = p.map((x) => `  ${x.huella}  [${x.regla}]  ${x.paso} — ${x.resumen}`);
    const decididas = cola.decisiones.map((d) => `  ${d.huella}  ${d.accion} por ${d.persona} (${d.cuando})`);
    return { codigo: 0, salida: [`Cola de ${inquilino}: ${p.length} pendiente(s), nada ejecutado (dry-run).`, ...lineas, ...(decididas.length ? ['Decididas (sin ejecutar):', ...decididas] : [])].join('\n') };
  }
  if (comando === 'aprueba') {
    const huella = resto[0] ?? '';
    const accion = opcion(resto, 'accion');
    const persona = opcion(resto, 'persona');
    if (accion !== 'aprobar' && accion !== 'rechazar') return { codigo: 2, salida: '--accion aprobar|rechazar' };
    if (!persona) return { codigo: 2, salida: 'falta --persona <id>' };
    const aplicar = resto.includes('--aplicar');
    const confirma = opcion(resto, 'confirmada-por');
    try {
      const nueva = decideHil(cola, persona, huella, accion, ahora());
      if (!aplicar || !confirma) return { codigo: 0, salida: `EN SECO: ${persona} ${accion === 'aprobar' ? 'aprobaría' : 'rechazaría'} ${huella}. Para registrarlo: --aplicar --confirmada-por <persona>.` };
      guardaCola(nueva);
      return { codigo: 0, salida: `Registrado: ${accion} por ${persona}, confirmada por ${confirma}. Aprobar no es ejecutar: el paso sigue en dry-run.` };
    } catch (e) {
      return { codigo: 1, salida: `rechazado: ${e instanceof Error ? e.message : String(e)}` };
    }
  }
  return { codigo: 2, salida: `comando desconocido: ${comando}` };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = ejecutaCli(process.argv.slice(2));
  console.log(r.salida);
  process.exit(r.codigo);
}
