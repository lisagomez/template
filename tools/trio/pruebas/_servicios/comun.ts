/** Lo que comparten los tres procesos del departamento de juguete. Solo para las pruebas del trío. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Chequeo, Departamento } from '../../dist/index.js';

export const dicenHola: Chequeo = ({ raiz }) => {
  const texto = readFileSync(join(raiz, 'saludo.txt'), 'utf8').trim();
  return texto === 'hola'
    ? { hallazgos: [], evidencia: 'saludo.txt dice hola' }
    : { hallazgos: [{ regla: 'saludo', evidencia: `saludo.txt dice «${texto}»`, archivo: 'saludo.txt' }], evidencia: '1 hallazgo' };
};

/** Pasa el modo del sabotaje en el contexto de la tarea. Es dato de la prueba, no del trío. */
export const departamentoDemo: Departamento = {
  nombre: 'demo',
  async avanza(_s, entrada) {
    return {
      tipo: 'tareas', fase: 'en_trio', datos: {},
      tareas: [{ objetivo: 'escribe un saludo', criterios_aceptacion: ['saludo.txt dice hola'], contexto: { modo: entrada.modo ?? 'corrige' }, limites: { intentos_max: Number(entrada.intentos_max ?? 3) } }],
    };
  },
};
