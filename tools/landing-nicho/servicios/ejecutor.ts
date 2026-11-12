/**
 * Proceso del Ejecutor de landings. Es el único que conoce la llave del modelo. El modelo sale de
 * `routing-modelos.json` por la clase `redaccion-de-marketing`, pineado, y el costo de `routing.ts`.
 * Sin llave, plantillas, y eso se dice.
 */
import { LibroDeGasto, creaEjecutor } from '../../trio/dist/index.js';
import { SKILLS_EJECUTOR, creaServicioA2A, exigeEntorno, llavePrivada, manejadorEjecutor, sirve } from '../../trio/dist/a2a/index.js';
import { costeUsd, modeloPara } from '../../../src/lib/ai/routing.ts';
import { cargaInquilinos, motorLanding, redactorModelo, redactorPlantillas } from '../dist/index.js';
import { CLASE, REPO, URL_MODELO, rutas, topesDe } from './comun.ts';

const r = rutas();
const llave = process.env.OPENROUTER_API_KEY;
const conModelo = process.env.LANDING_REDACTOR !== 'plantillas' && Boolean(llave);
const redactor = conModelo
  ? redactorModelo({ url: URL_MODELO, llave: llave!, modelo: modeloPara(CLASE).modelo, clase: CLASE, costea: (uso) => costeUsd(CLASE, uso) })
  : redactorPlantillas;
console.error(`[ejecutor] redactor: ${redactor.nombre}`);

const ejecutor = creaEjecutor({
  motor: motorLanding({ redactor, repo: REPO }), volumen: r.volumen, datos: r.ejecutor, libro: new LibroDeGasto(r.gasto), topes: topesDe(cargaInquilinos({ repo: REPO })), departamentos: ['landing'],
});
const servicio = creaServicioA2A({
  nombre: 'ejecutor', descripcion: 'Genero una landing estática a partir de una tarea, en un workspace aislado. No decido alcance ni me apruebo.', base: exigeEntorno('TRIO_BASE'), skills: SKILLS_EJECUTOR,
  manejador: manejadorEjecutor(ejecutor), secretoTokens: exigeEntorno('TRIO_SECRETO_INTERNO'), llaveFirma: llavePrivada(exigeEntorno('TRIO_LLAVE')), kid: 'ejecutor',
});
await sirve(servicio.atiende, Number(exigeEntorno('TRIO_PUERTO')));
