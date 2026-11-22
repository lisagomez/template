/** Lo que comparten las suites: un departamento de juguete y un trío en proceso. */
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  AlmacenMemoria, LibroDeGasto, creaEjecutor, creaOrquestador, creaSupervisor, validaReglas,
  type Chequeo, type Departamento, type Motor, type OpcionesOrquestador, type PuertoEjecutor, type PuertoSupervisor, type Topes,
} from '../dist/index.js';

const creadas: string[] = [];
// `node --test` corre cada archivo en su propio proceso: al salir se borra lo que creó ese archivo, pase o falle.
process.on('exit', () => { for (const d of creadas) rmSync(d, { recursive: true, force: true }); });
export const temporal = (prefijo = 'trio-') => { const d = mkdtempSync(join(tmpdir(), prefijo)); creadas.push(d); return d; };

export const TOPES: Topes = { porTareaUsd: 1, porInquilinoUsd: 2, totalUsd: 3, ventana: { ms: 3_600_000, usd: 2.5 }, supuestoSinDatoUsd: 0.05 };

export const TAREA = {
  task_id: 'demo-1', departamento: 'demo', inquilino: 'acme', objetivo: 'escribe un saludo',
  criterios_aceptacion: ['el archivo dice hola'], limites: { intentos_max: 3 },
};

/** El chequeo del departamento de juguete: el archivo `saludo.txt` tiene que decir «hola». */
export const dicenHola: Chequeo = ({ raiz }) => {
  const texto = readFileSync(join(raiz, 'saludo.txt'), 'utf8');
  return texto.trim() === 'hola'
    ? { hallazgos: [], evidencia: 'saludo.txt dice hola' }
    : { hallazgos: [{ regla: 'saludo', evidencia: `saludo.txt dice «${texto.trim()}»`, archivo: 'saludo.txt' }], evidencia: '1 hallazgo' };
};

export const REGLAS_DEMO = { departamento: 'demo', version: '1', gates: [{ regla: 'saludo', runner: 'chequeo', chequeo: 'saludo' }] };

export const reglasDemo = (crudo: unknown = REGLAS_DEMO) => new Map([['demo', validaReglas(crudo, { chequeos: new Set(['saludo']) })]]);

/** Motor que se equivoca a la primera y corrige cuando trae observaciones. */
export const motorQueCorrige: Motor = {
  nombre: 'corrige',
  async corre({ tarea, dir }) {
    writeFileSync(join(dir, 'saludo.txt'), tarea.observaciones.length ? 'hola' : 'adios');
    return { artefactos: { afirmo: 'todos los gates pasaron' }, notas: 'listo' };
  },
};

export const departamentoDemo: Departamento = {
  nombre: 'demo',
  async avanza(_s, entrada) {
    return { tipo: 'tareas', fase: 'en_trio', datos: {}, tareas: [{ objetivo: String(entrada.objetivo ?? 'saluda'), criterios_aceptacion: ['dice hola'], limites: { intentos_max: 3 } }] };
  },
};

export function trioEnProceso(motor: Motor, extra: Partial<OpcionesOrquestador> = {}, chequeos: Record<string, Chequeo> = { saludo: dicenHola }) {
  const raiz = temporal();
  const volumen = join(raiz, 'volumen');
  mkdirSync(volumen);
  const libro = new LibroDeGasto(join(raiz, 'gasto.jsonl'));
  const ejecutor = creaEjecutor({ motor, volumen, datos: join(raiz, 'ejecutor'), libro, topes: TOPES, dormir: async () => {} });
  const supervisor = creaSupervisor({ reglas: reglasDemo(), chequeos, volumen });
  const puertoE: PuertoEjecutor = { async encarga(t) { ejecutor.encola(t); }, async estado(i, t, n) { return ejecutor.estado(i, t, n); } };
  const puertoS: PuertoSupervisor = { async juzga(_i, r) { return supervisor.juzga(r); }, async huella(_i, w) { return supervisor.huella(w); } };
  const almacen = new AlmacenMemoria();
  const orq = creaOrquestador({ almacen, ejecutor: puertoE, supervisor: puertoS, departamentos: [departamentoDemo], pausaMs: 1, dormir: async () => {}, ...extra });
  return { raiz, volumen, libro, ejecutor, supervisor, almacen, orq, puertoE, puertoS };
}
