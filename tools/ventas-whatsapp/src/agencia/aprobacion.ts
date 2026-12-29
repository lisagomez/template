/**
 * Encender un cambio del bot de un cliente, volver atrás y frenar un tema (RF-119 a RF-121 y RF-144 a RF-156).
 *  - Un cambio enciende solo si pasa todos los casos del cliente y todos los comunes, y con la aprobación que pide cada
 *    tipo que toca (RF-145): un ajuste, cualquiera asignada, aunque lo haya escrito (RF-146); un dato del negocio, el
 *    cliente, nunca por plazo (RF-148 a RF-150); un comportamiento, otra asignada, o el cliente si no hay otra
 *    (RF-153 y RF-154). El tipo lo calcula `cambios.ts`.
 *  - Un cambio escrito sobre una versión que ya no es la activa no enciende: encenderlo borraría lo que se encendió
 *    después sin que nadie lo viera en la pantalla.
 *  - Volver atrás y frenar un tema son al instante y sin aprobación: la versión anterior ya se aprobó, y frenar solo
 *    hace que el bot diga menos. Quitar un freno sí la pide, con el tipo de comportamiento.
 *  - El catálogo que sube el cliente es un dato del negocio confirmado por él; si no pasa sus casos, no enciende y se
 *    avisa a la agencia qué caso falló (RF-151 y RF-152).
 */
import { pliega, type Reloj, type Resultado } from '../comun/base.js';
import type { Almacen } from '../almacen/almacen.js';
import type { ModeloLenguaje } from '../agente/modelos.js';
import { MAX_FORMAS, raices } from '../agente/temas.js';
import type { Cambio, TemaFrenado, TipoCambio, VersionBot } from '../modelo.js';
import type { Trazabilidad } from '../trazabilidad/cadena.js';
import { aplicaHoja, leeCsvCatalogo, type Producto } from '../dominios/catalogo.js';
import { conPlazos } from './guardado.js';
import { creaEntrada, NO_EXISTE, type Acceso, type Personal } from './revision.js';
import { aplicaVersion, creaVersion, huellaDe } from './versiones.js';
import { diferencias, tiposDe, type DiferenciaVersion } from './cambios.js';
import { ajustesEncendidosEn, type AjusteDelMes } from './informe.js';
import { correCasosDe, nombraFallas, type Corrida } from './casos.js';
import type { CasosComunes } from './huellas.js';
import type { Avisos } from './vigilancia.js';

export interface OpcionesAprobacion {
  almacen: Almacen;
  personal: Personal;
  traza: Trazabilidad | null;
  reloj: Reloj;
  comunes: CasosComunes;
  /** Para avisar a la agencia que el catálogo del cliente no pasó (RF-152). */
  avisos?: Avisos;
  /** El bot de la corrida; por omisión, el simulado. */
  modelo?: ModeloLenguaje;
}

/** RF-155: lo que ve quien aprueba. Solo lo que cambió, con precios, horarios y ligas arriba. */
export interface Pantalla { cambio: string; estado: Cambio['estado']; tipos: TipoCambio[]; faltan: TipoCambio[]; diferencias: DiferenciaVersion[]; corrida?: Corrida }
export interface EstadoCambio { encendido: boolean; faltan: TipoCambio[] }

type Contexto = { cambio: Cambio; version?: VersionBot; base?: VersionBot };
const falla = <T>(error: string): Resultado<T> => ({ ok: false, error });
const huellaValida = (h: unknown) => typeof h === 'string' && /^[0-9a-f]{64}$/.test(h);

export function creaAprobacion(o: OpcionesAprobacion) {
  const almacen = conPlazos(o.almacen, o.reloj);
  const { entra, registra } = creaEntrada({ almacen, personal: o.personal, traza: o.traza });

  /** El cambio y sus versiones. El de una candidata nace la primera vez que alguien lo mira, del diff (RF-144). */
  async function contexto(a: Acceso, id: string): Promise<Contexto | null> {
    const guardado = await a.datos.lee('cambios', id);
    if (id.startsWith('freno:')) return guardado ? { cambio: guardado } : null;
    const version = await a.datos.lee('versiones', id);
    const base = version?.anterior ? await a.datos.lee('versiones', version.anterior) : undefined;
    if (!version || !base) return null;
    const cambio: Cambio = guardado ?? {
      id, version: id, desde: base.id, tipos: tiposDe(diferencias(base.contenido, version.contenido)),
      escritoPor: version.por, creadoEn: version.creadaEn, aprobaciones: {}, estado: 'pendiente',
    };
    return { cambio, version, base };
  }

  /** RF-119: los casos del cliente y todos los comunes, contra la versión. */
  async function corre(a: Pick<Acceso, 'i' | 'datos'>, v: VersionBot, productos?: Producto[]): Promise<Corrida> {
    const casos = [...await a.datos.lista('casosBot'), ...await o.comunes.lista()];
    return correCasosDe({ cliente: a.i, productos: productos ?? await a.datos.lista('productos'), version: v, casos, ahora: o.reloj(), ...(o.modelo ? { modelo: o.modelo } : {}) });
  }

  const faltan = (c: Cambio) => c.tipos.filter((t) => !c.aprobaciones[t]);
  const vieja = (a: Acceso, x: Contexto) => !!x.version && a.i.agencia?.version !== x.cambio.desde;

  /** Antes de apuntar una aprobación: el cambio sigue pendiente, parte de la activa y pasa sus casos. */
  async function listo(a: Acceso, x: Contexto): Promise<Resultado<Corrida | undefined>> {
    if (x.cambio.estado !== 'pendiente') return falla(`este cambio ya está ${x.cambio.estado}`);
    if (!x.cambio.tipos.length) return falla('la candidata no cambia nada de la versión activa');
    if (vieja(a, x)) {
      await a.datos.guarda('cambios', x.cambio.id, { ...x.cambio, estado: 'descartado' });
      return falla('la versión activa cambió desde que se escribió este cambio: hay que escribirlo otra vez sobre la activa');
    }
    const corrida = x.version ? await corre(a, x.version) : undefined;
    if (corrida && !corrida.pasa) return falla(`no enciende: falló el caso ${nombraFallas(corrida.fallas)}`);
    return { ok: true, valor: corrida };
  }

  /** Con todas sus aprobaciones, enciende: aplica la versión o quita el freno. */
  async function intentaEncender(a: Acceso, x: Contexto, persona: string): Promise<Resultado<EstadoCambio>> {
    const pendientes = faltan(x.cambio);
    if (pendientes.length) { await a.datos.guarda('cambios', x.cambio.id, x.cambio); return { ok: true, valor: { encendido: false, faltan: pendientes } }; }
    if (x.version) await aplicaVersion(almacen, a.i, x.version);
    else if (x.cambio.tema) {
      const sin = (a.i.agencia?.temasFrenados ?? []).filter((t) => pliega(t.tema) !== pliega(x.cambio.tema!));
      await almacen.guardaInquilino({ ...a.i, agencia: { ...a.i.agencia!, temasFrenados: sin } });
    }
    await a.datos.guarda('cambios', x.cambio.id, { ...x.cambio, estado: 'encendido', encendidoEn: o.reloj() });
    await registra(a, persona, 'enciende', x.cambio.id, { tipos: x.cambio.tipos.join(',') });
    return { ok: true, valor: { encendido: true, faltan: [] } };
  }

  /** Entra, busca el cambio y lo deja listo para apuntar una aprobación. */
  async function prepara(persona: string, clienteId: string, cambioId: string): Promise<Resultado<{ a: Acceso; x: Contexto }>> {
    const a = await entra(persona, clienteId);
    if ('ok' in a) return a;
    const x = await contexto(a, cambioId);
    if (!x) return NO_EXISTE;
    const l = await listo(a, x);
    return l.ok ? { ok: true, valor: { a, x } } : l;
  }

  return {
    /** Lo que espera aprobación: las candidatas sobre la versión activa y los frenos por quitar, sin texto. */
    async pendientes(persona: string, clienteId: string): Promise<Resultado<Array<{ cambio: string; por: string; en: number }>>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      const cambios = new Map((await a.datos.lista('cambios')).map((c) => [c.id, c]));
      const candidatas = (await a.datos.lista('versiones'))
        .filter((v) => v.anterior === a.i.agencia?.version && (cambios.get(v.id)?.estado ?? 'pendiente') === 'pendiente')
        .map((v) => ({ cambio: v.id, por: v.por, en: v.creadaEn }));
      const frenos = [...cambios.values()].filter((c) => c.tema && c.estado === 'pendiente').map((c) => ({ cambio: c.id, por: c.escritoPor, en: c.creadoEn }));
      return { ok: true, valor: [...candidatas, ...frenos].sort((x, y) => x.en - y.en) };
    },
    /** RF-155: la pantalla de aprobación, con la corrida de sus casos. Mirarla queda en la cadena. */
    async revisa(persona: string, clienteId: string, cambioId: string): Promise<Resultado<Pantalla>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      const x = await contexto(a, cambioId);
      if (!x) return NO_EXISTE;
      const ds = x.version && x.base ? diferencias(x.base.contenido, x.version.contenido) : [{ campo: 'temasFrenados', tipo: 'comportamiento' as const, antes: x.cambio.tema }];
      const corrida = x.version && x.cambio.estado === 'pendiente' ? await corre(a, x.version) : undefined;
      await registra(a, persona, 'revisa', cambioId);
      return { ok: true, valor: { cambio: cambioId, estado: x.cambio.estado, tipos: x.cambio.tipos, faltan: faltan(x.cambio), diferencias: ds, ...(corrida ? { corrida } : {}) } };
    },

    /** RF-120, RF-146 y RF-153: la aprobación de una persona asignada, para los tipos que le tocan. */
    async aprueba(persona: string, clienteId: string, cambioId: string): Promise<Resultado<EstadoCambio>> {
      const p = await prepara(persona, clienteId, cambioId);
      if (!p.ok) return p;
      const { a, x } = p.valor;
      const tipos = x.cambio.tipos.filter((t) => !x.cambio.aprobaciones[t] && (t === 'ajuste' || (t === 'comportamiento' && persona !== x.cambio.escritoPor)));
      if (!tipos.length) {
        if (faltan(x.cambio).includes('comportamiento') && persona === x.cambio.escritoPor) return falla('un cambio de comportamiento no lo aprueba quien lo escribió');
        return falla(faltan(x.cambio).includes('dato_negocio') ? 'un dato del negocio lo confirma el cliente: la agencia registra su confirmación o su pedido' : 'no queda nada que esta persona pueda aprobar');
      }
      for (const t of tipos) x.cambio.aprobaciones[t] = { por: persona, en: o.reloj(), via: 'agencia' };
      await registra(a, persona, 'aprueba', cambioId, { tipos: tipos.join(',') });
      return intentaEncender(a, x, persona);
    },

    /**
     * RF-148, RF-149 y RF-154: la agencia registra la confirmación del cliente, o su pedido del cambio, con la huella
     * SHA-256 de lo que mandó, nunca el documento. Cubre el dato del negocio y, si nadie más tiene asignado al cliente,
     * el comportamiento.
     */
    async confirmaCliente(persona: string, clienteId: string, cambioId: string, huella: string): Promise<Resultado<EstadoCambio>> {
      if (!huellaValida(huella)) return falla('la constancia es la huella SHA-256 de lo que mandó el cliente, nunca el documento');
      const p = await prepara(persona, clienteId, cambioId);
      if (!p.ok) return p;
      const { a, x } = p.valor;
      const otras = (await o.personal.asignadasA(clienteId)).filter((q) => q !== x.cambio.escritoPor);
      const tipos = faltan(x.cambio).filter((t) => t === 'dato_negocio' || (t === 'comportamiento' && !otras.length));
      if (!tipos.length) return falla('lo que falta de este cambio no lo aprueba el cliente');
      for (const t of tipos) x.cambio.aprobaciones[t] = { por: persona, en: o.reloj(), via: 'cliente', huella };
      await registra(a, persona, 'confirma_cliente', cambioId, { tipos: tipos.join(','), huella });
      return intentaEncender(a, x, persona);
    },

    /** RF-121: la versión anterior, al instante y sin aprobación: ya se había aprobado. */
    async vuelveAtras(persona: string, clienteId: string): Promise<Resultado<{ version: string }>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      const activa = a.i.agencia?.version ? await a.datos.lee('versiones', a.i.agencia.version) : undefined;
      const anterior = activa?.anterior ? await a.datos.lee('versiones', activa.anterior) : undefined;
      if (!activa || !anterior) return falla('no hay una versión anterior a la que volver');
      await aplicaVersion(almacen, a.i, anterior);
      await registra(a, persona, 'vuelve_atras', anterior.id, { desde: activa.id });
      return { ok: true, valor: { version: anterior.id } };
    },

    /**
     * RF-156: desde ya, cada conversación de ese tema pasa al cliente. Sin aprobación. Las formas son las otras maneras
     * de nombrarlo (`agente/temas.ts`); frenar otra vez el mismo tema le suma las nuevas, porque eso solo frena más.
     */
    async frenaTema(persona: string, clienteId: string, tema: string, formas: string[] = []): Promise<Resultado<{ temas: TemaFrenado[] }>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      const frases = [tema, ...(Array.isArray(formas) ? formas : [null])].map((f) => (typeof f === 'string' ? f.trim() : ''));
      if (frases.some((f) => !f || [...f].length > 60)) return falla('el tema y cada forma son frases cortas, de hasta 60 caracteres');
      if (frases.some((f) => !raices(f).length)) return falla('cada forma necesita una palabra de tres letras o más que no sea un artículo ni una preposición');
      const [t, ...nuevas] = frases as [string, ...string[]];
      const frenados = a.i.agencia?.temasFrenados ?? [];
      const ya = frenados.find((f) => pliega(f.tema) === pliega(t));
      const unidas = [...(ya?.formas ?? []), ...nuevas].filter((f, k, xs) => xs.findIndex((y) => pliega(y) === pliega(f)) === k);
      if (unidas.length > MAX_FORMAS) return falla(`un tema lleva hasta ${MAX_FORMAS} formas`);
      const temas = [...frenados.filter((f) => f !== ya), { tema: ya?.tema ?? t, formas: unidas }];
      await almacen.guardaInquilino({ ...a.i, agencia: { ...a.i.agencia!, temasFrenados: temas } });
      await registra(a, persona, 'frena', `freno:${pliega(t)}`, { formas: unidas.length });
      return { ok: true, valor: { temas } };
    },

    /** Quitar un freno es un cambio de comportamiento: lo aprueba otra persona, o el cliente si no hay otra. */
    async quitaFreno(persona: string, clienteId: string, tema: string): Promise<Resultado<Cambio>> {
      const a = await entra(persona, clienteId);
      if ('ok' in a) return a;
      const frenado = (a.i.agencia?.temasFrenados ?? []).find((f) => pliega(f.tema) === pliega(String(tema ?? '').trim()))?.tema;
      if (!frenado) return falla('ese tema no está frenado');
      const cambio: Cambio = { id: `freno:${pliega(frenado)}:${o.reloj()}`, tema: frenado, tipos: ['comportamiento'], escritoPor: persona, creadoEn: o.reloj(), aprobaciones: {}, estado: 'pendiente' };
      await a.datos.guarda('cambios', cambio.id, cambio);
      await registra(a, persona, 'pide_quitar_freno', cambio.id);
      return { ok: true, valor: cambio };
    },

    /**
     * RF-151 y RF-152: el catálogo que sube el cliente. Si cambia precios, es una versión nueva confirmada por él: corre
     * los casos y enciende, o no enciende y avisa a la agencia qué caso falló. Sin cambio de precios se aplica tal cual.
     */
    async subeCatalogo(clienteId: string, csv: string): Promise<Resultado<{ encendido: boolean; version?: string }>> {
      const i = await almacen.inquilino(clienteId);
      const datos = i?.agencia?.version ? almacen.de(clienteId) : undefined;
      const activa = datos && i?.agencia?.version ? await datos.lee('versiones', i.agencia.version) : undefined;
      if (!i || !datos || !activa) return falla('el bot de este cliente no está encendido');
      const { productos, errores } = leeCsvCatalogo(csv);
      if (errores.length) return falla(`${errores.length} filas con error: no se aplicó nada`);
      const precios = Object.fromEntries(productos.filter((p) => p.activo).map((p) => [p.retailerId, p.precioCentavos] as const).sort(([x], [y]) => x.localeCompare(y)));
      const contenido = { ...activa.contenido, precios };
      if (huellaDe(contenido) === activa.huella) { await aplicaHoja(datos, productos); return { ok: true, valor: { encendido: false } }; }
      const ahora = o.reloj();
      const v = await creaVersion(datos, contenido, 'cliente', ahora, activa.id);
      const cambio: Cambio = {
        id: v.id, version: v.id, desde: activa.id, tipos: tiposDe(diferencias(activa.contenido, contenido)), escritoPor: 'cliente', creadoEn: ahora,
        aprobaciones: { dato_negocio: { por: 'cliente', en: ahora, via: 'catalogo_del_cliente' } }, estado: 'pendiente',
      };
      const quedan = (await datos.lista('productos')).filter((p) => !productos.some((q) => q.retailerId === p.retailerId)).map((p) => ({ ...p, activo: false }));
      const corrida = await corre({ i, datos }, v, [...productos, ...quedan]);
      const traza = (accion: string) => o.traza?.registra(clienteId, 'ACCION_DUENO', v.id, { accion, version: v.id }, { accion, version: v.id }, 'cliente');
      if (!corrida.pasa) {
        await datos.guarda('cambios', v.id, { ...cambio, estado: 'descartado' });
        await traza('catalogo_rechazado');
        await o.avisos?.aLaAgencia(clienteId, { tipo: 'catalogo_rechazado', texto: `El catálogo que subió ${i.nombre} no enciende: falló el caso ${nombraFallas(corrida.fallas)}. El bot sigue con la versión ${activa.id}.` });
        return falla(`no enciende: falló el caso ${nombraFallas(corrida.fallas)}`);
      }
      await aplicaHoja(datos, productos);
      await aplicaVersion(almacen, i, v);
      await datos.guarda('cambios', v.id, { ...cambio, estado: 'encendido', encendidoEn: ahora });
      await traza('catalogo_encendido');
      return { ok: true, valor: { encendido: true, version: v.id } };
    },

    /** RF-147: los ajustes encendidos en un periodo; el informe del mes (RF-140) los lee con `ajustesEncendidosEn`. */
    ajustesEncendidos: (clienteId: string, desde: number, hasta: number): Promise<AjusteDelMes[]> => ajustesEncendidosEn(almacen.de(clienteId), desde, hasta),
  };
}

export type Aprobaciones = ReturnType<typeof creaAprobacion>;
