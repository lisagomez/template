/**
 * El MOTOR DE OPERACIÓN agent-first (fases 11 y 13): la estrategia hecha runbook, cada paso con actor, todo en
 * dry-run. Un ciclo es un mes con el expediente cerrado: cuatro semanas de reparto → eventos → posteriores →
 * medición, el contenido del mes con pymes-marketing (su redactor de plantillas, sin modelo), y los tres pasos
 * irreversibles (publicar, enviar, cobrar) encolados en la sala con su huella. Ninguno se ejecuta.
 *
 * Cada evento actualiza los posteriores, y la decisión de la semana siguiente cambia cuando la evidencia cambia.
 */
import { calendarioDe30Dias, estrategiaDe30Dias } from '../../../pymes-marketing/dist/contenido/index.js';
import { redactorDePlantillas, sinDatos } from '../../../pymes-marketing/dist/index.js';
import { aplicaEvento, decideCanales, type EventoDeCanal } from '../bayes/canales.js';
import type { Decision, PosteriorDeCanal } from '../bayes/decision.js';
import { huella } from '../comun/huella.js';
import type { InquilinoGrowth } from '../marca/inquilinos.js';
import { encola, type ColaHil, type ReglaHumana } from './hil.js';
import type { FilaBitacora } from './bitacora.js';

/** Los pasos que el ciclo delega en piezas ya construidas; el laboratorio los cablea y cada uno devuelve su huella. */
export interface PuertosDelCiclo {
  readonly rehaceHechos: () => Promise<string>;
  readonly rehaceCasos: () => Promise<string>;
  readonly verificaFinanzas: () => Promise<{ huella: string; fallos: number }>;
  readonly leeEleccion: () => Promise<string>;
  readonly versionaEstrategia: (post: readonly PosteriorDeCanal[]) => Promise<string>;
  readonly supervisa: () => Promise<{ huella: string; aprobado: boolean }>;
  readonly trayectoria: (b: readonly FilaBitacora[]) => Promise<string>;
  readonly contabilidad: () => Promise<{ huella: string; llamadas: number; costoUsd: number | null }>;
}

export interface EntradaCiclo {
  readonly inquilino: InquilinoGrowth;
  readonly posteriores: readonly PosteriorDeCanal[];
  /** Lo que la operación observa en la semana con el reparto que se hizo. Sin eventos, la semana dice «no medido». */
  readonly eventosDe: (semana: number, reparto: readonly { canal: string; asignacionCentavos: number }[]) => readonly EventoDeCanal[];
  readonly presupuestoMensualCentavos: number;
  readonly desde: string;
  readonly semilla: number;
  readonly cola: ColaHil;
  readonly puertos: PuertosDelCiclo;
}

export interface SalidaCiclo {
  readonly bitacora: readonly FilaBitacora[];
  readonly cola: ColaHil;
  readonly decisiones: readonly { readonly semana: number; readonly antes: Decision; readonly despues: Decision }[];
  readonly posteriores: readonly PosteriorDeCanal[];
}

class Registro {
  readonly filas: FilaBitacora[] = [];
  agente(paso: string, pieza: string, salida: string, nota = '', estado: FilaBitacora['estado'] = 'hecho'): void {
    this.filas.push({ n: this.filas.length + 1, paso, pieza, actor: 'agente', regla: null, estado, dryRun: true, salida, nota });
  }
  humano(paso: string, pieza: string, regla: ReglaHumana, salida: string, nota: string): void {
    this.filas.push({ n: this.filas.length + 1, paso, pieza, actor: 'humano', regla, estado: 'en-cola-hil', dryRun: true, salida, nota });
  }
}

const perfilDe = (i: InquilinoGrowth) => ({
  nombre: i.marca.nombre, lema: i.marca.lema, sitio: null, logo: null,
  colores: { primario: i.marca.colores.acento, secundario: i.marca.colores.inverso, fondo: i.marca.colores.fondo, texto: i.marca.colores.texto },
  tipografia: { titulos: i.marca.tipografia.titulos, cuerpo: i.marca.tipografia.cuerpo }, origen: 'descripcion' as const, confirmado: i.marca.confirmada, notas: [],
});

async function semanas(x: EntradaCiclo, r: Registro): Promise<{ post: PosteriorDeCanal[]; decisiones: SalidaCiclo['decisiones'] }> {
  let post = [...x.posteriores];
  const decisiones: { semana: number; antes: Decision; despues: Decision }[] = [];
  const semanal = Math.floor(x.presupuestoMensualCentavos / 4);
  if (post.length < 2) {
    for (let s = 0; s < 4; s++) r.agente(`semana ${s + 1}: reparto de adquisición`, 'kernel', huella({ s, sinCanales: true }), 'sin canales medidos en el expediente: no medido', 'no-medido');
    return { post, decisiones };
  }
  for (let s = 0; s < 4; s++) {
    const antes = decideCanales(post, semanal, x.semilla + s);
    r.agente(`semana ${s + 1}: reparto de adquisición por Thompson`, 'kernel', huella(antes.filas), antes.tipo);
    r.agente(`semana ${s + 1}: lista de cafeterías a visitar con muestra (borrador)`, 'growth-nova', huella({ s, canal: 'muestras', monto: antes.filas.find((f) => f.canal === 'muestras')?.asignacionCentavos ?? 0 }));
    r.agente(`semana ${s + 1}: mensajes de seguimiento a interesados (borrador)`, 'growth-nova', huella({ s, seguimiento: true }));
    const eventos = x.eventosDe(s + 1, antes.filas);
    r.agente(`semana ${s + 1}: ingesta de eventos (leads y clientes por canal)`, 'kernel', huella(eventos), eventos.length ? `${eventos.length} canales con eventos` : 'sin eventos: no medido', eventos.length ? 'hecho' : 'no-medido');
    for (const ev of eventos) post = aplicaEvento(post, ev);
    r.agente(`semana ${s + 1}: actualiza posteriores`, 'kernel', huella(post));
    const despues = decideCanales(post, semanal, x.semilla + s);
    r.agente(`semana ${s + 1}: mide H1 con la pérdida esperada`, 'kernel', huella(despues.filas), despues.porque.slice(0, 120));
    r.agente(`semana ${s + 1}: el supervisor re-ejecuta las cifras de la semana`, 'supervisor', huella({ antes: antes.filas, despues: despues.filas }));
    decisiones.push({ semana: s + 1, antes, despues });
  }
  return { post, decisiones };
}

export async function corre(x: EntradaCiclo): Promise<SalidaCiclo> {
  const r = new Registro();
  r.agente('carga el expediente cerrado', 'growth-nova', huella(x.posteriores));
  r.agente('vuelve a sacar los hechos de las fuentes', 'crecimiento-demostrado + asesor-ventas', await x.puertos.rehaceHechos());
  r.agente('rehace los casos de uso', 'casos-uso', await x.puertos.rehaceCasos());
  const fin = await x.puertos.verificaFinanzas();
  r.agente('verifica cada derivación del unit economics', 'finanzas', fin.huella, `${fin.fallos} fallos`);
  r.agente('lee la elección registrada de los términos de la red', 'estratega-360', await x.puertos.leeEleccion());
  const { post, decisiones } = await semanas(x, r);
  const marca = perfilDe(x.inquilino);
  const brief = estrategiaDe30Dias(sinDatos('ventas por producto no cargadas: el brief solo trae la temporada'), x.desde);
  const filas = await calendarioDe30Dias(brief, marca, redactorDePlantillas(), { cadencia: 'marketing' });
  for (const f of filas) r.agente(`contenido ${f.dia} (${f.canal}): redacta la pieza`, 'pymes-marketing', huella({ id: f.id, texto: f.texto }), f.redactor);
  let cola = x.cola;
  const irreversibles: { paso: string; regla: ReglaHumana; artefacto: unknown; resumen: string }[] = [
    { paso: 'publicar el contenido del mes', regla: 'irreversible:publicar', artefacto: filas.map((f) => ({ id: f.id, texto: f.texto })), resumen: `${filas.length} piezas en borrador` },
    { paso: 'enviar los mensajes de seguimiento por WhatsApp', regla: 'irreversible:enviar', artefacto: decisiones.map((d) => d.despues.filas), resumen: 'canal externo: aunque se apruebe no se conecta sin C3 + C4' },
    { paso: 'emitir y cobrar las facturas del mes', regla: 'irreversible:cobrar', artefacto: { desde: x.desde, inquilino: x.inquilino.id }, resumen: 'cobro a clientes: dinero de terceros' },
  ];
  for (const p of irreversibles) {
    cola = encola(cola, { taskId: `ciclo-${x.desde}`, paso: p.paso, regla: p.regla, artefacto: p.artefacto, resumen: p.resumen, cuando: x.desde });
    r.humano(p.paso, 'sala-a2a', p.regla, cola.pendientes.at(-1)!.huella, p.resumen);
  }
  r.agente('versiona la estrategia con la evidencia del mes', 'estrategia', await x.puertos.versionaEstrategia(post));
  const sup = await x.puertos.supervisa();
  r.agente('veredicto del supervisor independiente', 'supervisor', sup.huella, sup.aprobado ? 'aprobado' : 'rechazado');
  const cont = await x.puertos.contabilidad();
  r.agente('registra el costo de modelo del ciclo', 'contabilidad', cont.huella, `${cont.llamadas} llamadas; costo ${cont.costoUsd === null ? 'null (no medido)' : `${cont.costoUsd} USD`}`);
  r.agente('escribe la trayectoria del ciclo', 'trayectorias', await x.puertos.trayectoria(r.filas));
  return { bitacora: r.filas, cola, decisiones, posteriores: post };
}
