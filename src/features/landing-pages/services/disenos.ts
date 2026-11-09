/**
 * Los diseños que se eligen al crear. Cambian cómo se ve la página, no lo que dice: el texto y las reglas que pasa
 * son las mismas. Los de video reservan el espacio y lo dejan POR CONFIRMAR: sin el archivo no se publica.
 */
import type { Diseno, PaginaLanding } from './tipos';

export interface OpcionDiseno { readonly id: Diseno; readonly nombre: string; readonly hace: string; readonly video: boolean }

export const DISENOS: readonly OpcionDiseno[] = [
  { id: 'mosaico', nombre: 'Mosaico', hace: 'El texto a un lado y las palabras del nicho en un mosaico.', video: false },
  { id: 'portada', nombre: 'Portada', hace: 'Primera pantalla centrada sobre el color oscuro de la marca.', video: false },
  { id: 'video-lateral', nombre: 'Video al lado', hace: 'El texto y la acción junto a un espacio para tu video.', video: true },
  { id: 'video-central', nombre: 'Video al centro', hace: 'El titular arriba y un video grande debajo, sobre color oscuro.', video: true },
];

export const conVideo = (d: Diseno | null) => d === 'video-lateral' || d === 'video-central';

export const nombreDiseno = (d: Diseno | null) => DISENOS.find((x) => x.id === d)?.nombre ?? null;

/**
 * Una página real con ese diseño, para enseñarla como ejemplo: primero del negocio elegido, si no de cualquiera. Solo
 * del trío: una de plantilla puede estar llena de POR CONFIRMAR.
 */
export function ejemploDeDiseno(paginas: readonly PaginaLanding[], diseno: Diseno, inquilino: string): PaginaLanding | null {
  const conFoto = paginas.filter((p) => p.captura && p.origen === 'trio' && p.diseno === diseno);
  return conFoto.find((p) => p.inquilino === inquilino) ?? conFoto[0] ?? null;
}
