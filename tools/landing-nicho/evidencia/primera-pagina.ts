/**
 * La primera página con modelo real, por los tres procesos. El spec pide medirla y corregir la
 * proyección de gasto antes de seguir: aquí se mide.
 * Uso: node evidencia/primera-pagina.ts
 */
import { readFileSync } from 'node:fs';
import { levantaLanding } from '../servicios/levanta.ts';
import { rutas } from '../servicios/comun.ts';
import { conversa, contextosDe, esperaTrio, solicitudDe } from './pide.ts';

const lab = await levantaLanding();
try {
  console.log('PID', JSON.stringify(lab.pids));
  const { vista, conversacion } = await conversa(lab.cliente(), {
    inquilino: 'turno-25', entrada: { objetivo: 'Una landing para despachos', etapas: ['descubre'], contextos: contextosDe('turno-25'), madre: false },
    respuestas: [{ respuesta: 'quita CEDIS y distribuidoras' }, { respuesta: 'quita Pymes que venden por WhatsApp' }, { respuesta: 'sí' }],
  });
  for (const p of conversacion) console.log(`${p.quien}: ${p.texto.slice(0, 200)}`);
  const fin = await esperaTrio(lab, 'turno-25', vista.id, 300_000, (t) => { console.log('estado:', t.map((x) => `${x.task_id}=${x.estado}#${x.intentos}`).join(' ')); });
  const t = solicitudDe(fin).tareas[0]!;
  console.log('fin:', JSON.stringify(t));
  const traza = (await lab.cliente().envia('turno-25', 'traza', { task_id: t.task_id })).artefactos.traza as { eventos: { tipo: string; detalle: Record<string, unknown> }[] };
  for (const e of traza.eventos.filter((x) => x.tipo === 'veredicto')) console.log('veredicto:', JSON.stringify(e.detalle).slice(0, 900));
  const filas = readFileSync(rutas().gasto, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { task_id: string; uso: { entrada: number; salida: number }; costoUsd: number; costoProveedorUsd: number | null; modelo: string });
  for (const f of filas.filter((x) => x.task_id === t.task_id)) console.log('gasto:', JSON.stringify(f));
} finally {
  lab.cierra();
}
