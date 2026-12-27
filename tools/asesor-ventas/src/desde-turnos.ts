import { UMBRAL_INAUDIBLE, type Reunion, type Segmento, type Transcripcion } from './tipos.js';

/** La forma minima de un turno diarizado (mirror estructural de `Turno` de `@tu-scope/dictado`). */
export interface TurnoDiarizado {
  inicioMs: number;
  finMs: number;
  hablante?: string;
  texto?: string;
}

export interface OpcionesDesdeTurnos {
  reunionId: string;
  /** Id del motor que transcribio (para el historial); por defecto 'desconocido'. */
  motor?: string;
  /** Id de la transcripcion; por defecto `${reunionId}-t`. */
  transcripcionId?: string;
}

export function transcripcionDesdeTurnos(turnos: readonly TurnoDiarizado[], opciones: OpcionesDesdeTurnos): Transcripcion {
  const segmentos: Segmento[] = turnos.map((t) => {
    const texto = t.texto?.trim() ?? '';
    const hayTexto = texto.length > 0;
    return {
      inicioS: t.inicioMs / 1000,
      finS: t.finMs / 1000,
      hablante: t.hablante && t.hablante.length > 0 ? t.hablante : 'desconocido',
      texto: hayTexto ? texto : '[inaudible]',
      confianza: hayTexto ? 1 : UMBRAL_INAUDIBLE - 0.1,
    };
  });
  return {
    id: opciones.transcripcionId ?? `${opciones.reunionId}-t`,
    reunionId: opciones.reunionId,
    motor: opciones.motor ?? 'desconocido',
    segmentos,
  };
}

/** Los hablantes no listados quedan como 'cliente' por defecto. */
export function participantesDesdeHablantes(
  hablantes: readonly string[],
  lados: Record<string, { rol: string; lado: 'interno' | 'cliente' }>,
): Reunion['participantes'] {
  return hablantes.map((nombre) => {
    const conf = lados[nombre];
    return { nombre, rol: conf?.rol ?? 'Participante', lado: conf?.lado ?? 'cliente' };
  });
}
