/**
 * Sello por gate (goal optimiza-repo, nodo sello-por-gate): un gate no se repite si su llave —nombre, comando, versión
 * de Node y el contenido de todo lo que lee según el grafo de dependencias— es la de una corrida verde EN ESTA
 * MÁQUINA. Los sellos viven en `.gates-sellos.json` (ignorado por git): son de quien corrió, no del repo. Un gate
 * sellado se reporta como «sellado», nunca como «pasó».
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cargaContexto } from '../ci/contexto.mjs';
import { cierreDirecto, llaveDeGate } from './selector.mjs';

export const RUTA_SELLOS = '.gates-sellos.json';

export function abreSellos(raiz) {
  const ruta = join(raiz, RUTA_SELLOS);
  const sellos = existsSync(ruta) ? JSON.parse(readFileSync(ruta, 'utf8')) : {};
  const ctx = cargaContexto(raiz);
  const llave = (gate) => {
    const esRaiz = ctx.raicesDe.porGate.get(gate.nombre) ?? (() => true);
    return llaveDeGate(gate, cierreDirecto(ctx.grafo, ctx.archivos, esRaiz), raiz);
  };
  return {
    vigente: (gate) => sellos[gate.nombre] === llave(gate),
    anota: (gate) => { sellos[gate.nombre] = llave(gate); writeFileSync(ruta, `${JSON.stringify(sellos, null, 2)}\n`); },
  };
}
