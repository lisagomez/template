/**
 * El sitio de un dominio, armado entero (C3 T-21, T-26). Cada publicación activa pone el `sitio/` de su paquete bajo su
 * ruta; el dominio lleva un `robots.txt` y un `sitemap.xml` propios con sus páginas (los de cada paquete no se copian).
 *
 * Se escribe una **foto** completa en `<raíz>/<dominio>/fotos/<id>/` y se cambia el enlace `actual` de un golpe
 * (`rename` de un enlace nuevo sobre el viejo): quien visita ve el sitio de antes o el de después, nunca uno a medias.
 * Despublicar es armar la foto sin esa página. Se guardan las últimas tres fotos. Nada se escribe fuera de la carpeta
 * del dominio: cada ruta se valida y se comprueba resuelta.
 */
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, renameSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import type { Archivos } from '../render/paquete.js';
import { ErrorPublicacion, HOSTNAME, RUTA } from './puerto.js';

export interface ArchivoPublicado { readonly ruta: string; readonly contenido: string | Uint8Array }
export interface PaginaDelSitio { readonly ruta: string; readonly canonica: string; readonly archivos: Archivos }

const DEL_PAQUETE = new Set(['robots.txt', 'sitemap.xml']);
const SEGMENTO = /^[a-zA-Z0-9][a-zA-Z0-9._-]*$/;
const FOTOS_GUARDADAS = 3;

function segura(ruta: string): string {
  const partes = ruta.split('/');
  if (partes.some((p) => !SEGMENTO.test(p) || p === '..' || p === '.')) throw new ErrorPublicacion('invalida', `ruta de archivo no válida: ${ruta}`);
  return ruta;
}

function robots(hostname: string): string {
  return `User-agent: *\nAllow: /\n\nSitemap: https://${hostname}/sitemap.xml\n`;
}

function sitemap(paginas: readonly PaginaDelSitio[]): string {
  const urls = [...paginas].sort((a, b) => a.ruta.localeCompare(b.ruta)).map((p) => `<url><loc>${p.canonica.replace(/&/g, '&amp;')}</loc></url>`).join('');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}</urlset>\n`;
}

/** Los archivos del sitio de un dominio con sus páginas activas. Dos páginas que escriben el mismo archivo se rechazan. */
export function armaSitio(hostname: string, paginas: readonly PaginaDelSitio[]): ArchivoPublicado[] {
  if (!HOSTNAME.test(hostname)) throw new ErrorPublicacion('invalida', 'el dominio no es válido');
  const salida = new Map<string, string | Uint8Array>();
  for (const p of paginas) {
    if (!RUTA.test(p.ruta)) throw new ErrorPublicacion('invalida', `la ruta ${p.ruta} no es válida`);
    for (const [k, v] of p.archivos) {
      if (!k.startsWith('sitio/') || DEL_PAQUETE.has(k.slice(6))) continue;
      const destino = segura(`${p.ruta.slice(1)}${k.slice(6)}`);
      if (salida.has(destino)) throw new ErrorPublicacion('ruta-ocupada', `dos páginas escriben ${destino}`);
      salida.set(destino, v);
    }
  }
  salida.set('robots.txt', robots(hostname));
  salida.set('sitemap.xml', sitemap(paginas));
  return [...salida].map(([ruta, contenido]) => ({ ruta, contenido }));
}

/** Escribe la foto y la activa de un golpe. Devuelve su id. */
export function activaFoto(raiz: string, hostname: string, archivos: readonly ArchivoPublicado[]): string {
  if (!HOSTNAME.test(hostname)) throw new ErrorPublicacion('invalida', 'el dominio no es válido');
  const dominio = resolve(raiz, hostname);
  const id = `${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`;
  const foto = join(dominio, 'fotos', id);
  for (const a of archivos) {
    const destino = resolve(foto, segura(a.ruta));
    if (!destino.startsWith(`${foto}${sep}`)) throw new ErrorPublicacion('invalida', `fuera de la carpeta del dominio: ${a.ruta}`);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, a.contenido, { flag: 'wx' });
  }
  mkdirSync(foto, { recursive: true });
  const nuevo = join(dominio, `.actual-${id}`);
  symlinkSync(join('fotos', id), nuevo);
  renameSync(nuevo, join(dominio, 'actual'));
  poda(join(dominio, 'fotos'), id);
  return id;
}

function poda(fotos: string, actual: string): void {
  if (!existsSync(fotos)) return;
  const viejas = readdirSync(fotos).filter((f) => f !== actual).sort().reverse().slice(FOTOS_GUARDADAS - 1);
  for (const f of viejas) rmSync(join(fotos, f), { recursive: true, force: true });
}
