#!/usr/bin/env node
/**
 * El CLI del laboratorio para el análisis de anuncios con datos de un cliente (PRP-024, fase 4). Vive en el
 * laboratorio porque levanta el agente A2A local, y lo corre una persona del laboratorio, no el cliente.
 *
 *   anuncios-carga    --inquilino <ws> --tipo componentes|prueba_ab|conciliacion --insights <f> --accion <t>
 *                     [--dimension <d>] [--control <c>] [--ausente-es-cero] [--registro <f> --margen <m> --base <b>]
 *                     --plazo-dias <n, de 1 a 90 (D-3)> --persona <id>
 *                     El cerebro (PRP-025), solo en un workspace ficticio: --tipo semanas --insights <f> --accion <t>…;
 *                     --tipo clinica con --etapa-meta, --etapa-registro, el registro y el margen; --tipo embudo --embudo <f>
 *   anuncios-pide     --inquilino <ws> --skill componentes|prueba_ab|conciliacion --lote <id>
 *                     --inquilino <ws> --skill propuestas --lotes <id,id,…>
 *   anuncios-verifica --inquilino <ws> --entrega <id>
 *   anuncios-borra    --inquilino <ws> --lote <id> --motivo plazo|peticion --persona <id> [--aplicar --confirmada-por <id>]
 *   anuncios-prorroga --inquilino <ws> --lote <id> --dias <n> --peticion <archivo> --persona <id> [--aplicar --confirmada-por <id>]
 *   anuncios-vencidos [--inquilino <ws>] [--dias <n>]
 *   anuncios-propuestas, anuncios-decide: ver `cerebro-cli.ts` (PRP-025, fase 5)
 *   anuncios-conecta, anuncios-desconecta, anuncios-trae: ver `meta-cli.ts` (PRP-026, fases 2 y 3). Lo traído de Meta
 *                     se carga aquí, con `carga`, igual que un export
 *
 * En pantalla nunca va una cifra ni un nombre del cliente: ids, huellas, conteos y rutas. Lo que lo lee es el modelo
 * del laboratorio, y los mensajes de los lectores pueden traer fechas o nombres: el detalle de un error va a la carpeta
 * del workspace (`errores.jsonl`), y en pantalla solo su código (`errorVisible`). El paquete del análisis se escribe en
 * la carpeta del workspace, fuera del repo, con permisos solo para el dueño.
 *
 * El plazo de un lote (D-3) se fija al cargarlo. Solo se alarga antes de vencer, con la huella de la petición escrita del
 * cliente y una constancia (fase 7). Cada comando sobre un workspace termina con un aviso si tiene lotes vencidos, y
 * `anuncios-vencidos` los lista, de uno o de todos, cada workspace en su propio ámbito.
 *
 * Cada comando deja su traza en `GROWTH_NOVA_HOME/trazas/` (fase 5): la raíz es el comando y, en `pide`, el agente
 * cuelga de ella por el `traceparent`. El código de un error lleva el id de esa traza.
 */
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { rutaDesde } from '../comun/ruta.js';
import { errorVisible, type Obs, type SpanVivo } from '../../../plataforma/dist/obs/index.js';
import { hogarDe, leeInquilinosReales, preparaHogar, type Hogar } from '../anuncios/hogar.js';
import { huellaDeBytes, LoteRechazado, preparaLote } from '../anuncios/lotes.js';
import { clasificaVencimientos, pasaDelMaximo, PLAZO_MAXIMO_DIAS, prorrogado } from '../anuncios/plazos.js';
import { ambitoDe, InquilinoDesconocido, registroConReales, type Ambito, type RegistroDeInquilinos } from '../marca/inquilinos.js';
import { COMANDOS_ANUNCIOS, SKILLS_ANUNCIOS } from '../contrato.js';
import { abreBase, type BaseAbierta } from '../pglite/index.js';
import { levantaA2A } from './a2a-local.js';
import { levantaTrazas, type TrazasLocales } from './trazas-locales.js';
import { SPANS_ANUNCIOS, TIPO_SPAN } from '../anuncios/trazas.js';
import { mensajeDeLaEntrega } from '../anuncios/decisiones.js';
import { SKILL_PROPUESTAS } from '../anuncios/propuestas.js';
import { esReal } from '../a2a/anuncios.js';
import type { EntregaDePropuestas } from '../cerebro/salida.js';
import { decide, listaPropuestas, quitaOrdenes, todas } from './cerebro-cli.js';
import { conecta, desconecta, fetchConTraza, traeDeMeta, type TraidoDeMeta } from './meta-cli.js';

export interface Resultado { readonly codigo: number; readonly salida: string }
export interface EntornoDeAnuncios {
  readonly home: string | undefined;
  readonly repo: string;
  readonly ahora?: () => Date;
  /** El `fetch` de los comandos de Meta (PRP-026). Las pruebas pasan uno que no sale de 127.0.0.1. */
  readonly fetch?: (url: URL, init: RequestInit) => Promise<Response>;
}

const PAQUETE = rutaDesde(import.meta.url, '../../');
const REPO = rutaDesde(import.meta.url, '../../../../');
const TIPOS = ['componentes', 'prueba_ab', 'conciliacion'] as const;
type Tipo = (typeof TIPOS)[number];
/** Lo que se carga: los tres lotes del análisis y los tres que solo lee el cerebro, solo en un workspace ficticio. */
const TIPOS_DE_CARGA = [...TIPOS, 'semanas', 'clinica', 'embudo'] as const;
type TipoDeCarga = (typeof TIPOS_DE_CARGA)[number];
const DEL_CEREBRO: ReadonlySet<TipoDeCarga> = new Set(['semanas', 'clinica', 'embudo']);
const SKILL: Record<Tipo, string> = { componentes: SKILLS_ANUNCIOS[0], prueba_ab: SKILLS_ANUNCIOS[1], conciliacion: SKILLS_ANUNCIOS[2] };

const opcion = (args: readonly string[], nombre: string): string | null => { const i = args.indexOf(`--${nombre}`); return i >= 0 ? (args[i + 1] ?? null) : null; };
const esTipo = (x: string | null): x is Tipo => (TIPOS as readonly (string | null)[]).includes(x);
const esTipoDeCarga = (x: string | null): x is TipoDeCarga => (TIPOS_DE_CARGA as readonly (string | null)[]).includes(x);

/** Los inquilinos del repo (solo ficticios) y los reales de la carpeta. Lo usa también la medición del p95 en caliente. */
export function inquilinosDe(h: Hogar): RegistroDeInquilinos {
  return registroConReales(delRepo(), leeInquilinosReales(h));
}

const delRepo = (): unknown[] => {
  const dir = join(PAQUETE, 'datos', 'inquilinos');
  return readdirSync(dir).filter((n) => n.endsWith('.json')).sort().map((n) => JSON.parse(readFileSync(join(dir, n), 'utf8')) as unknown);
};

/**
 * Los ids de los inquilinos del repo: los únicos que abren la conexión con Meta. En el repo no hay reales, y uno nuevo
 * entra por un PR. Uno de la carpeta del laboratorio que se diga ficticio no basta: esa bandera no la revisa nadie, y
 * abrir la conexión tiene que ser un cambio de código, no de un archivo (revisor fresco de la fase 5, hallazgo 9).
 */
const idsDelRepo = (): ReadonlySet<string> => new Set(delRepo().map((x) => (x as { id?: unknown }).id).filter((x): x is string => typeof x === 'string'));

const carpetaDe = (h: Hogar, a: Ambito): string => { const d = join(h.workspaces, a.agencia, a.espacio); mkdirSync(d, { recursive: true, mode: 0o700 }); return d; };

/** El error en pantalla: su código y el id de la traza del comando. El detalle, a la carpeta del workspace. */
function fallo(h: Hogar, a: Ambito, comando: string, e: unknown, traza: string): Resultado {
  const codigo = e instanceof LoteRechazado ? e.codigo : null;
  const detalle = e instanceof LoteRechazado ? e.detalle : e instanceof Error ? e.message : String(e);
  const v = errorVisible(codigo ? 'datos' : 'plataforma', codigo ? 4 : 5, `growth-nova.${comando}`, codigo ?? 'falla', traza);
  appendFileSync(join(carpetaDe(h, a), 'errores.jsonl'), `${JSON.stringify({ traza, comando, codigo, detalle, en: new Date().toISOString() })}\n`, { mode: 0o600 });
  return { codigo: 1, salida: `${comando}: falló${codigo ? ` (${codigo})` : ''} · ${v.texto}. El detalle quedó en la carpeta del workspace.` };
}

/** La lectura de un lote: lo que dicen las opciones, y nada más. La valida `preparaLote`. */
function lecturaDe(tipo: TipoDeCarga, args: readonly string[], acciones: readonly string[]): unknown {
  const ausenteEsCero = args.includes('--ausente-es-cero');
  const accion = acciones[0];
  switch (tipo) {
    case 'componentes': return { tipo, accion, dimension: opcion(args, 'dimension'), ausenteEsCero };
    case 'prueba_ab': return { tipo, accion, ...(opcion(args, 'control') ? { control: opcion(args, 'control') } : {}), ausenteEsCero };
    case 'conciliacion': return { tipo, accion, ausenteEsCero };
    case 'semanas': return { tipo, acciones, ausenteEsCero };
    case 'clinica': return { tipo, acciones, etapaMeta: opcion(args, 'etapa-meta'), etapaRegistro: opcion(args, 'etapa-registro'), ausenteEsCero };
    case 'embudo': return { tipo };
  }
}

/** `anuncios-trae`: la parte de Meta en `meta-cli.ts`; la carga, la misma que la de un export. */
async function traeYCarga(h: Hogar, a: Ambito, real: boolean, args: readonly string[], ahora: Date, base: BaseAbierta, red: { readonly fetch: NonNullable<EntornoDeAnuncios['fetch']> }): Promise<Resultado> {
  const t = await traeDeMeta(h, a, real, args, base, red);
  return 'codigo' in t ? t : carga(h, a, real, args, ahora, base, t);
}

/** El origen de los lotes de una entrega (PRP-026): export, o Meta con su conexión, consulta y versiones. */
async function origenes(a: Ambito, entrega: string, base: BaseAbierta): Promise<string[]> {
  const e = (await base.almacen.entregas(a)).find((x) => x.entrega === entrega);
  const lotes = e ? (e.lotes ? e.lotes.map((x) => x.lote) : [e.lote]) : [];
  const lineas: string[] = [];
  for (const l of lotes) {
    const o = await base.almacen.origenDe(a, l);
    if (o) lineas.push(o.origen === 'export' ? `  lote ${l}: de un export` : `  lote ${l}: de Meta (${o.conexion}, consulta ${o.huellaConsulta}, ${o.versionApi}, Meta dijo ${o.versionServida ?? 'no se puede saber'}, ${o.desde} a ${o.hasta})`);
  }
  return lineas;
}

/** Carga un lote: el archivo de `--insights` (o `--embudo`) o, con `traido`, lo que `anuncios-trae` bajó de Meta (PRP-026). */
async function carga(h: Hogar, a: Ambito, real: boolean, args: readonly string[], ahora: Date, base: BaseAbierta, traido: TraidoDeMeta | null = null): Promise<Resultado> {
  const tipo = opcion(args, 'tipo');
  const archivo = traido ? '' : tipo === 'embudo' ? opcion(args, 'embudo') : opcion(args, 'insights');
  const acciones = todas(args, 'accion');
  const plazo = Number(opcion(args, 'plazo-dias'));
  const persona = opcion(args, 'persona');
  if (!esTipoDeCarga(tipo) || archivo == null || (tipo !== 'embudo' && !acciones.length) || !persona) return { codigo: 2, salida: `faltan --tipo, ${traido ? '' : '--insights (--embudo en el embudo), '}--accion o --persona` };
  if (!DEL_CEREBRO.has(tipo) && acciones.length > 1) return { codigo: 2, salida: 'el análisis lee una sola --accion; varias, solo el export semanal y la clínica' };
  if (DEL_CEREBRO.has(tipo) && real) return { codigo: 1, salida: 'los lotes del cerebro (semanas, clinica, embudo) van solo a un workspace ficticio: una clínica real espera la revisión de la AISIA para el vertical dental' };
  const registro = opcion(args, 'registro');
  const l = preparaLote({
    lectura: lecturaDe(tipo, args, acciones), export: traido ? traido.bytes : readFileSync(archivo), ...(registro ? { registro: readFileSync(registro) } : {}),
    ...(opcion(args, 'margen') ? { margen: opcion(args, 'margen')! } : {}), ...(opcion(args, 'base') ? { baseMargen: opcion(args, 'base')! } : {}),
    plazoDias: plazo, cargadoPor: persona, ahora,
  });
  await base.almacen.carga(a, l, traido?.origen ?? null);
  if (traido) {
    const o = traido.origen;
    return { codigo: 0, salida: [`Lote traído de Meta a ${a.espacio}: ${l.lote}`, `  export   ${l.huellaExport}`, ...(l.huellaRegistro ? [`  registro ${l.huellaRegistro}`] : []),
      `  consulta ${o.huellaConsulta}`, `  periodo  ${o.desde} a ${o.hasta}`, `  versión  ${o.versionApi} (Meta dijo: ${o.versionServida ?? 'no se puede saber'})`,
      `  ${traido.paginas} página(s) en ${traido.llamadas} llamada(s) · conexión ${o.conexion}`, `  vence    ${l.venceEn}`].join('\n') };
  }
  return { codigo: 0, salida: [`Lote cargado en ${a.espacio}: ${l.lote}`, `  export   ${l.huellaExport}`, ...(l.huellaRegistro ? [`  registro ${l.huellaRegistro}`] : []), `  vence    ${l.venceEn}`, 'Las huellas son sha256 de los archivos tal como llegaron: el cliente puede compararlas con sha256sum.'].join('\n') };
}

/** Un fetch que suma cabeceras (el `traceparent` del comando) a cada petición del cliente A2A. */
const conCabeceras = (extra: Record<string, string>): typeof fetch => (entrada, init) => {
  const c = new Headers(init?.headers);
  for (const [k, v] of Object.entries(extra)) c.set(k, v);
  return fetch(entrada, { ...init, headers: c });
};

interface Traza { readonly agente: Obs; readonly cabeceras: Record<string, string>; readonly id: string }

/** El paquete de una entrega: el análisis, o las propuestas con el mensaje para la clínica (pregunta 8). */
function paqueteDe(artefactos: Record<string, unknown>, propuestas: boolean): Record<string, unknown> {
  const entrega = artefactos.entrega;
  if (!propuestas) return { entrega, analisis: artefactos.analisis };
  const e = artefactos.propuestas as EntregaDePropuestas;
  return { entrega, propuestas: e, mensaje: mensajeDeLaEntrega(e) };
}

async function pide(h: Hogar, a: Ambito, inquilinos: RegistroDeInquilinos, args: readonly string[], base: BaseAbierta, traza: Traza, ahora: Date): Promise<Resultado> {
  const tipo = opcion(args, 'skill');
  const propuestas = tipo === 'propuestas';
  const lotes = (opcion(args, 'lotes') ?? '').split(',').filter(Boolean);
  const lote = opcion(args, 'lote');
  if (propuestas ? !lotes.length : !esTipo(tipo) || !lote) return { codigo: 2, salida: 'faltan --skill componentes|prueba_ab|conciliacion con --lote <id>, o --skill propuestas con --lotes <id,id,…>' };
  const skill = propuestas ? SKILL_PROPUESTAS : SKILL[tipo as Tipo];
  const sinLectores = { casos: async () => null, estrategia: async () => null, decision: async () => null };
  const conPropuestas = propuestas ? { propuestas: base.almacen, opcionesDePropuestas: { ahora: () => ahora } } : {};
  const lab = await levantaA2A([], sinLectores, { lotes: base.almacen, inquilinos, solo: true, ...conPropuestas }, traza.agente);
  try {
    const v = await lab.cliente([skill], conCabeceras(traza.cabeceras)).envia(a.espacio, skill, propuestas ? { lotes } : { lote });
    if (v.estado !== 'completada') return { codigo: 1, salida: `${v.estado}: ${v.motivo ?? 'sin motivo'}` };
    const entrega = v.artefactos.entrega as { entrega: string; huellaResultado: string };
    const dir = join(carpetaDe(h, a), 'paquetes');
    mkdirSync(dir, { recursive: true, mode: 0o700 });
    const ruta = join(dir, `${entrega.entrega}.json`);
    writeFileSync(ruta, JSON.stringify(paqueteDe(v.artefactos, propuestas), null, 2), { mode: 0o600 });
    const lista = propuestas ? [`  lista:   anuncios-propuestas --inquilino ${a.espacio}`] : [];
    return { codigo: 0, salida: [`completada · ${entrega.entrega} · ${entrega.huellaResultado}`, `  paquete: ${ruta}`, `  traza:   ${traza.id}`, ...lista].join('\n') };
  } finally { await lab.cierra(); }
}

async function verifica(a: Ambito, args: readonly string[], base: BaseAbierta): Promise<Resultado> {
  const entrega = opcion(args, 'entrega');
  if (!entrega) return { codigo: 2, salida: 'falta --entrega <id>' };
  const v = await base.almacen.verifica(a, entrega);
  if (!v) return { codigo: 1, salida: `${entrega}: no existe en ${a.espacio}, o su lote ya se borró` };
  const avisos = [...v.avisos.map((x) => `  aviso: ${x}`), ...(await origenes(a, entrega, base))];
  return v.coincide
    ? { codigo: 0, salida: [`${entrega}: coincide. Re-ejecutado desde el lote, la huella del resultado se reproduce.`, ...avisos].join('\n') }
    : { codigo: 1, salida: [`${entrega}: NO coincide (${v.diferencias.join(', ')}).`, ...avisos].join('\n') };
}

/**
 * Los paquetes del lote en la carpeta del workspace: el análisis que se le entregó al cliente, con sus etiquetas. Se van
 * con el lote (revisor fresco: quedaban). El detalle de los errores (`errores.jsonl`) es del workspace, no del lote.
 */
function borraPaquetes(h: Hogar, a: Ambito, entregas: readonly string[]): number {
  const dir = join(carpetaDe(h, a), 'paquetes');
  let n = 0;
  for (const e of entregas.filter((x) => /^entrega-[0-9a-f-]{36}$/.test(x))) {
    const f = join(dir, `${e}.json`);
    if (existsSync(f)) { rmSync(f); n++; }
  }
  return n;
}

async function borra(h: Hogar, a: Ambito, args: readonly string[], ahora: Date, base: BaseAbierta): Promise<Resultado> {
  const lote = opcion(args, 'lote');
  const motivo = opcion(args, 'motivo');
  const persona = opcion(args, 'persona');
  if (!lote || (motivo !== 'plazo' && motivo !== 'peticion') || !persona) return { codigo: 2, salida: 'faltan --lote, --motivo plazo|peticion o --persona' };
  const r = await base.almacen.resumen(a, lote);
  if (!r) return { codigo: 1, salida: `${lote}: no existe en ${a.espacio}, o ya se borró` };
  const confirma = opcion(args, 'confirmada-por');
  const ordenes = await base.almacen.ordenesDelLote(a, lote);
  const conOrdenes = ordenes.length ? `, ${ordenes.length} orden(es) que se vaciarían con él` : '';
  if (!args.includes('--aplicar') || !confirma) return { codigo: 0, salida: `EN SECO: ${persona} borraría ${lote} de ${a.espacio} (${r.tipo}, ${r.filas} filas${conOrdenes}, motivo ${motivo}). Para borrarlo: --aplicar --confirmada-por <persona>.` };
  const c = await base.almacen.borra(a, lote, { motivo, persona, ahora });
  if (!c) return { codigo: 1, salida: `${lote}: no existe en ${a.espacio}, o ya se borró` };
  const paquetes = borraPaquetes(h, a, await base.almacen.entregasDelLote(a, lote));
  const quitadas = quitaOrdenes(carpetaDe(h, a), ordenes);
  const vaciadas = c.ordenes ? `; ${c.ordenes} orden(es) vaciadas en la base y ${quitadas} quitadas de la carpeta (sus decisiones quedan, con huellas y códigos)` : '';
  const linea = `${c.filas} filas, ${c.testigos} testigos buscados en los archivos de la base, ${c.hallados} hallados; ${paquetes} paquete(s) del lote borrados de la carpeta del workspace${vaciadas}. Confirmada por ${confirma}.`;
  // Sin testigos no hay qué buscar: todo el contenido del lote está también en otra parte de la base (otro lote igual).
  if (c.testigos === 0) return { codigo: 1, salida: `Vaciado con constancia, pero NO verificable: ${lote}. ${linea} El lote no tenía testigos propios: su contenido está también en otro lote.` };
  return c.hallados === 0
    ? { codigo: 0, salida: `Borrado con constancia: ${lote}. ${linea}` }
    : { codigo: 1, salida: `Vaciado con constancia, pero NO verificado: ${lote}. ${linea} Una base por workspace que se borre entera es el rediseño (PRP-024).` };
}

/** Alarga el plazo de un lote vivo antes de que venza, con la huella de la petición escrita. En seco salvo --aplicar. */
async function prorroga(a: Ambito, args: readonly string[], ahora: Date, base: BaseAbierta): Promise<Resultado> {
  const lote = opcion(args, 'lote');
  const dias = Number(opcion(args, 'dias'));
  const peticion = opcion(args, 'peticion');
  const persona = opcion(args, 'persona');
  if (!lote || !Number.isInteger(dias) || dias < 1 || !peticion || !persona) return { codigo: 2, salida: 'faltan --lote, --dias <n>, --peticion <archivo> o --persona' };
  let huellaPeticion: string;
  try { huellaPeticion = huellaDeBytes(readFileSync(peticion)); } catch { return { codigo: 2, salida: 'no se pudo leer el archivo de --peticion: la prórroga va con la petición escrita del cliente' }; }
  const r = await base.almacen.resumen(a, lote);
  if (!r) return { codigo: 1, salida: `${lote}: no existe en ${a.espacio}, o ya se borró` };
  const vencido = { codigo: 1, salida: `${lote}: venció el ${r.venceEn}. Un lote vencido se borra (anuncios-borra --motivo plazo); la prórroga se pide antes del vencimiento.` };
  const despues = prorrogado(r.venceEn, dias, ahora);
  if (!despues) return vencido;
  const pasa = { codigo: 1, salida: `${lote}: con ${dias} días más vencería el ${despues}, y un lote vive como mucho ${PLAZO_MAXIMO_DIAS} días desde su carga (D-3). Pasar de ahí reabre la AISIA de datos reales.` };
  if (pasaDelMaximo(r.cargadoEn, despues)) return pasa;
  const confirma = opcion(args, 'confirmada-por');
  if (!args.includes('--aplicar') || !confirma) return { codigo: 0, salida: `EN SECO: ${persona} prorrogaría ${lote} de ${a.espacio} ${dias} días: vence ${r.venceEn} → ${despues}. Petición: ${huellaPeticion}. Para aplicarla: --aplicar --confirmada-por <persona>.` };
  const p = await base.almacen.prorroga(a, lote, { dias, huellaPeticion, persona, confirmadaPor: confirma, ahora });
  if (!p) return { codigo: 1, salida: `${lote}: no existe en ${a.espacio}, o ya se borró` };
  if (p === 'vencido') return vencido;
  if (p === 'pasa-del-maximo') return pasa;
  return { codigo: 0, salida: [`Prórroga con constancia: ${lote} vence ahora ${p.venceDespues} (antes ${p.venceAntes}).`, `  petición ${p.huellaPeticion}`, `  confirmada por ${confirma}`].join('\n') };
}

/** Los lotes vencidos y los que vencen dentro de --dias (7 por omisión). Cada workspace se lee en su propio ámbito. */
async function vencidos(ambitos: readonly Ambito[], args: readonly string[], ahora: Date, base: BaseAbierta): Promise<Resultado> {
  const dias = Number(opcion(args, 'dias') ?? 7);
  if (!Number.isInteger(dias) || dias < 0) return { codigo: 2, salida: '--dias es un número entero de días, desde 0' };
  const lineas: string[] = [];
  for (const a of ambitos) {
    const c = clasificaVencimientos(await base.almacen.vencimientos(a), ahora, dias);
    for (const v of c.vencidos) lineas.push(`${a.espacio}  ${v.lote}  ${v.tipo}  VENCIDO hace ${v.dias} días (${v.venceEn})`);
    for (const v of c.porVencer) lineas.push(`${a.espacio}  ${v.lote}  ${v.tipo}  vence en ${v.dias} días (${v.venceEn})`);
  }
  if (!lineas.length) return { codigo: 0, salida: `Ningún lote vencido ni por vencer en ${dias} días (${ambitos.length} workspaces revisados).` };
  return { codigo: 0, salida: [...lineas, 'Un lote vencido se borra con anuncios-borra --motivo plazo; una prórroga se pide antes del vencimiento.'].join('\n') };
}

/** Al final de cada comando sobre un workspace: si tiene lotes vencidos, lo dice. Ids, sin una cifra. */
async function conAviso(r: Resultado, a: Ambito, base: BaseAbierta, ahora: Date): Promise<Resultado> {
  const { vencidos: v } = clasificaVencimientos(await base.almacen.vencimientos(a), ahora, 0);
  if (!v.length) return r;
  return { ...r, salida: `${r.salida}\naviso: ${v.length} lote(s) vencido(s) en ${a.espacio}: ${v.map((x) => x.lote).join(', ')}. Ver anuncios-vencidos --inquilino ${a.espacio}.` };
}

/**
 * Un error antes de saber el workspace (el registro de inquilinos, la base) es del laboratorio. En pantalla va su
 * mensaje solo si es uno de los nuestros y no lleva datos: un inquilino que no existe o la base ya abierta. Cualquier
 * otro (un JSON roto del registro trae su texto) va con su código, y el detalle a `GROWTH_NOVA_HOME/errores.jsonl`.
 */
function falloDelLaboratorio(h: Hogar, comando: string, e: unknown, traza: string): Resultado {
  if (e instanceof InquilinoDesconocido || (e instanceof Error && e.message.startsWith('la base ya está abierta'))) return { codigo: 1, salida: `${comando}: ${e.message}` };
  const v = errorVisible('plataforma', 5, `growth-nova.${comando}`, 'falla', traza);
  appendFileSync(join(h.raiz, 'errores.jsonl'), `${JSON.stringify({ traza, comando, detalle: e instanceof Error ? e.message : String(e), en: new Date().toISOString() })}\n`, { mode: 0o600 });
  return { codigo: 1, salida: `${comando}: falló · ${v.texto}. El detalle quedó en GROWTH_NOVA_HOME/errores.jsonl.` };
}

interface Pedido { readonly comando: string; readonly id: string | null; readonly resto: readonly string[]; readonly h: Hogar; readonly entorno: EntornoDeAnuncios }

/** El comando, dentro de su span raíz. La base se abre aquí y la cierra quien llama (`base.abierta`). */
async function despacha(p: Pedido, trazas: TrazasLocales, cabeceras: Record<string, string>, s: SpanVivo, base: { abierta: BaseAbierta | null }): Promise<Resultado> {
  const { comando, h, resto } = p;
  let a: Ambito | null = null;
  try {
    const b = (base.abierta = await abreBase(h.base)); // el candado, antes del workspace: su error es del laboratorio
    const inquilinos = inquilinosDe(h);
    const ahora = (p.entorno.ahora ?? (() => new Date()))();
    if (comando === 'anuncios-vencidos' && !p.id) return await vencidos(inquilinos.ids().map((id) => ambitoDe(inquilinos.de(id))), resto, ahora, b);
    const inquilino = inquilinos.de(p.id!);
    a = ambitoDe(inquilino);
    const real = esReal(inquilino);
    s.atributos({ 't25.tenant': a.espacio });
    const red = { fetch: fetchConTraza(p.entorno.fetch ?? ((u, i) => fetch(u, i)), trazas.cli) };
    if (comando === 'anuncios-vencidos') return await vencidos([a], resto, ahora, b);
    const r = comando === 'anuncios-carga' ? await carga(h, a, real, resto, ahora, b)
      : comando === 'anuncios-pide' ? await pide(h, a, inquilinos, resto, b, { agente: trazas.agente, cabeceras, id: s.traceId }, ahora)
      : comando === 'anuncios-propuestas' ? await listaPropuestas(a, real, b, ahora)
      : comando === 'anuncios-decide' ? await decide(carpetaDe(h, a), a, real, resto, ahora, b)
      : comando === 'anuncios-verifica' ? await verifica(a, resto, b)
      : comando === 'anuncios-prorroga' ? await prorroga(a, resto, ahora, b)
      : comando === 'anuncios-conecta' ? await conecta(h, a, real || !idsDelRepo().has(inquilino.id), resto, ahora, b, red)
      : comando === 'anuncios-trae' ? await traeYCarga(h, a, real || !idsDelRepo().has(inquilino.id), resto, ahora, b, red)
      : comando === 'anuncios-desconecta' ? await desconecta(h, a, resto, ahora, b)
      : await borra(h, a, resto, ahora, b);
    return await conAviso(r, a, b, ahora);
  } catch (e) {
    s.error(e instanceof Error ? e.name : 'Error');
    // Antes de saber el workspace, el error es del laboratorio (el registro, el candado), no del cliente.
    if (!a) return falloDelLaboratorio(h, comando, e, s.traceId);
    return fallo(h, a, comando, e, s.traceId);
  } finally {
    // La traza lleva lo que se tiró por el camino: «0 descartados» se lee en el propio archivo.
    s.atributos({ 't25.descartados': trazas.descartados() });
  }
}

/** Corre un comando del análisis de anuncios. `null` si el comando no es de este CLI. */
export async function ejecutaAnuncios(args: readonly string[], entorno: EntornoDeAnuncios = { home: process.env.GROWTH_NOVA_HOME, repo: REPO }): Promise<Resultado | null> {
  const [comando, ...resto] = args;
  if (!comando || !(COMANDOS_ANUNCIOS as readonly string[]).includes(comando)) return null;
  const id = opcion(resto, 'inquilino');
  if (!id && comando !== 'anuncios-vencidos') return { codigo: 2, salida: 'falta --inquilino <workspace>' };
  let h: Hogar;
  let trazas: TrazasLocales;
  try {
    h = hogarDe(entorno.home, entorno.repo);
    preparaHogar(h);
    trazas = await levantaTrazas(h.trazas);
  } catch (e) {
    return { codigo: 1, salida: `${comando}: ${e instanceof Error ? e.message : String(e)}` };
  }
  const base: { abierta: BaseAbierta | null } = { abierta: null };
  try {
    const tipo = comando === 'anuncios-pide' ? TIPO_SPAN.cliente : TIPO_SPAN.interno;
    return await trazas.cli.span(SPANS_ANUNCIOS.comando(comando), { 't25.comando': comando }, (cabeceras, s) => despacha({ comando, id, resto, h, entorno }, trazas, cabeceras, s, base), { tipo });
  } finally {
    await base.abierta?.cierra();
    await trazas.cierra();
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = (await ejecutaAnuncios(process.argv.slice(2))) ?? { codigo: 2, salida: `comando desconocido; este CLI tiene: ${COMANDOS_ANUNCIOS.join(', ')}` };
  console.log(r.salida);
  process.exit(r.codigo);
}
