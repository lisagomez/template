/**
 * Los servicios externos del video (spec 016, RF-79 a RF-83 y RF-86 a RF-89): qué estación los usa, qué sale de la
 * máquina, a quién, y cuánto cuesta según lo declarado. Ninguno está encendido para ningún negocio hasta que lo enciende
 * una persona del cliente con permiso de aprobar; ninguno está medido aquí contra el real (`medido: false`): las pruebas
 * van contra un proveedor simulado, con un testigo que anota todo lo que le llega.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import { RAIZ_HERRAMIENTA } from '../navegador.js';

export const LISTA_EXTERNOS = ['elevenlabs', 'openai-imagenes', 'heygen'] as const;
export type IdExterno = (typeof LISTA_EXTERNOS)[number];
export const esIdExterno = (s: string): s is IdExterno => (LISTA_EXTERNOS as readonly string[]).includes(s);

export interface FichaExterna {
  readonly id: IdExterno;
  readonly nombre: string;
  /** La estación de la lámina que lo usa. */
  readonly estacion: 'voz' | 'laminas' | 'en-camara';
  /** C4: qué sale de la máquina en cada uso. Nunca datos de visitantes ni de otro cliente (RF-80). */
  readonly sale: string;
  readonly aQuien: string;
  /** Si se queda local cuando no se puede usar (apagado, tope, fallo). */
  readonly sinEl: string;
  readonly medido: false;
}

export const FICHAS_EXTERNAS: readonly FichaExterna[] = [
  {
    id: 'elevenlabs', nombre: 'ElevenLabs', estacion: 'voz', medido: false,
    sale: 'el texto de cada frase del guion, una por una', aQuien: 'ElevenLabs, para grabar la voz',
    sinEl: 'la voz se graba en la máquina, con la voz local',
  },
  {
    id: 'openai-imagenes', nombre: 'Generador de imágenes de OpenAI', estacion: 'laminas', medido: false,
    sale: 'una indicación hecha con los hechos de la página que cita una frase y los colores de la marca', aQuien: 'OpenAI, para generar una imagen',
    sinEl: 'las láminas usan solo las fotos del negocio',
  },
  {
    id: 'heygen', nombre: 'HeyGen', estacion: 'en-camara', medido: false,
    sale: 'la voz ya grabada y verificada del guion, y el avatar elegido', aQuien: 'HeyGen, para poner un avatar en cámara que la dice',
    sinEl: 'el video va solo con láminas',
  },
];

export const fichaExterna = (id: IdExterno): FichaExterna => FICHAS_EXTERNAS.find((f) => f.id === id)!;

const url = z.string().url().refine((u) => u.startsWith('https://') || u.startsWith('http://127.0.0.1') || u.startsWith('http://localhost'), 'https, o local para el proveedor simulado');
const comun = { base: url, llave: z.string().regex(/^[A-Z][A-Z0-9_]{2,63}$/), topeUsdMes: z.number().positive().max(1000) };

export const esquemaExternos = z.object({
  servicios: z.object({
    elevenlabs: z.looseObject({ ...comun, modelo: z.string().regex(/^[\w.-]{1,64}$/), formato: z.literal('pcm_24000'), precio: z.looseObject({ usdPorMilCaracteres: z.number().positive() }) }),
    'openai-imagenes': z.looseObject({ ...comun, modelo: z.string().regex(/^[\w.-]{1,64}$/), calidad: z.enum(['low', 'medium', 'high']), precio: z.looseObject({ usdPorImagen: z.number().positive() }) }),
    heygen: z.looseObject({ ...comun, subida: url, descargaDe: z.array(z.string().regex(/^[a-z0-9.-]+$/)).min(1), precio: z.looseObject({ usdPorMinuto: z.number().positive() }) }),
  }),
});
export type ConfigExternos = z.output<typeof esquemaExternos>;

export const leeExternos = (raiz = RAIZ_HERRAMIENTA): ConfigExternos => esquemaExternos.parse(JSON.parse(readFileSync(join(raiz, 'externos.json'), 'utf8')));
