/**
 * Lo que el Supervisor le rechazó al modelo real durante la matriz, con su regla y su evidencia. Es
 * la mejor medida del filtro: lo que un modelo de verdad escribió y no pasó.
 * Uso: node evidencia/rechazos.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { rutas } from '../servicios/comun.ts';
import { levantaLanding } from '../servicios/levanta.ts';

interface Matriz { filas: { inquilino: string; task_id: string; nicho: string | null; etapa: string; intentos: number; estado: string }[] }
interface Evento { tipo: string; detalle: { intento?: number; veredicto?: string; hallazgos?: { regla: string; evidencia: string }[] } }

const r = rutas();
const m = JSON.parse(readFileSync(join(r.salida, 'matriz.json'), 'utf8')) as Matriz;
const lab = await levantaLanding({ redactor: 'plantillas', salida: 'ignore' });
const salida: { inquilino: string; pagina: string; etapa: string; intento: number; regla: string; evidencia: string }[] = [];
try {
  const c = lab.cliente();
  for (const f of m.filas.filter((x) => x.intentos > 1)) {
    const { eventos } = (await c.envia(f.inquilino, 'traza', { task_id: f.task_id })).artefactos.traza as unknown as { eventos: Evento[] };
    for (const e of eventos.filter((x) => x.tipo === 'veredicto' && x.detalle.veredicto === 'rechazado')) {
      for (const h of e.detalle.hallazgos ?? []) salida.push({ inquilino: f.inquilino, pagina: f.nicho ?? 'madre', etapa: f.etapa, intento: e.detalle.intento ?? 0, regla: h.regla, evidencia: h.evidencia });
    }
  }
} finally {
  lab.cierra();
}
writeFileSync(join(r.salida, 'rechazos.json'), JSON.stringify(salida, null, 1));
const por: Record<string, number> = {};
for (const s of salida) por[s.regla] = (por[s.regla] ?? 0) + 1;
console.log(JSON.stringify(por));
for (const s of salida) console.log(`${s.inquilino}/${s.pagina}/${s.etapa}#${s.intento} ${s.regla}: ${s.evidencia.slice(0, 170)}`);
