/**
 * Levanta el laboratorio para mirar: los tres procesos y la galería, en 127.0.0.1. Por omisión no gasta: el Ejecutor
 * sube con plantillas, porque aquí casi siempre solo se mira y se aprueba. Con `--modelo` el Ejecutor redacta con el
 * modelo de la clase `redaccion-de-marketing`, con su llave y sus topes de gasto: se pide a propósito, nunca por defecto.
 * Con `--medios`, levanta además el proceso de medios del video (ElevenLabs, OpenAI imágenes, HeyGen), el único con sus
 * llaves; cada servicio sigue apagado para cada negocio hasta que una persona del cliente lo enciende.
 * Uso: node servicios/laboratorio.ts [puerto] [--modelo] [--medios]
 */
import { join } from 'node:path';
import { REPO } from './comun.ts';
import { sirveGaleria } from './galeria.ts';
import { levantaLanding, levantaMedios } from './levanta.ts';

const puerto = Number(process.argv.slice(2).find((a) => /^\d+$/.test(a)) ?? 4780);
const redactor = process.argv.includes('--modelo') ? 'modelo' : 'plantillas';
const lab = await levantaLanding({ redactor, salida: 'ignore' });
// Los servicios externos del video (fase 7b), solo si se piden: su proceso es el único que recibe esas llaves.
const medios = process.argv.includes('--medios') ? await levantaMedios() : null;
const { url } = await sirveGaleria({ puerto, persona: lab.cliente({ persona: true }), fuentes: join(REPO, 'src/app/fuentes'), redactor, ...(medios ? { medios } : {}) });
console.log(`galería en ${url} (redactor: ${redactor}; servicios externos del video: ${medios ? 'con su proceso' : 'sin proceso, todo local'})`);
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { lab.cierra(); medios?.cierra(); process.exit(0); });
