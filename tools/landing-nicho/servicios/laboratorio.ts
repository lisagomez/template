/**
 * Levanta el laboratorio para mirar: los tres procesos y la galería, en 127.0.0.1. No gasta: el
 * Ejecutor sube con plantillas, porque aquí solo se mira y se aprueba.
 * Uso: node servicios/laboratorio.ts [puerto]
 */
import { join } from 'node:path';
import { REPO } from './comun.ts';
import { sirveGaleria } from './galeria.ts';
import { levantaLanding } from './levanta.ts';

const puerto = Number(process.argv[2] ?? 4780);
const lab = await levantaLanding({ redactor: 'plantillas', salida: 'ignore' });
const { url } = await sirveGaleria({ puerto, persona: lab.cliente({ persona: true }), fuentes: join(REPO, 'src/app/fuentes'), redactor: 'plantillas' });
console.log(`galería en ${url}`);
for (const s of ['SIGINT', 'SIGTERM'] as const) process.on(s, () => { lab.cierra(); process.exit(0); });
