/**
 * Un agente por video (spec 016, RF-73): el motor del Ejecutor del trío que recorre las estaciones de la lámina en la
 * carpeta de su tarea e intento, y deja escrito lo de cada una:
 *
 *   hechos.json · guion.json · rondas.json (las críticas) · voz.wav · momentos.json · verificacion.json ·
 *   composicion.json · <9x16|16x9>/video-…-borrador.mp4 · hoja-<9x16|16x9>.png · cola.json · miniatura-borrador.png ·
 *   externos.json (qué servicio externo se usó y, si no, por qué) · imagen-generada.png e indicacion-imagen.txt ·
 *   avatar.mp4
 *
 * Con un servicio externo encendido para el negocio (fase 7b), la voz o la imagen se piden al proceso de medios; si no
 * se puede, la estación se hace con lo local y queda dicho en `externos.json` y en las notas (RF-89).
 *
 * Las observaciones del Supervisor del intento anterior llegan al guionista como objeciones: se corrige y se regraba. Si
 * con su voz el guion no cabe (una frase de más de 10 s o más de 30 s en total), vuelve al guionista con eso, hasta dos
 * veces. Lo que afirma este motor viaja y no cuenta: el Supervisor lo vuelve a medir por su lado.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import type { EntradaMotor, Motor } from '../../../trio/dist/index.js';
import { LISTA_PROPORCIONES, type Material, type Proporcion } from '../composicion.js';
import { cuadroEn, hojaDeCuadros } from '../cuadros.js';
import type { OpcionesRender } from '../render.js';
import { rindeVideo, type PideVideo, type Video } from '../video.js';
import type { MediosExternos } from '../externos/puerta.js';
import { armaPista, type MotorDeVoz } from '../voz.js';
import { colaDe } from './cola.js';
import { estacionesExternas } from './externos.js';
import { hechosDe, type Marcado } from './guion.js';
import { laminasDe } from './laminas.js';
import { guionCriticado, type Critico, type Guionista, type VozDeMarca } from './modelo.js';

/** Lo que el Orquestador pone en `tarea.contexto` de un video. */
export const esquemaEncargo = z.looseObject({
  inquilino: z.string().regex(/^[a-z0-9][a-z0-9-]{0,62}$/),
  landing: z.string().min(1).max(80),
  version: z.number().int().min(1),
  /** La huella de la versión aprobada de la que sale el video: si cambia, el video queda desactualizado (RF-48). */
  huellaVersion: z.string().regex(/^sha256:[0-9a-f]{64}$/),
  proporciones: z.array(z.enum(LISTA_PROPORCIONES as [Proporcion, ...Proporcion[]])).min(1).max(2).default([...LISTA_PROPORCIONES]),
  /** «Otra idea» (RF-54): las ideas de los videos anteriores de esta versión, para no repetirlas. */
  otraIdea: z.array(z.string().max(600)).max(5).default([]),
});
export type Encargo = z.output<typeof esquemaEncargo>;

export interface MaterialDeEncargo {
  readonly material: Material;
  readonly voz: VozDeMarca;
  /** Lo confirmado del brief; lo POR CONFIRMAR no llega. */
  readonly brief: readonly { readonly id: string; readonly texto: string }[];
}

export interface OpcionesMotorVideo {
  /** Lee la versión aprobada y su marca. Lo inyecta la galería: aquí no se abre ningún almacén. */
  readonly materialDe: (e: Encargo) => Promise<MaterialDeEncargo>;
  readonly guionista: Guionista;
  readonly critico: Critico;
  /** La voz se abre cuando hace falta (pesa 1,3 GB con el transcriptor). */
  readonly voz: () => MotorDeVoz;
  /** El filtro de la marca con su lista de lo que no usa (`revisaLibre` de las landings). */
  readonly revisa?: (texto: string, prohibidas: readonly string[]) => readonly Marcado[];
  /** El render (pruebas: uno falso). */
  readonly rinde?: (composicion: unknown, material: Material, p: PideVideo) => Promise<Video>;
  readonly navegador?: OpcionesRender['navegador'];
  /** El proceso de medios (el único con las llaves). Sin él, todo local. */
  readonly externos?: MediosExternos;
}

const escribe = (dir: string, nombre: string, o: unknown) => writeFileSync(join(dir, nombre), `${JSON.stringify(o, null, 2)}\n`);
const etiqueta = (p: Proporcion) => p.replace(':', 'x');

export function motorVideo(o: OpcionesMotorVideo): Motor {
  return {
    nombre: `video:${o.guionista.nombre}`,
    async corre({ tarea, dir, medidor }: EntradaMotor) {
      const e = esquemaEncargo.parse(tarea.contexto);
      const { material, voz, brief } = await o.materialDe(e);
      const hechos = hechosDe({ marca: material.marca, textos: material.textos, accion: material.accion, brief });
      escribe(dir, 'hechos.json', hechos);
      const ext = estacionesExternas({ ...(o.externos ? { medios: o.externos } : {}), inquilino: e.inquilino, proporciones: e.proporciones, dir, material, hechos, local: o.voz() });
      await ext.abre();
      let objeciones = [...tarea.observaciones, ...(e.otraIdea.length ? [`Otra idea: el tratamiento no puede ser ninguno de estos: ${e.otraIdea.map((x) => `«${x}»`).join('; ')}`] : [])];
      const rondas: unknown[] = [];
      for (let vuelta = 1; vuelta <= 3; vuelta++) {
        const revisa = o.revisa ? (t: string) => o.revisa!(t, voz.nuncaUsa) : undefined;
        const g = await guionCriticado({ marca: material.marca, voz, hechos, objeciones }, o.guionista, o.critico, medidor, revisa);
        rondas.push(...g.rondas.map((r) => ({ frases: r.guion.frases, critica: r.critica, observaciones: r.observaciones })));
        escribe(dir, 'rondas.json', rondas);
        if (!g.ok) throw new Error(g.motivo);
        const grabadas = await ext.graba(g.guion.frases.map((f) => f.texto));
        if (!grabadas.ok) throw new Error(grabadas.motivo);
        const mat = await ext.imagenDe(g.guion);
        const l = laminasDe(g.guion, grabadas.frases.map((f) => f.segundos), mat);
        if (!l.ok) {
          // No cabe: vuelve al guionista con eso. La voz no se acelera.
          objeciones = [l.motivo];
          continue;
        }
        const duracion = l.composicion.escenas.reduce((s, x) => s + x.duracion, 0);
        const pista = armaPista(grabadas.frases, l.inicios, duracion);
        const avatar = await ext.avatar(pista, duracion);
        escribe(dir, 'guion.json', g.guion);
        writeFileSync(join(dir, 'voz.wav'), pista.wav);
        escribe(dir, 'momentos.json', pista.momentos);
        escribe(dir, 'verificacion.json', grabadas.frases.map((f) => ({ guion: f.texto, oido: f.oido, segundos: Math.round(f.segundos * 1000) / 1000, intentos: f.intentos, errores: f.comparacion.errores, permitidos: f.comparacion.permitidos })));
        escribe(dir, 'composicion.json', l.composicion);
        const rinde = o.rinde ?? rindeVideo;
        const videos: Record<string, string> = {};
        for (const p of e.proporciones) {
          const carpeta = join(dir, etiqueta(p));
          mkdirSync(carpeta, { recursive: true });
          const v = await rinde(l.composicion, mat, { proporcion: p, borrador: true, carpeta, voz: { wav: pista.wav, huella: pista.huella, segundos: pista.segundos }, ...(avatar ? { avatar } : {}), ...(o.navegador ? { navegador: o.navegador } : {}) });
          if (!v.ok) throw new Error(`el render en ${p} falló: ${v.motivo}`);
          videos[p] = v.archivo;
          await hojaDeCuadros(v.archivo, join(dir, `hoja-${etiqueta(p)}.png`));
        }
        escribe(dir, 'externos.json', ext.informe());
        const usados = new Set(ext.informe().usos.filter((u) => u.usado).map((u) => u.servicio));
        const cola = colaDe(material.marca, g.guion, hechos, l.inicios, { avatar: usados.has('heygen'), imagen: usados.has('openai-imagenes') });
        escribe(dir, 'cola.json', cola);
        const primero = videos[e.proporciones[0]!]!;
        await cuadroEn(primero, cola.segundoMiniatura, join(dir, 'miniatura-borrador.png'));
        return {
          artefactos: { guionista: o.guionista.nombre, critico: o.critico.nombre, voz: ext.vozId(), duracion, huellaVoz: pista.huella, rondas: rondas.length, proporciones: e.proporciones, externos: ext.informe().usos.map((u) => ({ servicio: u.servicio, usado: u.usado, motivo: u.motivo })) },
          notas: [`${g.guion.frases.length} frases, ${duracion.toFixed(2)} s, ${e.proporciones.join(' y ')}, tras ${rondas.length} ronda(s) de crítica`, ...ext.notas()].join('. '),
        };
      }
      throw new Error(`el guion no cupo en el video tras tres vueltas: ${objeciones.join(' · ')}`);
    },
  };
}
