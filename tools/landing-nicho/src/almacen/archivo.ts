/**
 * El almacén del laboratorio, en archivos: `<raíz>/<negocio>/<landing>/landing.json` y una versión por archivo en
 * `versiones/000001.json`. Nada se reescribe: la versión nueva se crea en exclusiva (`wx`), así que dos guardados a
 * la vez no se pisan y el segundo recibe `ConflictoDeVersion`.
 *
 * Una landing con `origen` tiene id derivado de él: registrarla dos veces cae en la misma carpeta. La landing nueva
 * se arma en una carpeta temporal y se renombra entera, así que nunca queda una a medias.
 */
import { createHash, randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';
import { ConflictoDeVersion, versionInicial } from '../editor/versiones.js';
import { accesosArchivo, archivoDeAcceso } from './acceso.js';
import { serviciosArchivo } from './servicios-archivo.js';
import { agentesArchivo, entradaArchivo } from './agentes-archivo.js';
import { imagenesArchivo } from './imagenes-archivo.js';
import { videosArchivo } from './videos-archivo.js';
import {
  ErrorAlmacen, SLUG, UUID, bloqueDe, esquemaAprobacion, esquemaNuevaAprobacion, type Aprobacion, type Aprobaciones, especificacionDe, esquemaBloqueGuardado, esquemaLanding, esquemaVersion, nombreDeBloque, origen as esquemaOrigen,
  titulo as esquemaTitulo, versionDe, esquemaRevision, esquemaComentario, esquemaNuevoComentario, esquemaFicha, esquemaNuncaUsa, type Comentario, type Comentarios, type Ficha, type Fichas, type Biblioteca, type BloqueGuardado, type Landing, type NuevaLanding, type PuertoAlmacen, type PuertoVersiones,
  type Revision, type Revisiones, type Version, esquemaPruebaDeLaboratorio, type PruebaDeLaboratorio, type PruebasDeLaboratorio,
} from './puerto.js';

type Registro = Omit<Landing, 'version'>;

const nombreVersion = (n: number) => `${String(n).padStart(6, '0')}.json`;
const ES_VERSION = /^\d{6}\.json$/;

/** Un UUID con forma v4 sacado del negocio y el origen: el mismo origen siempre da la misma landing. */
export function idDeOrigen(inquilino: string, origen: string): string {
  const h = createHash('sha256').update(`${inquilino}\n${origen}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-${((parseInt(h[16]!, 16) & 3) | 8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

const ocupado = (e: unknown) => ['EEXIST', 'ENOTEMPTY'].includes((e as NodeJS.ErrnoException).code ?? '');

export function almacenArchivo(raiz: string): PuertoAlmacen {
  const negocio = (inquilino: string) => {
    if (!SLUG.test(inquilino)) throw new ErrorAlmacen('invalida', 'el negocio no tiene un identificador válido');
    return join(raiz, inquilino);
  };
  const carpeta = (inquilino: string, id: string) => (UUID.test(id) ? join(negocio(inquilino), id) : null);

  const numeros = (dir: string) => (existsSync(join(dir, 'versiones')) ? readdirSync(join(dir, 'versiones')).filter((f) => ES_VERSION.test(f)).map((f) => Number(f.slice(0, 6))) : []);
  const ultima = (dir: string) => Math.max(0, ...numeros(dir));

  function lee(inquilino: string, id: string): Landing | null {
    const dir = carpeta(inquilino, id);
    if (!dir || !existsSync(join(dir, 'landing.json'))) return null;
    const r = JSON.parse(readFileSync(join(dir, 'landing.json'), 'utf8')) as Registro;
    const l = esquemaLanding.parse({ ...r, version: ultima(dir) });
    return l.inquilino === inquilino ? l : null;
  }

  function crea(n: NuevaLanding): Landing {
    const especificacion = especificacionDe(n.inquilino, n.especificacion);
    const titulo = esquemaTitulo.parse(n.titulo);
    const origen = esquemaOrigen.parse(n.origen);
    const id = origen ? idDeOrigen(n.inquilino, origen) : randomUUID();
    const existente = lee(n.inquilino, id);
    if (existente) return existente;
    const registro: Registro = { id, inquilino: n.inquilino, ruta: especificacion.url.ruta, titulo, origen, creadaPor: n.autor, creada: n.cuando };
    const temporal = join(negocio(n.inquilino), `.nueva-${randomUUID()}`);
    mkdirSync(join(temporal, 'versiones'), { recursive: true });
    writeFileSync(join(temporal, 'landing.json'), JSON.stringify(registro, null, 1));
    writeFileSync(join(temporal, 'versiones', nombreVersion(1)), JSON.stringify(versionInicial(especificacion, n.autor, n.cuando, n.agente)));
    try {
      renameSync(temporal, join(negocio(n.inquilino), id));
    } catch (e) {
      rmSync(temporal, { recursive: true, force: true });
      if (!ocupado(e)) throw e;
    }
    return lee(n.inquilino, id)!;
  }

  const versiones = (inquilino: string): PuertoVersiones => ({
    async lee(landing) {
      const dir = carpeta(inquilino, landing);
      if (!dir || !lee(inquilino, landing)) return [];
      return numeros(dir).sort((a, b) => a - b)
        .map((n) => esquemaVersion.parse(JSON.parse(readFileSync(join(dir, 'versiones', nombreVersion(n)), 'utf8'))) as Version);
    },
    async agrega(landing, version) {
      const dir = carpeta(inquilino, landing);
      if (!dir || !lee(inquilino, landing)) throw new ErrorAlmacen('no-existe', 'la landing no existe');
      const v = versionDe(inquilino, version);
      const actual = ultima(dir);
      if (v.numero !== actual + 1) throw new ConflictoDeVersion(v.numero - 1, actual);
      try {
        writeFileSync(join(dir, 'versiones', nombreVersion(v.numero)), JSON.stringify(v), { flag: 'wx' });
      } catch (e) {
        if (ocupado(e)) throw new ConflictoDeVersion(v.numero - 1, ultima(dir));
        throw e;
      }
    },
  });

  /** La biblioteca vive en `<negocio>/.biblioteca/`, un archivo por bloque: nunca se confunde con una landing. */
  const biblioteca = (inquilino: string): Biblioteca => {
    const dir = join(negocio(inquilino), '.biblioteca');
    return {
      async lista() {
        if (!existsSync(dir)) return [];
        return readdirSync(dir).filter((f) => /^[0-9a-f-]{36}\.json$/.test(f))
          .map((f) => esquemaBloqueGuardado.parse(JSON.parse(readFileSync(join(dir, f), 'utf8'))) as BloqueGuardado)
          .filter((b) => b.inquilino === inquilino)
          .sort((a, b) => a.creado.localeCompare(b.creado) || a.id.localeCompare(b.id));
      },
      async guarda(n) {
        const g: BloqueGuardado = { id: randomUUID(), inquilino, nombre: nombreDeBloque.parse(n.nombre), bloque: bloqueDe(n.bloque), autor: n.autor, creado: n.cuando };
        mkdirSync(dir, { recursive: true });
        writeFileSync(join(dir, `${g.id}.json`), JSON.stringify(g), { flag: 'wx' });
        return g;
      },
    };
  };

  /** Una aprobación por versión, en `aprobaciones/000005.json`, creada en exclusiva y solo sobre la versión actual. */
  const aprobaciones = (inquilino: string): Aprobaciones => {
    const dirDe = (landing: string) => {
      const d = carpeta(inquilino, landing);
      if (!d || !lee(inquilino, landing)) throw new ErrorAlmacen('no-existe', 'la landing no existe');
      return join(d, 'aprobaciones');
    };
    const leeTodas = (dir: string): Aprobacion[] => (existsSync(dir) ? readdirSync(dir).filter((f) => ES_VERSION.test(f)).sort()
      .map((f) => esquemaAprobacion.parse(JSON.parse(readFileSync(join(dir, f), 'utf8'))) as Aprobacion) : []);
    return {
      async lee(landing) {
        return carpeta(inquilino, landing) && lee(inquilino, landing) ? leeTodas(dirDe(landing)) : [];
      },
      async aprueba(landing, entrada) {
        const dir = dirDe(landing);
        const n = esquemaNuevaAprobacion.parse(entrada);
        const hecha = leeTodas(dir).find((a) => a.version === n.version);
        if (hecha) return hecha;
        const actual = ultima(join(dir, '..'));
        if (n.version !== actual) throw new ConflictoDeVersion(n.version, actual);
        const a: Aprobacion = { landing, version: n.version, huella: n.huella, reglasHuella: n.reglasHuella, gates: n.gates, autor: n.autor, cuando: n.cuando };
        mkdirSync(dir, { recursive: true });
        try { writeFileSync(join(dir, nombreVersion(n.version)), JSON.stringify(a), { flag: 'wx' }); } catch (e) { if (!ocupado(e)) throw e; }
        return leeTodas(dir).find((x) => x.version === n.version)!;
      },
    };
  };

  /** Una revisión por línea en `revisiones.jsonl`, solo agregando: lo que juzgó el Supervisor sobrevive al reinicio. */
  const revisiones = (inquilino: string): Revisiones => {
    const archivoDe = (landing: string) => {
      const d = carpeta(inquilino, landing);
      if (!d || !lee(inquilino, landing)) throw new ErrorAlmacen('no-existe', 'la landing no existe');
      return join(d, 'revisiones.jsonl');
    };
    return {
      async lee(landing) {
        if (!carpeta(inquilino, landing) || !lee(inquilino, landing)) return [];
        const a = archivoDe(landing);
        if (!existsSync(a)) return [];
        return readFileSync(a, 'utf8').split('\n').filter(Boolean).map((l) => esquemaRevision.parse(JSON.parse(l)) as Revision);
      },
      async guarda(landing, r) {
        const a = archivoDe(landing);
        const v = esquemaRevision.parse(r) as Revision;
        if (!numeros(dirname(a)).includes(v.version)) throw new ErrorAlmacen('no-existe', 'esa versión no existe');
        appendFileSync(a, `${JSON.stringify(v)}\n`);
        return v;
      },
    };
  };

  /** Los comentarios de una landing en `comentarios.json`, reescrito entero por renombrado al cerrar uno. */
  const comentarios = (inquilino: string): Comentarios => {
    const archivoDe = (landing: string) => {
      const d = carpeta(inquilino, landing);
      if (!d || !lee(inquilino, landing)) throw new ErrorAlmacen('no-existe', 'la landing no existe');
      return join(d, 'comentarios.json');
    };
    const todos = (a: string): Comentario[] => (existsSync(a) ? z.array(esquemaComentario).parse(JSON.parse(readFileSync(a, 'utf8'))) as Comentario[] : []);
    const escribe = (a: string, cs: readonly Comentario[]) => {
      const t = `${a}.${randomUUID()}`;
      writeFileSync(t, JSON.stringify(cs, null, 1));
      renameSync(t, a);
    };
    return {
      async lista(landing) { return carpeta(inquilino, landing) && lee(inquilino, landing) ? todos(archivoDe(landing)) : []; },
      async crea(landing, entrada) {
        const a = archivoDe(landing);
        const n = esquemaNuevoComentario.parse(entrada);
        if (!numeros(dirname(a)).includes(n.numero)) throw new ErrorAlmacen('no-existe', 'esa versión no existe');
        const c = esquemaComentario.parse({ id: randomUUID(), landing, ...n, cerrado: null }) as Comentario;
        escribe(a, [...todos(a), c]);
        return c;
      },
      async cierra(landing, id, persona, cuando) {
        if (!persona) throw new ErrorAlmacen('sin-permiso', 'cerrar un comentario lo hace una persona');
        const a = archivoDe(landing);
        const cs = todos(a);
        const c = cs.find((x) => x.id === id);
        if (!c) throw new ErrorAlmacen('no-existe', 'ese comentario no existe');
        if (c.cerrado) return c;
        const cerrado: Comentario = { ...c, cerrado: { por: persona, cuando } };
        escribe(a, cs.map((x) => (x.id === id ? cerrado : x)));
        return cerrado;
      },
    };
  };

  /** La ficha del negocio en `<negocio>/.ficha.json`, reescrita entera por renombrado. */
  const ficha = (inquilino: string): Fichas => {
    const archivo = () => join(negocio(inquilino), '.ficha.json');
    return {
      async lee() { return existsSync(archivo()) ? esquemaFicha.parse(JSON.parse(readFileSync(archivo(), 'utf8'))) as Ficha : null; },
      async guarda(nuncaUsa, autor, cuando) {
        const f = esquemaFicha.parse({ nuncaUsa: esquemaNuncaUsa.parse(nuncaUsa), autor, cuando }) as Ficha;
        mkdirSync(negocio(inquilino), { recursive: true });
        const t = `${archivo()}.${randomUUID()}`;
        writeFileSync(t, JSON.stringify(f, null, 1));
        renameSync(t, archivo());
        return f;
      },
    };
  };

  const acceso = archivoDeAcceso(raiz);

  /**
   * La prueba del laboratorio (fase 9, RF-68), en `pruebas/000005.json`: la misma regla que
   * `20261114200000_lp_plano_prueba.sql`. Solo una persona del laboratorio, miembro del negocio, sobre una versión con
   * una aprobación de esa huella; creada en exclusiva, no se cambia.
   */
  const pruebas = (inquilino: string): PruebasDeLaboratorio => {
    const dirDe = (landing: string) => {
      const d = carpeta(inquilino, landing);
      if (!d || !lee(inquilino, landing)) throw new ErrorAlmacen('no-existe', 'la landing no existe');
      return join(d, 'pruebas');
    };
    const leeTodas = (dir: string): PruebaDeLaboratorio[] => (existsSync(dir) ? readdirSync(dir).filter((f) => ES_VERSION.test(f)).sort()
      .map((f) => esquemaPruebaDeLaboratorio.parse(JSON.parse(readFileSync(join(dir, f), 'utf8'))) as PruebaDeLaboratorio) : []);
    return {
      async lee(landing) {
        return carpeta(inquilino, landing) && lee(inquilino, landing) ? leeTodas(dirDe(landing)) : [];
      },
      async registra(landing, version, huella, por, cuando) {
        const e = acceso.lee();
        const miembro = e.miembros.some((m) => m.inquilino === inquilino && m.usuario === por);
        if (!miembro) throw new ErrorAlmacen('no-existe', 'la landing no existe');
        if (!e.laboratorio.includes(por)) throw new ErrorAlmacen('sin-permiso', 'la prueba del laboratorio la hace una persona del laboratorio');
        const dir = dirDe(landing);
        const hecha = leeTodas(dir).find((p) => p.version === version);
        if (hecha) {
          if (hecha.huella !== huella) throw new ErrorAlmacen('invalida', 'esa versión ya se probó con otra huella');
          return hecha;
        }
        const aprobada = (await aprobaciones(inquilino).lee(landing)).some((a) => a.version === version && a.huella === huella);
        if (!aprobada) throw new ErrorAlmacen('invalida', 'esa versión no tiene una aprobación con esa huella');
        const p: PruebaDeLaboratorio = esquemaPruebaDeLaboratorio.parse({ landing, version, huella, por, cuando }) as PruebaDeLaboratorio;
        mkdirSync(dir, { recursive: true });
        try { writeFileSync(join(dir, nombreVersion(version)), JSON.stringify(p), { flag: 'wx' }); } catch (x) { if (!ocupado(x)) throw x; }
        return leeTodas(dir).find((x) => x.version === version)!;
      },
    };
  };

  return {
    async negociosDe(usuario) {
      return [...new Set(acceso.lee().miembros.filter((m) => m.usuario === usuario).map((m) => m.inquilino))].sort();
    },
    accesos: (inquilino) => accesosArchivo(acceso, inquilino),
    revisiones,
    comentarios,
    ficha,
    imagenes: (inquilino) => imagenesArchivo(negocio(inquilino)),
    videos: (inquilino) => videosArchivo(negocio(inquilino)),
    servicios: (inquilino) => serviciosArchivo(raiz, acceso, inquilino),
    agentes: (inquilino) => agentesArchivo(raiz, acceso, inquilino),
    entradaDeAgentes: () => entradaArchivo(raiz),
    async lista(inquilino) {
      const dir = negocio(inquilino);
      if (!existsSync(dir)) return [];
      return readdirSync(dir).filter((f) => UUID.test(f)).map((id) => lee(inquilino, id)).filter((l): l is Landing => l !== null)
        .sort((a, b) => a.creada.localeCompare(b.creada) || a.id.localeCompare(b.id));
    },
    async lee(inquilino, id) { return lee(inquilino, id); },
    async crea(n) { return crea(n); },
    versiones,
    biblioteca,
    aprobaciones,
    pruebas,
  };
}
