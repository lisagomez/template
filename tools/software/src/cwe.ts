/**
 * Las debilidades del catálogo CWE (cwe.mitre.org) que se pueden ver sin modelo en TypeScript y JavaScript, cada una
 * con su arreglo. El Supervisor las busca en lo que el parche agrega (y, en una revisión, en toda la herramienta), y el
 * hallazgo viaja al Ejecutor con el arreglo: el intento siguiente lo corrige solo.
 *
 * Fuente: el CWE Top 25 de 2026 (publicado el 2026-12-16), más debilidades del catálogo que este stack repite. Lo que
 * no se puede ver con un patrón queda declarado en `NO_DETECTABLES`, con su motivo: no se cuenta como revisado.
 *
 * Un patrón no prueba una debilidad: la sospecha. Por eso cada regla es angosta, y una excepción justificada la marca
 * una persona en la línea (`cwe-ok: CWE-<n> <motivo>`). El Ejecutor no puede marcarla: `sin_silenciar` la rechaza.
 */

export interface ReglaCwe {
  readonly cwe: string;
  readonly nombre: string;
  /** Puesto en el Top 25 de 2026, si está. */
  readonly top25?: number;
  /** Se busca línea por línea: un patrón, o una función para lo que un patrón solo no distingue. */
  readonly linea?: RegExp | ((l: string) => boolean);
  /** La línea no cuenta si además cumple esto (la definición de un manejador, una guarda). */
  readonly excepto?: RegExp;
  /** Solo en archivos que cumplen esto (los que importan `child_process`, por ejemplo). */
  readonly requiere?: RegExp;
  /** Se busca en el archivo entero (para lo que necesita ver que algo falta). */
  readonly archivo?: (texto: string) => boolean;
  readonly arreglo: string;
}

const PEDIDO = String.raw`\b(req|request|params|searchParams|query|body|formData|headers)\b`;
const CHILD_PROCESS = /['"](node:)?child_process['"]/;
/** Funciones que validan un identificador de SQL antes de pegarlo: la única interpolación que se acepta en SQL. */
// Llamada (`identificador(x)`) o pasada como función (`cols.map(identificador)`): medido el 2026-12-31, la segunda no
// pasaba y el Ejecutor tuvo que reescribirla a mano.
export const VALIDA_IDENTIFICADOR = /\b(identificador|identificadores|quoteIdent|escapeIdentifier|marcadores)\b\s*[(),]/;
const SQL = /\b(select|insert|update|delete|from|where|into|table|values)\b/i;

/** SQL armado con plantilla: alguna interpolación que no pasa por un validador de identificadores. */
function sqlConInterpolacion(l: string): boolean {
  const m = /\b(query|execute|exec|unsafe|raw|prepare)\s*\(\s*`([^`]*)`/.exec(l);
  if (m && SQL.test(m[2] ?? '')) {
    for (const x of (m[2] ?? '').matchAll(/\$\{([^}]*)\}/g)) if (!VALIDA_IDENTIFICADOR.test(x[1] ?? '')) return true;
  }
  return /\b(query|execute|exec|unsafe|raw|prepare)\s*\(\s*['"][^'"]*\b(select|insert|update|delete|where|from)\b[^'"]*['"]\s*\+/i.test(l);
}

export const REGLAS_CWE: readonly ReglaCwe[] = [
  {
    cwe: 'CWE-79', top25: 1, nombre: 'HTML armado con datos sin neutralizar (XSS)',
    linea: /dangerouslySetInnerHTML|\.(innerHTML|outerHTML)\s*=[^=]|\binsertAdjacentHTML\s*\(|\bdocument\.write(ln)?\s*\(/,
    arreglo: 'renderiza como texto (JSX escapa solo); si de verdad hace falta HTML, sanéalo con una lista blanca antes de insertarlo',
  },
  {
    cwe: 'CWE-78', top25: 2, nombre: 'comando del sistema armado con texto (inyección de comandos)',
    linea: /(^|[^.\w$]|\b(child_process|childProcess|cp)\.)(exec|execSync)\s*\(\s*(`[^`]*\$\{|['"][^'"]*['"]\s*\+|[A-Za-z_$][\w$.]*\s*\+)/,
    requiere: CHILD_PROCESS,
    arreglo: 'usa execFile o spawn con el binario y los argumentos en una lista, sin shell',
  },
  {
    cwe: 'CWE-77', top25: 24, nombre: 'comando con shell (inyección de comandos)',
    linea: /\bshell\s*:\s*true\b/,
    requiere: CHILD_PROCESS,
    arreglo: 'quita `shell: true` y pasa los argumentos en una lista',
  },
  {
    cwe: 'CWE-89', top25: 3, nombre: 'SQL armado con texto (inyección SQL)',
    linea: sqlConInterpolacion,
    // Medido el 2026-12-31: el Ejecutor validó las columnas al armar `sets` y dejó `${sets}` en la consulta; la regla no
    // sigue el flujo de los datos, así que el arreglo lo dice.
    arreglo: 'pasa los valores como parámetros ($1, ?) o con la plantilla etiquetada del cliente (sql`…${x}`); un nombre de tabla o columna va validado en la interpolación misma (`${identificador(x)}`, que exige /^[A-Za-z_][A-Za-z0-9_]*$/ o una lista blanca) o en una consulta fija: una variable armada antes no se ve',
  },
  {
    cwe: 'CWE-94', top25: 6, nombre: 'código generado en ejecución (inyección de código)',
    linea: /(^|[^.\w$])eval\s*\(|\bnew\s+Function\s*\(|\bvm\.(runInNewContext|runInThisContext|runInContext|compileFunction)\s*\(|\bset(Timeout|Interval)\s*\(\s*['"`]/,
    arreglo: 'no ejecutes texto como código: usa una función, un mapa de operaciones o JSON.parse para datos',
  },
  {
    cwe: 'CWE-22', top25: 7, nombre: 'ruta de archivo tomada de la petición (recorrido de directorios)',
    linea: new RegExp(String.raw`\b(readFile|readFileSync|writeFile|writeFileSync|createReadStream|createWriteStream|rm|rmSync|unlink|unlinkSync|readdir|readdirSync|open|openSync)\s*\([^)]*` + PEDIDO),
    arreglo: 'resuelve la ruta contra una raíz fija y rechaza la que salga de ella (resolve + startsWith(raíz + sep)), o usa un id en vez de un nombre',
  },
  {
    cwe: 'CWE-502', top25: 8, nombre: 'deserialización de datos no confiables',
    linea: /\bunserialize\s*\(|node-serialize|\bv8\.deserialize\s*\(/,
    arreglo: 'usa JSON.parse y valida la forma con Zod',
  },
  {
    cwe: 'CWE-20', top25: 11, nombre: 'entrada de la petición sin validar',
    archivo: (t) => /\b(req|request)\.(json|formData)\s*\(\s*\)/.test(t) && !/\.(safeParse|parse)\s*\(/.test(t),
    arreglo: 'valida lo que llega con un esquema de Zod (safeParse) antes de usarlo',
  },
  {
    cwe: 'CWE-918', top25: 13, nombre: 'petición a una URL que viene de la petición (SSRF)',
    linea: new RegExp(String.raw`\b(fetch|axios\.(get|post|put|delete|request)|got)\s*\(\s*[^,)]*` + PEDIDO),
    // La definición de un manejador (`async fetch(req, env) {`) no es una petición.
    excepto: /\b(async\s+|function\s+)fetch\s*\(|\)\s*(:\s*[\w<>, |]+)?\s*\{\s*$/,
    arreglo: 'no pidas a una URL que manda el cliente: usa una lista blanca de destinos o un id que mapee a una URL fija',
  },
  {
    cwe: 'CWE-200', top25: 21, nombre: 'secreto expuesto al cliente',
    linea: /NEXT_PUBLIC_[A-Z0-9_]*(SERVICE_ROLE|SECRET|PRIVATE|TOKEN|PASSWORD)/,
    arreglo: 'un secreto no lleva NEXT_PUBLIC_: se queda en el servidor',
  },
  {
    cwe: 'CWE-532', nombre: 'el entorno va a un registro',
    linea: /\bconsole\.(log|info|debug|warn|error)\s*\([^)]*process\.env\b/,
    arreglo: 'no imprimas valores del entorno: di si está, su largo y como mucho 4 caracteres',
  },
  {
    cwe: 'CWE-295', nombre: 'certificado TLS sin validar',
    linea: /rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED|strictSSL\s*:\s*false/,
    arreglo: 'no apagues la validación del certificado; si el servidor usa una CA propia, pásala en `ca`',
  },
  {
    cwe: 'CWE-327', nombre: 'algoritmo criptográfico roto o débil',
    linea: /createHash\s*\(\s*['"](md5|md4|sha1)['"]|createCipher\s*\(|['"](des|des-ede|rc4|aes-\d+-ecb)['"]/i,
    arreglo: 'sha256 o superior para huellas; createCipheriv con aes-256-gcm para cifrar',
  },
  {
    cwe: 'CWE-338', nombre: 'aleatorio predecible donde hace falta secreto',
    linea: /Math\.random\s*\(\s*\)(?=.*\b(token|secret|secreto|password|contrase|clave|nonce|salt|otp|sesion|session|codigo|invit)\w*)|\b(token|secret|secreto|password|clave|nonce|salt|otp|sesion|session|codigo)\w*\s*[:=][^;]*Math\.random\s*\(/i,
    arreglo: 'usa crypto.randomBytes, crypto.randomUUID o crypto.getRandomValues',
  },
  {
    cwe: 'CWE-1321', nombre: 'contaminación del prototipo',
    // La asignación, no la guarda que la bloquea (`if (k === '__proto__') throw`).
    linea: /\.__proto__\s*=[^=]|\[\s*['"]__proto__['"]\s*\]\s*=[^=]|\bconstructor\s*\.\s*prototype\s*\[[^\]]*\]\s*=[^=]/,
    arreglo: 'no copies claves arbitrarias sobre objetos: usa Object.create(null), un Map, o descarta __proto__, constructor y prototype',
  },
  {
    cwe: 'CWE-601', nombre: 'redirección a un destino que viene de la petición',
    linea: new RegExp(String.raw`\b(redirect|permanentRedirect)\s*\([^)]*` + PEDIDO),
    arreglo: 'redirige solo a rutas propias (que empiecen por / y no por //) o a una lista blanca',
  },
  {
    cwe: 'CWE-922', nombre: 'secreto guardado en el almacenamiento del navegador',
    linea: /\b(localStorage|sessionStorage)\.setItem\s*\([^)]*\b(token|secret|password|clave|jwt)/i,
    arreglo: 'no guardes credenciales en localStorage: cookie httpOnly y secure del servidor',
  },
];

/** Lo que un patrón no puede ver. Se declara para que no se lea como revisado. */
export const NO_DETECTABLES: readonly { readonly cwe: readonly string[]; readonly motivo: string }[] = [
  { cwe: ['CWE-306', 'CWE-284', 'CWE-862', 'CWE-287', 'CWE-288', 'CWE-269', 'CWE-863'], motivo: 'autenticación y autorización: dependen de la lógica (quién puede qué), no de una línea. Las juzga una persona' },
  { cwe: ['CWE-434'], motivo: 'subida de archivos: depende de qué se acepta y dónde se guarda' },
  { cwe: ['CWE-693'], motivo: 'falla de un mecanismo de protección: es la categoría; sus casos concretos (CWE-295, CWE-327) sí se buscan' },
  { cwe: ['CWE-416', 'CWE-787', 'CWE-122', 'CWE-121', 'CWE-125'], motivo: 'memoria: no aplican a TypeScript ni a JavaScript (memoria administrada); un módulo nativo queda fuera del alcance' },
  { cwe: ['CWE-98'], motivo: 'include de PHP: no hay PHP en este stack' },
];

export const RE_CWE_OK = /cwe-ok:\s*CWE-\d+/;
const RE_COMENTARIO = /^\s*(\/\/|\*|\/\*)/;

export interface HallazgoCwe {
  readonly cwe: string;
  readonly nombre: string;
  readonly ruta: string;
  /** 1-based en el archivo, o `null` si es del archivo entero o de una línea agregada sin número. */
  readonly linea: number | null;
  readonly texto: string;
  readonly arreglo: string;
}

/**
 * Lo que encuentra en unas líneas (con su número, si se sabe) y en el archivo entero, si se da. Una regla con `requiere`
 * necesita el archivo entero: sin él no se aplica (no se sabe si importa lo que la hace peligrosa).
 */
export function buscaCwe(ruta: string, lineas: readonly { readonly n: number | null; readonly l: string }[], entero?: string, conArchivo = true): HallazgoCwe[] {
  const salida: HallazgoCwe[] = [];
  const aplica = (r: ReglaCwe) => !r.requiere || (entero !== undefined && r.requiere.test(entero));
  for (const { n, l } of lineas) {
    if (RE_COMENTARIO.test(l) || RE_CWE_OK.test(l)) continue;
    for (const r of REGLAS_CWE) {
      const da = typeof r.linea === 'function' ? r.linea(l) : r.linea?.test(l);
      if (da && !r.excepto?.test(l) && aplica(r)) salida.push({ cwe: r.cwe, nombre: r.nombre, ruta, linea: n, texto: l.trim().slice(0, 140), arreglo: r.arreglo });
    }
  }
  if (entero !== undefined && conArchivo) {
    for (const r of REGLAS_CWE) if (r.archivo?.(entero)) salida.push({ cwe: r.cwe, nombre: r.nombre, ruta, linea: null, texto: '(el archivo entero)', arreglo: r.arreglo });
  }
  return salida;
}

/** Las líneas de un texto, numeradas. */
export const numeradas = (texto: string) => texto.split('\n').map((l, i) => ({ n: i + 1, l }));

/** Un hallazgo en una línea, para el veredicto y para el Ejecutor: qué, dónde y cómo se arregla. */
export const describeCwe = (h: HallazgoCwe) =>
  `${h.cwe} (${h.nombre})${h.linea ? ` en la línea ${h.linea}` : ''}: ${h.texto} → arreglo: ${h.arreglo}`;
