/**
 * El catálogo del muestrario: cada patrón de movimiento con su ficha (valores, disparador, propósito, dónde sí y
 * dónde no, coste y versión reducida). Los valores son NOMBRES de token: el número sale de `tokens.json` y el
 * muestrario lo lee de `MARCA`. La explicación larga está en `.claude/design-systems/turno-25/turno-25.md`.
 */

export interface FichaDePatron {
  readonly id: string
  readonly nombre: string
  readonly clase: string
  readonly valores: readonly string[]
  readonly disparador: string
  readonly proposito: string
  readonly si: string
  readonly no: string
  readonly coste: string
  readonly reducido: string
  /** Un bucle: arranca parado en el muestrario y se pone en marcha con su botón (tope de bucles por pantalla). */
  readonly bucle?: boolean
}

export const VITRINA: readonly FichaDePatron[] = [
  { id: 'entrada', nombre: 'Entrada escalonada', clase: 'v-entrada', valores: ['vitrina.duraciones.entrada', 'vitrina.distancias.entrada', 'vitrina.escalon', 'curvas.salida'], disparador: 'al cargar', proposito: 'ordena la lectura del hero: ceja, titular, bajada, botones', si: 'titular y bajadas del hero', no: 'contenido que se lee a diario; bloquear la interacción', coste: 'transform y opacity', reducido: 'estado final' },
  { id: 'asienta', nombre: 'Palabra que se asienta', clase: 'v-asienta', valores: ['vitrina.desenfoque.palabra', 'vitrina.duraciones.entrada', 'curvas.salida'], disparador: 'al cargar, tras su palabra', proposito: 'lleva la vista a la palabra en naranja del titular', si: 'una palabra por titular', no: 'párrafos; más de una palabra', coste: 'filter y transform (scaleX, no letter-spacing)', reducido: 'estado final' },
  { id: 'revela', nombre: 'Revelado por scroll', clase: 'v-revela', valores: ['vitrina.distancias.revelado', 'curvas.salida', 'animation-range: entry 0–60 %'], disparador: 'scroll (animation-timeline: view())', proposito: 'marca que empieza un bloque nuevo', si: 'secciones y tarjetas', no: 'texto que ya está en pantalla al cargar', coste: 'transform y opacity, sin JavaScript', reducido: 'sin animación; donde no hay view(), también' },
  { id: 'digito', nombre: 'Contador por dígito', clase: 'v-cifra', valores: ['vitrina.duraciones.digito', 'vitrina.distancias.digito', 'vitrina.escalon'], disparador: 'al entrar en pantalla, una vez', proposito: 'la cifra es el héroe: se asienta, no cuenta números que no son', si: 'cifras que genera.mjs deja publicar', no: 'cifras sin aprobar; tablas; datos que cambian', coste: 'transform y opacity', reducido: 'estado final' },
  { id: 'brillo-cifra', nombre: 'Brillo de cifra', clase: 'v-cifra', valores: ['vitrina.duraciones.revelado', 'naranja.500'], disparador: 'tras el dígito, una vez', proposito: 'cierra la entrada de la cifra', si: 'las mismas cifras que el contador', no: 'en bucle', coste: 'background-position: repinta la cifra, una sola pasada', reducido: 'sin brillo' },
  { id: 'sello', nombre: 'Sello', clase: 'v-sello', valores: ['vitrina.escalas.sello', 'vitrina.duraciones.sello', 'vitrina.curvas.resorte (rebasa 5,3 %)'], disparador: 'al entrar en pantalla, una vez', proposito: 'señala el resultado: el «Después» del bloque etiquetado', si: 'un resultado por pantalla', no: 'en la interfaz de producto', coste: 'transform y opacity', reducido: 'estado final' },
  { id: 'destello', nombre: 'Destello del CTA', clase: 'v-destello', valores: ['vitrina.duraciones.destello', 'vitrina.destello-veces', 'curvas.salida'], disparador: 'al cargar, dos pasadas y se detiene', proposito: 'señala la acción principal sin perseguir al lector', si: 'el CTA principal, uno por pantalla', no: 'en bucle: pasaría de 5 s y pediría control de pausa (WCAG 2.2.2)', coste: 'background-position: repinta el botón 4,8 s en total', reducido: 'sin destello' },
  { id: 'brillo-borde', nombre: 'Borde con brillo', clase: 'v-brillo-borde', valores: ['vitrina.duraciones.brillo', 'naranja.500', 'naranja.300'], disparador: 'bucle', proposito: 'marca la tarjeta de la acción (agenda)', si: 'una tarjeta por pantalla', no: 'listas; la interfaz de producto', coste: 'ángulo registrado (@property): repinta el borde; se pausa fuera de pantalla', reducido: 'borde quieto', bucle: true },
  { id: 'carril', nombre: 'Carril infinito', clase: 'v-carril', valores: ['vitrina.duraciones.carril', 'curvas.lineal'], disparador: 'bucle (en turno25.com lo acelera el scroll)', proposito: 'enseña la amplitud de lo que se construye', si: 'capacidades, industrias', no: 'información que hay que leer entera', coste: 'transform', reducido: 'quieto', bucle: true },
  { id: 'deriva', nombre: 'Deriva lenta', clase: 'v-deriva', valores: ['vitrina.duraciones.deriva', 'curvas.lineal'], disparador: 'bucle', proposito: 'da vida a un fondo sin pedir atención', si: 'anillos y fondos decorativos', no: 'nada que tenga texto', coste: 'transform', reducido: 'quieto', bucle: true },
  { id: 'pulso', nombre: 'Pulso vivo', clase: 'v-pulso', valores: ['vitrina.duraciones.respiracion', 'vitrina.escalas.pulso', 'vitrina.curvas.respiracion'], disparador: 'bucle', proposito: 'dice «en marcha» o «disponible»', si: 'un estado vivo real', no: 'decoración; más de uno por pantalla', coste: 'transform y opacity', reducido: 'quieto', bucle: true },
  { id: 'cristal', nombre: 'Cristal', clase: 'v-cristal', valores: ['vitrina.desenfoque.cristal'], disparador: 'siempre (la barra se esconde al bajar)', proposito: 'la barra deja ver que hay contenido debajo', si: 'la barra de navegación', no: 'superficies grandes: blur caro en Safari (Emil: menos de 20 px)', coste: 'backdrop-filter', reducido: 'igual (no se mueve)' },
]

export interface FichaDeInterfaz {
  readonly id: string
  readonly nombre: string
  readonly valores: string
  readonly regla: string
}

export const INTERFAZ: readonly FichaDeInterfaz[] = [
  { id: 'pulsacion', nombre: 'Botón que responde al presionar', valores: 'scale(0.97) · duraciones.rapida · curvas.salida', regla: 'todo lo que se presiona da respuesta (Emil: 0,95-0,98)' },
  { id: 'popover', nombre: 'Popover con origen', valores: 'scale(0.96) → 1 · duraciones.base · transform-origin en el disparador', regla: 'crece desde quien lo abre; un modal, en cambio, desde el centro' },
  { id: 'tooltip', nombre: 'Tooltip sin espera en el segundo', valores: 'duraciones.rapida la primera vez · 0 ms las siguientes', regla: 'la espera evita activarlo sin querer; la segunda vez ya sabes lo que buscas' },
  { id: 'entrada', nombre: 'Entrada con @starting-style', valores: 'opacity y translateY · duraciones.base · curvas.salida', regla: 'la entrada sin JavaScript; interrumpible, porque es transición' },
  { id: 'asimetria', nombre: 'Entrada y salida asimétricas', valores: 'entra en duraciones.lenta · sale en duraciones.rapida', regla: 'lento donde decides, rápido donde el sistema responde' },
  { id: 'recorte', nombre: 'Revelar con clip-path', valores: 'inset(0 100% 0 0) → inset(0) · duraciones.lenta · curvas.entrada-salida', regla: 'se mueve en pantalla: entrada-salida; sin tocar el layout' },
]
