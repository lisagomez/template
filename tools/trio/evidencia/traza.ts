/**
 * La traza del camino entero, en tres procesos separados por A2A, para pegarla como evidencia.
 * Uso: node tools/trio/evidencia/traza.ts
 */
import { levantaTrio } from '../pruebas/_levanta.ts';

const t = await levantaTrio();
try {
  console.log(`Tres procesos: ${JSON.stringify(t.pids)}. Este proceso, el cliente: ${process.pid}.\n`);
  const c = t.cliente();
  const v = await c.envia('acme', 'pide', { departamento: 'demo', entrada: { modo: 'corrige' } });
  const fin = await t.espera('acme', v.id);
  const tarea = (fin.artefactos.solicitud?.tareas as { task_id: string; huella: string }[])[0]!;
  const { eventos } = (await c.envia('acme', 'traza', { task_id: tarea.task_id })).artefactos.traza as { eventos: { tipo: string; detalle: Record<string, unknown> }[] };
  const pinta: Readonly<Record<string, (d: Record<string, unknown>) => string>> = {
    recibida: (d) => `RECIBIDA    objetivo: ${String(d.objetivo)}`,
    tarea: (d) => `TAREA       intento ${String(d.intento)}${(d.observaciones as string[]).length ? `, con observaciones: ${(d.observaciones as string[]).join('; ')}` : ''}`,
    resultado: (d) => `RESULTADO   intento ${String(d.intento)}: ${String(d.worktree)}, ${String(d.archivos)} archivo(s). El Ejecutor afirma ${JSON.stringify(d.afirma)} y eso no cuenta`,
    veredicto: (d) => `VEREDICTO   ${String(d.veredicto).toUpperCase()}: ${JSON.stringify(d.hallazgos)} huella ${String(d.huella).slice(0, 12)}…`,
    espera_persona: (d) => `ESPERA      a una persona, con la huella ${String(d.huella).slice(0, 12)}…`,
  };
  for (const e of eventos) if (pinta[e.tipo]) console.log(pinta[e.tipo]!(e.detalle));
  console.log(`\nEstado A2A de la solicitud: ${fin.estado}: ${fin.motivo ?? ''}`);
  const persona = t.cliente({ persona: true });
  const a = await persona.envia('acme', 'aprueba', { task_id: tarea.task_id, huella: tarea.huella, persona: 'el laboratorio' }, { taskId: v.id, contextId: fin.contextId });
  const ok = a.artefactos.aprobacion as { ok: boolean; huella: string };
  console.log(`Una persona aprueba la huella sha256:${ok.huella}: ok ${String(ok.ok)}. Estado A2A: ${a.estado}.`);
} finally {
  t.cierra();
}
