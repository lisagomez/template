import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import type { Corrida, Ejecuta, OpcionesCorrida } from '../dist/aislado.js';
import { abreArbol, cierraArbol, git, parcheDe } from '../dist/arbol.js';

export const temporal = (prefijo = 'software-') => mkdtempSync(join(tmpdir(), prefijo));

/** Escribe (o borra, con `null`) cada archivo; `undefined` no toca nada. */
export function escribe(raiz: string, archivos: Readonly<Record<string, string | null | undefined>>): void {
  for (const [ruta, texto] of Object.entries(archivos)) {
    if (texto === undefined) continue;
    const p = join(raiz, ruta);
    if (texto === null) { rmSync(p, { force: true }); continue; }
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, texto);
  }
}

/** Un repo de juguete con dos herramientas y su commit base. */
export function repoDeJuguete(): { repo: string; base: string } {
  const repo = temporal('software-repo-');
  git(repo, ['init', '--quiet', '-b', 'main']);
  git(repo, ['config', 'user.email', 'pruebas@ejemplo.invalid']);
  git(repo, ['config', 'user.name', 'pruebas']);
  escribe(repo, {
    'package.json': '{ "name": "juguete", "scripts": { "lint": "eslint ." } }\n',
    'tools/demo/README.md': '# demo\n',
    'tools/demo/src/a.ts': 'export const a = (x: number): number => x + 1;\n',
    'tools/demo/pruebas/a.ts': "import { a } from '../src/a.js';\nvoid a;\n",
    'tools/otra/src/x.ts': 'export const x = 1;\n',
  });
  git(repo, ['add', '-A']);
  git(repo, ['commit', '--quiet', '-m', 'base']);
  return { repo, base: git(repo, ['rev-parse', 'HEAD']).trim() };
}

/** El parche que dejan unos archivos escritos sobre la base. */
export function parcheCon(repo: string, base: string, archivos: Readonly<Record<string, string | null>>): string {
  const dir = join(temporal('software-p-'), 'arbol');
  abreArbol(repo, dir, base);
  try {
    escribe(dir, archivos);
    return parcheDe(dir, base);
  } finally {
    cierraArbol(repo, dir);
  }
}

/** Un ejecutor falso: anota cada corrida y responde lo que diga `decide` (exit 0 si no dice nada). */
export function ejecutaFalso(decide: (argv: readonly string[]) => Partial<Corrida> = () => ({})) {
  const vistas: { argv: readonly string[]; o: OpcionesCorrida }[] = [];
  const ejecuta: Ejecuta = async (argv, o) => {
    vistas.push({ argv, o });
    return { codigo: 0, salida: 'listo', vencida: false, ...decide(argv) };
  };
  return { ejecuta, vistas };
}
