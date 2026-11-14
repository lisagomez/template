/**
 * Lo que un agente puede pedirle a la galería (fase 8, RF-58 a RF-60 y RF-65), ruta por ruta. Es una lista cerrada: lo que
 * no está aquí se rechaza. Abiertas a un agente: ver sus páginas, generar desde un brief (y contestar lo que pregunte el
 * Orquestador), leer y ajustar una página, pedir que el trío reescriba una sección, comparar versiones, comentar, pedir la
 * revisión del Supervisor y pedir un video. Para eso puede leer la marca y las fotos del negocio.
 *
 * Aprobar, publicar y entregar un video no existen para un agente (decisión 3 del PRP-015): si lo intenta, se rechaza con
 * su nombre y queda en la bitácora del negocio. Tampoco ve contactos, ni da permisos, ni enciende servicios, ni sube fotos,
 * ni confirma la marca, ni cierra comentarios, ni toca credenciales: eso lo hace una persona.
 *
 * Los servicios de la galería vuelven a comprobar lo suyo (un agente recibe 403 al aprobar aunque esta lista fallara):
 * esto es la primera puerta, no la única.
 */

export interface AccionDeAgente {
  /** Cómo queda en la bitácora: `ajusta`, `aprueba`, `entrega-video`… */
  readonly accion: string;
  readonly abierta: boolean;
  /** Por qué no, en palabras de quien lee la bitácora. Solo si no está abierta. */
  readonly motivo?: string;
}

const N = '[a-z0-9-]{1,64}';
const L = `${N}/[0-9a-f-]{36}`;
const V = `${N}/[A-Za-z0-9-]{1,80}`;

type Regla = readonly [metodo: 'GET' | 'POST' | '*', ruta: RegExp, accion: string, motivo?: string];

const r = (s: string) => new RegExp(`^/api/${s}$`);

/** En orden: la primera que coincide decide. Con `motivo`, cerrada. */
const REGLAS: readonly Regla[] = [
  ['GET', r('panel'), 'lista'],
  ['POST', r('pedidos'), 'genera'],
  ['GET', r(`pedidos/${N}/[0-9a-f-]{1,64}`), 'lee-pedido'],
  ['POST', r(`pedidos/${N}/[0-9a-f-]{1,64}`), 'contesta'],
  ['POST', r(`landings/${L}/aprobacion`), 'aprueba', 'Aprobar una versión lo hace una persona con el permiso de aprobar.'],
  ['POST', r(`landings/${L}/comentarios/[0-9a-f-]{36}/cierre`), 'cierra-comentario', 'Cerrar un comentario lo hace una persona.'],
  ['POST', r(`landings/${L}/biblioteca`), 'guarda-seccion', 'Guardar una sección en la biblioteca lo hace una persona.'],
  ['POST', r(`landings/${L}/copia`), 'duplica', 'Duplicar una página lo hace una persona.'],
  ['GET', r(`landings/${L}`), 'lee'],
  ['POST', r(`landings/${L}`), 'ajusta'],
  ['POST', r(`landings/${L}/reescritura`), 'pide-reescritura'],
  ['GET', r(`landings/${L}/lienzo/.{1,200}`), 'lee-lienzo'],
  ['GET', r(`landings/${L}/compara/\\d{1,6}/\\d{1,6}`), 'compara'],
  ['POST', r(`landings/${L}/comentarios`), 'comenta'],
  ['POST', r(`landings/${L}/revision`), 'pide-revision'],
  ['*', r(`videos/${V}/video-[a-z0-9-]{1,60}/aprobacion`), 'aprueba-video', 'Aprobar un video lo hace una persona con el permiso de aprobar.'],
  ['*', r(`videos/${V}/video-[a-z0-9-]{1,60}/.{1,40}`), 'entrega-video', 'Un agente no descarga ni entrega un video: lo baja una persona cuando está aprobado.'],
  ['GET', r(`videos/${V}`), 'lee-videos'],
  ['POST', r(`videos/${V}`), 'pide-video'],
  ['*', r(`publicacion/${L}/prueba`), 'prueba-laboratorio', 'Probar una versión en el laboratorio lo hace una persona del laboratorio.'],
  ['*', /^\/api\/publicacion(\/.*)?$/, 'publica', 'Publicar, despublicar o dar de alta un dominio lo hace una persona con el permiso de publicar.'],
  ['*', /^\/api\/contactos(\/.*)?$/, 've-contactos', 'Un agente no ve los datos que dejan los visitantes.'],
  ['*', /^\/api\/agentes(\/.*)?$/, 'credenciales', 'Las credenciales de los agentes las da y las revoca una persona.'],
  ['*', /^\/api\/acceso(\/.*)?$/, 'permisos', 'Las personas y sus permisos los ve y los cambia una persona.'],
  ['*', /^\/api\/externos(\/.*)?$/, 'servicios', 'Los servicios externos los enciende y los apaga una persona.'],
  ['GET', r(`imagenes/${N}`), 'lee-fotos'],
  ['GET', r(`imagenes/${N}/[0-9a-f]{64}/\\d{2,4}`), 'lee-foto'],
  ['POST', r(`imagenes/${N}`), 'sube-foto', 'Subir una foto, y declarar el permiso de quien sale en ella, lo hace una persona.'],
  ['GET', r(`marca/${N}`), 'lee-marca'],
  ['POST', r(`marca/${N}`), 'marca', 'Definir o confirmar la marca lo hace una persona.'],
];

/** Lo que es esa petición para un agente. Lo que no conoce la lista, cerrado. */
export function accionDeAgente(metodo: string, ruta: string): AccionDeAgente {
  const m = metodo.toUpperCase();
  for (const [metodoRegla, patron, accion, motivo] of REGLAS) {
    if ((metodoRegla === '*' || metodoRegla === m) && patron.test(ruta)) return motivo ? { accion, abierta: false, motivo } : { accion, abierta: true };
  }
  return { accion: 'otra', abierta: false, motivo: 'Esa acción no está abierta a los agentes.' };
}

/** Lo que queda en la bitácora como resultado: corto, sin el cuerpo de la respuesta. */
export function resultadoDe(estado: number, motivo?: string): string {
  if (motivo) return `rechazada (${estado}): ${motivo}`.slice(0, 300);
  return estado < 400 ? `hecha (${estado})` : `rechazada (${estado})`;
}
