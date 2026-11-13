/**
 * Los videos de un negocio en archivos (el laboratorio), con el contrato de `Videos` (spec 016, fase 7):
 * `<negocio>/.videos/<id>/ficha.json` y un archivo por nombre (`borrador-9x16.mp4`, `hoja-9x16.png`, `voz.wav`…). Un
 * video se escribe completo en una carpeta temporal y se renombra: o está entero, o no está. Lo único que se le agrega
 * después es la aprobación, una vez, con sus finales; la ficha se reemplaza de un golpe. Quién puede aprobar lo decide el
 * servicio: el almacén de archivo es el del laboratorio.
 */
import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  ARCHIVOS_VIDEO, ErrorAlmacen, ID_VIDEO, esquemaFichaVideo, esquemaFinales, esquemaNuevoVideo, formatoDeArchivoVideo, type FichaVideo, type Videos,
} from './puerto.js';

const ocupado = (e: unknown) => ['EEXIST', 'ENOTEMPTY'].includes((e as NodeJS.ErrnoException).code ?? '');

export function videosArchivo(dirNegocio: string): Videos {
  const base = join(dirNegocio, '.videos');
  const carpeta = (id: string) => (ID_VIDEO.test(id) ? join(base, id) : null);

  function lee(id: string): FichaVideo | null {
    const c = carpeta(id);
    if (!c || !existsSync(join(c, 'ficha.json'))) return null;
    return esquemaFichaVideo.parse(JSON.parse(readFileSync(join(c, 'ficha.json'), 'utf8'))) as FichaVideo;
  }

  const exigeFormato = (archivos: readonly { nombre: string; bytes: Uint8Array }[]) => {
    const malo = archivos.find((a) => !formatoDeArchivoVideo(a.nombre, a.bytes));
    if (malo) throw new ErrorAlmacen('invalida', `${malo.nombre} no es lo que dice ser`);
  };

  return {
    async guarda(entrada, autor, cuando) {
      const v = esquemaNuevoVideo.safeParse(entrada);
      if (!v.success) throw new ErrorAlmacen('invalida', `el video no es válido: ${v.error.issues[0]?.message ?? ''}`);
      const n = v.data;
      exigeFormato(n.archivos);
      const existente = lee(n.id);
      if (existente) return existente;
      const { archivos, ...resto } = n;
      const ficha = esquemaFichaVideo.parse({ ...resto, pedidoPor: autor, cuando, aprobado: null, archivos: archivos.map((a) => ({ nombre: a.nombre, peso: a.bytes.length })) }) as FichaVideo;
      mkdirSync(base, { recursive: true });
      const temporal = join(base, `.${n.id}.${randomUUID()}`);
      mkdirSync(temporal);
      for (const a of archivos) writeFileSync(join(temporal, a.nombre), a.bytes, { mode: 0o600 });
      writeFileSync(join(temporal, 'ficha.json'), JSON.stringify(ficha, null, 1), { mode: 0o600 });
      try {
        renameSync(temporal, carpeta(n.id)!);
      } catch (e) {
        rmSync(temporal, { recursive: true, force: true });
        if (!ocupado(e)) throw e;
        return lee(n.id)!;
      }
      return ficha;
    },
    async lista() {
      if (!existsSync(base)) return [];
      return readdirSync(base).filter((d) => ID_VIDEO.test(d)).map(lee).filter((f): f is FichaVideo => f !== null)
        .sort((a, b) => b.cuando.localeCompare(a.cuando) || a.id.localeCompare(b.id));
    },
    async lee(id) { return lee(id); },
    async archivo(id, nombre) {
      const c = carpeta(id);
      const f = lee(id);
      if (!c || !f || !(ARCHIVOS_VIDEO as readonly string[]).includes(nombre) || !f.archivos.some((a) => a.nombre === nombre)) return null;
      return new Uint8Array(readFileSync(join(c, nombre)));
    },
    async aprueba(id, entrada, autor, cuando) {
      const f = lee(id);
      if (!f) throw new ErrorAlmacen('no-existe', 'ese video no existe');
      if (f.aprobado) throw new ErrorAlmacen('invalida', 'ese video ya está aprobado');
      const v = esquemaFinales.safeParse(entrada);
      if (!v.success) throw new ErrorAlmacen('invalida', `los finales no son válidos: ${v.error.issues[0]?.message ?? ''}`);
      exigeFormato(v.data);
      const c = carpeta(id)!;
      for (const a of v.data) writeFileSync(join(c, a.nombre), a.bytes, { mode: 0o600 });
      const nueva = esquemaFichaVideo.parse({ ...f, aprobado: { por: autor, cuando }, archivos: [...f.archivos, ...v.data.map((a) => ({ nombre: a.nombre, peso: a.bytes.length }))] }) as FichaVideo;
      const tmp = join(c, `.ficha.${randomUUID()}.json`);
      writeFileSync(tmp, JSON.stringify(nueva, null, 1), { mode: 0o600 });
      renameSync(tmp, join(c, 'ficha.json'));
      return nueva;
    },
  };
}
