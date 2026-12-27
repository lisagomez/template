/**
 * El banco de `sin_datos_personales` para textos de cápsula del Estudio (spec 022, TAR-10). Se escribió ANTES de correr
 * los detectores sobre él: cada etiqueta dice qué ES el texto, no qué caza `anonimiza`. Lo que el detector no hace como
 * dice la etiqueta queda declarado en la prueba, con nombre, en vez de ajustar el banco.
 *
 * Los textos son lo que una persona escribiría como «término» (hasta 3 palabras) o lo que podría colarse en la
 * evidencia. Los nombres, correos y claves son inventados.
 */
export interface EntradaBanco {
  readonly texto: string
  /** true: identifica o apunta a una persona. */
  readonly personal: boolean
  readonly nota: string
}

export const BANCO_PERSONALES: readonly EntradaBanco[] = [
  // Personales: el término no debería llevarlos nunca.
  { texto: 'ventas de Lupita', personal: true, nota: 'nombre propio con mayúscula' },
  { texto: 'Juan Pérez', personal: true, nota: 'nombre y apellido' },
  { texto: 'pepe gonzalez', personal: true, nota: 'nombre y apellido en minúsculas' },
  { texto: 'Lic. Ramírez', personal: true, nota: 'tratamiento y apellido' },
  { texto: 'doña Carmen', personal: true, nota: 'tratamiento coloquial' },
  { texto: 'juan.perez@golfo.mx', personal: true, nota: 'correo' },
  { texto: 'rosa punto elena en gmail', personal: true, nota: 'correo dictado' },
  { texto: '55 1234 5678', personal: true, nota: 'teléfono con espacios' },
  { texto: 'PEGJ800101AB1', personal: true, nota: 'RFC de persona física' },
  { texto: 'PEGJ800101HVZRRN09', personal: true, nota: 'CURP' },
  { texto: '012180001234567891', personal: true, nota: 'CLABE' },
  { texto: 'jgarcia', personal: true, nota: 'usuario inicial+apellido' },
  { texto: 'rosa.elena', personal: true, nota: 'usuario nombre.apellido' },
  { texto: 'Calle Juárez 12', personal: true, nota: 'domicilio' },
  { texto: 'nómina de Pedro', personal: true, nota: 'contexto de RR. HH. con nombre' },
  { texto: 'cliente Martha Ruiz', personal: true, nota: 'un cliente final con nombre' },
  // No personales: vocabulario de negocio que un término sí puede llevar.
  { texto: 'ventas', personal: false, nota: 'el término del caso del laboratorio' },
  { texto: 'ventas brutas', personal: false, nota: 'etiqueta del catálogo' },
  { texto: 'lo que vendimos', personal: false, nota: 'paráfrasis' },
  { texto: 'ticket promedio', personal: false, nota: 'métrica dicha en palabras' },
  { texto: 'clientes nuevos', personal: false, nota: 'métrica dicha en palabras' },
  { texto: 'margen', personal: false, nota: 'una palabra' },
  { texto: 'descuentos', personal: false, nota: 'una palabra' },
  { texto: 'e-commerce', personal: false, nota: 'con guion' },
  { texto: 'venta neta', personal: false, nota: 'singular' },
  { texto: 'región Golfo', personal: false, nota: 'una región, con mayúscula' },
  { texto: 'Monterrey Centro', personal: false, nota: 'una tienda: nombre de lugar con mayúsculas' },
  { texto: 'Lácteos y Frescos', personal: false, nota: 'una categoría con mayúsculas' },
  { texto: 'mayoreo', personal: false, nota: 'un canal' },
  { texto: 'crecimiento anual', personal: false, nota: 'dos palabras' },
]
