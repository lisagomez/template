/**
 * El almacén en Supabase, por las funciones de `supabase/migrations/20261109100000_lp_landings.sql` (SECURITY
 * INVOKER: el RLS por membresía aplica siempre). No importa `@supabase/supabase-js`: recibe cualquier cosa con
 * `rpc`, por ejemplo `{ rpc: (f, a) => supabase.rpc(f, a) }` con el cliente de la SESIÓN del usuario. Con
 * `service_role` el RLS no aplica: las superficies de negocio no lo usan (C7).
 *
 * El autor y la hora de cada versión los pone la base. Lo que vuelve se valida con Zod antes de llegar al editor.
 */
import { z } from 'zod';
import type { Consulta } from '../contactos/postgres.js';
import { ConflictoDeVersion } from '../editor/versiones.js';
import {
  ErrorAlmacen, SLUG, UUID, bloqueDe, esquemaAprobacion, esquemaNuevaAprobacion, type Aprobacion, type Aprobaciones, especificacionDe, esquemaBloqueGuardado, esquemaLanding, esquemaVersion, nombreDeBloque, origen as esquemaOrigen,
  titulo as esquemaTitulo, versionDe, type Biblioteca, type BloqueGuardado, type CodigoAlmacen, type Landing, type PuertoAlmacen, type PuertoVersiones, type Version,
  esquemaComentario, esquemaNuevoComentario, type Comentario, type Comentarios, esquemaFicha, esquemaNuncaUsa, type Ficha, type Fichas,
  HUELLA_IMAGEN, esquemaFichaImagen, esquemaNuevaImagen, type FichaImagen, type Imagenes, esquemaAcceso, esquemaMiembro, esquemaMovimientoDePermiso, esquemaPermiso, esquemaRevision, type Accesos, type Miembro, type Revision, type Revisiones,
  ARCHIVOS_VIDEO, ID_VIDEO, esquemaFichaVideo, esquemaFinales, esquemaNuevoVideo, formatoDeArchivoVideo, type FichaVideo, type Videos,
  SERVICIOS_EXTERNOS, esquemaMovimientoDeServicio, esquemaOpcionesDeServicio, esquemaServicioDelNegocio, faltaAlEncender,
  type MovimientoDeServicio, type ServicioDelNegocio, type ServicioExterno, type ServiciosExternos,
  HUELLA_CREDENCIAL, esquemaAccionDeAgente, esquemaAgenteConectado, esquemaCredencialDeAgente, esquemaNuevaAccionDeAgente, nombreDeAgente,
  type AccionDeAgente, type Agentes, type CredencialDeAgente, type EntradaDeAgentes,
  esquemaPruebaDeLaboratorio, type PruebaDeLaboratorio, type PruebasDeLaboratorio,
} from './puerto.js';

export interface ErrorRpc { readonly message: string; readonly code?: string; readonly details?: string | null }

export interface ClienteRpc {
  rpc(funcion: string, args?: Record<string, unknown>): PromiseLike<{ data: unknown; error: ErrorRpc | null }>;
}

/** Lo que la base dice, en el error del almacén. LP409 lo traduce `agrega`, que sabe qué versión se esperaba. */
const CODIGOS: Record<string, CodigoAlmacen> = {
  LP404: 'no-existe', LP422: 'otro-negocio', LP403: 'sin-permiso', '42501': 'sin-permiso', '23514': 'invalida', '22P02': 'invalida', '23503': 'no-existe',
};

class FalloRpc extends Error {
  constructor(readonly funcion: string, readonly error: ErrorRpc) {
    super(`${funcion}: ${error.message}`);
  }
}

const aAlmacen = (e: FalloRpc) => new ErrorAlmacen(CODIGOS[e.error.code ?? ''] ?? 'base', e.message);

export interface OpcionesSupabase {
  /**
   * La conexión del revisor: un usuario de base con login, miembro de `lp_revisor` (sin `bypassrls` ni privilegio
   * sobre tablas). Sin ella, guardar una revisión responde `sin-permiso`: con la sesión de una persona no se escribe.
   */
  readonly revisor?: Consulta;
  /**
   * La conexión de la galería para los agentes (fase 8): un usuario de base con login, miembro de `lp_agente` (sin
   * `bypassrls` ni privilegio sobre tablas), que solo ejecuta `lp_agente_api`. Sin ella, ningún agente entra.
   */
  readonly agente?: Consulta;
}

const filaRevision = z.object({ veredicto: z.unknown() }).loose();

export function almacenSupabase(cliente: ClienteRpc, opciones: OpcionesSupabase = {}): PuertoAlmacen {
  async function llama(funcion: string, args: Record<string, unknown>): Promise<unknown> {
    const { data, error } = await cliente.rpc(funcion, args);
    if (error) throw new FalloRpc(funcion, error);
    return data;
  }
  const llamaO = (funcion: string, args: Record<string, unknown>) => llama(funcion, args).catch((e: unknown) => {
    throw e instanceof FalloRpc ? aAlmacen(e) : e;
  });
  const negocio = (inquilino: string) => {
    if (!SLUG.test(inquilino)) throw new ErrorAlmacen('invalida', 'el negocio no tiene un identificador válido');
    return inquilino;
  };

  const versiones = (inquilino: string): PuertoVersiones => ({
    async lee(landing) {
      if (!UUID.test(landing)) return [];
      const filas = await llamaO('lp_versiones', { p_inquilino: negocio(inquilino), p_landing: landing });
      return z.array(esquemaVersion).parse(filas ?? []) as Version[];
    },
    async agrega(landing, version) {
      if (!UUID.test(landing)) throw new ErrorAlmacen('no-existe', 'la landing no existe');
      const v = versionDe(inquilino, version);
      try {
        await llama('lp_agrega', {
          p_inquilino: negocio(inquilino), p_landing: landing, p_numero: v.numero, p_especificacion: v.especificacion,
          p_movimiento: v.movimiento, p_anterior: v.anterior, p_deshecha: v.deshecha,
        });
      } catch (e) {
        if (!(e instanceof FalloRpc)) throw e;
        if (e.error.code === 'LP409' || e.error.code === '23505') throw new ConflictoDeVersion(v.numero - 1, Number(e.error.details ?? v.numero));
        throw aAlmacen(e);
      }
    },
  });

  const biblioteca = (inquilino: string): Biblioteca => ({
    async lista() {
      return z.array(esquemaBloqueGuardado).parse((await llamaO('lp_bloques', { p_inquilino: negocio(inquilino) })) ?? []) as BloqueGuardado[];
    },
    async guarda(n) {
      const fila = await llamaO('lp_guarda_bloque', { p_inquilino: negocio(inquilino), p_nombre: nombreDeBloque.parse(n.nombre), p_bloque: bloqueDe(n.bloque) });
      return esquemaBloqueGuardado.parse(fila) as BloqueGuardado;
    },
  });

  const aprobaciones = (inquilino: string): Aprobaciones => ({
    async lee(landing) {
      if (!UUID.test(landing)) return [];
      return z.array(esquemaAprobacion).parse((await llamaO('lp_aprobaciones', { p_inquilino: negocio(inquilino), p_landing: landing })) ?? []) as Aprobacion[];
    },
    async aprueba(landing, entrada) {
      if (!UUID.test(landing)) throw new ErrorAlmacen('no-existe', 'la landing no existe');
      const n = esquemaNuevaAprobacion.parse(entrada);
      try {
        const fila = await llama('lp_aprueba', { p_inquilino: negocio(inquilino), p_landing: landing, p_version: n.version, p_huella: n.huella, p_reglas_huella: n.reglasHuella, p_gates: n.gates });
        return esquemaAprobacion.parse(fila) as Aprobacion;
      } catch (e) {
        if (!(e instanceof FalloRpc)) throw e;
        if (e.error.code === 'LP409') throw new ConflictoDeVersion(n.version, Number(e.error.details ?? n.version));
        throw aAlmacen(e);
      }
    },
  });

  const miembros = (r: unknown) => z.array(esquemaMiembro).parse(r ?? []) as Miembro[];
  const accesos = (inquilino: string): Accesos => ({
    async de(usuario) {
      const a = esquemaAcceso.parse(await llamaO('lp_mi_acceso', { p_inquilino: negocio(inquilino) }));
      if (a.usuario !== usuario) throw new ErrorAlmacen('sin-permiso', 'la sesión no es de esa persona');
      return a;
    },
    async miembros() { return miembros(await llamaO('lp_miembros', { p_inquilino: negocio(inquilino) })); },
    async agrega(_por, usuario, rol) {
      if (!UUID.test(usuario)) throw new ErrorAlmacen('invalida', 'esa persona no tiene un identificador válido');
      return miembros(await llamaO('lp_agrega_miembro', { p_inquilino: negocio(inquilino), p_usuario: usuario, p_rol: rol }));
    },
    async otorga(_por, usuario, permiso) {
      if (!UUID.test(usuario)) throw new ErrorAlmacen('invalida', 'esa persona no tiene un identificador válido');
      return miembros(await llamaO('lp_otorga_permiso', { p_inquilino: negocio(inquilino), p_usuario: usuario, p_permiso: esquemaPermiso.parse(permiso) }));
    },
    async retira(_por, usuario, permiso) {
      if (!UUID.test(usuario)) throw new ErrorAlmacen('invalida', 'esa persona no tiene un identificador válido');
      return miembros(await llamaO('lp_retira_permiso', { p_inquilino: negocio(inquilino), p_usuario: usuario, p_permiso: esquemaPermiso.parse(permiso) }));
    },
    async bitacora() {
      return z.array(esquemaMovimientoDePermiso).parse((await llamaO('lp_bitacora_de_permisos', { p_inquilino: negocio(inquilino) })) ?? []);
    },
  });

  /** Se leen con la sesión; se escriben solo con la conexión del revisor. Lo que vuelve es el veredicto tal cual se guardó. */
  const revisiones = (inquilino: string): Revisiones => ({
    async lee(landing) {
      if (!UUID.test(landing)) return [];
      const filas = z.array(filaRevision).parse((await llamaO('lp_revisiones', { p_inquilino: negocio(inquilino), p_landing: landing })) ?? []);
      return filas.map((f) => esquemaRevision.parse(f.veredicto) as Revision);
    },
    async guarda(landing, r) {
      if (!opciones.revisor) throw new ErrorAlmacen('sin-permiso', 'solo el revisor guarda una revisión');
      if (!UUID.test(landing)) throw new ErrorAlmacen('no-existe', 'la landing no existe');
      const v = esquemaRevision.parse(r) as Revision;
      const sql = 'select lp_revisor_api.guarda_revision($1::text, $2::uuid, $3::int, $4::text, $5::boolean, $6::jsonb) as r';
      try {
        await opciones.revisor(sql, [negocio(inquilino), landing, v.version, v.huella, v.veredicto === 'aprobado', JSON.stringify(v)]);
      } catch (e) {
        const x = (e ?? {}) as { code?: string; message?: string };
        throw new ErrorAlmacen(CODIGOS[x.code ?? ''] ?? 'base', x.message ?? 'la base no guardó la revisión');
      }
      return v;
    },
  });

  const comentarios = (inquilino: string): Comentarios => ({
    async lista(landing) {
      if (!UUID.test(landing)) return [];
      return z.array(esquemaComentario).parse((await llamaO('lp_comentarios', { p_inquilino: negocio(inquilino), p_landing: landing })) ?? []) as Comentario[];
    },
    async crea(landing, entrada) {
      if (!UUID.test(landing)) throw new ErrorAlmacen('no-existe', 'la landing no existe');
      const n = esquemaNuevoComentario.parse(entrada);
      const fila = await llamaO('lp_comenta', { p_inquilino: negocio(inquilino), p_landing: landing, p_numero: n.numero, p_bloque: n.bloque, p_seccion: n.seccion, p_texto: n.texto });
      return esquemaComentario.parse(fila) as Comentario;
    },
    async cierra(landing, id, persona) {
      if (!persona) throw new ErrorAlmacen('sin-permiso', 'cerrar un comentario lo hace una persona');
      if (!UUID.test(landing) || !UUID.test(id)) throw new ErrorAlmacen('no-existe', 'ese comentario no existe');
      return esquemaComentario.parse(await llamaO('lp_cierra_comentario', { p_inquilino: negocio(inquilino), p_landing: landing, p_comentario: id })) as Comentario;
    },
  });

  const ficha = (inquilino: string): Fichas => ({
    async lee() {
      const f = await llamaO('lp_lee_ficha', { p_inquilino: negocio(inquilino) });
      return f === null || f === undefined ? null : esquemaFicha.parse(f) as Ficha;
    },
    async guarda(nuncaUsa) {
      return esquemaFicha.parse(await llamaO('lp_guarda_ficha', { p_inquilino: negocio(inquilino), p_nunca_usa: esquemaNuncaUsa.parse(nuncaUsa) })) as Ficha;
    },
  });

  /** Los servicios externos del video (fase 7b): las reglas de quién enciende, apaga y fija el tope son de la base. */
  const servicios = (inquilino: string): ServiciosExternos => {
    const lista = async () => {
      const filas = z.array(esquemaServicioDelNegocio).parse((await llamaO('lp_servicios_externos', { p_inquilino: negocio(inquilino) })) ?? []);
      return SERVICIOS_EXTERNOS.map((s) => (filas.find((f) => f.servicio === s) as ServicioDelNegocio | undefined) ?? { servicio: s, encendido: false, opciones: {}, personas: 'ninguna' as const, encendidoPor: null, cuando: null, topeUsdMes: null });
    };
    const uno = async (s: ServicioExterno) => (await lista()).find((x) => x.servicio === s)!;
    return {
      lista,
      async bitacora() {
        return z.array(esquemaMovimientoDeServicio).parse((await llamaO('lp_bitacora_servicios', { p_inquilino: negocio(inquilino) })) ?? []) as MovimientoDeServicio[];
      },
      async enciende(s, opciones, personas) {
        const falta = faltaAlEncender(s, esquemaOpcionesDeServicio.parse(opciones));
        if (falta) throw new ErrorAlmacen('invalida', falta);
        await llamaO('lp_enciende_servicio', { p_inquilino: negocio(inquilino), p_servicio: s, p_opciones: opciones, p_personas: personas });
        return uno(s);
      },
      async apaga(s) { await llamaO('lp_apaga_servicio', { p_inquilino: negocio(inquilino), p_servicio: s }); return uno(s); },
      async fijaTope(s, tope) { await llamaO('lp_tope_servicio', { p_inquilino: negocio(inquilino), p_servicio: s, p_tope: tope }); return uno(s); },
    };
  };

  /** Las imágenes: la ficha y las variantes viajan juntas; los bytes, en base64 (RF-37, RF-70). */
  const imagenes = (inquilino: string): Imagenes => ({
    async sube(entrada) {
      const v = esquemaNuevaImagen.safeParse(entrada);
      if (!v.success) throw new ErrorAlmacen('invalida', `la imagen no es válida: ${v.error.issues[0]?.message ?? ''}`);
      const n = v.data;
      return esquemaFichaImagen.parse(await llamaO('lp_sube_imagen', {
        p_inquilino: negocio(inquilino), p_huella: n.huella, p_formato: n.formato, p_ancho: n.ancho, p_alto: n.alto, p_personas: n.personas,
        p_variantes: n.variantes.map((x) => ({ ancho: x.ancho, alto: x.alto, peso: x.peso, bytes: Buffer.from(x.bytes).toString('base64') })),
      })) as FichaImagen;
    },
    async lista() {
      return z.array(esquemaFichaImagen).parse((await llamaO('lp_imagenes', { p_inquilino: negocio(inquilino) })) ?? []) as FichaImagen[];
    },
    async bytes(huella, ancho) {
      if (!HUELLA_IMAGEN.test(huella) || !Number.isInteger(ancho)) return null;
      const b = await llamaO('lp_bytes_imagen', { p_inquilino: negocio(inquilino), p_huella: huella, p_ancho: ancho });
      return typeof b === 'string' ? new Uint8Array(Buffer.from(b, 'base64')) : null;
    },
  });

  /** Los videos: la ficha y sus archivos viajan juntos; los bytes, en base64. La aprobación la comprueba la base. */
  const videos = (inquilino: string): Videos => {
    const exigeFormato = (archivos: readonly { nombre: string; bytes: Uint8Array }[]) => {
      const malo = archivos.find((a) => !formatoDeArchivoVideo(a.nombre, a.bytes));
      if (malo) throw new ErrorAlmacen('invalida', `${malo.nombre} no es lo que dice ser`);
    };
    const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64');
    const lista = async (): Promise<FichaVideo[]> =>
      z.array(esquemaFichaVideo).parse((await llamaO('lp_videos', { p_inquilino: negocio(inquilino) })) ?? []) as FichaVideo[];
    return {
      async guarda(entrada) {
        const v = esquemaNuevoVideo.safeParse(entrada);
        if (!v.success) throw new ErrorAlmacen('invalida', `el video no es válido: ${v.error.issues[0]?.message ?? ''}`);
        const n = v.data;
        exigeFormato(n.archivos);
        return esquemaFichaVideo.parse(await llamaO('lp_guarda_video', {
          p_inquilino: negocio(inquilino), p_id: n.id, p_landing: n.landing, p_version: n.version, p_huella_version: n.huellaVersion, p_huella_paquete: n.huellaPaquete,
          p_tratamiento: n.tratamiento, p_guion: n.guion, p_cola: n.cola, p_composicion: n.composicion, p_externos: n.externos, p_archivos: n.archivos.map((a) => ({ nombre: a.nombre, bytes: b64(a.bytes) })),
        })) as FichaVideo;
      },
      lista,
      async lee(id) {
        if (!ID_VIDEO.test(id)) return null;
        return (await lista()).find((f) => f.id === id) ?? null;
      },
      async archivo(id, nombre) {
        if (!ID_VIDEO.test(id) || !(ARCHIVOS_VIDEO as readonly string[]).includes(nombre)) return null;
        const b = await llamaO('lp_bytes_video', { p_inquilino: negocio(inquilino), p_id: id, p_nombre: nombre });
        return typeof b === 'string' ? new Uint8Array(Buffer.from(b, 'base64')) : null;
      },
      async aprueba(id, entrada) {
        const v = esquemaFinales.safeParse(entrada);
        if (!v.success) throw new ErrorAlmacen('invalida', `los finales no son válidos: ${v.error.issues[0]?.message ?? ''}`);
        exigeFormato(v.data);
        return esquemaFichaVideo.parse(await llamaO('lp_aprueba_video', { p_inquilino: negocio(inquilino), p_id: id, p_finales: v.data.map((a) => ({ nombre: a.nombre, bytes: b64(a.bytes) })) })) as FichaVideo;
      },
    };
  };

  /** Las credenciales de agente (fase 8): quién las da y quién las revoca lo decide la base. */
  const agentes = (inquilino: string): Agentes => ({
    async lista() {
      return z.array(esquemaCredencialDeAgente).parse((await llamaO('lp_credenciales_agente', { p_inquilino: negocio(inquilino) })) ?? []) as CredencialDeAgente[];
    },
    async emite(nombre, huella) {
      const n = nombreDeAgente.safeParse(nombre);
      if (!n.success) throw new ErrorAlmacen('invalida', n.error.issues[0]?.message ?? 'nombre inválido');
      if (!HUELLA_CREDENCIAL.test(huella)) throw new ErrorAlmacen('invalida', 'la huella del secreto no tiene la forma esperada');
      try {
        return esquemaCredencialDeAgente.parse(await llama('lp_emite_credencial', { p_inquilino: negocio(inquilino), p_nombre: n.data, p_huella: huella })) as CredencialDeAgente;
      } catch (e) {
        if (e instanceof FalloRpc && e.error.code === '23505') throw new ErrorAlmacen('invalida', 'ya hay una credencial viva con ese nombre en este negocio');
        throw e instanceof FalloRpc ? aAlmacen(e) : e;
      }
    },
    async revoca(credencial) {
      if (!UUID.test(credencial)) throw new ErrorAlmacen('no-existe', 'esa credencial no existe');
      return esquemaCredencialDeAgente.parse(await llamaO('lp_revoca_credencial', { p_inquilino: negocio(inquilino), p_credencial: credencial })) as CredencialDeAgente;
    },
    async bitacora() {
      return z.array(esquemaAccionDeAgente).parse((await llamaO('lp_bitacora_agentes', { p_inquilino: negocio(inquilino) })) ?? []) as AccionDeAgente[];
    },
  });

  /** La prueba del laboratorio (fase 9): quién la puede hacer y sobre qué lo decide la base. */
  const pruebas = (inquilino: string): PruebasDeLaboratorio => ({
    async lee(landing) {
      if (!UUID.test(landing)) return [];
      return z.array(esquemaPruebaDeLaboratorio).parse((await llamaO('lp_pruebas_laboratorio', { p_inquilino: negocio(inquilino), p_landing: landing })) ?? []) as PruebaDeLaboratorio[];
    },
    async registra(landing, version, huella) {
      if (!UUID.test(landing)) throw new ErrorAlmacen('no-existe', 'la landing no existe');
      return esquemaPruebaDeLaboratorio.parse(await llamaO('lp_registra_prueba', { p_inquilino: negocio(inquilino), p_landing: landing, p_version: version, p_huella: huella })) as PruebaDeLaboratorio;
    },
  });

  /** Por donde entra un agente: con la conexión de `lp_agente`, nunca con la sesión de una persona. */
  const entradaDeAgentes = (): EntradaDeAgentes => {
    const sin = () => new ErrorAlmacen('sin-permiso', 'sin la conexión de los agentes no entra ninguno');
    return {
      async conectado(huella) {
        if (!opciones.agente) throw sin();
        if (!HUELLA_CREDENCIAL.test(huella)) return null;
        const filas = await opciones.agente('select lp_agente_api.conectado($1) as r', [huella]);
        const r = filas.rows[0]?.r;
        return r === null || r === undefined ? null : esquemaAgenteConectado.parse(r);
      },
      async anota(huella, accion) {
        if (!opciones.agente) throw sin();
        const a = esquemaNuevaAccionDeAgente.parse(accion);
        await opciones.agente('select lp_agente_api.anota($1, $2, $3, $4)', [huella, a.accion, a.objeto, a.resultado]);
      },
    };
  };

  return {
    ficha,
    imagenes,
    videos,
    servicios,
    agentes,
    entradaDeAgentes,
    pruebas,
    comentarios,
    async negociosDe() {
      return z.array(z.string().regex(SLUG)).parse((await llamaO('lp_mis_negocios', {})) ?? []);
    },
    accesos,
    revisiones,
    async lista(inquilino) {
      return z.array(esquemaLanding).parse((await llamaO('lp_lista', { p_inquilino: negocio(inquilino) })) ?? []);
    },
    async lee(inquilino, id) {
      if (!UUID.test(id)) return null;
      const fila = await llamaO('lp_lee', { p_inquilino: negocio(inquilino), p_landing: id });
      return fila === null || fila === undefined ? null : esquemaLanding.parse(fila);
    },
    async crea(n): Promise<Landing> {
      const especificacion = especificacionDe(n.inquilino, n.especificacion);
      const fila = await llamaO('lp_crea', {
        p_inquilino: n.inquilino, p_ruta: especificacion.url.ruta, p_titulo: esquemaTitulo.parse(n.titulo),
        p_origen: esquemaOrigen.parse(n.origen), p_especificacion: especificacion,
      });
      return esquemaLanding.parse(fila);
    },
    versiones,
    biblioteca,
    aprobaciones,
  };
}
