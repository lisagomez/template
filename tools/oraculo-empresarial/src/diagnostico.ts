/**
 * `diagnostico` (1.5.0): qué tiene y qué le falta a esta máquina para cada parte del Oráculo, sin tocar nada. Lo
 * obligatorio es Node y una casa escribible; lo demás habilita una parte y su ausencia se dice, no se oculta.
 * No imprime el valor de ninguna variable de entorno: solo si está (las rutas que da son las del propio Oráculo).
 */
import { execFileSync } from 'node:child_process';
import { accessSync, constants, existsSync } from 'node:fs';
import { delimiter, dirname, join } from 'node:path';
import type { AlmacenSqliteLocal } from './almacen/sqlite-local.ts';
import { SS_TRIAGE_DEL_REPO, entornoDelHijo } from './acciones/triage-sap.ts';
import { raizDistribucion, versionDelOraculo } from './casa.ts';
import { carpetaDeRespaldos, listarRespaldos } from './respaldo.ts';

const NODE_MINIMO = [22, 18] as const;

export function enPath(nombre: string, path = process.env.PATH ?? ''): string | null {
  const extensiones = process.platform === 'win32' ? ['.exe', '.cmd', ''] : [''];
  for (const dir of path.split(delimiter).filter(Boolean)) for (const ext of extensiones) if (existsSync(join(dir, nombre + ext))) return join(dir, nombre + ext);
  return null;
}

const escribible = (dir: string) => { try { accessSync(dir, constants.W_OK); return true; } catch { return false; } };

function triageListo(ruta: string): boolean {
  if (!existsSync(ruta)) return false;
  try { execFileSync(process.execPath, [ruta, '--help'], { stdio: 'ignore', timeout: 20_000, env: entornoDelHijo(process.env) }); return true; } catch { return false; }
}

export function diagnostico(almacen: AlmacenSqliteLocal, env: NodeJS.ProcessEnv = process.env) {
  const [mayor, menor] = process.versions.node.split('.').map(Number) as [number, number];
  const casa = dirname(almacen.rutaDb);
  const triage = env.ORACULO_SS_TRIAGE || SS_TRIAGE_DEL_REPO;
  const respaldos = listarRespaldos(carpetaDeRespaldos(almacen));
  return {
    oraculo: versionDelOraculo(), distribucion: raizDistribucion() !== null,
    node: { version: process.versions.node, cumple: mayor > NODE_MINIMO[0] || (mayor === NODE_MINIMO[0] && menor >= NODE_MINIMO[1]), exige: `>=${NODE_MINIMO.join('.')}` },
    casa: { ruta: casa, escribible: escribible(casa), porVariable: !!env.ORACULO_HOME },
    triageSap: { listo: triageListo(triage), para: 'atender (etiquetas con acción triage-sap)' },
    google: { gog: !!(env.GOG_BIN || enPath('gog')), para: 'ingestar-drive, ingestar-gmail, ingestar-agenda y atender' },
    pdf: { pdftotext: !!enPath('pdftotext'), para: 'leer PDF con capa de texto' },
    ocr: { motor: !!(env.TESSERACT_CMD && existsSync(env.TESSERACT_CMD)), bwrap: !!enPath('bwrap'), para: 'leer las capturas de un DUMP (los dos hacen falta)' },
    respaldos: { cuantos: respaldos.length, ultimo: respaldos[0]?.fecha ?? null },
  };
}
