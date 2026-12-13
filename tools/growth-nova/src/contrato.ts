/**
 * El CONTRATO de Growth NOVA, con el tipo `Contrato` de `tools/plataforma` (t25): de este único esquema salen las
 * skills de la Agent Card (`aSkills`), el `tools/list` del MCP (`aToolsList`) y el `--help` del CLI (`aAyuda`). No se
 * escriben a mano. La aprobación HIL es solo CLI (`superficies: []`): se opera desde Claude Code Remote Control, nunca
 * desde un agente ajeno ni desde un canal de chat. Las lecturas (casos, estrategia, decisión, las tres del análisis de
 * anuncios y las propuestas) son solo A2A: el CLI no anuncia un comando que no implementa (la prueba L15 lo vigila).
 */
import { z } from 'zod';
import { aAyuda, aSkills, aToolsList, huellaContrato, type Contrato } from '../../plataforma/dist/index.js';
import { PLAZO_MAXIMO_DIAS } from './anuncios/plazos.js';

const respuesta = z.strictObject({ respuesta: z.strictObject({ texto: z.string().min(1).max(4000), valor: z.unknown().optional() }) });
const eleccion = z.strictObject({ eleccion: z.strictObject({ opcion: z.string().min(1), cita: z.string().min(1).max(1000) }) });

export const ENTRADA_ENTREVISTA = z.union([z.strictObject({}), respuesta, eleccion]);

/**
 * Las skills del análisis de anuncios (PRP-024) reciben solo la referencia al lote: el margen, la semilla y los
 * parámetros de lectura se fijaron al cargarlo, así que nadie los prueba al pedir hasta que salga el veredicto que quiere.
 */
export const ENTRADA_ANUNCIOS = z.strictObject({ lote: z.string().regex(/^lote-[0-9a-f-]{36}$/) });

/**
 * Las propuestas (PRP-025, fase 4) reciben solo referencias a lotes, uno por tipo: el export semanal por anuncio y, si
 * los hay, la clínica, el embudo, el desglose por componente y la prueba A/B. Ni catálogo, ni umbrales, ni semilla.
 */
export const ENTRADA_PROPUESTAS = z.strictObject({
  lotes: z.array(z.string().regex(/^lote-[0-9a-f-]{36}$/)).min(1).max(5).refine((xs) => new Set(xs).size === xs.length, 'un lote repetido'),
});

/** Las tres skills del análisis, en el orden del contrato. Son las únicas que abre un inquilino real. */
export const SKILLS_ANUNCIOS = ['growth-nova.anuncios_componentes', 'growth-nova.anuncios_prueba_ab', 'growth-nova.anuncios_conciliacion'] as const;

/**
 * Los comandos del laboratorio para el análisis de anuncios (PRP-024, fase 4) y las propuestas (PRP-025, fase 5): los
 * corre `dist/laboratorio/anuncios-cli.js`.
 */
export const COMANDOS_ANUNCIOS = [
  'anuncios-carga', 'anuncios-pide', 'anuncios-verifica', 'anuncios-borra', 'anuncios-prorroga', 'anuncios-vencidos', 'anuncios-propuestas', 'anuncios-decide',
  'anuncios-conecta', 'anuncios-desconecta', 'anuncios-trae',
] as const;

/**
 * Por qué la clínica rechaza una propuesta o anula una orden (PRP-025, fase 5): listas cerradas de códigos, para que el
 * registro guarde un código y nunca el texto del cliente. Lo que el escrito diga de más se queda en el escrito.
 */
export const MOTIVOS_DE_DECISION = {
  rechaza: ['ya_se_probo', 'no_aplica_a_la_clinica', 'fuera_de_presupuesto', 'prefiere_esperar', 'no_confia_en_la_evidencia'],
  anula: ['cambio_de_plan', 'ya_no_aplica', 'aprobada_por_error', 'no_se_pudo_aplicar'],
} as const;
const INQUILINO = z.string().regex(/^[a-z0-9-]+$/);
const TIPO = z.enum(['componentes', 'prueba_ab', 'conciliacion']);
const TIPO_DE_CARGA = z.enum(['componentes', 'prueba_ab', 'conciliacion', 'semanas', 'clinica', 'embudo']);
const HUELLA = z.string().regex(/^sha256:[0-9a-f]{64}$/);

export const CONTRATO_GROWTH_NOVA: Contrato = {
  producto: 'growth-nova',
  version: '0.4.0',
  titulo: 'Growth NOVA',
  descripcion: 'Growth de marca blanca para empresas de 1 a 10 personas: entrevista lo que falta, casos de uso citados, NOVA bayesiano, elección en escenarios y operación con aprobación humana.',
  herramientas: [
    {
      nombre: 'entrevista', titulo: 'Entrevista de descubrimiento', efecto: 'escribe', permiso: 'growth-nova:entrevistar', cli: { comando: null }, superficies: ['a2a'],
      descripcion: 'Pregunta solo lo que el expediente no tiene. La tarea queda en INPUT_REQUIRED con la pregunta; la respuesta llega a la misma tarea. Cierra con el pre-mortem y la elección de quien decide.',
      entrada: ENTRADA_ENTREVISTA,
    },
    { nombre: 'casos_de_uso', titulo: 'Casos de uso del cliente', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: null }, superficies: ['a2a'], descripcion: 'Los casos de uso del inquilino, cada uno con su cita; se rehacen con cada respuesta.', entrada: z.strictObject({}) },
    { nombre: 'estrategia', titulo: 'Estrategia NOVA', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: null }, superficies: ['a2a'], descripcion: 'La estrategia NOVA + GTM del inquilino: números ⊆ hechos verificados, causas como hipótesis con experimento.', entrada: z.strictObject({}) },
    { nombre: 'siguiente_decision', titulo: 'Siguiente decisión', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: null }, superficies: ['a2a'], descripcion: 'El reparto del siguiente periodo por Thompson y la pérdida esperada: cambia cuando la evidencia cambia.', entrada: z.strictObject({}) },
    { nombre: 'anuncios_componentes', titulo: 'Componentes del anuncio', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: null }, superficies: ['a2a'], descripcion: 'Costo y probabilidad de ser el mejor por componente del anuncio, sobre un lote cargado del workspace. Correlacional: Meta reparte cada componente a quien predice que responderá. Solo agregados, con el glosario de la entrega. Cada respuesta queda en el registro de entregas: el artefacto `entrega` trae su id y la huella del resultado.', entrada: ENTRADA_ANUNCIOS },
    { nombre: 'anuncios_prueba_ab', titulo: 'Prueba A/B de Meta', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: null }, superficies: ['a2a'], descripcion: 'Costo por resultado por celda con su rango, la regla de Meta junto a la del kernel y desde qué día se sostiene cada una, sobre un lote cargado del workspace. Solo agregados, con el glosario de la entrega. Cada respuesta queda en el registro de entregas: el artefacto `entrega` trae su id y la huella del resultado.', entrada: ENTRADA_ANUNCIOS },
    { nombre: 'anuncios_conciliacion', titulo: 'Ventas atribuidas frente a registradas', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: null }, superficies: ['a2a'], descripcion: 'Lo que Meta se atribuye frente a las ventas registradas, por semana, con el ROAS de equilibrio y el único veredicto concluyente, el del MER. Atribución, no causa. Solo agregados, con el glosario de la entrega. Cada respuesta queda en el registro de entregas: el artefacto `entrega` trae su id y la huella del resultado.', entrada: ENTRADA_ANUNCIOS },
    { nombre: 'anuncios_propuestas', titulo: 'Propuestas para la clínica', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: null }, superficies: ['a2a'], descripcion: 'Qué hacer con los anuncios, desde los lotes del workspace (el export semanal por anuncio y, si los hay, la clínica, el embudo, los componentes y la prueba A/B) y las órdenes abiertas, con el catálogo cerrado y sus umbrales medidos: a lo más k para aprobar, una por una, cada una con su evidencia, su efecto con rango, sus banderas y la cifra que la refutaría; o «seguir midiendo». Solo un workspace ficticio: una clínica real espera la revisión de la AISIA para el vertical dental. No aplica nada en Meta. Cada respuesta queda en el registro de entregas con la huella del catálogo.', entrada: ENTRADA_PROPUESTAS },
    {
      nombre: 'anuncios_carga', titulo: 'Cargar un lote del cliente', efecto: 'escribe', permiso: 'growth-nova:cargar', cli: { comando: 'anuncios-carga' }, superficies: [],
      descripcion: 'El laboratorio carga el export de Meta (y, en la conciliación y la clínica, el registro de ventas y el margen por escrito) en el workspace, con los lectores que ya existen y un plazo de retención. El export semanal por anuncio, la clínica y el embudo son del cerebro de propuestas, y van solo a un workspace ficticio. Imprime el id del lote y la huella de cada archivo, nunca una cifra.',
      entrada: z.strictObject({
        inquilino: INQUILINO, tipo: TIPO_DE_CARGA, insights: z.string().optional(), embudo: z.string().optional(), accion: z.union([z.string(), z.array(z.string())]).optional(),
        dimension: z.string().optional(), control: z.string().optional(), etapaMeta: z.string().optional(), etapaRegistro: z.string().optional(),
        registro: z.string().optional(), margen: z.string().optional(), base: z.string().optional(), plazoDias: z.number().int().positive().max(PLAZO_MAXIMO_DIAS), persona: z.string(),
      }),
    },
    {
      nombre: 'anuncios_pide', titulo: 'Pedir el análisis de un lote', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: 'anuncios-pide' }, superficies: [],
      descripcion: 'Levanta el agente en 127.0.0.1 con llaves efímeras y pide la skill con un token del workspace: una del análisis con --lote, o las propuestas con --lotes (separados por comas, uno por tipo). Escribe el paquete en la carpeta del workspace e imprime la entrega, su huella y la ruta.',
      entrada: z.strictObject({ inquilino: INQUILINO, skill: z.enum([...TIPO.options, 'propuestas']), lote: z.string().optional(), lotes: z.string().optional() }),
    },
    {
      nombre: 'anuncios_verifica', titulo: 'Verificar una entrega', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: 'anuncios-verifica' }, superficies: [],
      descripcion: 'Re-ejecuta una entrega desde su lote, con su semilla, sus muestras y la llave del lote, y dice si la huella del resultado se reproduce. Prueba la reproducción, no que la cifra sea correcta.',
      entrada: z.strictObject({ inquilino: INQUILINO, entrega: z.string() }),
    },
    {
      nombre: 'anuncios_borra', titulo: 'Borrar un lote con constancia', efecto: 'destructiva', permiso: 'growth-nova:borrar', cli: { comando: 'anuncios-borra' }, superficies: [],
      descripcion: 'En seco salvo --aplicar --confirmada-por. Vacía el lote, limpia la base y busca su contenido en cada archivo, WAL incluido; deja una constancia con huellas y conteos. El registro de entregas no se toca.',
      entrada: z.strictObject({ inquilino: INQUILINO, lote: z.string(), motivo: z.enum(['plazo', 'peticion']), persona: z.string(), aplicar: z.boolean().optional(), confirmadaPor: z.string().optional() }),
    },
    {
      nombre: 'anuncios_prorroga', titulo: 'Prorrogar el plazo de un lote', efecto: 'escribe', permiso: 'growth-nova:cargar', cli: { comando: 'anuncios-prorroga' }, superficies: [],
      descripcion: 'En seco salvo --aplicar --confirmada-por. Alarga el plazo de retención de un lote vivo antes de que venza, con la huella de la petición escrita del cliente (nunca su texto), y deja una constancia de prórroga. La base rechaza un cambio de plazo sin su constancia; un lote vencido se borra, no se prorroga.',
      entrada: z.strictObject({ inquilino: INQUILINO, lote: z.string(), dias: z.number().int().positive(), peticion: z.string(), persona: z.string(), aplicar: z.boolean().optional(), confirmadaPor: z.string().optional() }),
    },
    {
      nombre: 'anuncios_vencidos', titulo: 'Lotes vencidos y por vencer', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: 'anuncios-vencidos' }, superficies: [],
      descripcion: 'Los lotes vivos que ya vencieron y los que vencen dentro de --dias (7 por omisión), de un workspace o de todos, cada uno leído en su propio ámbito. Ids, tipo y fechas, sin una cifra. Cada comando sobre un workspace avisa también al final si tiene lotes vencidos.',
      entrada: z.strictObject({ inquilino: INQUILINO.optional(), dias: z.number().int().nonnegative().optional() }),
    },
    {
      nombre: 'anuncios_lista_propuestas', titulo: 'Las propuestas de la última entrega', efecto: 'lee', permiso: 'growth-nova:leer', cli: { comando: 'anuncios-propuestas' }, superficies: [],
      descripcion: 'Re-deriva la última entrega de propuestas del workspace y lista cada propuesta con su id corto, tipo, semáforo, banderas, huella y lo que se decidió, y las órdenes abiertas. Sin una cifra: el detalle está en el paquete. Una entrega que no se reproduce no se lista: se piden las propuestas otra vez.',
      entrada: z.strictObject({ inquilino: INQUILINO }),
    },
    {
      nombre: 'anuncios_decide', titulo: 'Decidir una propuesta', efecto: 'destructiva', permiso: 'growth-nova:aprobar', cli: { comando: 'anuncios-decide' }, superficies: [],
      descripcion: 'En seco salvo --aplicar --confirmada-por. Una propuesta por vez, por su huella exacta y con el escrito del cliente que cita su id corto (se guarda la huella del escrito, nunca su texto). Aprobar o rechazar, solo lo que está para aprobar en la última entrega; rechazar y anular llevan un motivo de la lista cerrada; anular, solo una orden vigente. Al aprobar escribe la orden en modo manual en la carpeta del workspace. Nadie edita ni borra una decisión.',
      entrada: z.strictObject({
        inquilino: INQUILINO, propuesta: HUELLA, decision: z.enum(['aprueba', 'rechaza', 'anula']), escrito: z.string(), persona: z.string(),
        motivo: z.enum([...MOTIVOS_DE_DECISION.rechaza, ...MOTIVOS_DE_DECISION.anula]).optional(), aplicar: z.boolean().optional(), confirmadaPor: z.string().optional(),
      }),
    },
    {
      nombre: 'anuncios_conecta', titulo: 'Conectar un workspace ficticio a Meta', efecto: 'escribe', permiso: 'growth-nova:cargar', cli: { comando: 'anuncios-conecta' }, superficies: [],
      descripcion: 'PRP-026. En seco salvo --aplicar --confirmada-por. Solo un workspace ficticio: con un cliente real sigue D-2. Comprueba contra Meta que el token tenga exactamente los permisos declarados y alcance una sola cuenta, la declarada, y anota la conexión con la huella del token. El token y el secreto de la app se leen de archivos 600 de GROWTH_NOVA_HOME/secretos/, nunca de un argumento ni del entorno. Solo lectura: no escribe en Meta.',
      entrada: z.strictObject({ inquilino: INQUILINO, cuenta: z.string().regex(/^act_[0-9]+$/), persona: z.string(), permisos: z.array(z.enum(['ads_read'])).optional(), aplicar: z.boolean().optional(), confirmadaPor: z.string().optional() }),
    },
    {
      nombre: 'anuncios_desconecta', titulo: 'Desconectar un workspace de Meta', efecto: 'destructiva', permiso: 'growth-nova:cargar', cli: { comando: 'anuncios-desconecta' }, superficies: [],
      descripcion: 'PRP-026. En seco salvo --aplicar --confirmada-por. Borra el archivo del token y deja la constancia en la conexión (cuándo, quién, por qué y si el archivo estaba). Revocar el token en Meta lo hace una persona.',
      entrada: z.strictObject({ inquilino: INQUILINO, persona: z.string(), motivo: z.enum(['peticion', 'token-invalido', 'revocada']).optional(), aplicar: z.boolean().optional(), confirmadaPor: z.string().optional() }),
    },
    {
      nombre: 'anuncios_trae', titulo: 'Traer un lote de Meta', efecto: 'escribe', permiso: 'growth-nova:cargar', cli: { comando: 'anuncios-trae' }, superficies: [],
      descripcion: 'PRP-026. Solo un workspace ficticio conectado. Pide a Meta las consultas que el análisis ya declara, con el periodo explícito, página por página y en solo lectura, y carga lo traído por el mismo camino que un export: mismos lectores, RF-123 y huella de los bytes. El lote guarda su origen (la conexión, la consulta, la versión pedida y la que dijo Meta, y el periodo); una versión servida distinta detiene la carga. En pantalla, huellas y conteos.',
      entrada: z.strictObject({
        inquilino: INQUILINO, tipo: z.enum(['semanas', 'clinica', 'conciliacion', 'componentes', 'prueba_ab']), desde: z.string(), hasta: z.string(),
        accion: z.union([z.string(), z.array(z.string())]), dimension: z.string().optional(), estudio: z.string().optional(), control: z.string().optional(),
        etapaMeta: z.string().optional(), etapaRegistro: z.string().optional(), registro: z.string().optional(), margen: z.string().optional(), base: z.string().optional(),
        meta: z.string().optional(), plazoDias: z.number().int().positive().max(PLAZO_MAXIMO_DIAS), persona: z.string(),
      }),
    },
    { nombre: 'cola_hil', titulo: 'Cola de aprobaciones', efecto: 'lee', permiso: 'growth-nova:aprobar', cli: { comando: 'cola' }, superficies: [], descripcion: 'Lo irreversible que espera aprobación, con su huella. Nada de esto se ejecutó.', entrada: z.strictObject({}) },
    {
      nombre: 'aprueba_hil', titulo: 'Aprobar o rechazar por huella', efecto: 'destructiva', permiso: 'growth-nova:aprobar', cli: { comando: 'aprueba', posicionales: ['huella'] }, superficies: [],
      descripcion: 'Una persona aprueba o rechaza un paso irreversible por su huella exacta. Una huella distinta se rechaza. Aprobar no es ejecutar: el envío sigue en dry-run hasta la firma del laboratorio.',
      entrada: z.strictObject({ huella: z.string().regex(/^sha256:[0-9a-f]{64}$/), accion: z.enum(['aprobar', 'rechazar']), persona: z.string().min(1) }),
    },
  ],
};

/** Las skills en la forma del servicio A2A del trío, generadas del contrato (no escritas a mano). */
export function skillsA2A(): { id: string; nombre: string; descripcion: string }[] {
  return aSkills(CONTRATO_GROWTH_NOVA).map((s) => ({ id: s.id, nombre: s.name, descripcion: s.description }));
}

export const superficiesDelContrato = () => ({
  skills: aSkills(CONTRATO_GROWTH_NOVA), toolsList: aToolsList(CONTRATO_GROWTH_NOVA), ayuda: aAyuda(CONTRATO_GROWTH_NOVA), huella: huellaContrato(CONTRATO_GROWTH_NOVA),
});
