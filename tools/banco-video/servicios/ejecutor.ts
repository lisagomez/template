/**
 * Proceso del Ejecutor del banco. Es el único que habla con los proveedores (el pod, Workers AI), y
 * solo con la bandera de gasto si son reales. Un intento a la vez: el Ejecutor del trío no corre dos.
 */
import { LibroDeGasto, creaEjecutor } from '../../trio/dist/index.js';
import { SKILLS_EJECUTOR, creaServicioA2A, exigeEntorno, llavePrivada, manejadorEjecutor, sirve } from '../../trio/dist/a2a/index.js';
import { CLASE_FOTOGRAMA, DEPARTAMENTO_CLIPS, DEPARTAMENTO_LISTA, Registro, TOPES_BANCO, motorBanco, proveedoresDe } from '../dist/index.js';
import { RUTA_ESCENAS, escenas, motores, rutas } from './comun.ts';

const p = proveedoresDe(process.env, motores, rutas.estado);
console.error(`[ejecutor] proveedores ${p.modo}`);
const libro = new LibroDeGasto(rutas.gasto);
const estimados: Record<string, number> = { [CLASE_FOTOGRAMA]: Number((motores as { estimado_fotograma_usd?: number }).estimado_fotograma_usd ?? 0) };
for (const m of motores.motores) estimados[m.id] = Number((m as { estimado_primer_clip_usd?: number }).estimado_primer_clip_usd ?? 0);

const ejecutor = creaEjecutor({
  motor: motorBanco({ motores: p.motores, imagen: p.imagen, escenas, rutaEscenas: RUTA_ESCENAS, config: motores, registro: new Registro(rutas.registro), libro, estimados, volumen: rutas.volumen }),
  volumen: rutas.volumen, datos: rutas.ejecutor, libro, topes: TOPES_BANCO, departamentos: [DEPARTAMENTO_CLIPS, DEPARTAMENTO_LISTA],
});
const servicio = creaServicioA2A({
  nombre: 'ejecutor', descripcion: 'Genero un intento de una toma de la prueba de motores de video (o la lista de fotogramas) y lo dejo registrado. No juzgo ni apruebo.',
  base: exigeEntorno('TRIO_BASE'), skills: SKILLS_EJECUTOR, manejador: manejadorEjecutor(ejecutor),
  secretoTokens: exigeEntorno('TRIO_SECRETO_INTERNO'), llaveFirma: llavePrivada(exigeEntorno('TRIO_LLAVE')), kid: 'ejecutor',
});
await sirve(servicio.atiende, Number(exigeEntorno('TRIO_PUERTO')));
