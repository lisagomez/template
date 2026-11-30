/**
 * Reuniones de venta y una conversación de la pyme sintética, en el formato de `tools/asesor-ventas` (Reunion +
 * Transcripcion diarizada). Son lo que la pyme tendría grabado; los dolores plantados P1 y P4 los dice una cafetería
 * con sus palabras. Ninguna persona es real.
 */
import type { Reunion, Transcripcion } from '../../../asesor-ventas/dist/index.js';

export interface ReunionGrabada { readonly reunion: Reunion; readonly transcripcion: Transcripcion; readonly segmento?: string }

type Linea = readonly [hablante: string, texto: string];

function grabada(id: string, titulo: string, cuenta: string, tipo: Reunion['tipoReunion'], fecha: string, interno: string, cliente: string, lineas: readonly Linea[], segmento: string): ReunionGrabada {
  return {
    segmento,
    reunion: {
      id, titulo, cuenta, tipoReunion: tipo, asesor: interno, fecha,
      participantes: [{ nombre: interno, rol: 'dueña', lado: 'interno' }, { nombre: cliente, rol: 'cliente', lado: 'cliente' }],
    },
    transcripcion: {
      id: `t-${id}`, reunionId: id, motor: 'sintetico',
      segmentos: lineas.map(([hablante, texto], i) => ({ inicioS: i * 20, finS: i * 20 + 18, hablante, texto, confianza: 0.95 })),
    },
  };
}

export function reunionesDeLaPyme(): ReunionGrabada[] {
  return [
    grabada('r-ambar', 'Primera visita con muestra', 'Café Ámbar (sintético)', 'discovery', '2026-08-12', 'Mariana', 'Rocío', [
      ['Mariana', '¿Cómo les va hoy con el café que compran?'],
      ['Rocío', 'Tenemos problemas con la otra tostadora: las cafeterías se quedan sin grano a media semana porque el pedido es mensual.'],
      ['Mariana', '¿Y qué hacen cuando se les acaba?'],
      ['Rocío', 'Compramos en el súper lo que haya; perdemos clientes de la mañana esos días.'],
      ['Mariana', 'Le dejo la muestra y le paso precios por WhatsApp.'],
    ], 'CAF'),
    grabada('r-nube', 'Revisión con una cafetería cliente', 'Cafetería Nube (sintética)', 'revision_tecnica', '2026-09-03', 'Mariana', 'Iker', [
      ['Mariana', '¿Qué tal salió el lote de septiembre?'],
      ['Iker', 'El grano bien, pero batallamos con la molienda en cada cafetería, cada barista la ajusta a su manera.'],
      ['Mariana', '¿Les serviría que vayamos a calibrar?'],
      ['Iker', 'Nos interesa, cuando podriamos empezar.'],
    ], 'CAF'),
    grabada('r-suscriptor', 'Llamada de un suscriptor', 'Suscriptor 31 (sintético)', 'revision_tecnica', '2026-09-20', 'Mariana', 'Paula', [
      ['Paula', 'Tenemos problemas con el envío: llega tarde cada mes y estoy por cancelar.'],
      ['Mariana', 'Lo revisamos con la paquetería y le aviso.'],
    ], 'SUS'),
  ];
}
