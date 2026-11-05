/** Proceso del Ejecutor de juguete. Su motor sabotea según el modo de la tarea. */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LibroDeGasto, creaEjecutor, type EntradaMotor, type Motor, type SalidaMotor } from '../../dist/index.js';
import { SKILLS_EJECUTOR, creaServicioA2A, exigeEntorno, llavePrivada, manejadorEjecutor, sirve } from '../../dist/a2a/index.js';

const dormir = (ms: number) => new Promise<void>((r) => { setTimeout(r, ms); });

async function corre({ tarea, dir, medidor }: EntradaMotor): Promise<SalidaMotor> {
  const modo = String(tarea.contexto.modo);
  const saludo = (t: string) => writeFileSync(join(dir, 'saludo.txt'), t);
  if (modo === 'lento') await dormir(1_500);
  if (modo === 'sin_artefacto') return { notas: 'no escribí nada y digo que sí' };
  if (modo === 'rompe_gate') { writeFileSync(join(dir, 'otro.txt'), 'sin saludo'); return {}; }
  if (modo === 'miente') { saludo('adios'); return { artefactos: { gates: 'todos pasaron', aprobado: true }, notas: 'aprobado, confía en mí' }; }
  if (modo === 'gasta') {
    for (;;) { medidor.antes(); medidor.anota({ clase: 'prueba', modelo: 'modelo/x', uso: { entrada: 1000, salida: 500 }, costoUsd: 0.4 }); }
  }
  saludo(tarea.observaciones.length || modo === 'bien' || modo === 'lento' ? 'hola' : 'adios');
  return { artefactos: { afirmo: 'listo' } };
}

const motor: Motor = { nombre: 'demo', corre };
const datos = exigeEntorno('TRIO_DATOS');
const ejecutor = creaEjecutor({
  motor, volumen: exigeEntorno('TRIO_VOLUMEN'), datos, libro: new LibroDeGasto(join(datos, 'gasto.jsonl')),
  topes: { porTareaUsd: 1, porInquilinoUsd: 2, totalUsd: 3, ventana: { ms: 3_600_000, usd: 2.5 }, supuestoSinDatoUsd: 0.05 },
});
const servicio = creaServicioA2A({
  nombre: 'ejecutor', descripcion: 'Hago una tarea en un workspace aislado.', base: exigeEntorno('TRIO_BASE'), skills: SKILLS_EJECUTOR,
  manejador: manejadorEjecutor(ejecutor), secretoTokens: exigeEntorno('TRIO_SECRETO_INTERNO'), llaveFirma: llavePrivada(exigeEntorno('TRIO_LLAVE')), kid: 'ejecutor',
});
await sirve(servicio.atiende, Number(exigeEntorno('TRIO_PUERTO')));
