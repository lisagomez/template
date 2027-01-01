#!/usr/bin/env node
// mide-bloque: cuenta un bloque `/goal` antes de entregarlo. La regla de los 4000 caracteres vive aqui, no en la prosa
// del SKILL.md: una instruccion que se repite cuatro veces es el sintoma de que falta el script.
//
// Uso: node .claude/skills/goal-compiler/scripts/mide-bloque.mjs <bloque.txt> [mas bloques]
// Sale 1 si alguno pasa de 4000 (`/goal` lo rechaza) y avisa por encima de 3000 (el objetivo, con margen).
//
// Cuenta unidades UTF-16 (`String.length`), que nunca son menos que los caracteres de `wc -m`, e incluye el prefijo
// `/goal `: si cabe aqui, cabe en `/goal`.
import { readFileSync } from 'node:fs';

const LIMITE = 4000;
const OBJETIVO = 3000;

const archivos = process.argv.slice(2);
if (archivos.length === 0) {
  console.error('uso: mide-bloque.mjs <bloque.txt> [mas bloques]');
  process.exit(2);
}

let rojo = false;
for (const archivo of archivos) {
  const largo = readFileSync(archivo, 'utf8').trimEnd().length;
  let estado = 'dentro del objetivo';
  if (largo > LIMITE) {
    estado = 'ROJO: /goal lo rechaza, muda detalle al spec';
    rojo = true;
  } else if (largo > OBJETIVO) {
    estado = 'aviso: cabe, pero pasa del objetivo';
  }
  console.log(`${archivo}: ${largo} de ${LIMITE} (objetivo ${OBJETIVO}): ${estado}`);
}
process.exit(rojo ? 1 : 0);
