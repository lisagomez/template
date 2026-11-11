/** Proceso del Supervisor de juguete. Una regla activa sin runner tumba el arranque, y eso se prueba. */
import { cargaReglas, creaSupervisor } from '../../dist/index.js';
import { SKILLS_SUPERVISOR, creaServicioA2A, exigeEntorno, llavePrivada, manejadorSupervisor, sirve } from '../../dist/a2a/index.js';
import { dicenHola } from './comun.ts';

const chequeos = { saludo: dicenHola };
const reglas = cargaReglas(exigeEntorno('TRIO_REGLAS'), { chequeos: new Set(Object.keys(chequeos)) });
const supervisor = creaSupervisor({ reglas, chequeos, volumen: exigeEntorno('TRIO_VOLUMEN') });
const servicio = creaServicioA2A({
  nombre: 'supervisor', descripcion: 'Valido un resultado contra reglas y emito un veredicto.', base: exigeEntorno('TRIO_BASE'), skills: SKILLS_SUPERVISOR,
  manejador: manejadorSupervisor(supervisor), secretoTokens: exigeEntorno('TRIO_SECRETO_INTERNO'), llaveFirma: llavePrivada(exigeEntorno('TRIO_LLAVE')), kid: 'supervisor',
});
await sirve(servicio.atiende, Number(exigeEntorno('TRIO_PUERTO')));
