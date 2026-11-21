/**
 * Proceso del Supervisor del banco: juzga cada intento con ffprobe y la huella, contra lo que encargó el
 * conductor (su referencia, leída de disco en cada juicio). No habla con ningún proveedor.
 */
import { cargaReglas, creaSupervisor } from '../../trio/dist/index.js';
import { SKILLS_SUPERVISOR, creaServicioA2A, exigeEntorno, llavePrivada, manejadorSupervisor, sirve } from '../../trio/dist/a2a/index.js';
import { CHEQUEOS, leeEncargos } from '../dist/index.js';
import { REGLAS, rutas } from './comun.ts';

const reglas = cargaReglas(REGLAS, { chequeos: new Set(Object.keys(CHEQUEOS)) });
const supervisor = creaSupervisor({
  reglas, chequeos: CHEQUEOS, volumen: rutas.volumen,
  referencia: () => ({ encargos: leeEncargos(rutas.encargos), volumen: rutas.volumen }),
});
const servicio = creaServicioA2A({
  nombre: 'supervisor', descripcion: 'Mido cada intento de la prueba de motores de video y emito un veredicto según RF-16. Sin modelo; no construyo ni arreglo.',
  base: exigeEntorno('TRIO_BASE'), skills: SKILLS_SUPERVISOR, manejador: manejadorSupervisor(supervisor),
  secretoTokens: exigeEntorno('TRIO_SECRETO_INTERNO'), llaveFirma: llavePrivada(exigeEntorno('TRIO_LLAVE')), kid: 'supervisor',
});
await sirve(servicio.atiende, Number(exigeEntorno('TRIO_PUERTO')));
