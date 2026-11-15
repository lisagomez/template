/**
 * Las imágenes de un negocio en archivos (el laboratorio), con el contrato de `Imagenes` (spec 016, RF-37 y RF-70):
 * `<negocio>/.imagenes/<64 hex>/ficha.json` y una `<ancho>.webp` por variante. Una imagen se escribe completa en una
 * carpeta temporal y se renombra: o está entera, o no está. Ni la ficha ni las variantes se reescriben después.
 */
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { ErrorAlmacen, HUELLA_IMAGEN, esquemaFichaImagen, esquemaNuevaImagen, type FichaImagen, type Imagenes } from './puerto.js';

const ocupado = (e: unknown) => ['EEXIST', 'ENOTEMPTY'].includes((e as NodeJS.ErrnoException).code ?? '');

export function imagenesArchivo(dirNegocio: string): Imagenes {
  const base = join(dirNegocio, '.imagenes');
  const carpeta = (huella: string) => (HUELLA_IMAGEN.test(huella) ? join(base, huella.slice(7)) : null);

  function lee(huella: string): FichaImagen | null {
    const c = carpeta(huella);
    if (!c || !existsSync(join(c, 'ficha.json'))) return null;
    return esquemaFichaImagen.parse(JSON.parse(readFileSync(join(c, 'ficha.json'), 'utf8'))) as FichaImagen;
  }

  return {
    async sube(entrada, autor, cuando) {
      const v = esquemaNuevaImagen.safeParse(entrada);
      if (!v.success) throw new ErrorAlmacen('invalida', `la imagen no es válida: ${v.error.issues[0]?.message ?? ''}`);
      const n = v.data;
      const existente = lee(n.huella);
      if (existente) return existente;
      const ficha = esquemaFichaImagen.parse({
        huella: n.huella, formato: n.formato, ancho: n.ancho, alto: n.alto, personas: n.personas, subidaPor: autor, cuando,
        variantes: n.variantes.map(({ ancho, alto, peso }) => ({ ancho, alto, peso })).sort((a, b) => a.ancho - b.ancho),
      }) as FichaImagen;
      mkdirSync(base, { recursive: true });
      const temporal = join(base, `.${n.huella.slice(7)}.${randomUUID()}`);
      mkdirSync(temporal);
      for (const x of n.variantes) writeFileSync(join(temporal, `${x.ancho}.webp`), x.bytes, { mode: 0o600 });
      writeFileSync(join(temporal, 'ficha.json'), JSON.stringify(ficha, null, 1), { mode: 0o600 });
      try {
        renameSync(temporal, carpeta(n.huella)!);
      } catch (e) {
        rmSync(temporal, { recursive: true, force: true });
        if (!ocupado(e)) throw e;
        return lee(n.huella)!;
      }
      return ficha;
    },
    async lista() {
      if (!existsSync(base)) return [];
      return readdirSync(base).filter((d) => /^[0-9a-f]{64}$/.test(d)).map((d) => lee(`sha256:${d}`)).filter((f): f is FichaImagen => f !== null)
        .sort((a, b) => b.cuando.localeCompare(a.cuando) || a.huella.localeCompare(b.huella));
    },
    async bytes(huella, ancho) {
      const c = carpeta(huella);
      if (!c || !Number.isInteger(ancho) || !lee(huella)?.variantes.some((x) => x.ancho === ancho)) return null;
      return new Uint8Array(readFileSync(join(c, `${ancho}.webp`)));
    },
  };
}
