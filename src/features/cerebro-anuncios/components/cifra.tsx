/**
 * Las tres maneras en que un número llega a la página, y ninguna más. El recorrido (`pruebas/recorrido.mjs`) busca un
 * dígito fuera de ellas y, si lo encuentra, es una cifra escrita a mano:
 *  - `C`: una cifra del tablero, ya escrita por la herramienta, con su camino en `data-cifra` y su valor entero en
 *    `data-valor` (el texto redondea: dos semillas pueden escribir igual dos valores distintos);
 *  - `DeLaEntrega`: un texto de la entrega (o de una lectura que ella cita por su huella), tal cual;
 *  - `Id`: un id, una fecha, una huella o un código, que nombran algo y no miden nada.
 */
import type { ReactNode } from 'react';
import type { Cifra } from '../../../../tools/growth-nova/dist/laboratorio/tablero-cerebro.js';

export function C({ c, k, className }: { c: Cifra | null | undefined; k: string; className?: string }) {
  return <span data-cifra={k} data-valor={c?.valor} className={`tabular-nums ${className ?? ''}`}>{c?.texto ?? '—'}</span>;
}

export function DeLaEntrega({ children, className }: { children: ReactNode; className?: string }) {
  return <span data-origen="entrega" className={className}>{children}</span>;
}

export function Id({ children, className }: { children: ReactNode; className?: string }) {
  return <span data-origen="id" className={`font-mono text-xs ${className ?? ''}`}>{children}</span>;
}

/** Los tipos del catálogo, para leerlos. El código va al lado, tal cual. */
export const TIPOS: Readonly<Record<string, string>> = {
  pausar_anuncio: 'Pausar un anuncio', mover_presupuesto: 'Mover presupuesto entre conjuntos', bajar_gasto: 'Bajar el gasto',
  cerrar_prueba_ab: 'Cerrar la prueba A/B', lanzar_prueba_ab: 'Lanzar una prueba A/B', medir_incrementalidad: 'Medir lo que traen de verdad los anuncios',
  corregir_medicion: 'Corregir la medición', renovar_anuncio: 'Renovar el anuncio', mejorar_asistencia: 'Subir la asistencia a las citas',
  seguir_midiendo: 'Seguir midiendo',
};

export const SEMAFORO = {
  actuar: { nombre: 'Actuar', clase: 'bg-exito-suave text-exito-texto' },
  vigilar: { nombre: 'Vigilar', clase: 'bg-aviso-suave text-aviso-texto' },
  esperar: { nombre: 'Esperar', clase: 'bg-muted text-muted-foreground' },
} as const;

export function Insignia({ children, clase }: { children: ReactNode; clase: string }) {
  return <span className={`rounded px-2 py-0.5 text-xs font-semibold ${clase}`}>{children}</span>;
}
