/**
 * Reúne la evidencia de la corrida en un documento versionado: `.datos/` no entra al repo. Corre cada
 * evidencia, sin gastar modelo, y pega su salida tal cual.
 *
 * Uso: node evidencia/reune.ts <paquete de Turno 25 para las siembras de navegador>
 */
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { REPO, rutas } from '../servicios/comun.ts';

const r = rutas();
const m = JSON.parse(readFileSync(join(r.salida, 'matriz.json'), 'utf8')) as { filas: { inquilino: string; nicho: string | null; etapa: string; worktree: string }[]; rejuzgada: { aprobadas: number; total: number; reglas: string } };
const f = m.filas.find((x) => x.inquilino === 'turno-25' && x.nicho === 'despachos-contables' && x.etapa === 'descubre')!;
const corre = (script: string, ...args: string[]) => {
  const p = spawnSync(process.execPath, [resolve(REPO, script), ...args], { encoding: 'utf8', timeout: 240_000, cwd: REPO });
  return `${p.stdout}`.trim();
};

const trozos: [string, string][] = [
  ['Trío en tres procesos: traza de una tarea', `\`\`\`\n${corre('tools/trio/evidencia/traza.ts')}\n\`\`\``],
  ['Siembras: una por chequeo', corre('tools/landing-nicho/evidencia/siembras.ts')],
  ['Siembras con navegador real', corre('tools/landing-nicho/evidencia/siembras-navegador.ts', join(r.volumen, f.worktree))],
  ['Marca con regla dura que choca', `\`\`\`\n${corre('tools/landing-nicho/evidencia/marca-choca.ts')}\n\`\`\``],
];

const rechazos = (ruta: string) => {
  const lista = JSON.parse(readFileSync(ruta, 'utf8')) as { regla: string }[];
  const por: Record<string, number> = {};
  for (const x of lista) por[x.regla] = (por[x.regla] ?? 0) + 1;
  return Object.entries(por).map(([k, v]) => `${k}: ${v}`).join(', ') || 'ninguno';
};

const salida = [
  '# Evidencia de la corrida 1',
  '',
  'Generado por `tools/landing-nicho/evidencia/reune.ts`, salvo la nota de la parada. Las capturas y los paquetes viven en `tools/landing-nicho/.datos/`, sin versionar.',
  '',
  `Rejuzgadas con el Supervisor final: ${m.rejuzgada.aprobadas} de ${m.rejuzgada.total}, con la misma huella. Huella de las reglas: \`sha256:${m.rejuzgada.reglas}\`.`,
  '',
  `Rechazos del Supervisor al modelo real. Primera matriz: ${rechazos(join(r.salida, '../primera-matriz/rechazos.json'))}. Matriz final: ${rechazos(join(r.salida, 'rechazos.json'))}.`,
  '',
  readFileSync(join(r.salida, 'informe.md'), 'utf8').trim(),
  ...trozos.flatMap(([t, c]) => ['', `## ${t}`, '', c]),
  '',
].join('\n');
writeFileSync(resolve(REPO, 'docs/goals/landing-nicho-evidencia.md'), salida);
console.log(`${salida.split('\n').length} líneas en docs/goals/landing-nicho-evidencia.md`);
