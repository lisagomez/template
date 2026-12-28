export type TipoReunion = 'discovery' | 'demo' | 'negociacion' | 'revision_tecnica' | 'cierre';

export interface Participante {
  nombre: string;
  rol: string;
  lado: 'interno' | 'cliente';
}

export interface Reunion {
  id: string;
  titulo: string;
  cuenta: string;
  tipoReunion: TipoReunion;
  participantes: Participante[];
  asesor: string;
  fecha: string;
  leadId?: string;
}

/** Bajo este umbral un segmento se marca [inaudible] — nunca se adivina (doctrina STT). */
export const UMBRAL_INAUDIBLE = 0.5;

export interface Segmento {
  inicioS: number;
  finS: number;
  hablante: string;
  texto: string;
  confianza: number;
}

export interface Transcripcion {
  id: string;
  reunionId: string;
  motor: string;
  segmentos: Segmento[];
}

export type CategoriaInsight =
  | 'pain'
  | 'objetivo'
  | 'necesidad_explicita'
  | 'necesidad_implicita'
  | 'riesgo'
  | 'objecion'
  | 'herramienta_actual'
  | 'competidor'
  | 'stakeholder'
  | 'presupuesto'
  | 'urgencia'
  | 'proceso_decision'
  | 'senal_compra'
  | 'proximo_paso'
  | 'pregunta_sin_responder';

export interface Evidencia {
  segmentoIdx: number;
  inicioS: number;
  cita: string;
}

export interface Insight {
  id: string;
  reunionId: string;
  categoria: CategoriaInsight;
  texto: string;
  /** ≥1 SIEMPRE: sin evidencia no hay insight. Es la regla de oro del motor. */
  evidencia: Evidencia[];
  confianza: 'alta' | 'media';
  extra?: Record<string, string>;
}

export type DimensionId =
  | 'problema'
  | 'impacto'
  | 'urgencia'
  | 'proceso_decision'
  | 'stakeholders'
  | 'presupuesto'
  | 'competencia'
  | 'proximos_pasos';

export type EstadoDimension = 'cubierta' | 'parcial' | 'faltante';

export interface DimensionScore {
  dimension: DimensionId;
  peso: number;
  estado: EstadoDimension;
  evidencia: Evidencia[];
  explicacion: string;
}

export interface HuecoDiscovery {
  dimension: DimensionId;
  motivo: string;
  preguntaSugerida: string;
  justificacion: string;
}

export interface ConductaLlamada {
  ratioHablaInterno: number;
  preguntasAbiertas: number;
  segmentosInaudibles: number;
}

export interface ScoreDiscovery {
  reunionId: string;
  total: number;
  dimensiones: DimensionScore[];
  conducta: ConductaLlamada;
  huecos: HuecoDiscovery[];
}

export interface Accion {
  id: string;
  reunionId: string;
  tarea: string;
  responsable: string | null;
  fechaLimite: string | null;
  fechaTexto: string | null;
  fuente: string;
  estado: 'pendiente' | 'en_curso' | 'hecha' | 'cancelada';
}

export interface RiesgoDeal {
  tipo:
    | 'champion_ausente'
    | 'sin_presupuesto'
    | 'sin_urgencia'
    | 'competidor_activo'
    | 'proceso_desconocido'
    | 'discovery_incompleto'
    | 'objecion_sin_respuesta';
  severidad: 'alta' | 'media' | 'baja';
  descripcion: string;
  evidencia: Evidencia[];
  mitigacion: string;
}

export interface NodoStakeholder {
  nombre: string;
  rol: string;
  presente: boolean;
  influencia: 'decisor' | 'influenciador' | 'usuario' | 'desconocida';
  evidencia: Evidencia[];
}

export interface Playbook {
  id: string;
  tipoReunion: TipoReunion;
  nombre: string;
  dimensiones: { dimension: DimensionId; peso: number; critica: boolean }[];
  bancoPreguntas: Record<DimensionId, string[]>;
  umbralSuperficial: number;
}

export interface AnalisisReunion {
  insights: Insight[];
  score: ScoreDiscovery;
  acciones: Accion[];
  riesgos: RiesgoDeal[];
  stakeholders: NodoStakeholder[];
}

export const ETIQUETA_DIMENSION: Record<DimensionId, string> = {
  problema: 'Problema',
  impacto: 'Impacto',
  urgencia: 'Urgencia',
  proceso_decision: 'Proceso de decisión',
  stakeholders: 'Stakeholders',
  presupuesto: 'Presupuesto',
  competencia: 'Competencia y herramientas',
  proximos_pasos: 'Próximos pasos',
};
