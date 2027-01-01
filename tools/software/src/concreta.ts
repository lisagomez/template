/**
 * Concretar una entrega aprobada: una persona dijo que sí a una huella, y se crea una rama local con exactamente ese
 * parche sobre su base. Es el `publicar-rama.sh` de Hermes sin sus dos huecos: allá nada ataba lo aprobado a lo que se
 * publicaba (se colaban restos de reintentos y artefactos de los gates), y se hacía commit en el mismo árbol del
 * Ejecutor. Aquí:
 *
 *  - la huella del paquete se recalcula y tiene que ser la aprobada: un byte distinto y no se concreta;
 *  - el commit se hace en un árbol nuevo, desde la base, con el parche y nada más;
 *  - la rama es `software/<nombre>` y no puede existir; nunca es `main`, nunca se toca la rama actual y no hay push.
 *
 * Publicarla (validate completo, push y PR) sigue el flujo de siempre, y fusionar es del laboratorio.
 */
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { huellaDe } from '../../trio/dist/index.js';
import { abreArbol, aplicaParche, cierraArbol, git, RE_SHA } from './arbol.js';

export const RE_RAMA = /^software\/[a-z0-9][a-z0-9._-]{0,60}$/;

export interface PedidoConcretar {
  readonly repo: string;
  readonly paquete: string;
  /** La huella que aprobó la persona: entera, o un prefijo de al menos 12 caracteres. */
  readonly huella: string;
  /** La huella que juzgó el Supervisor, del informe. */
  readonly juzgada: string;
  readonly rama: string;
  readonly mensaje: string;
}

export function concreta(p: PedidoConcretar): { readonly rama: string; readonly commit: string } {
  if (!RE_RAMA.test(p.rama)) throw new Error(`rama no aceptada: ${p.rama} (va como software/<nombre>)`);
  if (p.huella.length < 12 || !p.juzgada.startsWith(p.huella)) throw new Error('la huella aprobada no es la que juzgó el Supervisor');
  const actual = huellaDe(p.paquete);
  if (actual !== p.juzgada) throw new Error('el paquete cambió después de juzgarse: su huella ya no es la aprobada');
  const base = readFileSync(join(p.paquete, 'base'), 'utf8').trim();
  if (!RE_SHA.test(base)) throw new Error('el paquete no trae una base válida');
  let existe = true;
  try { git(p.repo, ['rev-parse', '--verify', '--quiet', `refs/heads/${p.rama}`]); } catch { existe = false; }
  if (existe) throw new Error(`la rama ${p.rama} ya existe`);
  const dir = join(mkdtempSync(join(tmpdir(), 'software-concreta-')), 'arbol');
  try {
    abreArbol(p.repo, dir, base);
    aplicaParche(dir, readFileSync(join(p.paquete, 'cambio.patch'), 'utf8'));
    git(dir, ['add', '-A']);
    git(dir, ['-c', 'commit.gpgsign=false', 'commit', '--quiet', '-m', p.mensaje]);
    const commit = git(dir, ['rev-parse', 'HEAD']).trim();
    git(p.repo, ['branch', p.rama, commit]);
    return { rama: p.rama, commit };
  } finally {
    cierraArbol(p.repo, dir);
  }
}
