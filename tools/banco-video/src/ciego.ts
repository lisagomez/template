/**
 * El paquete ciego (RF-25 a RF-30) y la correspondencia sellada (RF-28).
 *
 *  - Cada clip válido se copia SIN audio y sin metadatos del contenedor; la pista de video no se toca.
 *  - Su código es aleatorio (azar criptográfico): no deriva del motor, del task_id ni de nada que esté
 *    en el registro. Un id que se repitiera entre el paquete y el registro rompería la ceguera.
 *  - Dentro de cada escena el orden es aleatorio (RF-27).
 *  - La correspondencia código → task_id → motor se escribe FUERA del paquete, con permisos 0600, y en
 *    la sesión solo se enseña su huella. Al revelar se comprueba que sea la misma.
 */
import { randomInt } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { mide, quitaAudio, sha256Archivo } from './medios.js';
import { toma, type Toma } from './tipos.js';

export interface ClipParaCiego { readonly task_id: string; readonly toma: Toma; readonly archivo: string }

const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sin 0/O ni 1/I/L
export const PLANTILLA = 'plantilla.csv';
export const CORRESPONDENCIA = 'correspondencia.json';
export const CABECERA = ['escena', 'formato', 'orden', 'codigo', 'fidelidad', 'coherencia', 'sin_deformaciones', 'calidad', 'lo_publicaria', 'marca_de_agua'] as const;

export const correspondencia = z.object({
  version: z.literal(1),
  entradas: z.array(z.object({ codigo: z.string(), task_id: z.string(), toma })),
});
export type Correspondencia = z.infer<typeof correspondencia>;

const codigo = (usados: Set<string>): string => {
  for (;;) {
    const c = Array.from({ length: 6 }, () => ALFABETO[randomInt(ALFABETO.length)]).join('');
    if (!usados.has(c)) { usados.add(c); return c; }
  }
};

function baraja<T>(xs: readonly T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [a[i], a[j]] = [a[j]!, a[i]!];
  }
  return a;
}

const LEEME = `# Evaluación a ciegas — prueba de motores de video (spec 018)

Cada carpeta es una escena; cada video, un clip con un código que no dice qué motor lo hizo. Los videos
van sin audio y como salieron del motor: no se convirtieron ni se escalaron, así que pueden tener
distinta cantidad de cuadros por segundo.

Llena \`plantilla.csv\`, una fila por código, sin cambiar el orden ni los códigos:

- fidelidad, coherencia, sin_deformaciones, calidad: un entero de 1 a 5.
  - fidelidad a la escena: ¿muestra lo que dice la descripción?
  - coherencia del movimiento: ¿se mueve de forma creíble y continua?
  - sin_deformaciones: 5 = ninguna deformación; 1 = deformaciones graves.
  - calidad de imagen: nitidez, artefactos, estabilidad.
- lo_publicaria: «sí» o «no», ¿lo publicarías tal cual?
- marca_de_agua: «sí» si ves una marca que delate al motor (opcional; si no, déjala vacía).

Si falta una calificación, no se revela qué motor hizo cada clip (RF-31).
`;

export interface Paquete { readonly huellaCorrespondencia: string; readonly clips: number; readonly plantilla: string }

/** Arma el paquete. `paquete` y `sellado` son directorios distintos: el evaluador solo ve el primero. */
export async function empaqueta(clips: readonly ClipParaCiego[], paquete: string, sellado: string): Promise<Paquete> {
  if (existsSync(join(sellado, CORRESPONDENCIA))) throw new Error('ya hay una correspondencia sellada: un paquete por corrida');
  mkdirSync(paquete, { recursive: true });
  mkdirSync(sellado, { recursive: true, mode: 0o700 });
  const usados = new Set<string>();
  const entradas: Correspondencia['entradas'] = [];
  const filas: string[] = [CABECERA.join(',')];
  const grupos = [...new Set(clips.map((c) => `${c.toma.escena}-${c.toma.formato}`))].sort();
  for (const g of grupos) {
    mkdirSync(join(paquete, g), { recursive: true });
    const orden = baraja(clips.filter((c) => `${c.toma.escena}-${c.toma.formato}` === g));
    for (const [n, c] of orden.entries()) {
      const k = codigo(usados);
      await quitaAudio(c.archivo, join(paquete, g, `${k}.mp4`));
      entradas.push({ codigo: k, task_id: c.task_id, toma: c.toma });
      filas.push([c.toma.escena, c.toma.formato, n + 1, k, '', '', '', '', '', ''].join(','));
    }
  }
  writeFileSync(join(paquete, PLANTILLA), `${filas.join('\n')}\n`);
  writeFileSync(join(paquete, 'LEEME.md'), LEEME);
  const ruta = join(sellado, CORRESPONDENCIA);
  writeFileSync(ruta, JSON.stringify(correspondencia.parse({ version: 1, entradas })), { mode: 0o600 });
  chmodSync(ruta, 0o600);
  return { huellaCorrespondencia: await sha256Archivo(ruta), clips: entradas.length, plantilla: join(paquete, PLANTILLA) };
}

const archivosDe = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? archivosDe(join(dir, e.name)) : [join(dir, e.name)]));

/**
 * ¿Es ciego? Sin audio en ningún clip, y ni un `task_id` ni un id de motor en ningún nombre ni en
 * ningún byte del paquete. Se corre al empaquetar, antes de entregarlo.
 */
export async function verificaCeguera(paquete: string, prohibidos: readonly string[]): Promise<string[]> {
  const hallazgos: string[] = [];
  for (const a of archivosDe(paquete)) {
    const nombre = a.slice(paquete.length);
    const bytes = readFileSync(a);
    for (const p of prohibidos) {
      if (nombre.includes(p)) hallazgos.push(`el nombre ${nombre} contiene «${p}»`);
      else if (bytes.includes(Buffer.from(p))) hallazgos.push(`${nombre} lleva «${p}» dentro de sus bytes`);
    }
    if (a.endsWith('.mp4') && (await mide(a)).audio !== false) hallazgos.push(`${nombre} todavía lleva audio (RF-25)`);
  }
  return hallazgos;
}
