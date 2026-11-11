/**
 * Aprobación por huella y su revocación al cambiar un byte, en los tres procesos, sobre la página sin
 * contexto de la matriz. El byte se restituye al final y la aprobación vuelve a ser vigente: la huella
 * ata la aprobación a los bytes, no a un momento.
 *
 * Uso: node evidencia/aprueba.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { rutas } from '../servicios/comun.ts';
import { levantaLanding } from '../servicios/levanta.ts';

interface Matriz { filas: { inquilino: string; task_id: string; sinContexto: boolean; huella: string; worktree: string }[]; solicitudes: { inquilino: string; id: string }[] }

const r = rutas();
const m = JSON.parse(readFileSync(join(r.salida, 'matriz.json'), 'utf8')) as Matriz;
const f = m.filas.find((x) => x.sinContexto)!;
const solicitud = m.solicitudes.filter((s) => s.inquilino === f.inquilino).at(-1)!.id;
const lab = await levantaLanding({ redactor: 'plantillas', salida: 'ignore' });
const persona = lab.cliente({ persona: true });
const vigencia = async () => ((await persona.envia(f.inquilino, 'traza', { task_id: f.task_id })).artefactos.traza as { vigencia: string }).vigencia;
const archivo = join(r.volumen, f.worktree, 'sitio/index.html');
const original = readFileSync(archivo);

try {
  console.log(`Página: ${f.inquilino}, tarea ${f.task_id}`);
  console.log(`Huella del veredicto: ${f.huella}`);
  console.log(`Antes de aprobar: ${await vigencia()}`);
  const mala = await persona.envia(f.inquilino, 'aprueba', { task_id: f.task_id, huella: 'a'.repeat(64), persona: 'el laboratorio' }, { taskId: solicitud });
  console.log(`Aprobar otra huella: ${JSON.stringify(mala.artefactos.aprobacion)}`);
  const buena = await persona.envia(f.inquilino, 'aprueba', { task_id: f.task_id, huella: f.huella, persona: 'el laboratorio' }, { taskId: solicitud });
  console.log(`Aprobar la huella exacta: ${JSON.stringify(buena.artefactos.aprobacion)}`);
  console.log(`Tras aprobar: ${await vigencia()}`);
  writeFileSync(archivo, Buffer.concat([original, Buffer.from(' ')]));
  console.log(`Tras cambiar un byte de sitio/index.html: ${await vigencia()}`);
  writeFileSync(archivo, original);
  console.log(`Con el byte restituido: ${await vigencia()}`);
} finally {
  writeFileSync(archivo, original);
  lab.cierra();
}
