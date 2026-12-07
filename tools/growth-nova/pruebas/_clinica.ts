/**
 * La clínica sintética con canario (PRP-025): la comparten las pruebas de la skill de propuestas y las del CLI.
 * El canario va en los nombres de campaña, conjunto y anuncio de los dos exports, en el gasto de una semana de un
 * anuncio, y en lo cobrado y los pacientes nuevos de un día del registro.
 */
import assert from 'node:assert/strict';
import { clinicaPlantada } from '../dist/sinteticos/index.js';

export const CANARIO = 'CANARIO-CEREBRO-9Z';
export const GASTO_CANARIO = 1234.57;
export const COBRADO_CANARIO = 98765.43;
export const PACIENTES_CANARIOS = 73519;
const DIA = 864e5;

type Clinica = ReturnType<typeof clinicaPlantada>;
type Fila = Record<string, unknown>;

/**
 * La clínica con el canario dentro. El embudo se ajusta en la fila sin campaña de la semana del día del canario, para
 * que siga cuadrando con el registro: así la entrega no cambia de forma, solo lleva el canario dentro.
 */
export function conCanario(c: Clinica): Clinica {
  const nombres = (f: Fila) => Object.fromEntries(['campaign_name', 'adset_name', 'ad_name'].filter((k) => k in f).map((k) => [k, CANARIO]));
  const i = 10;
  const dia = c.registro.ventas[i]!;
  const [dCobrado, dPacientes] = [COBRADO_CANARIO - dia.total, PACIENTES_CANARIOS - dia.pedidos];
  const lunes = new Date(Date.parse(dia.fecha) - ((new Date(dia.fecha).getUTCDay() + 6) % 7) * DIA).toISOString().slice(0, 10);
  const filas = c.embudo.filas.map((f) => (f.semana === lunes && f.campana === null
    ? { ...f, agendadas: f.agendadas + dPacientes, llegaron: f.llegaron + dPacientes, iniciaron: f.iniciaron + dPacientes, cobrado: Math.round((f.cobrado + dCobrado) * 100) / 100 }
    : f));
  assert.ok(filas.some((f, k) => f !== c.embudo.filas[k]), 'la semana del canario no tiene fila sin campaña');
  return {
    ...c,
    // El gasto, en una semana de un anuncio: se guarda tal cual (el export diario se suma por día y no lo guardaría).
    semanal: { ...c.semanal, data: c.semanal.data.map((f, k) => ({ ...f, ...nombres(f), ...(k === 0 ? { spend: String(GASTO_CANARIO) } : {}) })) },
    diario: { ...c.diario, data: c.diario.data.map((f) => ({ ...f, ...nombres(f) })) },
    registro: { ...c.registro, ventas: c.registro.ventas.map((v, k) => (k === i ? { ...v, total: COBRADO_CANARIO, pedidos: PACIENTES_CANARIOS } : v)) },
    embudo: { ...c.embudo, filas },
  };
}
