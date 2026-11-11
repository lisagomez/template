/**
 * Proceso del Supervisor de landings. Sin modelo. Lee sus reglas, su corpus y el expediente del
 * Orquestador, y abre el paquete en un navegador: si el navegador no abre, el gate no pasa.
 */
import { cargaReglas, creaSupervisor } from '../../trio/dist/index.js';
import { SKILLS_SUPERVISOR, creaServicioA2A, exigeEntorno, llavePrivada, manejadorSupervisor, sirve } from '../../trio/dist/a2a/index.js';
import { CHEQUEOS, EXIGIDAS, Expediente, cargaInquilinos, creaReferencia } from '../dist/index.js';
import { REGLAS, REPO, rutas } from './comun.ts';
import { creaMedidor } from './medidor.ts';

const r = rutas();
const reglas = cargaReglas(process.env.TRIO_REGLAS ?? REGLAS, { chequeos: new Set(Object.keys(CHEQUEOS)), exigidas: EXIGIDAS });
const medidor = creaMedidor();
const referencia = creaReferencia({ inquilinos: cargaInquilinos({ repo: REPO }), expediente: new Expediente(r.expediente), medir: medidor.medir });
const supervisor = creaSupervisor({ reglas, chequeos: CHEQUEOS, volumen: r.volumen, referencia });
const servicio = creaServicioA2A({
  nombre: 'supervisor', descripcion: 'Valido un paquete de landing contra las reglas del departamento y emito un veredicto estructurado. No construyo ni arreglo.', base: exigeEntorno('TRIO_BASE'), skills: SKILLS_SUPERVISOR,
  manejador: manejadorSupervisor(supervisor), secretoTokens: exigeEntorno('TRIO_SECRETO_INTERNO'), llaveFirma: llavePrivada(exigeEntorno('TRIO_LLAVE')), kid: 'supervisor',
});
await sirve(servicio.atiende, Number(exigeEntorno('TRIO_PUERTO')));
