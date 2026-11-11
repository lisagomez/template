/**
 * Una marca ficticia con una regla dura que choca con el ajuste de contraste: se reporta, no se
 * altera. Enseña las dos capturas, con y sin regla, y lo que hace el Supervisor con ese conflicto.
 *
 * Uso: node evidencia/marca-choca.ts
 */
import { capturaMarca, type ReglaDura } from '../dist/index.js';
import { escena, juzga, copia } from '../pruebas/_ayuda.ts';

const FRASE = 'verde lima y crema';
const reglas: ReglaDura[] = [
  { tipo: 'color-exacto', texto: 'El verde lima de la guía es intocable', rol: 'acento', hex: '#C4E538' },
  { tipo: 'color-exacto', texto: 'Sobre el verde lima, siempre blanco', rol: 'sobreAcento', hex: '#FFFFFF' },
];

const sinRegla = capturaMarca({ frase: FRASE }, { nombre: 'Lima', reglasDeMarca: [] });
const conRegla = capturaMarca({ frase: FRASE }, { nombre: 'Lima', reglasDeMarca: reglas });

console.log(`Frase: «${FRASE}»\n`);
console.log(`Sin regla dura, el ajuste automático deja: acento ${sinRegla.colores.acento}, texto sobre acento ${sinRegla.colores.sobreAcento}.`);
console.log(`Notas: ${sinRegla.notas.join('; ') || 'ninguna'}\n`);
console.log(`Con regla dura: acento ${conRegla.colores.acento}, texto sobre acento ${conRegla.colores.sobreAcento}. La regla no se tocó.`);
console.log(`Notas: ${conRegla.notas.join('; ')}`);
console.log(`Conflictos reportados: ${JSON.stringify(conRegla.conflictos)}\n`);

const e = copia(await escena('turno-25', 'despachos-contables', 'descubre'));
e.expediente.guardaMarca('turno-25', { ...e.marca, conflictos: conRegla.conflictos });
const v = await juzga(e);
const h = v.hallazgos.find((x) => x.regla === 'marca_confirmada');
console.log(`Y el Supervisor, con ese conflicto en el expediente: ${v.veredicto}, escala a una persona: ${String(h?.escalar === true)}.`);
console.log(`Hallazgo: ${h?.evidencia}`);
