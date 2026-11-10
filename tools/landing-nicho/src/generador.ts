/**
 * El generador: nicho × etapa → especificación. Las promesas salen textuales de la lista aprobada y
 * cada texto queda registrado con su procedencia. Lo que falta queda POR CONFIRMAR.
 *
 * La anatomía cambia de verdad por etapa, no solo el copy:
 *   descubre  nombra la situación, enseña casos, no presiona
 *   compara   abre con la promesa, resuelve preguntas, dice en qué punto está cada cosa y el precio
 *   decide    una oferta y una acción: sin índice, sin casos, sin salidas de más
 */
import type { Copy, PeticionCopy, Ranura } from './redactor/redactor.js';
import type { ContextoFunnel } from './contexto.js';
import { DEFINICIONES, type Etapa } from './etapas.js';
import { conVideo, esquemaEspecificacion, type AccionPrincipal, type Diseno, type Bloque, type Claim, type Especificacion, type Inquilino, type MarcaResuelta, type Nicho, type Procedencia, type Tesela } from './contratos.js';

export const DOMINIO_POR_CONFIRMAR = 'https://dominio-por-confirmar.invalid';
export const POR_CONFIRMAR = 'POR CONFIRMAR';

/** Texto fijo del render. El generador lo registra: nada visible queda sin procedencia. */
export const FIJOS = {
  saltar: 'Ir al contenido', inicio: 'Inicio', estado: 'Estado:', tambien: 'También trabajamos con', ficticia: 'Marca ficticia: página de laboratorio.',
  aviso: 'Aviso de privacidad', agenda: 'Liga de agenda', ver: 'Ver cómo funciona', nichos: 'Giros', precio: 'Precio orientativo', video: 'Video',
  casilla: 'Acepto el aviso de privacidad', trampa: 'Deja vacío este campo',
} as const;

/** Lo que se ve en el espacio de video mientras el negocio no entrega el archivo. */
export const ROTULO_VIDEO = `${FIJOS.video}: ${POR_CONFIRMAR}`;

const NOMBRE_ETAPA: Readonly<Partial<Record<Etapa, string>>> = { compara: 'Comparar', decide: 'Empezar', conversa: 'Siguiente paso', evalua: 'Para decidir', arranca: 'Qué sigue', recompra: 'De nuevo', retoma: 'Retomar' };
const ETIQUETA_CAMPO = { nombre: 'Nombre', correo: 'Correo', telefono: 'WhatsApp o teléfono', empresa: 'Empresa' } as const;
const TIPO_CAMPO = { nombre: 'text', correo: 'email', telefono: 'tel', empresa: 'text' } as const;
const AUTOCOMPLETE = { nombre: 'name', correo: 'email', telefono: 'tel', empresa: 'organization' } as const;

const esGeneral = (c: Claim) => /declaraci[oó]n/i.test(c.respaldo);
/** El respaldo se enseña cuando dice en qué punto está de verdad, no cuando es una declaración. */
export const respaldoVisible = (c: Claim) => (/laboratorio|simulador|sin instalaci[oó]n/i.test(c.respaldo) ? c.respaldo : null);

/** Lo que queda pendiente con un diseño de video. El editor lo pone y lo quita al cambiar de diseño. */
export const PENDIENTE_VIDEO = 'El video: el espacio queda reservado y sin el archivo del negocio la página no se publica';

export function claimsDe(inq: Inquilino, nicho: Nicho | null): Claim[] {
  if (!nicho) return [...inq.claims];
  const por = new Map(inq.claims.map((c) => [c.id, c]));
  const propios = nicho.claims.map((id) => {
    const c = por.get(id);
    if (!c) throw new Error(`el nicho ${nicho.slug} cita la promesa ${id}, que no está en la lista`);
    return c;
  });
  return [...propios.filter((c) => !esGeneral(c)), ...propios.filter(esGeneral)];
}

const ranura = (id: string, que: string, max: number): Ranura => ({ id, que, max });

function ranurasDeEtapa(etapa: Etapa, n: number): Ranura[] {
  if (etapa === 'descubre') {
    return [
      ranura('hero.titular', 'Nombra la situación de quien llega en una frase corta, en su lenguaje. No digas qué hace el negocio.', 70),
      ranura('casos.titular', 'Título de una sección con situaciones concretas del nicho.', 50),
      ...[0, 1, 2].flatMap((i) => [
        ranura(`casos.${i}.titulo`, `Situación concreta número ${i + 1} del nicho, distinta de las otras, en pocas palabras.`, 52),
        ranura(`casos.${i}.detalle`, 'Describe esa situación tal como se vive en un día normal. Solo el problema, no la solución.', 150),
      ]),
    ];
  }
  if (etapa === 'compara') {
    return [
      ranura('objeciones.titular', 'Título de una sección con las preguntas que alguien que compara opciones haría antes de decidirse.', 50),
      ...Array.from({ length: n }, (_, i) => ranura(`objeciones.${i}.pregunta`, `Pregunta directa de un comprador cuya respuesta sea la promesa número ${i + 2} de la lista. Solo la pregunta.`, 90)),
      ranura('respaldo.titular', 'Título de una sección que dice con honestidad en qué punto está cada cosa.', 50),
      ranura('respaldo.bajada', 'Una frase que presenta la sección: aquí se lee en qué punto está cada cosa. No digas que algo ya funciona o está listo.', 120),
    ];
  }
  return etapa === 'decide' ? [] : [ranura('hero.titular', 'Frase corta para quien llega en esta etapa. No prometas nada.', 70)];
}

/** Lo que el redactor tiene que escribir para esta página. */
export function ranurasDe(inq: Inquilino, nicho: Nicho | null, etapa: Etapa, marca: MarcaResuelta): Ranura[] {
  const comunes = [
    ranura('seo.titulo', 'Título para el buscador: el nicho y la marca, sin prometer nada.', 60),
    ranura('seo.descripcion', 'Descripción para el buscador: de qué trata la página y para quién. No digas qué hace el producto.', 150),
    ranura('hero.bajada', 'Dos líneas sobre el momento que vive quien llega. No digas qué hace el negocio ni qué gana quien lo contrata.', 170),
    ranura('cierre.titular', 'Título del cierre: invita a dar el siguiente paso, sin presión.', 60),
    ranura('cierre.bajada', 'Una frase que acompaña la invitación del cierre.', 140),
  ];
  if (nicho) return [...comunes, ...ranurasDeEtapa(etapa, Math.min(3, claimsDe(inq, nicho).length - 1))];
  return [
    ...comunes,
    ...(marca.lema ? [] : [ranura('hero.titular', 'Frase corta que dice para quién es el negocio. No prometas nada.', 70)]),
    ranura('indice.titular', 'Título de la sección donde cada visitante elige su giro.', 50),
    ...inq.nichos.map((x) => ranura(`indice.${x.slug}.titulo`, `Título muy concreto para el giro «${x.nombre}», en el lenguaje de ese giro: su situación es ${x.situacion}.`, 64)),
  ];
}

export function peticionDeCopy(inq: Inquilino, nicho: Nicho | null, etapa: Etapa, marca: MarcaResuelta, contexto: ContextoFunnel, observaciones: readonly string[]): PeticionCopy {
  const d = DEFINICIONES[etapa];
  return {
    marca: marca.nombre, voz: inq.voz, nicho: nicho ? { nombre: nicho.nombre, situacion: nicho.situacion } : null,
    etapa: { id: etapa, quien: d.quien, trabajo: d.trabajo }, promesas: claimsDe(inq, nicho).map((c) => c.texto),
    ranuras: ranurasDe(inq, nicho, etapa, marca), temas: contexto.objeciones, observaciones,
  };
}

class Registro {
  readonly lista: Procedencia[] = [];
  private readonly vistos = new Set<string>();
  anota(tipo: Procedencia['tipo'], texto: string, fuente: string, extra: Pick<Procedencia, 'claim' | 'ranura'> = {}): string {
    const k = `${tipo}\0${texto}`;
    if (!this.vistos.has(k)) { this.vistos.add(k); this.lista.push({ tipo, texto, fuente, ...extra }); }
    return texto;
  }
  promesa(c: Claim): string { return this.anota('promesa', c.texto, c.fuente, { claim: c.id }); }
  respaldo(c: Claim): string | null {
    const r = respaldoVisible(c);
    return r ? this.anota('respaldo', r, c.fuente, { claim: c.id }) : null;
  }
}

export function rutaDe(nicho: Nicho | null, etapa: Etapa): string {
  if (!nicho) return '/';
  const r = DEFINICIONES[etapa].ruta;
  return r ? `/${nicho.slug}/${r}/` : `/${nicho.slug}/`;
}

function accionDe(inq: Inquilino, r: Registro): AccionPrincipal {
  const d = inq.destino;
  const url = d.tipo === 'formulario' ? '#conversion' : d.url;
  return { etiqueta: r.anota('negocio', inq.funnel.accion, 'funnel del negocio'), href: url ?? '#conversion', tipo: d.tipo, porConfirmar: url === null };
}

const TONOS: readonly Tesela['tono'][] = ['sutil', 'superficie', 'inverso', 'sutil', 'superficie', 'acento'];
const ALTOS: readonly Tesela['alto'][] = ['m', 's', 'l', 's', 'm', 's'];
/** Con pocas teselas el patrón deja huecos: van parejas. */
const altoDe = (i: number, n: number): Tesela['alto'] => (n <= 3 ? 'm' : ALTOS[i % ALTOS.length]!);
const FIGURAS_ALTERNAS = ['lista', 'sello'] as const;

function teselas(inq: Inquilino, nicho: Nicho | null, n: number, r: Registro): Tesela[] {
  const fuentes = nicho ? [nicho] : inq.nichos;
  const palabras = fuentes.flatMap((x) => x.mosaico.map((p) => ({ p, figura: x.figura })));
  return palabras.slice(0, n).map((w, i) => ({
    etiqueta: r.anota('nicho', w.p, 'mosaico declarado del nicho'), tono: TONOS[i % TONOS.length]!, alto: altoDe(i, n),
    figura: i % 3 === 1 ? FIGURAS_ALTERNAS[i % 2]! : w.figura,
  }));
}

interface Contexto {
  readonly inq: Inquilino; readonly nicho: Nicho | null; readonly etapa: Etapa; readonly copy: Copy; readonly r: Registro; readonly claims: readonly Claim[];
  readonly libre: (id: string) => string; readonly pendientes: string[]; readonly marca: MarcaResuelta;
}

function cierre(c: Contexto, accion: AccionPrincipal): Bloque {
  const { inq, r } = c;
  const d = inq.destino;
  const conForm = d.tipo === 'formulario' && d.url !== null && inq.privacidad.avisoUrl !== null && inq.privacidad.version !== null;
  const formulario = conForm ? {
    action: d.url!, enviar: accion.etiqueta, avisoUrl: inq.privacidad.avisoUrl!,
    aviso: r.anota('negocio', `${inq.privacidad.responsable} usa estos datos para ${inq.privacidad.finalidad}.`, 'privacidad declarada del negocio'),
    campos: d.campos.map((nombre) => {
      const requerido = !d.opcionales.includes(nombre);
      const etiqueta = requerido ? ETIQUETA_CAMPO[nombre] : `${ETIQUETA_CAMPO[nombre]} (opcional)`;
      return { nombre, etiqueta: r.anota('fijo', etiqueta, 'etiqueta del formulario'), tipo: TIPO_CAMPO[nombre], autocomplete: AUTOCOMPLETE[nombre], requerido };
    }),
  } : null;
  if (formulario) {
    r.anota('fijo', FIJOS.casilla, 'casilla del aviso: el consentimiento');
    r.anota('fijo', FIJOS.trampa, 'campo trampa contra bots, fuera de la vista');
  }
  if (accion.porConfirmar) c.pendientes.push('La liga de la acción principal');
  if (d.tipo === 'formulario' && !conForm) c.pendientes.push('El aviso de privacidad (con su versión) y el destino del formulario: sin ellos la página no lleva formulario');
  const nota = accion.porConfirmar ? `${r.anota('fijo', FIJOS.agenda, 'plantilla')}: ${POR_CONFIRMAR}` : null;
  if (nota) r.anota('fijo', nota, 'lo que falta confirmar');
  return { tipo: 'cierre', titular: c.libre('cierre.titular'), bajada: c.libre('cierre.bajada'), teselas: teselas(inq, c.nicho, 6, r), formulario, nota };
}

function bloquesDescubre(c: Contexto): Bloque[] {
  const { r, claims, nicho } = c;
  const principal = claims[0]!;
  const hero: Bloque = {
    tipo: 'hero', etiqueta: r.anota('nicho', nicho!.nombre, 'nicho declarado'), titular: c.libre('hero.titular'), bajada: c.libre('hero.bajada'),
    promesa: r.promesa(principal), respaldo: r.respaldo(principal), teselas: teselas(c.inq, nicho, 6, r),
  };
  const palabras = nicho!.mosaico;
  const items = claims.slice(1, 4).map((cl, i) => ({
    titulo: c.libre(`casos.${i}.titulo`), detalle: c.libre(`casos.${i}.detalle`), promesa: r.promesa(cl), respaldo: r.respaldo(cl),
    figura: [nicho!.figura, 'lista', 'sello'][i % 3] as Nicho['figura'],
    etiquetas: palabras.slice(i * 2, i * 2 + 2).map((w) => r.anota('nicho', w, 'mosaico declarado del nicho')),
  }));
  return [hero, { tipo: 'casos', titular: c.libre('casos.titular'), items }];
}

function bloquesCompara(c: Contexto): Bloque[] {
  const { r, claims, nicho, inq } = c;
  const principal = claims[0]!;
  const hero: Bloque = { tipo: 'hero', etiqueta: r.anota('nicho', nicho!.nombre, 'nicho declarado'), titular: r.promesa(principal), bajada: c.libre('hero.bajada'), promesa: null, respaldo: r.respaldo(principal), teselas: teselas(inq, nicho, 3, r) };
  const siguientes = claims.slice(1, 4);
  const salida: Bloque[] = [hero, { tipo: 'objeciones', titular: c.libre('objeciones.titular'), items: siguientes.map((cl, i) => ({ pregunta: c.libre(`objeciones.${i}.pregunta`), respuesta: r.promesa(cl) })) }];
  const conRespaldo = claims.filter((cl) => respaldoVisible(cl) !== null);
  if (conRespaldo.length) salida.push({ tipo: 'respaldo', titular: c.libre('respaldo.titular'), bajada: c.libre('respaldo.bajada'), items: conRespaldo.map((cl) => ({ promesa: r.promesa(cl), respaldo: r.respaldo(cl)! })) });
  if (inq.precio?.confirmado) {
    salida.push({ tipo: 'precio', titular: r.anota('fijo', FIJOS.precio, 'plantilla'), texto: r.anota('precio', inq.precio.texto, 'precio confirmado por el negocio'), confirmado: true });
  } else {
    c.pendientes.push('El precio orientativo');
    if (inq.precio) salida.push({ tipo: 'precio', titular: r.anota('fijo', FIJOS.precio, 'plantilla'), texto: r.anota('fijo', POR_CONFIRMAR, 'lo que falta confirmar'), confirmado: false });
  }
  return salida;
}

function bloquesDecide(c: Contexto): Bloque[] {
  const { r, claims, nicho } = c;
  const principal = claims[0]!;
  return [
    { tipo: 'hero', etiqueta: r.anota('nicho', nicho!.nombre, 'nicho declarado'), titular: r.promesa(principal), bajada: c.libre('hero.bajada'), promesa: null, respaldo: r.respaldo(principal), teselas: [] },
    { tipo: 'oferta', items: claims.slice(1, 3).map((cl) => r.promesa(cl)) },
  ];
}

function bloquesOtraEtapa(c: Contexto): Bloque[] {
  const { r, claims, nicho } = c;
  return [{ tipo: 'hero', etiqueta: r.anota('nicho', nicho!.nombre, 'nicho declarado'), titular: c.libre('hero.titular'), bajada: c.libre('hero.bajada'), promesa: r.promesa(claims[0]!), respaldo: r.respaldo(claims[0]!), teselas: [] }];
}

function bloquesMadre(c: Contexto): Bloque[] {
  const { r, inq, marca } = c;
  const principal = inq.claims[0]!;
  const hero: Bloque = {
    tipo: 'hero', etiqueta: r.anota('marca', marca.nombre, 'marca'), titular: marca.lema ? r.anota('marca', marca.lema, 'lema de la marca') : c.libre('hero.titular'),
    bajada: c.libre('hero.bajada'), promesa: r.promesa(principal), respaldo: r.respaldo(principal), teselas: teselas(inq, null, 6, r),
  };
  r.anota('fijo', FIJOS.nichos, 'plantilla');
  const items = inq.nichos.map((n) => ({ nombre: r.anota('nicho', n.nombre, 'nicho declarado'), titulo: c.libre(`indice.${n.slug}.titulo`), ruta: `/${n.slug}/`, figura: n.figura }));
  return [hero, { tipo: 'indice', titular: c.libre('indice.titular'), items }];
}

function recetaDe(c: Contexto): Bloque[] {
  if (!c.nicho) return bloquesMadre(c);
  if (c.etapa === 'descubre') return bloquesDescubre(c);
  if (c.etapa === 'compara') return bloquesCompara(c);
  return c.etapa === 'decide' ? bloquesDecide(c) : bloquesOtraEtapa(c);
}

function seoDe(c: Contexto, ruta: string, base: string) {
  const { r, inq, nicho, etapa } = c;
  const migas = [{ nombre: r.anota('fijo', FIJOS.inicio, 'plantilla'), ruta: '/' }];
  if (nicho) migas.push({ nombre: r.anota('nicho', nicho.nombre, 'nicho declarado'), ruta: `/${nicho.slug}/` });
  const nombreEtapa = NOMBRE_ETAPA[etapa];
  if (nicho && nombreEtapa) migas.push({ nombre: r.anota('fijo', nombreEtapa, 'plantilla'), ruta });
  const hermanas = etapa === 'decide' ? [] : inq.nichos.filter((n) => n.slug !== nicho?.slug).map((n) => ({ nombre: r.anota('nicho', n.nombre, 'nicho declarado'), ruta: `/${n.slug}/` }));
  const indexables = inq.nichos.flatMap((n) => (['descubre', 'compara'] as const).map((e) => rutaDe(n, e)));
  return { titulo: c.libre('seo.titulo'), descripcion: c.libre('seo.descripcion'), migas, hermanas, sitemap: ['/', ...indexables].map((x) => `${base}${x}`) };
}

function registraFijos(r: Registro, inq: Inquilino, spec: { hermanas: number }): void {
  r.anota('fijo', FIJOS.saltar, 'plantilla');
  r.anota('fijo', FIJOS.estado, 'plantilla');
  if (spec.hermanas) r.anota('fijo', FIJOS.tambien, 'plantilla');
  if (inq.ficticia) r.anota('fijo', FIJOS.ficticia, 'plantilla');
  if (inq.privacidad.avisoUrl) r.anota('fijo', FIJOS.aviso, 'plantilla');
}

export interface EntradaGenerador {
  readonly inquilino: Inquilino;
  readonly marca: MarcaResuelta;
  readonly nicho: Nicho | null;
  readonly etapa: Etapa;
  readonly contexto: ContextoFunnel;
  readonly copy: Copy;
  /** Sin pedirlo, el de siempre. */
  readonly diseno?: Diseno;
}

/** Monta la especificación. Una ranura vacía es un error: no se rellena con nada. */
export function generaEspecificacion(e: EntradaGenerador): Especificacion {
  const { inquilino: inq, nicho, etapa, marca, contexto, copy } = e;
  const r = new Registro();
  const pendientes: string[] = [];
  const libre = (id: string) => {
    const t = copy[id];
    if (!t) throw new Error(`ranura sin llenar: ${id}`);
    return r.anota('libre', t.startsWith('¿') && !t.endsWith('?') ? `${t}?` : t, 'redactor', { ranura: id });
  };
  const c: Contexto = { inq, nicho, etapa, copy, r, claims: claimsDe(inq, nicho), libre, pendientes, marca };
  const ruta = rutaDe(nicho, etapa);
  const base = inq.dominio ?? DOMINIO_POR_CONFIRMAR;
  if (!inq.dominio) pendientes.push('El dominio');
  if (marca.logo === null) pendientes.push('El logo: no existe y no se inventa');
  const diseno = e.diseno ?? 'mosaico';
  if (conVideo(diseno)) {
    pendientes.push(PENDIENTE_VIDEO);
    r.anota('fijo', ROTULO_VIDEO, 'lo que falta confirmar');
  }
  r.anota('marca', marca.nombre, 'marca');
  const accion = accionDe(inq, r);
  const bloques = [...recetaDe(c), cierre(c, accion)];
  const seo = seoDe(c, ruta, base);
  registraFijos(r, inq, { hermanas: seo.hermanas.length });
  return esquemaEspecificacion.parse({
    version: 1, inquilino: inq.slug, pagina: nicho ? 'nicho' : 'madre', nicho: nicho?.slug ?? null, etapa, diseno, perfil: inq.funnel.perfil,
    url: { canonica: `${base}${ruta}`, ruta, indexable: DEFINICIONES[etapa].indexable }, seo, marca, accion, bloques, ficticia: inq.ficticia,
    huecos: [...contexto.huecos], pendientes: [...new Set(pendientes)], procedencia: r.lista,
    imagenes: [{ ref: 'figuras SVG en línea', origen: 'generada-por-codigo', licencia: 'propia del generador', fuente: 'render/svg.ts' }],
  });
}
