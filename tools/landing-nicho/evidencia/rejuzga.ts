/**
 * Vuelve a juzgar todos los paquetes con el Supervisor de hoy, sin gastar modelo. Cuando cambia un
 * chequeo o el medidor, una aprobación vieja no prueba nada: se repite y se actualizan las medidas.
 * La huella tiene que seguir siendo la misma: si no, alguien tocó el paquete.
 *
 * Uso: node evidencia/rejuzga.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { cargaReglas, creaSupervisor } from '../../trio/dist/index.js';
import { CHEQUEOS, EXIGIDAS, Expediente, cargaInquilinos, creaReferencia, type Especificacion } from '../dist/index.js';
import { REGLAS, REPO, rutas } from '../servicios/comun.ts';
import { creaMedidor } from '../servicios/medidor.ts';

interface Fila {
  inquilino: string; task_id: string; nicho: string | null; etapa: string; worktree: string | null; huella: string | null; estado: string; gates: number; gatesPasados: number;
  movil: unknown; escritorioContraste: number | null; lcpMs: number | null; cls: number | null; naranjaMovilPct: number | null; naranjaEscritorioPct: number | null;
}

const r = rutas();
const ruta = join(r.salida, 'matriz.json');
const m = JSON.parse(readFileSync(ruta, 'utf8')) as { filas: Fila[]; rejuzgada?: unknown };
const medidor = creaMedidor();
const reglas = cargaReglas(REGLAS, { chequeos: new Set(Object.keys(CHEQUEOS)), exigidas: EXIGIDAS });
const referencia = creaReferencia({ inquilinos: cargaInquilinos({ repo: REPO }), expediente: new Expediente(r.expediente), medir: medidor.medir });
const supervisor = creaSupervisor({ reglas, chequeos: CHEQUEOS, volumen: r.volumen, referencia });
const NARANJA = 'El naranja ocupa menos del 10 % de una pantalla';

let aprobadas = 0;
for (const f of m.filas.filter((x) => x.worktree)) {
  const v = await supervisor.juzga({ task_id: f.task_id, departamento: 'landing', inquilino: f.inquilino, worktree: f.worktree });
  const spec = JSON.parse(readFileSync(join(r.volumen, f.worktree!, 'revision/especificacion.json'), 'utf8')) as Especificacion;
  const d = await medidor.medir(join(r.volumen, f.worktree!), spec.marca.reglasDuras);
  f.gates = v.gates.length;
  f.gatesPasados = v.gates.filter((g) => g.estado === 'paso').length;
  f.movil = { ctaFondoPx: d.movil.ctaFondoPx, desborde: d.movil.desborde, objetivosChicos: d.movil.objetivosChicos.length, bajoContraste: d.movil.bajoContraste.length };
  f.escritorioContraste = d.escritorio.bajoContraste.length;
  f.lcpMs = d.lcpMs;
  f.cls = d.cls;
  f.naranjaMovilPct = d.movil.proporciones[NARANJA] ?? null;
  f.naranjaEscritorioPct = d.escritorio.proporciones[NARANJA] ?? null;
  const igual = v.huella === f.huella;
  if (v.veredicto === 'aprobado' && igual) aprobadas += 1;
  else console.log(`${f.inquilino}/${f.nicho ?? 'madre'}/${f.etapa}: ${v.veredicto}${igual ? '' : ', LA HUELLA CAMBIÓ'} ${JSON.stringify(v.hallazgos.slice(0, 3))}`);
}
await medidor.cierra();
m.rejuzgada = { cuando: new Date().toISOString(), aprobadas, total: m.filas.length, reglas: reglas.get('landing')?.huella };
writeFileSync(ruta, JSON.stringify(m, null, 1));
console.log(`Rejuzgadas con el Supervisor de hoy: ${aprobadas} de ${m.filas.length} aprobadas, con la misma huella. Reglas: ${reglas.get('landing')?.huella}`);
process.exit(aprobadas === m.filas.length ? 0 : 1);
