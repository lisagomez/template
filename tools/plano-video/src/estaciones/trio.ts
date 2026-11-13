/**
 * El trío del video en un solo proceso (spec 016, RF-73): el Orquestador con el departamento de video (quien reparte), el
 * Ejecutor con el motor de las estaciones (un agente por video, en su carpeta por tarea e intento) y el Supervisor con
 * las reglas de video, que lee la verdad del expediente y vuelve a medir y a oír el video. Un rechazo vuelve al agente
 * con sus hallazgos hasta el tope de intentos y luego escala a una persona; una persona aprueba la huella exacta.
 *
 * En proceso porque el video ya pide un render de uno en uno y una voz de 1,3 GB: tres procesos no ganan nada aquí.
 * Ninguno de los tres tiene llaves: los servicios externos (fase 7b) se piden al proceso de medios (`externos`), que es el
 * único que las tiene; el Supervisor le pregunta por su lado si una imagen generada es la que guardó para ese negocio.
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import {
  AlmacenMemoria, LibroDeGasto, cargaReglas, creaEjecutor, creaOrquestador, creaSupervisor,
  type AlmacenTrio, type Ejecutor, type Orquestador, type PuertoEjecutor, type PuertoSupervisor, type Supervisor, type Topes,
} from '../../../trio/dist/index.js';
import { RAIZ_HERRAMIENTA } from '../navegador.js';
import { CHEQUEOS_VIDEO, EXIGIDAS_VIDEO } from '../revision/chequeos.js';
import type { MotorDeVoz } from '../voz.js';
import { departamentoVideo, ExpedienteVideo } from './departamento.js';
import { motorVideo, type OpcionesMotorVideo } from './motor.js';

export interface OpcionesTrioVideo extends Omit<OpcionesMotorVideo, 'voz'> {
  /** Donde viven el volumen de los paquetes, los datos del Ejecutor, el expediente y el libro de gasto. */
  readonly carpeta: string;
  readonly topes: Topes;
  /** La voz que graba (Ejecutor) y oye (Supervisor). Se abre una vez y se comparte: pesa. */
  readonly voz: () => MotorDeVoz;
  readonly almacen?: AlmacenTrio;
  readonly intentosMax?: number;
  /** Las reglas (`reglas/video.json` por defecto): cambiarlas es CDC. */
  readonly reglas?: string;
}

export interface TrioVideo {
  readonly orquestador: Orquestador;
  readonly ejecutor: Ejecutor;
  readonly supervisor: Supervisor;
  readonly expediente: ExpedienteVideo;
  readonly libro: LibroDeGasto;
  readonly volumen: string;
}

export function trioDeVideo(o: OpcionesTrioVideo): TrioVideo {
  const volumen = join(o.carpeta, 'volumen');
  mkdirSync(volumen, { recursive: true });
  let voz: MotorDeVoz | null = null;
  const unaVoz = () => (voz ??= o.voz());
  const expediente = new ExpedienteVideo(join(o.carpeta, 'expediente'));
  const libro = new LibroDeGasto(join(o.carpeta, 'gasto.jsonl'));
  const ejecutor = creaEjecutor({ motor: motorVideo({ ...o, voz: unaVoz }), volumen, datos: join(o.carpeta, 'ejecutor'), libro, topes: o.topes, departamentos: ['video'] });
  const reglas = cargaReglas(o.reglas ?? join(RAIZ_HERRAMIENTA, 'reglas'), { chequeos: new Set(Object.keys(CHEQUEOS_VIDEO)), exigidas: EXIGIDAS_VIDEO });
  const supervisor = creaSupervisor({ reglas, chequeos: CHEQUEOS_VIDEO, volumen, referencia: () => ({ expediente, voz: unaVoz, ...(o.revisa ? { revisa: o.revisa } : {}), ...(o.externos ? { medios: o.externos } : {}) }) });
  const puertoE: PuertoEjecutor = { async encarga(t) { ejecutor.encola(t); }, async estado(i, t, n) { return ejecutor.estado(i, t, n); } };
  const puertoS: PuertoSupervisor = { async juzga(_i, r) { return supervisor.juzga(r); }, async huella(_i, w) { return supervisor.huella(w); } };
  const orquestador = creaOrquestador({
    almacen: o.almacen ?? new AlmacenMemoria(), ejecutor: puertoE, supervisor: puertoS,
    departamentos: [departamentoVideo({ materialDe: o.materialDe, expediente, ...(o.intentosMax ? { intentosMax: o.intentosMax } : {}) })],
  });
  return { orquestador, ejecutor, supervisor, expediente, libro, volumen };
}
