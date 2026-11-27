/**
 * El motor del Ejecutor del banco: hace UN intento de una toma (o la lista de fotogramas) y deja
 * escrito lo que pasó antes de devolver nada.
 *
 * Por qué atrapa todo error del proveedor (punto 2 del plan): en el trío, un transitorio vuelve a la
 * fila sin gastar intento, y aquí eso escondería fallos que la spec manda contar (RF-16, RF-19). Así
 * que el motor NO deja subir un error del proveedor: lo anota como intento fallido con su costo, el
 * Supervisor rechaza el intento sin clip, y el Orquestador da el único reintento (intentos_max 2) con
 * otra semilla. Lo único que sube es el tope (`TopeAlcanzado`, que detiene la corrida) y una copia
 * que no coincide con su origen (`CopiaNoCoincide`, que no deja borrar el clip en el pod).
 */
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import type { EntradaMotor, LibroDeGasto, Motor, SalidaMotor } from '../../../trio/dist/index.js';
import { fotogramasPedidos, type ArchivoEscenas, type ArchivoMotores } from '../escenas.js';
import { DIR_FOTOGRAMAS, ESCENAS, MANIFIESTO, exigeLista, fotogramaDe, type ManifiestoLista } from '../lista.js';
import { SIN_MEDIDA, mide, mideImagen, sha256Archivo } from '../medios.js';
import { CopiaNoCoincide } from '../proveedores/pod.js';
import { FueraDeLaMaquina, SinPermisoDeGasto } from '../proveedores/red.js';
import { FalloProveedor, type GeneradorImagen, type MotorVideo, type RespuestaClip } from '../proveedores/tipos.js';
import type { Registro } from '../registro.js';
import { DEPARTAMENTO_LISTA } from '../rutas.js';
import { rehaceLista } from './departamento.js';
import { CLASE_CLIP, CLASE_FOTOGRAMA, proyeccionDe } from '../tope.js';
import { DESCONOCIDO, DURACION_S, toma, type Costo, type Intento } from '../tipos.js';

export interface OpcionesMotorBanco {
  readonly motores: ReadonlyMap<string, MotorVideo>;
  readonly imagen: GeneradorImagen;
  readonly escenas: ArchivoEscenas;
  readonly rutaEscenas: string;
  readonly config: ArchivoMotores;
  readonly registro: Registro;
  readonly libro: LibroDeGasto;
  /** Lo que el plan estima para el primer clip de cada motor y para un fotograma (RF-22). */
  readonly estimados: Readonly<Record<string, number>>;
  readonly volumen: string;
  readonly reloj?: () => number;
}

const contextoClip = z.object({ toma, lista: z.object({ dir: z.string().min(1), huella: z.string().regex(/^[0-9a-f]{64}$/) }) });

/** RF-17: una semilla por intento, registrada. El reintento tiene otra porque es otro intento. */
export function semillaDe(taskId: string, intento: number): number {
  return createHash('sha256').update(`${taskId}#${intento}`).digest().readUInt32BE(0);
}

const motivoDe = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 300);

async function correClip(o: OpcionesMotorBanco, { tarea, dir, medidor }: EntradaMotor): Promise<SalidaMotor> {
  const reloj = o.reloj ?? Date.now;
  const ctx = contextoClip.parse(tarea.contexto);
  const t0 = reloj();
  const inicio = new Date(t0).toISOString();
  const motor = o.motores.get(ctx.toma.motor);
  const def = o.config.motores.find((m) => m.id === ctx.toma.motor);
  const escena = o.escenas.escenas.find((e) => e.id === ctx.toma.escena);
  if (!motor || !def || !escena) throw new Error(`toma desconocida: ${JSON.stringify(ctx.toma)}`);
  const lista = exigeLista(join(o.volumen, ctx.lista.dir), ctx.lista.huella); // RF-3 y RF-38: si no es la aprobada, no sale nada
  const fot = motor.aceptaFotograma ? fotogramaDe(join(o.volumen, ctx.lista.dir), lista, ctx.toma) : null;
  const [ancho, alto] = def.resolucion_pedida[ctx.toma.formato] ?? [0, 0];
  const semilla = semillaDe(tarea.task_id, tarea.intento);
  medidor.antes(proyeccionDe(o.libro.filas(), motor.id, o.estimados[motor.id] ?? 0)); // el tope NO se atrapa
  const destino = join(dir, 'clip.mp4');
  let r: RespuestaClip | null = null;
  let fallo: unknown = null;
  try {
    r = await motor.genera({ taskId: tarea.task_id, intento: tarea.intento, toma: ctx.toma, prompt: escena.prompt, fotograma: fot, ancho, alto, duracionS: DURACION_S, semilla, parametros: def.parametros }, destino);
  } catch (e) {
    if (e instanceof SinPermisoDeGasto || e instanceof FueraDeLaMaquina) throw e; // dry-run no es un fallo del proveedor: detiene, no cuenta
    fallo = e;
  }
  const costo: Costo = r?.costo ?? (fallo instanceof FalloProveedor ? fallo.costo : { ...DESCONOCIDO });
  const refOrigen = r?.refOrigen ?? (fallo instanceof FalloProveedor ? fallo.refOrigen : null);
  medidor.anota({ clase: CLASE_CLIP, modelo: motor.id, uso: null, costoUsd: costo.usd, origen: costo.origen, ref: refOrigen });
  const hay = existsSync(destino);
  const medido = hay ? await mide(destino).catch(() => SIN_MEDIDA) : SIN_MEDIDA;
  const i: Intento = {
    task_id: tarea.task_id, intento: tarea.intento, toma: ctx.toma, semilla, parametros: { ...def.parametros, ...(r?.parametrosEfectivos ?? {}) },
    fotograma_sha256: fot?.sha256 ?? null, sin_fotograma_clave: fot === null, inicio, fin: new Date(reloj()).toISOString(),
    salida: fallo ? 'error' : hay ? 'clip' : 'sin_salida', motivo: fallo ? motivoDe(fallo) : null, medido,
    gpu_segundos: r?.gpuSegundos ?? (fallo instanceof FalloProveedor ? fallo.gpuSegundos : null), vram_max_mb: r?.vramMaxMb ?? null,
    espera_s: r?.esperaS ?? (def.clase === 'referencia' ? (reloj() - t0) / 1000 : null), costo, ref_origen: refOrigen, sha256_origen: r?.sha256Origen ?? null,
    sha256_local: hay ? await sha256Archivo(destino) : null, archivo: hay ? destino : null,
  };
  o.registro.intento(i); // antes de devolver nada: si el proceso muere después, el intento ya quedó
  writeFileSync(join(dir, 'registro.json'), JSON.stringify(i, null, 2));
  if (fallo instanceof CopiaNoCoincide) throw fallo;
  return { artefactos: { salida: i.salida, motivo: i.motivo } };
}

type Pedido = ReturnType<typeof fotogramasPedidos>[number];
type Fotograma = ManifiestoLista['fotogramas'][number];
const contextoLista = z.union([rehaceLista, z.strictObject({})]);

/** Un fotograma nuevo: dos intentos como mucho, cada uno con su semilla (la vuelta la cambia) y su asiento. */
async function generaFotograma(o: OpcionesMotorBanco, p: Pedido, dir: string, medidor: EntradaMotor['medidor'], vuelta: number): Promise<Fotograma | null> {
  const archivo = `${DIR_FOTOGRAMAS}/${p.escena}-${p.formato}.png`;
  for (let n = 1; n <= 2; n += 1) {
    medidor.antes({ usd: o.estimados[CLASE_FOTOGRAMA] ?? null });
    const semilla = semillaDe(`${p.escena}-${p.formato}`, n + 2 * vuelta);
    try {
      const r = await o.imagen.genera({ escena: p.escena, formato: p.formato, prompt: p.prompt, ancho: p.ancho, alto: p.alto, semilla }, join(dir, archivo));
      medidor.anota({ clase: CLASE_FOTOGRAMA, modelo: r.modelo, uso: null, costoUsd: r.costo.usd, origen: r.costo.origen, ref: r.refOrigen });
      const m = await mideImagen(join(dir, archivo));
      return { escena: p.escena, formato: p.formato, archivo, sha256: await sha256Archivo(join(dir, archivo)), ancho: m.ancho, alto: m.alto, ref_origen: r.refOrigen, costo: r.costo, semilla };
    } catch (e) {
      if (!(e instanceof FalloProveedor)) throw e; // dry-run y lo inesperado suben; un fallo del proveedor se anota y se reintenta
      medidor.anota({ clase: CLASE_FOTOGRAMA, modelo: o.imagen.modelo, uso: null, costoUsd: e.costo.usd, origen: e.costo.origen, ref: e.refOrigen });
    }
  }
  return null;
}

/** Un fotograma que no se rehace: la copia de la lista anterior, con su huella comprobada. No se vuelve a pagar. */
async function copiaFotograma(previa: string, anterior: Fotograma, dir: string): Promise<Fotograma> {
  cpSync(join(previa, anterior.archivo), join(dir, anterior.archivo));
  if (await sha256Archivo(join(dir, anterior.archivo)) !== anterior.sha256) throw new Error(`${anterior.archivo}: la copia no coincide con la lista anterior`);
  return anterior;
}

async function correLista(o: OpcionesMotorBanco, { tarea, dir, medidor }: EntradaMotor): Promise<SalidaMotor> {
  const ctx = contextoLista.parse(tarea.contexto);
  const rehace = 'rehace' in ctx ? ctx : null;
  const previa = rehace ? join(o.volumen, rehace.previa.dir) : null;
  const anterior = rehace && previa ? exigeLista(previa, rehace.previa.huella) : null; // la de antes, intacta, o nada
  const pedidos = fotogramasPedidos(o.escenas);
  const desconocidos = (rehace?.rehace ?? []).filter((k) => !pedidos.some((p) => `${p.escena}-${p.formato}` === k));
  if (desconocidos.length > 0) throw new Error(`no son fotogramas de la lista: ${desconocidos.join(', ')}`);
  mkdirSync(join(dir, DIR_FOTOGRAMAS), { recursive: true });
  cpSync(o.rutaEscenas, join(dir, ESCENAS));
  const fotogramas: Fotograma[] = [];
  for (const p of pedidos) {
    const viejo = anterior?.fotogramas.find((f) => f.escena === p.escena && f.formato === p.formato);
    const f = previa && viejo && !rehace!.rehace.includes(`${p.escena}-${p.formato}`)
      ? await copiaFotograma(previa, viejo, dir)
      : await generaFotograma(o, p, dir, medidor, rehace?.vuelta ?? 0);
    if (f) fotogramas.push(f);
  }
  const manifiesto: ManifiestoLista = { modelo: o.imagen.modelo, escenas_sha256: await sha256Archivo(join(dir, ESCENAS)), fotogramas };
  writeFileSync(join(dir, MANIFIESTO), JSON.stringify(manifiesto, null, 2));
  return { artefactos: { fotogramas: fotogramas.length } };
}

export function motorBanco(o: OpcionesMotorBanco): Motor {
  return {
    nombre: 'banco-video',
    corre: (e) => (e.tarea.departamento === DEPARTAMENTO_LISTA ? correLista(o, e) : correClip(o, e)),
  };
}
