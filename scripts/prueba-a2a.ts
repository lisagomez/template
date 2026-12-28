/**
 * Pruebas del puente A2A (spec 005 TAR-8..TAR-13, spec 010 RF-15..RF-21). `node --test scripts/prueba-a2a.ts`.
 *
 * LA DE OPACIDAD, portada de hermes-os-a2a, ENUMERA las rutas del bridge y exige igualdad con las
 * tres: una lista de rutas prohibidas solo caza lo que alguien penso en poner en ella; enumerar
 * caza la ruta que nadie previo. Y el health se compara EXACTO. Son DOS pruebas, y la segunda
 * existe para no perder nada al acotar la primera al bridge: el resto de la superficie de servidor
 * va DECLARADA en `RUTAS_FUERA_DEL_BRIDGE`, asi que una ruta nueva en cualquier sitio sigue
 * cayendo. Ver el comentario de `rutasDelBridge()` para por que se acoto (2026-09-26).
 *
 * El fail-safe se prueba APAGANDO la capacidad (URL a un puerto cerrado) y con entrada corrupta:
 * un fail-safe probado solo con el camino feliz no es un fail-safe.
 *
 * LAS DOS PRUEBAS QUE EMPIEZAN POR `SERVICIO:` exigen el servicio del extractor corriendo en
 * EXTRACTOR_SERVICIO_URL; si no responde, FALLAN y lo dicen: pasar en silencio seria afirmar una
 * capacidad que nunca corrio. La marca en el nombre es lo que permite al padron de gates
 * (`.claude/gates.json`) correrlas SOLO donde ese servicio existe, en vez de apagar el archivo
 * entero como estuvo hasta el 2026-09-26. Levantarlo necesita el binario de Tesseract: sin el,
 * `servicio/configuracion.mjs` lanza y el servicio no arranca.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync, existsSync, rmSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AGENT_CARD_PATH, A2A_CONTENT_TYPE, A2A_PROTOCOL_VERSION, A2A_VERSION_HEADER } from '@a2a-js/sdk'
import { GET as healthGet } from '../src/app/a2a/health/route.ts'
import { GET as cardGet } from '../src/app/.well-known/agent-card.json/route.ts'
import { POST as rpcPost } from '../src/app/a2a/route.ts'
import { extraeConElServicio } from '../src/features/a2a/servicio-extractor.ts'
import { motivoPublico } from '../src/features/a2a/esquema.ts'
import { AlmacenDeTareasEfimero } from '../src/features/a2a/almacen-de-tareas.ts'
import { atiendeDocumental } from '../src/features/documental/services/servidor/a2a.ts'
import { creaAlmacen } from '../tools/documental/dist/node/almacen.js'

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SERVICIO = process.env.EXTRACTOR_SERVICIO_URL ?? 'http://127.0.0.1:8081'
process.env.A2A_URL_BASE = 'http://app:3000'

function rutasDeServidor(desde: string, prefijo = ''): string[] {
  const salida: string[] = []
  for (const e of readdirSync(desde, { withFileTypes: true })) {
    if (e.isDirectory()) salida.push(...rutasDeServidor(join(desde, e.name), `${prefijo}/${e.name}`))
    else if (/^route\.(ts|js)$/.test(e.name)) salida.push(prefijo.replace(/\/\([^)]+\)/g, '') || '/')
  }
  return salida
}

/**
 * Las rutas que cuelgan de la superficie A2A: el bridge y nada mas. Es `rutasDelBridge()`, el
 * nombre que le puso el diseno en `docs/SDD-puente-a2a-extractor.md` §6.
 *
 * POR QUE NO ENUMERA `src/app` ENTERO (2026-09-26). Esta prueba lo hacia, y era correcto el dia
 * que se escribio: el bridge era lo UNICO que habia en `src/app`, asi que «las rutas de la app» y
 * «las rutas del bridge» eran el mismo conjunto. Al crecer la app con las 11 `/api/*` de dictado,
 * laboratorio, historial y ajustes, la afirmacion se volvio falsa — y como NADIE corria este
 * archivo (no estaba en ningun script npm), nadie lo vio: la prueba llevaba meses en rojo y la
 * opacidad A2A sin vigilar. Lo destapo la comprobacion de huerfanos de `verifica-gates.mjs`.
 *
 * RF-17 de la spec 010 («expondra exactamente tres rutas de servidor... y una prueba las
 * enumerara y exigira igualdad») habla del sistema que se despliega en la infra del cliente, y su
 * modelo es cada agente de hermes-os-a2a: un servicio propio cuya superficie entera son tres
 * rutas. Aqui el bridge vive dentro de la app de la fabrica, asi que el conjunto que RF-17 acota
 * es el del bridge. Se enumera igual: no se listan rutas prohibidas.
 */
const rutasDelBridge = (): string[] => [
  ...rutasDeServidor(join(raiz, 'src', 'app', 'a2a'), '/a2a'),
  ...rutasDeServidor(join(raiz, 'src', 'app', '.well-known'), '/.well-known'),
]

/**
 * El resto de la superficie de servidor de la app, DECLARADO una por una.
 *
 * Existe para no perder lo que la version vieja de la prueba si daba: que una ruta que nadie
 * previo caiga sola. Acotar la enumeracion al bridge sin esto habria dejado de cazar una ruta
 * nueva colgada en cualquier otro sitio — y renunciar a eso para poner la prueba en verde seria
 * debilitarla, que es justo lo que este arreglo no puede hacer.
 *
 * Una ruta nueva aqui NO es un fallo: es una decision que alguien tiene que tomar a la vista. Se
 * anade a esta lista en el mismo cambio que la crea, y ahi se pregunta si debe quedar detras del
 * mismo puerto que el bridge (RF-20: el puente no se publica fuera de la red interna del compose).
 */
const RUTAS_FUERA_DEL_BRIDGE = [
  // La Puerta A2A de Ágora (goal agora-a2a, laboratorio con datos ficticios). RF-20: misma app y mismo puerto; es OTRA
  // superficie A2A, no este bridge, y está CERRADA: 404 «no existe» sin AGORA_LABORATORIO=1 o si la petición no es
  // de esta máquina (Host localhost/127.0.0.1, sin X-Forwarded-For). Dentro: token ES256 por agente con kid y
  // card_sha256 fijados en su idCard (leído sin caché), jti de un solo uso, alcance por categoría y skill, topes con
  // 429 y Retry-After; lo ajeno responde igual que lo inexistente. Abrirla exige C3 + C4 firmados y doble firma.
  '/api/agora/a2a/[org]',
  '/api/ajustes',
  // Banco de motores (goal gradio-marca-turno25, solo datos sintéticos). RF-20: misma app y mismo puerto; no es una
  // superficie A2A y no se expone. Las dos dan 404 sin BANCO_LABORATORIO=1 y en producción aunque la variable esté
  // (falla cerrado, como /a2a en #210). `GET` lista las funciones y su esquema; `POST /<id>` valida con Zod (MIME en
  // lista cerrada, 4 MB por imagen, 8 MB por cuerpo) y corre un motor LOCAL: Tesseract por `motorPorProceso`, el
  // parser GS1 o el generador de peor caso. Nada sale de la máquina ni se guarda. Además, 404 si la petición no es
  // de esta máquina (Host local y x-forwarded-for loopback); quien falsea ambas cabeceras pasa: esa barrera es la
  // red. Exponerlo exige auth, límite de peticiones y C3 + C4.
  '/api/banco',
  '/api/banco/[id]',
  // Estudio documental (goal documental-a2a). RF-20: misma app y mismo puerto; es OTRA superficie A2A, no este bridge.
  // Solo localhost (Host local y sin X-Forwarded-For; si no, 403), credencial Bearer por huella (sin ella, 401),
  // ListTasks cerrado y sin flujo. La aprobación exige credencial de PERSONA (agente: 403) y la huella exacta.
  // Exponerla a un socio o a internet exige C3 + C4 firmados.
  '/api/documental/a2a',
  '/api/documental/a2a/.well-known/agent-card.json',
  '/api/documental/aprobacion',
  // Buzón de CFDI del despacho (spec 015). RF-20: misma app y mismo puerto; en el despacho la app no tiene salida
  // a internet (docker-compose.despacho.yml). Todas exigen sesión y ser miembro del despacho (`entra()`), las que
  // escriben, `Origin` del mismo sitio; RLS y disparadores deciden. NO pasan por `src/proxy.ts` a propósito: Next 16
  // corta ahí el cuerpo a 10 MB sin error. El documento no se guarda, solo su lectura; sin consentimiento, ni se lee.
  // `estatus` y `lista-49bis` llegaron con la enmienda del 2026-11-28 (fase 8b), igual que las demás: importan lo que el
  // despacho ya consultó o capturó del DOF, y ninguna llama al SAT ni al DOF (RF-32).
  '/api/buzon/cifras',
  '/api/buzon/consentimientos',
  '/api/buzon/documentos',
  '/api/buzon/documentos/[id]',
  '/api/buzon/estatus',
  '/api/buzon/exporta',
  '/api/buzon/horas',
  '/api/buzon/lista-49bis',
  '/api/buzon/lista-69b',
  '/api/buzon/pendientes',
  '/api/buzon/piloto',
  '/api/buzon/pymes',
  // Centro de mando por voz (goal centro-de-mando-voz). RF-20: misma app y mismo puerto. Las cinco exigen el Bearer
  // del dictado (DICTADO_MOVIL_TOKEN, comparado en tiempo constante) y validan con Zod. `transcribir` manda el audio
  // al demonio LOCAL (127.0.0.1) sin escribirlo a disco; `cerebro` solo saca TEXTO hacia OpenRouter, con el modelo
  // pineado por el routing y tope de gasto; `lee` es una lista cerrada de lecturas (agenda en espejo local, gasto);
  // `estado` da presencias, nunca valores; `voz` sintetiza con Piper local (voz de una lista cerrada). Ninguna
  // escribe fuera del laboratorio ni notifica a terceros.
  '/api/centro-de-mando/cerebro',
  '/api/centro-de-mando/estado',
  '/api/centro-de-mando/lee',
  '/api/centro-de-mando/transcribir',
  '/api/centro-de-mando/voz',
  // Portal del paciente (goal clinica-dental, laboratorio con datos sintéticos). RF-20: misma app y mismo puerto; no
  // es una superficie A2A y no se expone (gate humano con C3 + C4). Todas responden 503 o 404 sin CLINICA_LABORATORIO
  // (falla cerrado). `huecos` solo lee disponibilidad; `eventos` es una lista cerrada (Zod estricto), mismo origen y
  // límite por IP; `asistente`, mismo origen y 60/min por IP: solo sale TEXTO hacia OpenRouter, modelo pineado y tope
  // de gasto; `voz/*` usan el demonio LOCAL (el audio no sale), mismo origen y límite por IP; `baja/[token]` es la
  // baja de un clic (RFC 8058: POST con token, GET nunca da de baja); `telegram/[clinica]` es el webhook del bot
  // SIMULADO con secreto en tiempo constante; `reel/[clinica]` sirve el MP4 sintético; `laboratorio` mueve el reloj,
  // despacha y sella. Nada escribe fuera del laboratorio: los canales reales se niegan sin C3 + C4 firmados.
  '/api/clinica-dental/asistente',
  '/api/clinica-dental/baja/[token]',
  '/api/clinica-dental/eventos',
  '/api/clinica-dental/huecos',
  '/api/clinica-dental/laboratorio',
  '/api/clinica-dental/reel/[clinica]',
  '/api/clinica-dental/telegram/[clinica]',
  '/api/clinica-dental/voz/sintetizar',
  '/api/clinica-dental/voz/transcribir',
  '/api/contenido/video',
  // Crecimiento demostrado (goal crecimiento-demostrado, laboratorio con pymes sintéticas). RF-20: misma
  // app y mismo puerto. Es la pasarela del agente `crecimiento-demostrado`, OTRA superficie que no es este
  // bridge: local, 503 sin CRECIMIENTO_A2A_SECRETO y CRECIMIENTO_A2A_LLAVE (sin secreto por omisión),
  // token HMAC con la pyme y las skills, «ajeno» = «no existe», ListTasks cerrado. Solo lee: responde
  // preguntas y verifica derivaciones; no ejecuta nada. Exponerla a un partner o a internet es gate humano
  // con C3 + C4.
  '/api/crecimiento/a2a',
  '/api/crecimiento/a2a/.well-known/agent-card.json',
  '/api/dictado',
  '/api/dictado/movil',
  // Estudio de dashboards (goal estudio-dashboards, laboratorio Golfo Norte con datos ficticios). RF-20: misma app
  // y mismo puerto. No es una superficie A2A ni va detrás de este bridge: es la ruta del lienzo, 503 sin
  // ESTUDIO_LABORATORIO=1, y su acción que llama al modelo, 503 también sin OPENROUTER_API_KEY. Fila en
  // docs/REVISION-rutas-publicas.md; exponerla fuera del laboratorio exige sesión y C3.
  '/api/estudio-dashboards',
  '/api/etiquetas',
  // Fotos de etiquetas (recepción con foto y pieza suelta): misma puerta Bearer y mismo puerto que
  // `/api/etiquetas`; no van detrás del bridge ni se publican aparte (RF-20).
  '/api/etiquetas/fotos',
  '/api/etiquetas/fotos/[huella]',
  '/api/historial',
  '/api/laboratorio/datos',
  '/api/laboratorio/estado',
  '/api/laboratorio/muestra',
  '/api/laboratorio/sintetizar',
  '/api/laboratorio/sintetizar-flujo',
  '/api/laboratorio/transcribir',
  '/api/laboratorio/veredictos',
  // Landing pages (vista del panel del laboratorio). Misma app y mismo puerto. No es una superficie A2A ni va detrás
  // de este bridge: reenvía a la galería local de tools/landing-nicho, que escucha solo en 127.0.0.1, y en producción
  // da 503 mientras nadie declare LANDING_LABORATORIO_URL. Fila en docs/REVISION-rutas-publicas.md.
  '/api/landing-pages',
  '/api/landing-pages/[inquilino]/[id]',
  // El editor visual (PRP-014 fase 3): abrir y guardar una landing, y los archivos de su lienzo. Mismo reenvío y mismo
  // cierre: 503 sin LANDING_LABORATORIO_URL en producción.
  '/api/landing-pages/editor/[inquilino]/[id]',
  '/api/landing-pages/editor/[inquilino]/[id]/lienzo/[...archivo]',
  // Guardar una sección en la biblioteca del negocio (fase 4). Mismo reenvío y mismo cierre.
  '/api/landing-pages/editor/[inquilino]/[id]/biblioteca',
  // Revisar con el Supervisor y aprobar la huella de la versión actual (fase 5). Mismo reenvío y mismo cierre.
  '/api/landing-pages/editor/[inquilino]/[id]/revision',
  '/api/landing-pages/editor/[inquilino]/[id]/aprobacion',
  // Pedir al trío los textos de una sección (fase 6): el Orquestador, el Ejecutor con su llave y su tope, el Supervisor.
  '/api/landing-pages/editor/[inquilino]/[id]/reescritura',
  // Crear desde una plantilla y duplicar una landing (fase 7): la galería arma la página sin el trío y sin gasto.
  // Mismo reenvío y mismo cierre.
  '/api/landing-pages/plantilla',
  '/api/landing-pages/editor/[inquilino]/[id]/copia',
  // Los contactos del formulario (fase 8, tras la firma de C3 y AISIA): listar, exportar la hoja (queda en la bitácora)
  // y borrar a petición (deja constancia sin datos personales). Mismo reenvío y mismo cierre: 503 sin
  // LANDING_LABORATORIO_URL en producción. En el laboratorio son contactos de prueba.
  '/api/landing-pages/contactos/[inquilino]',
  '/api/landing-pages/contactos/[inquilino]/exporta',
  '/api/landing-pages/contactos/[inquilino]/[id]',
  // La publicación (fase 9, tras la revisión 2 del C3 y la AISIA de la publicación): dominios del negocio (alta y
  // verificación), lo publicado, la previa de una landing aprobada, publicar (la galería la vuelve a juzgar con el
  // Supervisor y exige la huella aprobada) y despublicar. Mismo reenvío y mismo cierre: 503 sin LANDING_LABORATORIO_URL
  // en producción. En el laboratorio se sirve en un Caddy local con certificados de prueba.
  '/api/landing-pages/publicacion/[inquilino]',
  '/api/landing-pages/publicacion/[inquilino]/dominios',
  '/api/landing-pages/publicacion/[inquilino]/dominios/[dominio]/verifica',
  '/api/landing-pages/publicacion/[inquilino]/[id]',
  '/api/landing-pages/publicacion/[inquilino]/[id]/previa',
  // Plano (spec 016, fase 9, RF-68): la prueba del laboratorio de una versión aprobada, sin la que no se publica. Mismo
  // reenvío con la sesión; la deja solo una persona del laboratorio. Fila en docs/REVISION-rutas-publicas.md.
  '/api/landing-pages/publicacion/[inquilino]/[id]/prueba',
  // Plano (spec 016, fase 1): quién soy, el laboratorio vacío que se reclama y las personas de un negocio con sus
  // permisos. Mismo reenvío con la sesión de la persona; fila en docs/REVISION-rutas-publicas.md.
  '/api/landing-pages/acceso',
  '/api/landing-pages/acceso/reclama',
  '/api/landing-pages/acceso/[inquilino]',
  // Plano (spec 016, fase 8): las credenciales de los agentes de un negocio y su bitácora (dar, solo el laboratorio;
  // revocar, él o quien aprueba en el negocio). Mismo reenvío con la sesión; un agente con credencial recibe 403 aquí.
  // Fila en docs/REVISION-rutas-publicas.md.
  '/api/landing-pages/agentes/[inquilino]',
  // Plano (spec 016, fase 2): dejar y cerrar un comentario por sección, y comparar dos versiones. Mismo reenvío con la
  // sesión de la persona; fila en docs/REVISION-rutas-publicas.md.
  '/api/landing-pages/editor/[inquilino]/[id]/comentarios',
  '/api/landing-pages/editor/[inquilino]/[id]/comentarios/[comentario]/cierre',
  '/api/landing-pages/editor/[inquilino]/[id]/compara/[a]/[b]',
  // Plano (spec 016, fase 3): la marca de un negocio y su ficha (lo que su marca no usa). Mismo reenvío con la sesión.
  '/api/landing-pages/marca/[inquilino]',
  // Plano (spec 016, fase 5): las fotos de un negocio (listar, subir con la declaración de quien sale en ella, ver una
  // variante). Mismo reenvío con la sesión; fila en docs/REVISION-rutas-publicas.md.
  '/api/landing-pages/imagenes/[inquilino]',
  '/api/landing-pages/imagenes/[inquilino]/[huella]/[ancho]',
  '/api/landing-pages/videos/[inquilino]/[landing]',
  '/api/landing-pages/videos/[inquilino]/[landing]/[video]/aprobacion',
  '/api/landing-pages/videos/[inquilino]/[landing]/[video]/[archivo]',
  // Plano (spec 016, fase 7b): los servicios externos del video de un negocio (ver; encender, apagar, fijar el tope).
  '/api/landing-pages/externos/[inquilino]',
  '/api/landing-pages/externos/[inquilino]/[servicio]',
  // Recepción (goal capa-arbrain, producto sintético). RF-20: misma app y mismo puerto. Solo LEE: devuelve la lectura
  // de solo conteos que declara la composición (enteros por clave y enlaces sin consulta), validada con `validaResumen`
  // de la capa antes de salir; ningún texto. Sin sesión en el laboratorio; en la realidad la lee el job del VPS con un
  // token de servicio de solo lectura (FUERA DEL HECHO §2 del spec). Declarada en el C3 de la capa (T-8, T-11).
  '/api/recepcion/resumen',
  // Reel del celular (PRP-007). RF-20: misma app y mismo puerto que las demás; todas exigen la sesión del
  // dueño (proxy + getUser) y las que escriben, `Origin` del mismo sitio; RLS por dueño; el video no sale
  // del servidor. Sin sesión: 401. No se publican fuera de la red del compose más que el resto de la app.
  '/api/reel/[id]',
  '/api/reel/[id]/ajustes',
  '/api/reel/[id]/archivo',
  '/api/reel/[id]/consentimientos',
  '/api/reel/[id]/decision',
  '/api/reel/proyectos',
  // Sistema integrado ISO (PRP-013): exporta la versión EXACTA de un documento a DOCX o PDF. Solo GET (no escribe),
  // exige sesión (proxy: 401 sin ella) y lee con la sesión de quien pide (RLS por organización); la huella del archivo
  // viaja en X-Huella. Misma app y mismo puerto que las demás (RF-20).
  '/api/sgi/documento/[version]',
  // Soporte SAP en LABORATORIO (PRP-008). RF-20: misma app y mismo puerto. Responde 404 sin
  // SOPORTE_SAP_LABORATORIO=1 (que `configura:deploy` rechaza en producción); estado sintético en memoria,
  // identidades de laboratorio, sin base y sin `service_role`. Exponerla es gate humano con C3 + C4.
  '/api/soporte-sap',
  // La mesa del experto de Soporte SAP (docs/goals/soporte-sap-experto.md). RF-20: misma app y mismo puerto. No existe
  // sin SOPORTE_SAP_LABORATORIO=1, sin la configuración de Access ni sin un JWT de Access válido (404); en lo alojado,
  // la imagen solo sirve la mesa y la ruta de arriba no existe. Sin base y sin `service_role`; C3 + AISIA revisión 11.
  '/api/mesa/soporte-sap',
  // Vendedor con IA en WhatsApp (goal ventas-ia-waba, fases 0-3 en laboratorio). RF-20: misma app y mismo
  // puerto. `webhook`, `flows` y `pagos` son las únicas que un tercero (Meta, el procesador) tendría que
  // alcanzar, y solo con el canal REAL: la app no lo arranca sin C3 + C4 firmados; en el laboratorio las
  // llaman simuladores locales. Todas verifican firma (X-Hub-Signature-256 / HMAC del procesador) antes de
  // leer el cuerpo. `panel`: Bearer por inquilino. `plataforma`: Bearer de quien opera, solo en el
  // laboratorio. `a2a/[dominio]`: la pasarela de `pedidos` y `atribucion`, OTRA superficie que no es este
  // bridge — local, 503 sin llave de firma, token con inquilino; exponerla a un partner o a internet es gate
  // humano con C3 + C4. `agencia` (modo agencia, spec 036, fase 8): Bearer por persona comparado en tiempo
  // constante, solo con VENTAS_WA_LABORATORIO=1 (503 sin él); lo no asignado responde «no existe» y cada acción
  // queda en la cadena del cliente. En producción la persona sale de la sesión de t25, no de un token.
  '/api/ventas-whatsapp/a2a/[dominio]',
  '/api/ventas-whatsapp/a2a/[dominio]/.well-known/agent-card.json',
  '/api/ventas-whatsapp/agencia',
  '/api/ventas-whatsapp/flows',
  '/api/ventas-whatsapp/pagos',
  '/api/ventas-whatsapp/panel',
  '/api/ventas-whatsapp/plataforma',
  '/api/ventas-whatsapp/webhook',
  // La vitrina de Soporte SAP (docs/VITRINA-SOPORTE-SAP.md). RF-20: misma app y mismo puerto. En Vercel, detrás de su
  // protección; NO enciende el laboratorio: firma cada petición (HMAC, ventana y una sola vez) y la pasa por un túnel
  // al portero de la máquina del laboratorio, que solo deja pasar /api/soporte-sap. Sin EN_VIVO_URL ni EN_VIVO_SECRETO
  // (fuera de Vercel) responden «apagado». `estado`: siempre 200, para que un laboratorio apagado no sea un error.
  '/api/vitrina/soporte-sap/en-vivo',
  '/api/vitrina/soporte-sap/en-vivo/estado',
]

const peticion = (cuerpo: unknown, cabeceras: Record<string, string> = {}): Request =>
  new Request('http://app:3000/a2a', { method: 'POST', headers: { 'content-type': 'application/json', [A2A_VERSION_HEADER]: A2A_PROTOCOL_VERSION, ...cabeceras }, body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo) })

const enviaDocumento = (base64: string, filename: string, mediaType: string, cabeceras: Record<string, string> = {}): Request =>
  peticion({ jsonrpc: '2.0', id: 1, method: 'SendMessage', params: { message: { messageId: crypto.randomUUID(), role: 'ROLE_USER', parts: [{ raw: base64, filename, mediaType }] } } }, cabeceras)

interface Rpc { result?: { task?: { status?: { state?: string; message?: { parts?: { text?: string }[] } }; artifacts?: { parts?: { data?: Record<string, unknown> }[] }[] } }; error?: { code: number; message: string } }
const rpc = async (r: Response): Promise<Rpc> => (await r.json()) as Rpc

// --- Opacidad ---------------------------------------------------------------------------------

test('la superficie A2A es EXACTAMENTE card, rpc y health (enumerada, no listada)', () => {
  assert.deepEqual(rutasDelBridge().sort(), [`/${AGENT_CARD_PATH}`, '/a2a', '/a2a/health'].sort())
})

test('ninguna ruta de servidor aparece fuera del bridge sin estar declarada (enumerada, no listada)', () => {
  const delBridge = new Set(rutasDelBridge())
  const fuera = rutasDeServidor(join(raiz, 'src', 'app')).filter((r) => !delBridge.has(r))
  assert.deepEqual(
    fuera.sort(),
    [...RUTAS_FUERA_DEL_BRIDGE].sort(),
    'aparecio o desaparecio una ruta de servidor: declarala en RUTAS_FUERA_DEL_BRIDGE y decide si debe compartir puerto con el bridge (RF-20)',
  )
})

test('/a2a/health no reporta nada del interior', async () => {
  assert.deepEqual(await (await healthGet()).json(), { status: 'ok' })
})

test('la Card se sirve con los tipos del SDK: version 1.0 declarada, dos skills, y sin nombres del interior', async () => {
  const card = (await (await cardGet()).json()) as { supportedInterfaces: { protocolVersion: string; url: string }[]; skills: { id: string }[]; securitySchemes: Record<string, unknown> }
  assert.equal(card.supportedInterfaces[0].protocolVersion, A2A_PROTOCOL_VERSION)
  assert.equal(card.supportedInterfaces[0].url, 'http://app:3000/a2a')
  assert.deepEqual(card.skills.map((s) => s.id), ['extraccion-documental', 'lectura-de-comprobante-xml'])
  const texto = JSON.stringify(card).toLowerCase()
  for (const interior of ['tesseract', 'supabase', 'ollama', 'vllm', 'mistral', 'stack', 'localhost', '127.0.0.1', '8080']) assert.ok(!texto.includes(interior), `la Card menciona "${interior}"`)
})

// --- Protocolo --------------------------------------------------------------------------------

test('sin cabecera A2A-Version el SDK asume 0.3 y la rechaza con razon legible; la respuesta lleva el content-type del SDK', async () => {
  const r = await rpcPost(peticion({ jsonrpc: '2.0', id: 7, method: 'SendMessage', params: {} }, { [A2A_VERSION_HEADER]: '' }))
  assert.equal(r.headers.get('content-type'), A2A_CONTENT_TYPE)
  const cuerpo = await rpc(r)
  assert.ok(cuerpo.error, 'se esperaba un error JSON-RPC')
  assert.match(cuerpo.error!.message, /version/i)
})

test('cuerpo que no es JSON y JSON que no es objeto: error JSON-RPC, nunca 500 crudo', async () => {
  assert.equal((await rpc(await rpcPost(peticion('esto no es json')))).error?.code, -32700)
  assert.equal((await rpc(await rpcPost(peticion([1, 2])))).error?.code, -32600)
})

test('con A2A_API_KEY configurada, sin la cabecera es 401; con ella pasa', async () => {
  process.env.A2A_API_KEY = 'clave-de-prueba'
  try {
    const sin = await rpcPost(peticion({ jsonrpc: '2.0', id: 1, method: 'SendMessage', params: {} }))
    assert.equal(sin.status, 401)
    const card = (await (await cardGet()).json()) as { securityRequirements: unknown[] }
    assert.equal(card.securityRequirements.length, 1, 'la Card declara la clave cuando se exige')
    const con = await rpcPost(peticion({ jsonrpc: '2.0', id: 1, method: 'SendMessage', params: {} }, { 'X-API-Key': 'clave-de-prueba' }))
    assert.equal(con.status, 200)
    const casi = await rpcPost(peticion({ jsonrpc: '2.0', id: 1, method: 'SendMessage', params: {} }, { 'X-API-Key': 'clave-de-pruebA' }))
    assert.equal(casi.status, 401, 'misma longitud, un caracter distinto')
  } finally {
    delete process.env.A2A_API_KEY
  }
})

test('en PRODUCCION sin clave el puente esta apagado: rpc y Card responden 503 (revision C3 del 2026-10-02)', async () => {
  const entorno = process.env as Record<string, string | undefined>
  const antes = entorno['NODE_ENV']
  entorno['NODE_ENV'] = 'production'
  try {
    const rpcApagado = await rpcPost(peticion({ jsonrpc: '2.0', id: 1, method: 'SendMessage', params: {} }))
    assert.equal(rpcApagado.status, 503)
    assert.equal((await rpc(rpcApagado)).error?.message, 'puente A2A apagado')
    assert.equal((await cardGet()).status, 503, 'no se anuncia un agente que no atiende')
    entorno['A2A_API_KEY'] = 'clave-de-prueba'
    assert.equal((await rpcPost(peticion({ jsonrpc: '2.0', id: 1, method: 'SendMessage', params: {} }))).status, 401, 'con clave vuelve a exigirla')
    assert.equal((await cardGet()).status, 200)
  } finally {
    entorno['NODE_ENV'] = antes
    delete entorno['A2A_API_KEY']
  }
})

// --- Fail-safe: apagando la capacidad y con entrada corrupta ------------------------------------

test('capacidad CAIDA: Task fallida con razon en espanol, sin URL, sin codigo de red ni stack', async () => {
  process.env.EXTRACTOR_SERVICIO_URL = 'http://127.0.0.1:9'
  try {
    const cuerpo = await rpc(await rpcPost(enviaDocumento(Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]).toString('base64'), 'x.png', 'image/png')))
    assert.equal(cuerpo.error, undefined, JSON.stringify(cuerpo.error))
    assert.equal(cuerpo.result?.task?.status?.state, 'TASK_STATE_FAILED')
    const razon = cuerpo.result?.task?.status?.message?.parts?.[0]?.text ?? ''
    assert.match(razon, /no esta disponible/)
    for (const interior of ['127.0.0.1', 'ECONNREFUSED', 'fetch', 'at ', 'http']) assert.ok(!razon.includes(interior), `la razon filtra "${interior}"`)
  } finally {
    process.env.EXTRACTOR_SERVICIO_URL = SERVICIO
  }
})

test('entrada CORRUPTA: sin documento en la peticion, o bytes que no son nada, Task fallida con razon', async () => {
  process.env.EXTRACTOR_SERVICIO_URL = SERVICIO
  const sinParte = await rpc(await rpcPost(peticion({ jsonrpc: '2.0', id: 2, method: 'SendMessage', params: { message: { messageId: 'm1', role: 'ROLE_USER', parts: [{ text: 'hola' }] } } })))
  assert.equal(sinParte.result?.task?.status?.state, 'TASK_STATE_FAILED')
  assert.match(sinParte.result?.task?.status?.message?.parts?.[0]?.text ?? '', /ningun documento/)
  const basura = await rpc(await rpcPost(enviaDocumento(Buffer.from('basura').toString('base64'), 'x.bin', 'application/octet-stream')))
  assert.equal(basura.result?.task?.status?.state, 'TASK_STATE_FAILED', JSON.stringify(basura))
  assert.match(basura.result?.task?.status?.message?.parts?.[0]?.text ?? '', /no es un PDF|no se pudo leer|no esta disponible/)
})

// --- Camino feliz contra el servicio REAL --------------------------------------------------------

test('SERVICIO: camino feliz: un escaneo sintetico vuelve COMPLETADO con confianza, evidencia y revisionHumana por campo, y selloVerificado=false', async () => {
  process.env.EXTRACTOR_SERVICIO_URL = SERVICIO
  const ruta = join(raiz, 'tools', 'extractor-documental', 'corpus', 'factura-escaneada-1.png')
  assert.ok(existsSync(ruta), 'falta el corpus sintetico: python3 medicion/genera-corpus.py')
  const cuerpo = await rpc(await rpcPost(enviaDocumento(readFileSync(ruta).toString('base64'), 'factura-escaneada-1.png', 'image/png')))
  assert.equal(cuerpo.error, undefined, JSON.stringify(cuerpo.error))
  assert.equal(cuerpo.result?.task?.status?.state, 'TASK_STATE_COMPLETED', `el servicio OCR en ${SERVICIO} tiene que estar corriendo: ${JSON.stringify(cuerpo.result?.task?.status)}`)
  const datos = cuerpo.result?.task?.artifacts?.[0]?.parts?.[0]?.data as { campos: { clave: string; confianza: number; evidencia: string; revisionHumana: boolean }[]; selloVerificado: boolean; clase: string; tiempos: { motor: number } }
  assert.ok(datos.campos.length > 0)
  for (const c of datos.campos) {
    assert.equal(typeof c.confianza, 'number')
    assert.ok(['codigo', 'exacto', 'corroboracion', 'checksum', 'motor'].includes(c.evidencia))
    assert.equal(typeof c.revisionHumana, 'boolean')
  }
  assert.equal(datos.selloVerificado, false)
  assert.equal(datos.clase, 'factura')
  assert.ok(datos.tiempos.motor > 0, 'los tiempos por etapa viajan')
  console.log(`  campos ${datos.campos.length} · a revision ${datos.campos.filter((c) => c.revisionHumana).length} · motor ${datos.tiempos.motor} ms`)
})

test('SERVICIO: un XML como texto va por la skill de comprobante: exacto, sin region, selloVerificado=false', async () => {
  process.env.EXTRACTOR_SERVICIO_URL = SERVICIO
  const xml = readFileSync(join(raiz, 'tools', 'extractor-documental', 'pruebas', 'fixtures', 'cfdi-40-ingreso.xml'), 'utf8')
  const cuerpo = await rpc(await rpcPost(peticion({ jsonrpc: '2.0', id: 3, method: 'SendMessage', params: { message: { messageId: 'm2', role: 'ROLE_USER', parts: [{ text: xml, filename: 'f.xml', mediaType: 'application/xml' }] } } })))
  assert.equal(cuerpo.result?.task?.status?.state, 'TASK_STATE_COMPLETED', JSON.stringify(cuerpo.result?.task?.status))
  const datos = cuerpo.result?.task?.artifacts?.[0]?.parts?.[0]?.data as { ruta: string; campos: { evidencia: string }[]; selloVerificado: boolean }
  assert.equal(datos.ruta, 'xml')
  assert.ok(datos.campos.every((c) => c.evidencia === 'exacto'))
  assert.equal(datos.selloVerificado, false)
})

// --- Regresion de la revision de opacidad (2026-09-13) ------------------------------------------

const INTERIOR = ['tesseract', 'ollama', 'vllm', 'mistral', 'supabase', '127.0.0.1', 'localhost', '8080', '8081', 'ECONNREFUSED', 'node_modules', '/home/', '.ts:', 'Cannot read', 'must be of type', 'ZONAS_MX', 'codigo 2']
const sinInterior = (texto: string, donde: string): void => { for (const i of INTERIOR) assert.ok(!texto.includes(i), `${donde} filtra "${i}": ${texto.slice(0, 200)}`) }

test('los -32603 que fabrica el SDK dentro de handle() salen genericos y sin `data`', async () => {
  for (const cuerpo of [
    { jsonrpc: '2.0', id: 1, method: 'GetExtendedAgentCard', params: {} },
    { jsonrpc: '2.0', id: 2, method: 'SendMessage', params: { message: { messageId: 'm', role: 'ROLE_USER', parts: [null] } } },
    { jsonrpc: '2.0', id: 3, method: 'SendMessage', params: { message: { messageId: 'm', role: 'ROLE_USER', parts: [{ raw: 123 }] } } },
  ]) {
    const r = await rpc(await rpcPost(peticion(cuerpo)))
    const texto = JSON.stringify(r)
    sinInterior(texto, `respuesta a ${cuerpo.method}`)
    if (r.error?.code === -32603) assert.equal(r.error.message, 'fallo interno del puente')
    assert.ok(!('data' in (r.error ?? {})), 'sin `data` en el error')
  }
})

test('ListTasks no existe en este agente; una Task vuelve SIN history (el documento no se eco)', async () => {
  const lista = await rpc(await rpcPost(peticion({ jsonrpc: '2.0', id: 4, method: 'ListTasks', params: {} })))
  assert.equal(lista.error?.code, -32601)
  process.env.EXTRACTOR_SERVICIO_URL = 'http://127.0.0.1:9'
  try {
    const r = (await (await rpcPost(enviaDocumento(Buffer.from('x'.repeat(5000)).toString('base64'), 'x.png', 'image/png'))).json()) as { result: { task: { history: unknown[] } } }
    assert.deepEqual(r.result.task.history, [])
  } finally {
    process.env.EXTRACTOR_SERVICIO_URL = SERVICIO
  }
})

test('el motivo del servicio OCR NUNCA sale crudo: catalogo cerrado por prefijo', async () => {
  assert.equal(motivoPublico('los bytes no son PDF, imagen ni XML', 'ninguna'), 'el documento no es un PDF, una imagen ni un XML')
  assert.equal(motivoPublico('fallo al leer: el proceso local salio con codigo 2 — extractor: zonas por defecto (ZONAS_MX)', 'ninguna'), 'no se pudo leer el documento')
  assert.equal(motivoPublico('imagen image/png al motor; avisos: motor de respaldo: fetch failed http://127.0.0.1:11434', 'motor'), 'imagen leida por el motor')
  const documento = { documentoId: 'x', nombre: 'x', ruta: 'motor', motivo: 'motor tesseract fallo: spawn ENOENT /usr/bin/tesseract; ollama en http://127.0.0.1:11434 ECONNREFUSED', paginas: 1, campos: [], evidencia: { codigo: 0, exacto: 0, corroboracion: 0, checksum: 0, motor: 0 }, revisionHumana: 0, estructura: { clase: 'x', sinClase: true, campos: {}, faltantes: [], noPrevistos: [] }, identificadoresInvalidos: [], tiempos: { codigos: 0, motor: 1, respaldo: 0, total: 1 } }
  const pedirFalso = (async () => new Response(JSON.stringify({ documento }), { status: 200 })) as unknown as typeof fetch
  const resultado = await extraeConElServicio({ bytes: new Uint8Array([1]), nombre: 'x.png', tipoMime: 'image/png' }, pedirFalso)
  sinInterior(JSON.stringify(resultado), 'resultado con motivo hostil')
  assert.equal(resultado.motivo, 'documento leido')
})

test('cabecera de version enorme no se eco entera; mediaType raro es «no admitido», no «caida»', async () => {
  const r = await rpc(await rpcPost(peticion({ jsonrpc: '2.0', id: 5, method: 'SendMessage', params: {} }, { [A2A_VERSION_HEADER]: 'x'.repeat(2000) })))
  assert.ok((r.error?.message.length ?? 0) < 200, `mensaje de ${r.error?.message.length} caracteres`)
  await assert.rejects(extraeConElServicio({ bytes: new Uint8Array([1]), nombre: 'x', tipoMime: 'image/png\r\nX-Evil: 1' }), /no admitido/)
})

test('el almacen de tareas es efimero: sin history, con tope y con caducidad', async () => {
  let t = 0
  const almacen = new AlmacenDeTareasEfimero(2, 100, () => t)
  const tarea = (id: string) => ({ id, contextId: 'c', status: undefined, artifacts: [], history: [{ messageId: 'm', contextId: 'c', taskId: id, role: 1, parts: [], metadata: undefined, extensions: [], referenceTaskIds: [] }], metadata: undefined })
  await almacen.save(tarea('a'))
  assert.deepEqual((await almacen.load('a'))?.history, [])
  await almacen.save(tarea('b'))
  await almacen.save(tarea('c'))
  assert.equal(almacen.tamano, 2, 'tope de 2')
  assert.equal(await almacen.load('a'), undefined, 'la mas vieja se fue')
  t = 101
  assert.equal(await almacen.load('b'), undefined, 'caducada')
  assert.deepEqual((await almacen.list()).tasks, [])
})

test('estudio documental: fuera de localhost 403, sin credencial o con una inventada 401 (superficie aparte del bridge)', async () => {
  const pide = (host: string, auth?: string, cuerpo: unknown = { jsonrpc: '2.0', id: 1, method: 'GetTask', params: { id: 'tarea-000' } }) =>
    atiendeDocumental(new Request(`http://${host}/api/documental/a2a`, { method: 'POST', headers: { host, 'content-type': 'application/json', [A2A_VERSION_HEADER]: A2A_PROTOCOL_VERSION, ...(auth ? { authorization: `Bearer ${auth}` } : {}) }, body: JSON.stringify(cuerpo) }))
  process.env.DOCUMENTAL_CARPETA = join(dirname(fileURLToPath(import.meta.url)), '..', '.documental-prueba-inexistente')
  assert.equal((await pide('app.ejemplo.com')).status, 403, 'solo localhost')
  const reenviada = await atiendeDocumental(new Request('http://localhost:3000/api/documental/a2a', { method: 'POST', headers: { host: 'localhost:3000', 'x-forwarded-for': '203.0.113.9', 'content-type': 'application/json' }, body: '{}' }))
  assert.equal(reenviada.status, 403, 'un X-Forwarded-For de fuera no pasa')
  assert.equal((await pide('localhost:3000')).status, 401, 'sin credencial')
  assert.equal((await pide('localhost:3000', 'doc_ag_inventado')).status, 401, 'credencial que no existe')
})

test('estudio documental: el revisor de estilo lee `mx-guion-documental` del conocimiento fijado y juzga lo que la frase agrega', async () => {
  const { cargaRevisor, VERSION_DEL_ESTILO } = await import('./documental/estilo.ts')
  const { version } = await import('../tools/conocimiento/dist/index.js')
  assert.equal(version, VERSION_DEL_ESTILO, 'el conocimiento subió y el estudio no: subir el pin es una decisión, con su diff')
  const revisa = cargaRevisor()
  assert.equal(revisa('Fue la mayor pérdida de su historia.', 'En 2004 perdió 174 millones de libras.')?.regla, 'Superlativo o récord')
  assert.equal(revisa('Fue la mayor pérdida de su historia.', 'Según la empresa, fue la mayor pérdida de su historia.'), null, 'si el hecho lo dice, no es un añadido')
})

test('estudio documental: el guion que espera ediciones lo edita solo una PERSONA, y solo lo pendiente', async () => {
  // Mismo almacén que la prueba anterior (el del estudio se crea una vez); sin trabajador real: produciría y gastaría.
  const raizPrueba = join(dirname(fileURLToPath(import.meta.url)), '..', '.documental-prueba-inexistente')
  process.env.DOCUMENTAL_SIN_TRABAJADOR = '1'
  const a = creaAlmacen(join(raizPrueba, 'a2a'))
  try {
    const persona = await a.creaCredencial('laboratorio', 'persona')
    const agente = await a.creaCredencial('bot', 'agente')
    const id = 'tarea-persona-0001'
    await a.creaTarea(id, 'ctx-persona', { tema: 'Prueba de ediciones del guion', idioma: 'es', minutos: 10, topeUsd: 1 }, 'bot')
    await a.estado(id, 'working', 'en curso')
    await a.estado(id, 'input-required', 'espera a una persona', { espera: 'ediciones', artefactos: { vuelta: 1, pendientes: [{ donde: 'f025', texto: 'Fue el peor año.', detalle: 'superlativo', hechos: ['h1'] }] } })
    const rpc = async (secreto: string, method: string, params: unknown) => (await (await atiendeDocumental(new Request('http://localhost:3000/api/documental/a2a', {
      method: 'POST', headers: { host: 'localhost:3000', 'content-type': 'application/json', [A2A_VERSION_HEADER]: A2A_PROTOCOL_VERSION, authorization: `Bearer ${secreto}` },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    }))).json()) as { result?: { task?: { status: { state: string }; artifacts?: Array<{ name: string }> }; status?: { state: string }; artifacts?: Array<{ name: string }> } }
    const edita = (secreto: string, ediciones: unknown) => rpc(secreto, 'SendMessage', { message: { messageId: crypto.randomUUID(), contextId: 'ctx-persona', taskId: id, role: 'ROLE_USER', parts: [{ data: { ediciones } }] } })
    const vista = await rpc(agente.secreto, 'GetTask', { id })
    assert.deepEqual((vista.result?.task ?? vista.result)?.artifacts?.map((x) => x.name), ['pendientes'], 'la tarea enseña lo pendiente')
    await edita(agente.secreto, [{ donde: 'f025', texto: 'Fue un año de pérdidas.' }])
    assert.equal((await a.lee(id))?.estado, 'input-required', 'un agente no edita el guion')
    await edita(persona.secreto, [{ donde: 'f001', texto: 'Otra cosa.' }])
    assert.equal((await a.lee(id))?.estado, 'input-required', 'fuera de lo pendiente no se edita')
    assert.ok(!existsSync(join(a.carpetaDe(id), 'ediciones-1.json')))
    await edita(persona.secreto, [{ donde: 'f025', texto: 'Fue un año de pérdidas.' }])
    assert.equal((await a.lee(id))?.estado, 'working', 'la persona responde y el estudio sigue')
    const guardado = JSON.parse(readFileSync(join(a.carpetaDe(id), 'ediciones-1.json'), 'utf8')) as { quien: string; ediciones: Array<{ donde: string }> }
    assert.deepEqual([guardado.quien, guardado.ediciones.map((x) => x.donde)], ['laboratorio', ['f025']])
  } finally {
    rmSync(raizPrueba, { recursive: true, force: true })
    delete process.env.DOCUMENTAL_SIN_TRABAJADOR
  }
})
