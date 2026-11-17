/**
 * Lo común de las pruebas de Gmail y agenda: un `gog` falso que anota cada comando que recibe y contesta con los datos
 * de la prueba, y el Oráculo corrido como proceso, como lo corre el laboratorio. Nunca se llama al `gog` real.
 */
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');

const GOG_FALSO = `#!/usr/bin/env node
import { appendFileSync, copyFileSync, readFileSync } from 'node:fs';
const args = process.argv.slice(2);
appendFileSync(process.env.GOG_FALSO_LOG, JSON.stringify(args) + '\\n');
const f = JSON.parse(readFileSync(process.env.GOG_FALSO_DATOS, 'utf8'));
const valor = (x) => { const i = args.indexOf(x); return i >= 0 ? args[i + 1] : undefined; };
const sale = (o) => process.stdout.write(JSON.stringify(o));
const [a, b] = args;
if (a === 'gmail' && b === 'labels') sale(f.etiquetas);
else if (a === 'gmail' && b === 'search') {
  const paginas = f.busquedas[args[2]] ?? [[]];
  const i = Number(valor('--page') ?? 0);
  sale({ threads: paginas[i], nextPageToken: i + 1 < paginas.length ? String(i + 1) : '' });
} else if (a === 'gmail' && b === 'thread') sale({ thread: f.hilos[args[3]], downloaded: [] });
else if (a === 'gmail' && b === 'attachment') { copyFileSync(f.adjuntos[args[2] + ':' + args[3]], valor('--out')); sale({ path: valor('--out') }); }
else if (a === 'calendar' && b === 'calendars') sale(f.calendarios);
else if (a === 'calendar' && b === 'events') sale({ events: f.eventos[valor('--cal')] ?? [], nextPageToken: '' });
else { process.stderr.write('comando no esperado: ' + args.join(' ')); process.exit(9); }
`;

/** Instala el `gog` falso en `dir` con estos datos y devuelve el entorno del Oráculo para la prueba. */
export function instalaGog(dir: string, datos: unknown): Record<string, string> {
  const binario = join(dir, 'gog-falso.mjs');
  writeFileSync(binario, GOG_FALSO);
  chmodSync(binario, 0o755);
  writeFileSync(join(dir, 'datos.json'), JSON.stringify(datos));
  // Sin las variables del motor de OCR (PRP-017): si la máquina las exporta, en estas pruebas no cuentan salvo que la prueba las ponga.
  return { GOG_BIN: binario, GOG_FALSO_DATOS: join(dir, 'datos.json'), GOG_FALSO_LOG: join(dir, 'llamadas.log'), ORACULO_HOME: join(dir, 'home'), ORACULO_DB_PATH: '', ORACULO_BLOBS_PATH: '', ORACULO_RFC_EMPRESA: '', TESSERACT_CMD: '', TESSDATA_PREFIX: '', LD_LIBRARY_PATH: '' };
}

export function oraculo(env: Record<string, string>, ...args: string[]) {
  const r = spawnSync(process.execPath, [join(raiz, 'src', 'cli.ts'), ...args], { cwd: raiz, encoding: 'utf8', env: { ...process.env, ...env } });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr, json: () => JSON.parse(r.stdout) as Record<string, unknown> };
}

/** Cada comando que recibió el `gog` falso, en orden. */
export const llamadas = (env: Record<string, string>) =>
  existsSync(env.GOG_FALSO_LOG!) ? readFileSync(env.GOG_FALSO_LOG!, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as string[]) : [];
