/**
 * Las reglas del Supervisor de documental, en código (anti auto-sello: las mide otro, con números).
 * Cada regla nombra la estación culpable: un rechazo vuelve ahí con sus hallazgos.
 */
import type { EstadoDeGasto } from './gobierno.js';
import type { Rubrica } from './rubrica.js';
import { evaluaRubrica } from './rubrica.js';
import type { Asset, Hallazgo } from './tipos.js';

export interface Medidas {
  readonly formato: { ancho: number; alto: number; fps: number; videoCodec: string; audioCodec: string; audioHz: number; pistasVideo: number; pistasAudio: number; duracion: number };
  readonly sonoridad: { integradaLufs: number; picoVerdaderoDbtp: number };
  readonly destellosPorSegundo: number;
  readonly sincroniaX: number | null;
  readonly rubrica: Rubrica;
  readonly hallazgosExpediente: readonly Hallazgo[];
  readonly hallazgosGuion: readonly Hallazgo[];
  readonly hallazgosEscaleta: readonly Hallazgo[];
  readonly hallazgosPaquete: readonly Hallazgo[];
  readonly imagenes: ReadonlyArray<{ id: string; apto: boolean; enUso: boolean }>;
  readonly assets: readonly Asset[];
  readonly gasto: EstadoDeGasto;
}

export interface Regla {
  readonly id: string;
  readonly estacion: string;
  readonly descripcion: string;
  readonly ok: boolean;
  readonly detalle: string;
}

const cerca = (v: number, ref: number, tol: number) => Math.abs(v - ref) <= tol;

export function reglasDelSupervisor(m: Medidas): Regla[] {
  const f = m.formato;
  const r = (id: string, estacion: string, descripcion: string, ok: boolean, detalle: string): Regla => ({ id, estacion, descripcion, ok, detalle });
  const rub = evaluaRubrica(m.rubrica);
  return [
    r('R01-formato', 'render', 'máster 1920×1080, 30 fps, H.264 + AAC 48 kHz', f.ancho === 1920 && f.alto === 1080 && cerca(f.fps, 30, 0.01) && f.videoCodec === 'h264' && f.audioCodec === 'aac' && f.audioHz === 48000, `${f.ancho}×${f.alto} ${f.fps} fps ${f.videoCodec}+${f.audioCodec} ${f.audioHz} Hz`),
    r('R02-pistas', 'render', 'una pista de video y una de audio', f.pistasVideo === 1 && f.pistasAudio === 1, `${f.pistasVideo} video, ${f.pistasAudio} audio`),
    r('R03-duracion', 'guion', 'dura de 8 a 12 minutos', f.duracion >= 480 && f.duracion <= 720, `${(f.duracion / 60).toFixed(2)} min`),
    r('R04-sonoridad', 'render', '−14 ± 1 LUFS integrados y pico ≤ −1 dBTP', cerca(m.sonoridad.integradaLufs, -14, 1) && m.sonoridad.picoVerdaderoDbtp <= -1, `${m.sonoridad.integradaLufs} LUFS, pico ${m.sonoridad.picoVerdaderoDbtp} dBTP`),
    r('R05-hechos', 'investigacion', 'cada hecho probado por su fuente', m.hallazgosExpediente.length === 0, `${m.hallazgosExpediente.length} hallazgos`),
    r('R06-guion', 'guion', 'cada frase con hecho, cifras respaldadas, lo sensible atribuido', m.hallazgosGuion.length === 0, `${m.hallazgosGuion.length} hallazgos`),
    r('R07-pantalla', 'escaleta', 'lo que se ve en pantalla sale de un hecho', m.hallazgosEscaleta.length === 0, `${m.hallazgosEscaleta.length} hallazgos`),
    r('R08-imagenes', 'visuales', 'toda imagen en uso pasó la revisión (sin rostro real, logo ni texto)', m.imagenes.filter((i) => i.enUso).every((i) => i.apto), `${m.imagenes.filter((i) => i.enUso).length} en uso, ${m.imagenes.filter((i) => !i.apto).length} rechazadas`),
    r('R09-licencias', 'visuales', 'todo asset con licencia y huella registradas', m.assets.every((a) => a.licencia.length > 0 && /^sha256:[0-9a-f]{64}$/.test(a.huella)), `${m.assets.length} assets`),
    r('R10-paquete', 'paquete', 'capítulos = tiempos reales, todas las fuentes, declaración de IA', m.hallazgosPaquete.length === 0, `${m.hallazgosPaquete.length} hallazgos`),
    r('R11-destellos', 'escaleta', 'como mucho 3 destellos por segundo (WCAG 2.3.1)', m.destellosPorSegundo <= 3, `${m.destellosPorSegundo} por segundo como máximo`),
    r('R12-sincronia', 'montaje', 'el golpe sonoro cae en el corte (pico ≥ 2× la media)', m.sincroniaX !== null && m.sincroniaX >= 2, m.sincroniaX === null ? 'no aplica: pocos cortes detectados' : `${m.sincroniaX}×`),
    r('R13-rubrica', 'guion', 'rúbrica del género dentro de la referencia', rub.length === 0, rub.map((x) => `${x.regla}: ${x.detalle}`).join('; ') || 'en rango'),
    r('R14-gasto', 'gobierno', 'el gasto del video no pasó del tope', !m.gasto.agotado || m.gasto.gastadoUsd <= m.gasto.topeUsd, `${m.gasto.gastadoUsd.toFixed(4)} de ${m.gasto.topeUsd} USD, ${m.gasto.filasSinCosto} filas sin coste`),
  ];
}

export interface Veredicto {
  readonly veredicto: 'aprobado' | 'rechazado';
  readonly reglas: readonly Regla[];
  readonly hallazgosModelo: readonly Hallazgo[];
  readonly modelo: string;
  readonly bloqueantes: number;
}

export function combinaVeredicto(reglas: readonly Regla[], delModelo: readonly Hallazgo[], modelo: string): Veredicto {
  const bloqueantes = reglas.filter((r) => !r.ok).length + delModelo.filter((h) => h.bloquea).length;
  return { veredicto: bloqueantes === 0 ? 'aprobado' : 'rechazado', reglas, hallazgosModelo: delModelo, modelo, bloqueantes };
}
