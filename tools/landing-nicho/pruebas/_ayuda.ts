/** Lo que comparten las suites: un paquete real, un Supervisor real y un medidor de mentiras con forma buena. */
import { cpSync, mkdtempSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { LibroDeGasto, cargaReglas, creaMedidor, creaSupervisor, type Veredicto } from '../../trio/dist/index.js';
import {
  CHEQUEOS, EXIGIDAS, Expediente, capturaMarca, cargaInquilinos, confirma, contextoAusente, creaReferencia, escribePaquete, generaEspecificacion, leeRecursos,
  peticionDeCopy, redactorPlantillas, renderiza, type ConsultaGiro, type Copy, type Diseno, type Especificacion, type Etapa, type Inquilino, type MarcaResuelta, type Medicion, type Medir, type Pedido,
} from '../dist/index.js';
import type { Permiso } from '../dist/almacen/index.js';
import type { Quien } from '../servicios/quien.ts';

export const REPO = resolve(import.meta.dirname, '../../..');
export const REGLAS = resolve(import.meta.dirname, '../reglas');
const creadas: string[] = [];
// `node --test` corre cada archivo en su propio proceso: al salir se borra lo que creó ese archivo, pase o falle.
// Sin esto, cada validate dejaba ~1 280 carpetas `landing-` (38 MB) en /tmp, que en la máquina del laboratorio vive en la RAM.
process.on('exit', () => { for (const d of creadas) rmSync(d, { recursive: true, force: true }); });
export const temporal = () => { const d = mkdtempSync(join(tmpdir(), 'landing-')); creadas.push(d); return d; };
export const inquilinos = cargaInquilinos({ repo: REPO });

const gastoLibre = () => creaMedidor(new LibroDeGasto(join(temporal(), 'gasto.jsonl')), { porTareaUsd: 9, porInquilinoUsd: 9, totalUsd: 9, ventana: { ms: 1000, usd: 9 }, supuestoSinDatoUsd: 0 }, { inquilino: 'x', taskId: 'x', intento: 1 }, Date.now);

export const marcaDe = (i: Inquilino): MarcaResuelta => i.marca ?? confirma(capturaMarca({ frase: 'azul marino y arena' }, i));

export async function especificacion(slug: string, nichoSlug: string | null, etapa: Etapa, trucos: Copy = {}, diseno?: Diseno): Promise<Especificacion> {
  const i = inquilinos.get(slug)!;
  const nicho = nichoSlug ? i.nichos.find((n) => n.slug === nichoSlug)! : null;
  const marca = marcaDe(i);
  const contexto = contextoAusente();
  const copy = await redactorPlantillas.redacta(peticionDeCopy(i, nicho, etapa, marca, contexto, []), gastoLibre());
  return generaEspecificacion({ inquilino: i, marca, nicho, etapa, contexto, copy: { ...copy, ...trucos }, ...(diseno ? { diseno } : {}) });
}

const vista = (ancho: number, alto: number, proporciones: Record<string, number>) => ({ ancho, alto, desborde: false, ctaFondoPx: 340, objetivosChicos: [], bajoContraste: [], cubreContenido: [], proporciones, pantallas: 4 });

/** Una medición sana: lo que cambia una siembra se le pisa encima. */
export function medicionSana(m: MarcaResuelta, cambios: Partial<Medicion> = {}): Medicion {
  const p = Object.fromEntries(m.reglasDuras.filter((r) => r.tipo === 'proporcion-color').map((r) => [r.texto, 5]));
  return { movil: vista(360, 640, p), escritorio: vista(1280, 800, p), externas: [], errores: [], lcpMs: 900, cls: 0, ...cambios };
}

export interface Escena {
  readonly volumen: string; readonly rel: string; readonly dir: string; readonly rutaExpediente: string; readonly expediente: Expediente; readonly spec: Especificacion; readonly marca: MarcaResuelta; readonly inquilino: string;
}

/** Un paquete en un volumen, con su expediente al día. */
export async function escena(slug: string, nichoSlug: string | null, etapa: Etapa, trucos: Copy = {}, diseno?: Diseno): Promise<Escena> {
  return escenaDe(await especificacion(slug, nichoSlug, etapa, trucos, diseno));
}

/** La escena de una especificación ya hecha: la que sale del editor, por ejemplo. `imagenes`: los bytes de las suyas. */
export function escenaDe(spec: Especificacion, imagenes: Readonly<Record<string, Uint8Array>> = {}): Escena {
  const { inquilino: slug, nicho: nichoSlug, etapa } = spec;
  const raiz = temporal();
  const volumen = join(raiz, 'volumen');
  const rel = `${slug}/t1/intento-1`;
  const dir = join(volumen, rel);
  mkdirSync(dir, { recursive: true });
  escribePaquete(dir, renderiza(spec, { ...leeRecursos(spec, REPO), ...imagenes }));
  const rutaExpediente = join(raiz, 'expediente');
  const expediente = new Expediente(rutaExpediente);
  expediente.guardaMarca(slug, spec.marca);
  const hermanas = etapa === 'decide' ? [] : inquilinos.get(slug)!.nichos.filter((n) => n.slug !== nichoSlug).map((n) => n.slug);
  expediente.guardaPedido(slug, 't1', { pagina: nichoSlug ? 'nicho' : 'madre', nicho: nichoSlug, etapa, diseno: spec.diseno, anuncio: null, hermanas });
  return { volumen, rel, dir, rutaExpediente, expediente, spec, marca: spec.marca, inquilino: slug };
}

export const reglas = cargaReglas(REGLAS, { chequeos: new Set(Object.keys(CHEQUEOS)), exigidas: EXIGIDAS });

export interface OpcionesJuicio { medir?: Medir; consultaGiro?: ConsultaGiro; inquilinos?: Map<string, Inquilino>; pedido?: Pedido }

export function juzga(e: Escena, o: OpcionesJuicio = {}): Promise<Veredicto> {
  const referencia = creaReferencia({
    inquilinos: o.inquilinos ?? inquilinos, expediente: e.expediente, medir: o.medir ?? (async () => medicionSana(e.marca)),
    ...(o.consultaGiro ? { consultaGiro: o.consultaGiro } : {}),
  });
  if (o.pedido) e.expediente.guardaPedido(e.inquilino, 't1', o.pedido);
  const s = creaSupervisor({ reglas, chequeos: CHEQUEOS, volumen: e.volumen, referencia });
  return s.juzga({ task_id: 't1', departamento: 'landing', inquilino: e.inquilino, worktree: e.rel, artefactos: { aprobado: true } });
}

/** Copia una escena para sembrarla sin tocar la original: volumen y expediente, los dos. */
export function copia(e: Escena): Escena {
  const v = temporal();
  const x = temporal();
  cpSync(e.volumen, v, { recursive: true });
  cpSync(e.rutaExpediente, x, { recursive: true });
  return { ...e, volumen: v, dir: join(v, e.rel), rutaExpediente: x, expediente: new Expediente(x) };
}

/**
 * La persona de las pruebas de servicios: miembro de todo negocio y con todos los permisos. Se llama como el autor de
 * antes («el laboratorio») para que las constancias sigan diciendo lo mismo. Las pruebas de permisos usan `quienCon`.
 */
export const laboratorio = quienCon('el laboratorio', ['aprueba', 'publica', 've_contactos']);

export function quienCon(usuario: string, permisos: readonly Permiso[], miembroDe: (inquilino: string) => boolean = () => true, agente = false): Quien {
  return {
    usuario, agente, negocios: async () => [],
    acceso: async (inquilino) => ({ usuario, miembro: miembroDe(inquilino), laboratorio: false, permisos: miembroDe(inquilino) ? permisos : [] }),
  };
}
