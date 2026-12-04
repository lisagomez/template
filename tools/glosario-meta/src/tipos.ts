/**
 * La forma de una entrada del glosario. Una entrada dice QUÉ es una cifra (la definición de Meta, citada), CÓMO se
 * calcula (una expresión que se ejecuta, se compila a MetricFlow y se imprime, sin copias) y CÓMO se agrega entre filas
 * (días, campañas, anuncios). Lo que no sea de Meta lo dice su clase.
 */

export type Area = 'anuncios' | 'organico' | 'mensajeria' | 'medicion' | 'negocio'

/**
 * De dónde sale la entrada:
 *  - `meta`: definición (y fórmula, si la hay) en developers.facebook.com;
 *  - `centro-de-ayuda`: la define el Centro de ayuda para empresas de Meta (fuente oficial secundaria);
 *  - `derivada`: Meta no da la fórmula; se deriva de campos de Meta citados (con la derivación escrita);
 *  - `negocio`: no es de Meta; lleva su fuente;
 *  - `no-verificada`: solo la dice un tercero, o no se pudo confirmar en una página de Meta.
 */
export type Clase = 'meta' | 'centro-de-ayuda' | 'derivada' | 'negocio' | 'no-verificada'
export const CLASES: readonly Clase[] = ['meta', 'centro-de-ayuda', 'derivada', 'negocio', 'no-verificada']

/**
 * Cómo se agrega entre filas:
 *  - `aditiva`: se suma (gasto, impresiones, acciones de UN tipo y UNA ventana);
 *  - `razon-de-sumas`: se recalcula con las sumas de sus componentes; jamás se promedia;
 *  - `no-aditiva-deduplicada`: personas únicas o lo que depende de ellas (alcance, frecuencia, únicos): solo Meta la da
 *    en el nivel pedido; desde varias filas no se calcula;
 *  - `semiaditiva`: una foto (seguidores): se suma entre cuentas, no en el tiempo (se toma la última);
 *  - `estimada-modelada`: Meta la estima o la modela: se usa tal cual en su nivel y no se recombina;
 *  - `razon-sin-componentes`: una razón o un promedio que Meta da YA calculado sin publicar sus componentes (CTR del
 *    sitio, ROAS de catálogo, tiempo medio): no se suma ni se promedia, y sin componentes no se recalcula: se pide a
 *    Meta en el nivel;
 *  - `maximo`: el pico entre filas de una cifra que Meta da por fila (la frecuencia diaria más alta): no se suma ni se
 *    promedia, y NO es la cifra del periodo;
 *  - `no-aplica`: una regla (ventana, deduplicación, precio), no una cifra que se agregue.
 */
export type Agregacion = 'aditiva' | 'razon-de-sumas' | 'razon-sin-componentes' | 'no-aditiva-deduplicada' | 'semiaditiva' | 'estimada-modelada' | 'maximo' | 'no-aplica'
export const AGREGACIONES: readonly Agregacion[] = ['aditiva', 'razon-de-sumas', 'razon-sin-componentes', 'no-aditiva-deduplicada', 'semiaditiva', 'estimada-modelada', 'maximo', 'no-aplica']

export interface Cita {
  /** Texto LITERAL de la fuente (en el idioma de la página). Recortes con «…». */
  readonly texto: string
  readonly url: string
  /** AAAA-MM-DD */
  readonly consultado: string
  readonly fuente: 'meta' | 'centro-de-ayuda' | 'otra'
}

export interface Vigencia {
  /** Versión de la Graph API / Marketing API contra la que se verificó (`v27.0`); `null` si la página no es versionada. */
  readonly versionApi: string | null
  readonly estado: 'vigente' | 'deprecada' | 'en-retiro' | 'retirada'
  /** Desde cuándo (fecha AAAA-MM-DD o versión) aplica el estado. */
  readonly desde: string | null
  /** `id` de la entrada que la reemplaza. */
  readonly reemplazo: string | null
  readonly cita: Cita | null
}

/** Una expresión: variables, números y las cuatro operaciones. De aquí salen la función, el SQL y el texto. */
export type Expr =
  | { readonly v: string }
  | { readonly n: number }
  | { readonly op: '+' | '-' | '*' | '/'; readonly a: Expr; readonly b: Expr }

/** Qué es cada variable de la expresión y cómo se agrega ELLA entre filas. */
export interface Variable {
  /** Nombre en la expresión y en las filas (`spend`, `purchases`). */
  readonly nombre: string
  /** El campo de Meta del que sale (`spend`, `actions`, `action_values`), o `negocio:<nombre>` si es dato propio. */
  readonly campo: string
  /** Para listas de acciones (`actions`, `action_values`): el `action_type`. */
  readonly accion?: string
  /** `suma`: aditiva · `no-aditiva`: deduplicada por Meta · `foto`: la última en el tiempo · `maximo`: el pico. */
  readonly agregacion: 'suma' | 'no-aditiva' | 'foto' | 'maximo'
}

export interface Formula {
  readonly expr: Expr
  readonly variables: readonly Variable[]
  /** Si Meta (o la fuente) ESCRIBE la fórmula, su cita literal. */
  readonly cita: Cita | null
  /** Si no la escribe: de qué campos citados sale y por qué. */
  readonly derivacion: string | null
  /** Multiplica el resultado para presentarlo (CTR en %: 100). Ya va dentro de `expr`; aquí solo se documenta. */
  readonly nota?: string
}

export interface Dependencias {
  /** La cifra cambia con la ventana de atribución: dos ventanas distintas no se suman ni se comparan. */
  readonly ventanaAtribucion: boolean
  /** El tipo de acción o de resultado del que depende (`purchase`, «el del objetivo»). */
  readonly tipoAccion: string | null
  readonly desglose: string | null
  readonly umbralPrivacidad: string | null
}

export interface Entrada {
  /** snake_case, estable; igual al campo de Meta cuando existe. */
  readonly id: string
  readonly area: Area
  /** `metrica`: una cifra que se calcula · `regla`: una regla de cálculo (ventana, deduplicación, precio). */
  readonly tipo: 'metrica' | 'regla'
  /** El campo tal como lo devuelve Meta, o `null` si Meta no lo devuelve (derivadas, negocio). */
  readonly campoMeta: string | null
  /** Endpoint o producto (`Marketing API · Insights`). */
  readonly api: string
  /** Niveles donde existe (`account`, `campaign`, `adset`, `ad`, `page`, `media`…). */
  readonly niveles: readonly string[]
  /** Como lo diría quien dirige. */
  readonly nombre: string
  /** La definición citada. */
  readonly definicion: Cita
  /** La fórmula ejecutable; `null` en las reglas que no son una cifra. */
  readonly formula: Formula | null
  /** Para las reglas: el enunciado ejecutable en prosa (qué se compara con qué). */
  readonly regla?: string
  readonly unidad: string
  readonly clase: Clase
  readonly agregacion: Agregacion
  /** Meta la marca como estimada («This metric is estimated») o modelada. */
  readonly estimada: boolean
  /** Meta la marca «in development»: puede cambiar de definición; no se compara contra el pasado. No es «estimada». */
  readonly enDesarrollo?: boolean
  /** Por qué se agrega así. */
  readonly agregacionPorque: string
  /** La frase de Meta que respalda la regla de agregación, si existe. */
  readonly agregacionCita: Cita | null
  readonly dependencias: Dependencias
  readonly vigencia: Vigencia
  /** El error típico al usarla. */
  readonly trampas: readonly string[]
  readonly notas?: string
  /** Las fichas de las que sale (`anuncios:cpm`), para la fusión sin pérdidas (L3). */
  readonly fichas: readonly string[]
}

/** Lo que se leyó y no entró, con su motivo (la otra mitad de la fusión sin pérdidas). */
export interface Descarte {
  /** `anuncios:account_currency` o `uso:tools/x.ts:12`. */
  readonly ficha: string
  readonly motivo: string
}
