/**
 * Quien reparte (spec 016, RF-73): el departamento de video del trío, visto desde el Orquestador. Recibe el encargo (la
 * versión aprobada de una landing), deja escrita en su expediente la verdad contra la que se juzga el video (los hechos
 * de esa versión, sus textos, la huella del logo, lo que la marca no usa) y reparte una tarea. No escribe guion, ni voz,
 * ni láminas: eso lo hace el agente de ese video, en su carpeta.
 *
 * El Supervisor lee el expediente por su lado: lo que el paquete diga de sí mismo no cuenta.
 */
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import type { Departamento, PasoDepartamento, Solicitud } from '../../../trio/dist/index.js';
import { hechosDe } from './guion.js';
import { esquemaEncargo, type Encargo, type MaterialDeEncargo } from './motor.js';

export const esquemaVerdad = z.strictObject({
  hechos: z.array(z.strictObject({ id: z.string(), texto: z.string(), fuente: z.enum(['version', 'brief']) })),
  textos: z.array(z.string()),
  logo: z.string().regex(/^sha256:[0-9a-f]{64}$/).nullable(),
  /** Las huellas de las fotos del negocio que puede llevar el video (fase 7b: lo demás tiene que ser generado). */
  imagenes: z.array(z.string().regex(/^sha256:[0-9a-f]{64}$/)).default([]),
  prohibidas: z.array(z.string()),
  huellaVersion: z.string(),
  proporciones: z.array(z.string()),
});
export type VerdadDelVideo = z.output<typeof esquemaVerdad>;

/** Lo que el Orquestador deja escrito y el Supervisor lee. El agente del video no lo toca. */
export class ExpedienteVideo {
  private readonly raiz: string;
  constructor(raiz: string) { this.raiz = raiz; }
  private ruta(inquilino: string, taskId: string) { return join(this.raiz, 'videos', inquilino, `${taskId}.json`); }
  guarda(inquilino: string, taskId: string, v: VerdadDelVideo): void {
    const r = this.ruta(inquilino, taskId);
    mkdirSync(dirname(r), { recursive: true });
    writeFileSync(r, JSON.stringify(esquemaVerdad.parse(v)));
  }
  lee(inquilino: string, taskId: string): VerdadDelVideo | null {
    const r = this.ruta(inquilino, taskId);
    return existsSync(r) ? esquemaVerdad.parse(JSON.parse(readFileSync(r, 'utf8'))) : null;
  }
}

export interface OpcionesDepartamentoVideo {
  readonly materialDe: (e: Encargo) => Promise<MaterialDeEncargo>;
  readonly expediente: ExpedienteVideo;
  readonly intentosMax?: number;
}

export const CRITERIOS_VIDEO = [
  'cada frase del guion se apoya en un hecho de la versión aprobada o del brief confirmado',
  'en pantalla solo salen textos de la versión, sus fotos (o la imagen generada por un servicio que el negocio encendió), su logo tal cual y su acción',
  'la voz dice el guion y cada frase empieza en el cuadro de su escena',
  'dura 30 segundos o menos, sin más de tres destellos en ningún segundo',
  'lleva la marca de borrador hasta que una persona lo apruebe',
];

export function departamentoVideo(o: OpcionesDepartamentoVideo): Departamento {
  return {
    nombre: 'video',
    async avanza(s: Solicitud, crudo: Record<string, unknown>): Promise<PasoDepartamento> {
      const e = esquemaEncargo.safeParse({ ...crudo, inquilino: s.inquilino });
      if (!e.success) return { tipo: 'rechazo', motivo: 'El encargo del video no trae la forma esperada.' };
      let m: MaterialDeEncargo;
      try {
        m = await o.materialDe(e.data);
      } catch (err) {
        return { tipo: 'rechazo', motivo: `No pude leer la versión del video: ${err instanceof Error ? err.message : String(err)}` };
      }
      const taskId = `video-${e.data.landing.replace(/[^a-z0-9-]/gi, '').slice(0, 24) || 'landing'}-v${e.data.version}-${randomUUID().slice(0, 8)}`;
      o.expediente.guarda(s.inquilino, taskId, {
        hechos: hechosDe({ marca: m.material.marca, textos: m.material.textos, accion: m.material.accion, brief: m.brief }),
        textos: [...m.material.textos.keys()],
        logo: m.material.logo ? `sha256:${createHash('sha256').update(m.material.logo.bytes).digest('hex')}` : null,
        imagenes: [...m.material.imagenes.keys()],
        prohibidas: [...m.voz.nuncaUsa],
        huellaVersion: e.data.huellaVersion,
        proporciones: e.data.proporciones,
      });
      return {
        tipo: 'tareas', fase: 'en_trio', datos: { encargo: e.data },
        tareas: [{ task_id: taskId, departamento: 'video', objetivo: `El video de la versión ${e.data.version} de ${e.data.landing}`, criterios_aceptacion: CRITERIOS_VIDEO, contexto: e.data, limites: { intentos_max: o.intentosMax ?? 3 } }],
      };
    },
  };
}
