/**
 * Levanta el laboratorio para mirar: los tres procesos y la galería, en 127.0.0.1. Por omisión no gasta: el Ejecutor
 * sube con plantillas, porque aquí casi siempre solo se mira y se aprueba. Con `--modelo` el Ejecutor redacta con el
 * modelo de la clase `redaccion-de-marketing`, con su llave y sus topes de gasto: se pide a propósito, nunca por defecto.
 * Uso: node servicios/laboratorio.ts [puerto] [--modelo]
 */
import { join } from 'node:path';
import { REPO } from './comun.ts';
import { sirveGaleria } from './galeria.ts';
import { levantaLanding } from './levanta.ts';

const puerto = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 4780);
const redactor = process.argv.includes('--modelo') ? 'modelo' : 'plantillas';
const lab = await levantaLanding({ redactor, salida: 'ignore' });
const { url } = await sirveGaleria({ puerto, persona: lab.cliente({ persona: true }), fuentes: join(REPO, 'src/app/fuentes'), redactor });
console.log(`galería en ${url} (redactor: ${redactor})`);
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { lab.cierra(); process.exit(0); });
