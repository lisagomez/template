# PRP-015: Plano — landings y su video, agent-first

> **Estado**: **COMPLETADO EN EL LABORATORIO** (2026-11-14). Aprobado el 2026-11-12; las 10 fases están cerradas, con
> `npm run validate` en verde y el recorrido de punta a punta 65 de 65. Abierto: el criterio de los 10 minutos con una
> persona (TAR-34), que mide el laboratorio, y lo anotado en «Visto al validarlo» de la fase 10. Ninguna persona real de
> un cliente entra antes del gate humano de apertura; publicar con formulario espera el aviso vigente.
> **Fecha**: 2026-11-11
> **Proyecto**: template · rama `landing/plano-spec` (sobre `main` @ c02a210, con el PRP-014 ya mergeado en #300)
> **Spec**: `.claude/specs/016-plano-landings-agent-first/spec.md`, aprobada por el laboratorio el 2026-11-11 con ocho
> dudas abiertas. Cierra el QUÉ, los 69 requisitos (89 desde el 2026-11-13: RF-70, el permiso de quien sale en una foto, del 2026-11-12; RF-71 a RF-85, el video de hasta 30 s con voz, hecho en ocho estaciones y con servicios externos por cliente; RF-86 a RF-89, quién los enciende y su tope) y el fuera de alcance; este PRP no los reescribe.
> **CDC aplicable**: **sí**. Plano cambia comportamiento de agentes en cinco puntos (ver «Gobernanza» → C1): un chequeo
> nuevo del Supervisor para páginas, un juego de reglas del Supervisor para videos, un agente nuevo que escribe el
> tratamiento y la composición del video (prompt y clase de ruteo nuevos), la superficie MCP que leen los agentes de
> fuera y, si el laboratorio lo pide, el modo «libertad total». Cada uno lleva su propuesta de CDC en la fase que lo
> construye, con el diff y la capa A, y no se cierra la fase sin la firma.

---

## Objetivo

Que de un brief de un cliente salga, sin que nadie toque nada, un borrador de su landing y su video revisados por el
Supervisor, y que una persona del laboratorio o del cliente, con su cuenta y viendo solo lo suyo, los ajuste, los
revise y los apruebe. Un agente, sea el del trío o uno conectado por MCP o CLI, llega hasta el borrador y nunca aprueba,
publica ni difunde. Todo se construye y se prueba **en el laboratorio**.

## Por Qué

| Problema | Solución |
|----------|----------|
| El editor del PRP-014 solo funciona en el laboratorio: sin sesiones, autor fijo «el laboratorio», revisión en memoria y roles sin efecto | Sesión en el panel, almacén en la base con RLS, revisión guardada y roles que deciden quién aprueba, publica y ve contactos |
| La persona construye cada landing aunque el trío ya sepa generarlas | Flujo agent-first: brief → borrador revisado → persona ajusta y aprueba |
| No hay video, y el oficio de video del template (pymes-marketing, reel) es 9:16 corto y sin agente | Video 9:16 y 16:9 con HyperFrames en local, compuesto por un agente con el oficio de god-animation, juzgado por el Supervisor |
| Solo el laboratorio opera el trío | MCP y CLI con credencial por cliente, revocable y con bitácora, con los mismos permisos y topes que la pantalla |

**Valor de negocio**: Turno 25 (y después cada cliente) recibe su landing y su video listos para decidir, y la persona
del cliente los aprueba en menos de 10 minutos sin conocimientos técnicos.

## Qué

Resumen de la spec (los requisitos EARS y el fuera de alcance son los de la spec):

- **Cuentas y aislamiento** (RF-1 a RF-6): sesión obligatoria, cada cliente ve solo lo suyo, lo ajeno «no existe», roles
  que aprueban y publican, revisión que sobrevive a un reinicio.
- **El agente genera, la persona decide** (RF-7 a RF-18): brief → borrador → Supervisor → corrección hasta el máximo de
  intentos → persona. Promesas solo de la lista, cifras y testimonios sin fuente POR CONFIRMAR, autoría registrada, tope
  de gasto por cliente. Ningún agente aprueba, publica ni difunde.
- **Edición, historial y comentarios** (RF-19 a RF-28), **marca y lo prohibido** (RF-29 a RF-33), **IA por sección**
  (RF-34 a RF-36), **imágenes propias** (RF-37 a RF-41).
- **Video** (RF-42 a RF-57): 9:16 y 16:9 en la máquina de la fábrica, sin datos de visitantes, marca de borrador hasta
  aprobarse, tratamiento guardado, hoja de cuadros, mismo video para lo mismo, otra idea sin perder la anterior, logo
  sin redibujar y tope de destellos; de hasta 30 s con la voz de su guion, en ocho estaciones (RF-71 a RF-85, 2026-11-13).
- **MCP y CLI** (RF-58 a RF-63), **datos de visitantes** (RF-64 a RF-67), **publicación probada en el laboratorio**
  (RF-68, RF-69).

### Criterios de Éxito
- [ ] Cada RF tiene una prueba automática en verde. El aislamiento (RF-2, RF-3, RF-37, RF-61) se prueba con dos clientes
      sintéticos y la base con sus políticas reales (PGlite actuando como cada rol, como en el PRP-014).
- [ ] Demo agent-first sin que nadie toque nada: del brief de Turno 25 sale un borrador revisado por el Supervisor y un
      video 9:16 y otro 16:9, marcados como borrador y con su tratamiento y su hoja de cuadros.
- [ ] Demo por MCP y por CLI: el mismo flujo conducido por un agente conectado; sus intentos de aprobar, publicar o
      difundir se rechazan y quedan en la bitácora.
- [ ] Ningún dato de un visitante aparece en una llamada al modelo, en una composición ni en un cuadro de video (siembra
      con un marcador único en `lp_contacto`).
- [ ] Ningún render sale a la red: HyperFrames corre con la telemetría apagada y en un espacio de red sin salida, y una
      prueba lo demuestra.
- [ ] Una persona sin conocimientos técnicos ajusta y aprueba un borrador de Turno 25 en menos de 10 minutos, medido por
      el laboratorio.
- [ ] Las firmas de la sección «Gobernanza» están en su lugar antes de usar datos reales, y `npm run validate` en verde.

### Comportamiento Esperado (Happy Path)
1. Una persona de Turno 25 entra con su cuenta y llena el **brief** (qué ofrece, a quién, qué objeciones oye, qué
   prueba tiene y de dónde sale).
2. El trío genera el borrador; el Supervisor lo juzga; si lo rechaza, el agente corrige con los hallazgos hasta tres
   veces (duda abierta: se propone 3, que es el `INTENTOS_MAX_DEFAULT` del trío). Lo que no tiene fuente queda POR
   CONFIRMAR.
3. Con el borrador aprobado por el Supervisor, el agente de video escribe un tratamiento (idea, motivo, ideas
   descartadas) y la composición; HyperFrames la rinde en local en 9:16 y 16:9 con la marca de borrador; el Supervisor
   de video la juzga por sus cuadros.
4. La persona ve la landing en el lienzo, comenta, ajusta textos, imágenes y orden, compara versiones y aprueba. Mira el
   video por su hoja de cuadros, pide «otra idea» si no le gusta y aprueba el que sí.
5. Una persona del laboratorio prueba la versión aprobada en la vista de laboratorio y la marca como probada; la
   persona con el rol que publica la publica en el dominio, con las tres reglas del 2026-11-10.

---

## Contexto

### Lo que ya existe (mapeado el 2026-11-11 en `main` @ c02a210)

| Pieza | Dónde | Estado para Plano |
|---|---|---|
| Editor: parches, versiones (`vuelveA` y `compara` ya existen), ajustes, sección libre, biblioteca, plantillas, reescritura | `tools/landing-nicho/src/editor/` | Se reusa. `compara` no tiene pantalla todavía |
| Almacén: puerto con adaptador de archivo (el que usa la app) y de Supabase (solo en pruebas) | `tools/landing-nicho/src/almacen/` | Fase 1 conecta el de Supabase con la sesión |
| Galería del laboratorio: servicios del editor, revisión, reescritura, contactos, publicación | `tools/landing-nicho/servicios/` (`creaPanel`, `127.0.0.1:4780`) | Autor fijo `AUTOR_LABORATORIO`, revisión en un `Map` en memoria: por eso se pierde al reiniciar |
| La app reenvía cada ruta de landings a la galería; en producción, 503 | `src/features/landing-pages/services/servidor/laboratorio.ts` | Sin sesión. `src/proxy.ts` no incluye `/landing-pages` |
| Sesión del usuario (401 sin usuario, 403 con otro Origin) | `src/lib/supabase/sesion.ts` (`conSesion`), login en `src/app/(auth)` | La usan reel, buzón y sgi; landings no |
| Base: `lp_inquilino`, `lp_membresia` (`dueno`/`editor`, sin efecto), `lp_landing`, `lp_version`, `lp_bloque_guardado`, `lp_aprobacion`, contactos y publicación | `supabase/migrations/20261109…` a `20261110200000…` | Aplicadas a mano. Cualquier miembro aprueba y lee contactos |
| Marca: colores, tipografías, radio, reglas duras, promesas, `prohibido`, `voz.nuncaUsa`, `privacidad.vigente` | `tools/landing-nicho/src/contratos.ts`, `src/marca.ts`, `corpus/*.json` | Sin escala de espacios en la marca. El contraste se calcula pero no filtra lo que se ofrece. **Ningún chequeo lee `prohibido`** |
| Supervisor: 28 reglas (27 de código, `tono_de_marca` inactiva) | `tools/landing-nicho/reglas/landing.json`, `src/chequeos/`, motor en `tools/trio/src/supervisor/` | Se reusa; un chequeo nuevo es CDC |
| Trío con ciclo de corrección (`INTENTOS_MAX_DEFAULT = 3`, escala a persona) | `tools/trio/src/orquestador/orquestador.ts`, `src/contrato.ts` | Cubre RF-9 a RF-11 |
| Gasto: `LibroDeGasto` con topes por tarea, inquilino, total y ventana; coste `null` sin uso | `tools/trio/src/ejecutor/gasto.ts`, `TOPES_CORRIDA` | Topes fijos; Fase 4 los hace por cliente |
| Identidad de agentes A2A: token HMAC con inquilino y habilidades, 1 h | `tools/trio/src/a2a/servicio.ts`, `laboratorio.ts` | **No hay revocación**. No hay servidor MCP ni CLI de landings |
| Imágenes: firma del archivo (JPEG, PNG, WebP; SVG rechazado) y limpieza de EXIF y GPS con `sharp` | `tools/etiquetas-gs1/src/fotos.ts`, `imagenes.ts` | Se reusa la idea y `sharp` (ya en la raíz). Landings no suben imágenes hoy |
| Video por código: escena, cuadro SVG, hoja de cuadros, sonido sintetizado; render con Chromium + ffmpeg con la red bloqueada | `tools/pymes-marketing/src/video/`, `src/features/estudio-pymes/services/servidor/render-video.ts` | Solo 9:16, 3 a 8 s. Sin 16:9 ni detector de destellos |
| Hoja de cuadros por ffmpeg | `tools/reel/src/node/ffmpeg.ts` (`hojaDeCuadros`) | Se reusa el patrón |
| Gate de captura real y de publicación real | `LANDINGS_CAPTURA_REAL`, `LANDINGS_PUBLICACION_REAL`, `revisaPublicacion` | Se conservan. **No existe** «probada en el laboratorio» |

### HyperFrames (verificado el 2026-11-11)
- Licencia **Apache-2.0** (`LICENSE` de `heygen-com/hyperframes`), paquete npm `hyperframes` 0.9.34 con procedencia SLSA,
  24,9 MB. Publica casi a diario: se fija **exacto** y se sube con su propio CDC, como el SDK de A2A.
- Promete render **determinista** («same input, same frames, same output»). Requiere Node 22+ (hay 24) y FFmpeg (hay 6.1.1).
- **Telemetría encendida por defecto** (PostHog). Se apaga con `HYPERFRAMES_NO_TELEMETRY=1` y `DO_NOT_TRACK=1`, y además
  el render corre sin red: la variable sola no basta como garantía.
- El CLI también renderiza en la nube, comparte y baja bloques de un registro: **nada de eso se usa**. Si se quiere un
  bloque del registro, se copia fijado con su aviso de licencia, nunca se baja al rendir.
- Baja su navegador con `@puppeteer/browsers`: el navegador se provee antes, fijado por huella, y el render no baja nada.

### god-animation (revisada el 2026-11-11)
La misma versión del triaje del 2026-09-26 (10/10 huellas). Sin licencia: **entran sus ideas, no su texto ni sus
scripts**. Lo que aterriza aquí: la biblia antes del código (el tratamiento), la lista de lo prohibido, «no te quedes
con tu primera idea» (las ideas descartadas), ver con ojos (la hoja de cuadros y un Supervisor aparte), el sonido en el
mismo reloj que la imagen, el determinismo y la respiración (texto quieto, pocos destellos). La medición de sincronía se
reescribe y se calibra: en el triaje su versión tenía un sesgo de −80 a −115 ms.

### Arquitectura Propuesta
```
src/features/landing-pages/            # la app: sesión, pantallas y rutas (ya existe)
├── components/plano/                  # brief, comentarios, comparar versiones, imágenes, video, credenciales
└── services/servidor/                 # rutas con conSesion; a la galería con un token de servidor (inquilino + persona)
tools/landing-nicho/
├── src/almacen/                       # + revisiones, comentarios, imágenes, videos, credenciales, bitácora de agentes
├── src/plano/                         # núcleo puro: brief → pedido, permisos por rol, reglas del agente
├── src/imagenes/                      # firma, limpieza de metadatos, variantes por peso, texto alternativo propuesto
└── servicios/                         # la galería: revisión persistida, cola del Supervisor, agente de video
tools/plano-video/                     # NUEVO: HyperFrames fijado exacto, render aislado, hoja, destellos, sincronía
├── src/composicion.ts                 # contrato de la composición: solo marca, textos de la versión, imágenes y logo del cliente
├── src/render.ts                      # HyperFrames sin red ni telemetría, 9:16 y 16:9, marca de borrador
├── src/revision/                      # reglas del Supervisor de video (destellos, texto quieto, prohibido, logo, zona segura)
└── pruebas/
tools/plano-mcp/                       # NUEVO: servidor MCP y CLI `plano`, los dos sobre las mismas rutas de la app
supabase/migrations/2026111…_lp_plano*.sql
```

**Decisiones clave**
1. **Un solo camino para personas y agentes.** La pantalla, el MCP y el CLI llaman a las mismas rutas de la app. Los
   permisos, el Supervisor y los topes se aplican ahí, no en cada cliente (RF-59).
2. **Sin `service_role`** (C7). Las personas escriben con su sesión y RLS por membresía. Los agentes escriben con un rol
   propio (`lp_agente`) que solo ejecuta funciones de `lp_agente_api`, que comprueban la credencial, su inquilino y su
   revocación en la base: el patrón de `lp_formulario` y `lp_publicador`.
3. **Aprobar, publicar y entregar un video no existen para un agente.** No están en sus habilidades ni en `lp_agente_api`.
   Si un agente lo intenta por MCP o CLI, la ruta lo rechaza y lo deja en la bitácora (RF-60).
4. **La revisión es un dato, no memoria.** Cada veredicto del Supervisor se guarda con la versión y la huella que juzgó
   (RF-6, RF-24). Cada versión nueva entra a una cola del Supervisor, de una en una, la última primero; ninguna se aprueba
   sin el veredicto de su huella exacta (RF-20).
5. **El video se compone por contrato.** El agente escribe el tratamiento y la composición; la composición solo puede usar
   los tokens de la marca, los textos de esa versión, las imágenes del cliente y el archivo del logo tal cual. Se valida
   antes de rendir. Una composición guardada se vuelve a rendir sin llamar al modelo: así «mismo tratamiento, mismo
   video» (RF-53) no depende del modelo.
6. **El borrador y el final son el mismo render.** Se aprueba el borrador con marca; al aprobar se rinde sin la marca y se
   compara cuadro por cuadro, fuera de la zona de la marca, contra el borrador revisado. Si algo difiere, no se entrega.
7. **El render no ve la red.** HyperFrames corre en un espacio de red sin salida (`unshare -rn`, como el triaje de video),
   con la telemetría apagada, con un tiempo máximo por video y de uno en uno.
8. **Texto alternativo sin modelo de visión.** Mandar la imagen a un modelo sacaría contenido del cliente del perímetro. El
   texto alternativo se propone desde el contexto de la sección y queda POR CONFIRMAR hasta que una persona lo acepte.
9. **El brief se traduce sin modelo.** Es un formulario estructurado (Zod) que se convierte en el pedido y el contexto
   declarado que el trío ya entiende. Si algún día se quiere interpretar texto libre con un modelo, es un CDC.
10. **Clientes del laboratorio primero.** Este PRP construye y prueba en el laboratorio con clientes sintéticos y Turno 25.
    Abrir Plano a personas reales de un cliente pide servidor, base con las migraciones aplicadas y las firmas de la
    sección «Gobernanza»: es un gate humano, como la publicación real del PRP-014.

### Modelo de Datos
```sql
-- Prefijo lp_. Idempotentes, RLS en todas, ninguna política para anon, ayudantes en lp_privado con search_path fijo.
-- Cada tabla entra a la tabla de respaldo del contrato del producto (BUSINESS_LOGIC.md §4) ANTES de construirse.

-- Fase 1: roles con efecto y revisión guardada
create table if not exists public.lp_permiso (            -- qué puede cada persona en cada cliente
  inquilino text not null references public.lp_inquilino(slug) on delete cascade,
  usuario uuid not null references auth.users(id) on delete cascade,
  permiso text not null check (permiso in ('aprueba','publica','ve_contactos')),
  otorgado_por uuid references auth.users(id), otorgado_en timestamptz not null default now(),
  primary key (inquilino, usuario, permiso));
create table if not exists public.lp_laboratorio (         -- quién es del laboratorio (prueba y alta de clientes)
  usuario uuid primary key references auth.users(id) on delete cascade);
create table if not exists public.lp_revision (            -- el veredicto del Supervisor, por versión y huella
  landing uuid not null, numero int not null, huella text not null,
  aprobada boolean not null, veredicto jsonb not null, revisado_en timestamptz not null default now(),
  primary key (landing, numero, huella), foreign key (landing, numero) references public.lp_version(landing, numero));
alter table public.lp_version add column if not exists agente uuid;   -- RF-17: autor persona O agente, nunca los dos

-- Fase 2: comentarios
create table if not exists public.lp_comentario (
  id uuid primary key default gen_random_uuid(), landing uuid not null references public.lp_landing(id) on delete cascade,
  numero int not null, bloque text, texto text not null check (length(texto) <= 2000),
  autor uuid references auth.users(id), agente uuid, creado_en timestamptz not null default now(),
  cerrado_por uuid references auth.users(id), cerrado_en timestamptz);  -- cerrar: solo personas (RF-28)

-- Fase 4: brief
create table if not exists public.lp_brief (
  id uuid primary key default gen_random_uuid(), inquilino text not null references public.lp_inquilino(slug),
  contenido jsonb not null, autor uuid references auth.users(id), tarea text, creado_en timestamptz not null default now());

-- Fase 5: imágenes (los bytes, en almacenamiento por cliente; aquí, su ficha)
create table if not exists public.lp_imagen (
  id uuid primary key default gen_random_uuid(), inquilino text not null references public.lp_inquilino(slug),
  huella text not null, tipo text not null check (tipo in ('jpeg','png','webp')), ancho int, alto int, peso int,
  alt text, alt_confirmado_por uuid references auth.users(id), subida_por uuid references auth.users(id),
  creado_en timestamptz not null default now(), unique (inquilino, huella));

-- Fases 6 y 7: videos
create table if not exists public.lp_video (
  id uuid primary key default gen_random_uuid(), landing uuid not null, numero int not null, huella_version text not null,
  proporcion text not null check (proporcion in ('9:16','16:9')), tratamiento jsonb not null, huella_composicion text not null,
  huella_borrador text, huella_final text, hoja text,
  estado text not null check (estado in ('generando','rechazado','listo','aprobado','fallo')), motivo text,
  autor uuid references auth.users(id), agente uuid,
  aprobado_por uuid references auth.users(id), aprobado_en timestamptz, creado_en timestamptz not null default now());
  -- «desactualizado» (RF-48) se calcula: versión actual de la landing distinta de la del video.

-- Fase 8: agentes
create table if not exists public.lp_credencial_agente (
  id uuid primary key default gen_random_uuid(), inquilino text not null references public.lp_inquilino(slug),
  nombre text not null, huella_secreto text not null unique, creada_por uuid references auth.users(id),
  creada_en timestamptz not null default now(), revocada_por uuid references auth.users(id), revocada_en timestamptz);
create table if not exists public.lp_bitacora_agente (    -- solo se agrega (RF-63)
  id bigint generated always as identity primary key, credencial uuid not null references public.lp_credencial_agente(id),
  accion text not null, objeto text, resultado text not null, en timestamptz not null default now());

-- Fase 9: probada en el laboratorio
create table if not exists public.lp_prueba_laboratorio (
  landing uuid not null, numero int not null, huella text not null,
  probada_por uuid not null references auth.users(id), probada_en timestamptz not null default now(),
  primary key (landing, numero, huella));
```

---

## Gobernanza

### Control de cambios de agentes (C1) — lo que firma el laboratorio

| Cambio | Fase | Por qué es CDC | Capa A |
|---|---|---|---|
| Chequeo `lo_prohibido` del Supervisor de páginas (lee `inquilino.prohibido`) | 3 | Regla nueva del Supervisor | Siembra por palabra y por variante; páginas de Turno 25 sin cambio de veredicto |
| Reglas del Supervisor de video (`reglas/video.json`): destellos, texto quieto, lo prohibido, logo exacto, solo textos de la versión, marca de borrador, zona segura y la voz en el cuadro de su escena (RF-56, RF-72) | 7 | Juego de reglas nuevo | Una siembra por regla |
| Agente de video: prompt del tratamiento y la composición, y clase de ruteo `composicion-de-video` en `.claude/routing-modelos.json` | 7 | Prompt y ruteo nuevos | Golden de composiciones válidas e inválidas; contrato de la salida |
| Las estaciones del video (2026-11-13): quien reparte, hechos, guion con respaldo y crítico fresco; sus prompts y clases de ruteo | 7 | Prompts y ruteo nuevos | Golden de guiones con y sin respaldo; siembra: una frase sin hecho, un crítico que ve el razonamiento del guion |
| Servicios externos: qué se le manda a ElevenLabs, HeyGen y el generador de imágenes | 7b | Salida nueva hacia modelos de terceros | Contrato de lo que sale (solo guion o indicación); siembra con datos de visitantes que no salen |
| Superficie MCP: nombres y descripciones de herramientas que leen los agentes de fuera | 8 | Texto que dirige a agentes | Contrato: las acciones prohibidas no aparecen; descripciones sin órdenes |
| Modo «libertad total» de god-animation (si el laboratorio lo pide: duda abierta) | 7 | Prompt y tope propios | Aparte |

Cada propuesta va fuera de la bitácora, con el diff y su capa A, y la capa B la corre el laboratorio o firma «capa A
basta». El agente que hizo el cambio no corre la capa B.

### Modelo de amenazas (control C3) — *¿quién nos ataca?*

- **Activos**: la versión aprobada (lo que se publica en nombre del cliente), las imágenes y videos de cada cliente, las
  credenciales de agentes, el gasto de IA y los contactos.
- **Fronteras nuevas**: cuentas de personas de un cliente; archivos subidos; agentes de fuera por MCP y CLI; la
  composición escrita por un modelo que se ejecuta en un navegador sin ventana; un paquete npm de terceros que publica a
  diario.
- **Atacantes relevantes**:
  - **O1 inyección**: en el brief, en el texto de una imagen, en lo que manda un agente conectado o en la salida del
    modelo hacia la composición. Mitiga: el brief es estructurado y se trata como dato; la composición pasa el contrato
    y rinde sin red.
  - **O3 fatiga de aprobación**: aprobar el video sin verlo. Mitiga: la hoja de cuadros y el tratamiento van al lado del
    botón, y el video con algo POR CONFIRMAR no se aprueba.
  - **O4 denial-of-wallet**: un agente que pide «otra idea» sin fin. Mitiga: topes por cliente, por tarea y por hora, y
    un render de uno en uno con tiempo máximo.
  - **O5 cadena de suministro**: HyperFrames y su navegador. Mitiga: versión exacta con procedencia verificada, navegador
    fijado por huella, telemetría apagada y render sin red.
  - **O6 compromiso**: una credencial de agente robada. Mitiga: credencial de un solo cliente, guardada como huella,
    revocable al instante y con bitácora; un agente no puede aprobar ni publicar.
- **Documento formal**: se redacta y se firma por partes (subida de imágenes en la fase 5, render local en la 6, entrada
  de agentes en la 8), con la plantilla `.claude/gobernanza/plantillas/modelo-amenazas.md`.

### Evaluación de impacto / AISIA (control C4) — *¿a quién dañamos sin atacante?*

- **Partes afectadas**: los visitantes que dejan sus datos (los que marcó el laboratorio), las personas que salen en
  fotos del cliente, quien ve el video en redes (fotosensibles), los clientes del cliente y el propio cliente. Desde el
  2026-11-13 (fase 7b), también quien sale en cámara, en un clip o hecho avatar, y quien oye una voz sintética sin
  saberlo: lo evalúa la AISIA de los medios sintéticos.
- **Daño posible con todo funcionando**: datos recogidos sin aviso vigente, vistos por quien no debe o usados para generar
  contenido; una cara sin consentimiento en una landing o un video; destellos que provocan una crisis; una cifra o
  promesa sin fuente.
- **Reversibilidad**: despublicar y volver a una versión es inmediato; un video no sale de Plano sin aprobación; los
  contactos se borran a petición.
- **Decisión**: **mitigar**. Ningún agente ve los datos de los visitantes (ni la base se los da a `lp_agente`), solo los
  ve quien tiene el permiso `ve_contactos`, nada publica un formulario sin aviso vigente, ningún video con destellos
  llega a revisión y lo POR CONFIRMAR no se aprueba ni se publica. La AISIA del flujo agent-first sobre el formulario se
  redacta en la fase 4 y se firma antes de usar datos reales.

---

## Blueprint (Assembly Line)

> Solo FASES. Las subtareas se generan al entrar a cada una (mapear contexto → generar subtareas → ejecutar). Cada fase
> cierra con `npm run validate` completo, no con gates escogidos a mano (aprendizaje del PRP-014).

### Fase 1: Sesión, roles con efecto y revisión guardada
**Objetivo**: `/landing-pages` detrás de la sesión (`src/proxy.ts` y `conSesion`), el almacén de Supabase con la sesión
del usuario en lugar del de archivo, la galería llamada con un token de servidor (inquilino y persona), permisos
`aprueba`, `publica` y `ve_contactos` que sí deciden, lo ajeno respondido como inexistente y cada veredicto del Supervisor
guardado con su versión y su huella. RF-1 a RF-6, RF-24 y RF-67.
**Validación**: dos clientes sintéticos en PGlite actuando como cada rol: uno no ve ni toca lo del otro (404, no 403);
sin el permiso no se aprueba, no se publica ni se ven contactos; un reinicio de la galería conserva la revisión. Siembras
sobre la migración (política abierta, permiso sin comprobar) en rojo.

**Subtareas (mapeadas el 2026-11-12, al entrar):**
- [x] Decisiones del laboratorio del 2026-11-12 (dos dudas de la spec): publicar lo puede tener alguien del cliente y lo
      da solo el laboratorio; ver contactos lo puede tener el laboratorio solo si se lo da alguien del cliente.
- [x] Contrato: filas de respaldo de `lp_permiso`, `lp_bitacora_permiso`, `lp_laboratorio` y `lp_revision`, y las
      decisiones, en el §4 de `BUSINESS_LOGIC.md`.
- [x] Migración `20261112100000_lp_plano_acceso.sql`: permisos por persona y negocio con reglas de quién da qué, bitácora
      por disparador, la revisión que solo escribe el rol `lp_revisor` y que la aprobación exige con su huella, y los
      permisos que cierran contactos, aprobar y publicar como **políticas restrictivas y disparadores con nombre propio**
      (se suman a las del PRP-014 sin reescribirlas).
- [x] Almacén: `accesos(negocio)`, `negociosDe(persona)` y `revisiones(negocio)` en archivo (mismas reglas, en
      `.acceso.json`) y en Supabase (con la conexión del revisor aparte).
- [x] Firma de la persona entre la app y la galería (`./sesion`): HMAC con la llave `LANDING_GALERIA_LLAVE` o la que crea
      la galería del laboratorio, atada al método y la ruta, un minuto.
- [x] Galería: 401 sin firma; 404 a lo de otro negocio; 403 con quién lo da sin `aprueba`, `publica` o `ve_contactos`;
      autor = la persona; panel solo con sus negocios; la revisión guardada en el almacén; el laboratorio vacío se reclama.
- [x] App: `/landing-pages` y `/api/landing-pages` tras la sesión (proxy y `conSesion` al reenviar); «Personas y
      permisos» por negocio; quien no es de ningún negocio ve su identificador o reclama el laboratorio vacío; aprobar solo
      se ofrece con el permiso.
- [x] `npm run validate` completo: 37/37 (2 894 pruebas), tras corregir el único rojo de la primera corrida (un campo con
      letra de menos de 16 px, que hace zoom en iOS). En vivo sin sesión: 307 a `/login` en las pantallas y 401 en la API.

**✅ Fase 1 cerrada el 2026-11-12.**

**Lo que esta fase no hace:** la galería propia del trío en `127.0.0.1:4780` (la mesa del laboratorio, sin cuentas)
sigue igual: Plano es la app. Abrir la base real con estas migraciones sigue siendo el gate humano de la decisión 10.

### Fase 2: Historial, comparación y comentarios
**Objetivo**: pantalla de historial con fecha, autor (persona o agente) y veredicto; comparar dos versiones con `compara`;
volver a una sin borrar las intermedias; comentarios por sección que ven el laboratorio y el cliente y que solo cierra
una persona; el conflicto de dos autores (LP409) pide revisar los cambios del primero; editar lo aprobado pide aprobar
de nuevo. RF-21, RF-22 y RF-25 a RF-28.
**Validación**: recorrido de Playwright con dos pestañas y dos personas; un agente que intenta cerrar un comentario
recibe un rechazo.

**Subtareas (mapeadas el 2026-11-12, al entrar):** el núcleo ya tenía `compara`, `vuelveA` y la aprobación que se
revoca al editar (RF-22); faltaba todo en pantalla, el conflicto explicado y los comentarios.
- [x] Núcleo: `historialDe` (todas las versiones, con veredicto y aprobación) y `comparaVersiones` (secciones y textos con
      su nombre y su campo). El conflicto trae la versión base para explicarlo.
- [x] Migración `20261112200000_lp_plano_comentarios.sql`: el comentario lo ven los miembros de la landing, la base firma
      a quien lo dejó, el texto no se edita y solo una persona lo cierra (disparador y restricción: dos defensas).
- [x] Almacén: `comentarios(negocio)` en archivo y en Supabase.
- [x] Galería: comentar, cerrar (403 a un agente), comparar dos versiones y el 409 con `cambios`.
- [x] App: historial con «Volver a esta» y «Comparar»; comentarios por sección; el conflicto enseña qué cambió quien
      guardó primero y se sigue desde ahí. Contrato, rutas e inventario al día.
- [x] `npm run validate` completo: 37/37 (2 901 pruebas), a la primera.

**✅ Fase 2 cerrada el 2026-11-12.**

**Lo que esta fase no prueba en el navegador:** el recorrido de dos personas con dos cuentas reales. Las dos personas y
el agente se prueban en la galería con un servidor HTTP de verdad (`pruebas/historial.ts`); el recorrido con cuentas lo
hace el laboratorio, o una prueba de Playwright cuando haya cuentas de prueba.

### Fase 3: Marca completa y lo prohibido — CDC
**Objetivo**: escala de espacios en la marca (hoy solo existe como ajuste de bloque); el editor ofrece solo las
combinaciones de color que alcanzan 4,5:1 para texto; la lista de lo prohibido del cliente se edita en su ficha y la
juzga un chequeo nuevo del Supervisor. RF-29 a RF-33.
**Validación**: siembras por color fuera de la marca, contraste bajo y palabra prohibida; las páginas de Turno 25 y de
los negocios del corpus no cambian de veredicto. **Propuesta de CDC** del chequeo `lo_prohibido` firmada antes de cerrar.

**Subtareas (mapeadas el 2026-11-12, al entrar):** lo que se encontró al mapear cambió el alcance del chequeo: las
entradas de `prohibido` del corpus son **categorías** («Clientes, logos, casos de éxito o testimonios»), no palabras, y
un chequeo sin modelo no las juzga. El chequeo juzga lo literal: `voz.nuncaUsa` más la ficha que edita el negocio.
- [x] Marca: `legibilidad(marca)`; el editor ofrece solo los fondos con 4,5:1 y el parche rechaza los demás, a una persona
      o a un agente. Hallazgo real: el fondo sutil de Faro Textil da 4,31:1 y ya no se ofrece.
- [x] Escala de espacios propia de la marca (`marca.espacios`), opcional: sin ella la hoja sale igual byte por byte.
      Turno 25 tiene la suya en sus tokens y **no se encendió**: cambiaría sus páginas y su huella; lo decide el
      laboratorio.
- [x] Chequeo `lo_prohibido` (variantes de mayúsculas, acentos, plural y género) con tres siembras; 102 páginas del
      laboratorio sin cambio de veredicto.
- [x] La ficha: migración `20261112300000_lp_plano_ficha.sql`, `ficha(negocio)` en archivo y en Supabase, la pantalla
      «Marca» y `revisorConFicha` para que el Supervisor del editor y el de la publicación lean la ficha.
- [x] Propuesta de CDC, redactada fuera del registro y enseñada con su diff.
- [x] `npm run validate` completo: 37/37 (2 912 pruebas), sobre `ae7015f`.
- [x] **Firma del CDC** por el laboratorio (TAR-11) el 2026-11-12, con el diff a la vista: **lisagomez**, capa A basta.
      La entrada está en `.claude/gobernanza/BITACORA-CDC.md` y la propuesta se borró.

**✅ Fase 3 cerrada el 2026-11-12.** Queda una decisión del laboratorio, sin prisa: encender en Turno 25 la escala de
espacios de sus tokens.

### Fase 4: Agent-first, del brief al borrador revisado
**Objetivo**: formulario de brief estructurado → pedido y contexto del trío, sin modelo nuevo; sin marca definida no se
genera y se dice qué falta; el trío corrige con los hallazgos hasta el máximo de intentos y después escala; autoría por
versión; topes de gasto por cliente configurables en el `LibroDeGasto`; la reescritura por sección queda como borrador.
RF-7 a RF-15, RF-17 a RF-20, RF-23, RF-34 a RF-36 y RF-66.
**Validación**: el brief de Turno 25 da un borrador revisado sin intervención (con el motor determinista y, con saldo,
con el modelo real); una promesa fuera de la lista se rechaza; una cifra sin fuente queda POR CONFIRMAR; el tope cortado a
mitad deja un borrador incompleto y lo dice; un marcador sembrado en `lp_contacto` no aparece en ninguna llamada al
modelo. **AISIA** del flujo agent-first sobre el formulario, redactada para firma.

**Subtareas (mapeadas el 2026-11-12, al entrar):** ya existían la corrección con hallazgos y la escalada tras tres
intentos (RF-9 a RF-11), el rechazo de promesas fuera de la lista (RF-12), la reescritura como propuesta (RF-34 a RF-36) y
el bloqueo de lo POR CONFIRMAR al publicar (RF-23). Lo que el pedido esperaba de una persona eran tres preguntas: la marca,
su «sí» y el mapa de nichos.
- [x] Brief estructurado (`src/plano/brief.ts`), traducido sin modelo: trae los nichos, así que el departamento va
      directo a tareas (`brief` en la entrada). Lo que trae una cifra, una promesa o un testimonio queda POR CONFIRMAR y
      no pasa al pedido (RF-13).
- [x] Sin marca confirmada no se genera y se dice qué falta (RF-8); la marca se define con una frase en su página «Marca»
      y la confirma una persona.
- [x] Topes por negocio (`topeGastoUsd` en el corpus, `Topes.porInquilino` en el trío): sin margen no se pide (RF-18).
- [x] Autoría: la versión de un agente lo dice (`agente`), y el historial también (RF-17).
- [x] Un agente no aprueba ni publica: 403 aunque traiga permisos (RF-14, RF-15).
- [x] Cada versión guardada entra sola a la cola del Supervisor, la última primero (RF-20, decisión 4).
- [x] Siembra: un marcador en los contactos no aparece en ninguna petición al modelo, y el camino al modelo no importa los
      contactos (RF-65, RF-66).
- [x] AISIA del flujo agent-first sobre el formulario, redactada fuera del registro y, firmada, en
      `docs/goals/plano-aisia-agent-first.md`.
- [x] `npm run validate` completo: 37/37 (2 919 pruebas), sobre `1dfbbe3`, con el árbol limpio y sin editar mientras corría.
- [x] **Firma de la AISIA** (TAR-15): lisagomez (responsable del proyecto), 2026-11-12, tal cual la propuso el agente,
      decisión «Mitigar».

**Distinto de lo planeado, a propósito:**
- `lp_brief` **no se creó**: el brief vive en el registro de pedidos de la galería y nada lo lee después. Entra cuando
  haga falta (por ejemplo, la fase 8, si un agente de fuera entrega briefs).
- «El tope cortado a mitad deja un borrador incompleto»: el redactor hace **una** llamada por intento, así que no hay
  «a mitad» de una página. Si el tope corta en el segundo intento, la tarea escala con «tope: …» y queda el borrador del
  primero con sus hallazgos. No lo probé de punta a punta con el trío encendido.
- El brief con el modelo real (el criterio «con saldo») no se corrió: se probó con el motor de plantillas.

### Fase 5: Imágenes propias — C3 de la subida
**Objetivo**: subir imágenes por cliente (firma del archivo, solo JPEG, PNG y WebP), quitar metadatos de ubicación y de
cámara, variantes por peso para que la página quepa en su presupuesto, texto alternativo propuesto desde la sección y
POR CONFIRMAR hasta que una persona lo acepte, y el render del paquete con imágenes del cliente (hoy solo figuras del
catálogo). RF-19 y RF-37 a RF-41.
**Validación**: una foto con GPS sale sin él; un SVG o un archivo disfrazado se rechaza sin guardarse; una imagen que
rompe los 200 KB no entra y dice cuánto excede; el Supervisor real aprueba la página con imágenes en Chromium. **C3** de
la subida firmado.

**Decisión del laboratorio del 2026-11-12** (duda abierta de la spec): el permiso de las personas que salen en una foto
**se declara al subirla**. Quien sube contesta si se reconoce a alguien; si sí, declara que tiene su permiso para páginas
y videos de ese negocio, y queda quién y cuándo. Sin respuesta, la foto no se sube.

**Subtareas** (al entrar a la fase, 2026-11-12):
- [x] Núcleo `src/imagenes/`: firma del archivo (JPEG, PNG, WebP; SVG y disfrazados fuera), normalización con `sharp`
      inyectado (orienta y quita todos los metadatos), variantes WebP por ancho (480, 720, 960, 1280) y la elección de la
      variante que cabe en el presupuesto, con cuánto excede si ninguna cabe (RF-38, RF-39, RF-41).
- [x] Contrato: la imagen del cliente en la primera pantalla (en vez del mosaico) y como elemento de la sección libre,
      con su texto alternativo y si una persona lo confirmó; render con `width`/`height`, procedencia `cliente` y los
      bytes en `sitio/img/`.
- [x] Parches `imagen`, `quita-imagen` y `confirma-alt`: el alternativo se propone desde la sección y queda POR CONFIRMAR
      hasta que una persona lo escribe o lo confirma; pasa el filtro de lo libre (RF-40).
- [x] Almacén: `lp_imagen` (ficha y declaración) y `lp_imagen_variante` (bytes), con RLS por negocio, en archivo y en
      Supabase; siembras (RF-37).
- [x] Galería: subir (solo una persona miembro, con la declaración), listar y servir; el lienzo, la revisión, los contactos
      y la publicación rinden con las imágenes del almacén (RF-19).
- [x] App: rutas y la foto en el panel de la sección (subir con la pregunta del permiso, elegir de las del negocio,
      confirmar el alternativo).
- [x] Evidencia: una foto con GPS sale sin él; el Supervisor real aprueba en Chromium una página con fotos
      (`evidencia/imagenes-navegador.ts`: 20 de 20 páginas, 5 negocios × 4 diseños, sin metadatos en sus imágenes; la
      foto con ruido baja sola a 720 o 480 cuando la de 960 no cabe).
- [x] C3 de la subida, redactado fuera del registro y, firmado, en `docs/goals/plano-c3-subida.md`.
- [x] **Firma del C3 de la subida** (TAR-19): lisagomez (responsable del proyecto), 2026-11-12, con las tres
      recomendaciones tal cual. Quedan por construir **antes de que suba fotos una persona de un cliente real**:
      decodificar en un proceso sin red ni secretos, retirar una foto (con bitácora sin la imagen) y los topes (30
      subidas por persona por hora, 300 fotos por negocio).
- [x] `npm run validate` completo: 37/37 (2 932 pruebas), sobre `6ec03ce`, con el árbol limpio y sin editar mientras
      corría. Antes: el de `a799f21` se paró en tipos (aprendizaje anotado) y el de `0b6c04e` lo detuvo la falta de
      memoria de la máquina.

**Distinto de lo planeado, a propósito:**
- `lp_imagen` **no lleva el alternativo**: el texto depende del lugar donde va la foto y vive en la versión de la página,
  que se revisa y se aprueba. Los bytes van en `lp_imagen_variante` (bytea, con RLS por negocio), no en Supabase Storage:
  así el aislamiento se prueba en PGlite como el resto. Pasar a Storage es parte de llevar Plano a la base real.
- Una foto **no se borra** todavía: es la decisión 2 del C3.
- `prueba_con_fuente` marca como «logo de cliente sin fuente» una imagen cuyo alternativo dice «cliente(s)». Es una
  regla del Supervisor (CDC); se queda como está y quien escribe el alternativo lo ve en el hallazgo.
- [ ] `npm run validate` completo.

### Fase 6: Render local con HyperFrames — C3 del render
**Objetivo**: `tools/plano-video` con `hyperframes` fijado exacto, navegador provisto por huella, telemetría apagada y
render en un espacio de red sin salida; 9:16 y 16:9; marca de borrador; hoja de cuadros; mismo video para la misma
composición; logo como archivo, nunca redibujado; falla con motivo y sin tocar la página. RF-43, RF-44, RF-46, RF-49,
RF-52, RF-53 y RF-55.
**Validación**: dos renders de la misma composición dan la misma huella por cuadro; un intento de salir a la red dentro
del render falla a la vista; el logo de los cuadros sale de los bytes del archivo subido; un render que excede su tiempo
se corta y la página no cambia. **C3** del render local firmado.

**Lo que se vio al entrar** (2026-11-12, leyendo el paquete `hyperframes@0.9.34` como dato, sin instalarlo): no corre
scripts al instalarse; procedencia SLSA; `latest` ya es 0.9.39 (se queda 0.9.34: subir es su CDC). Lee del entorno llaves
de terceros (HeyGen, Gemini, ElevenLabs, OpenRouter, Google) y **carga el `.env` del directorio donde corre**; busca
actualizaciones; manda telemetría a PostHog; baja Chrome 152 si no se le da otro (`HYPERFRAMES_BROWSER_PATH`); y anima con
GSAP de un CDN salvo que el proyecto lo traiga, aunque también encuentra las animaciones CSS (`@keyframes`). FFmpeg de
la máquina: 8.0.1. `unshare -rn` funciona.

**Subtareas** (al entrar a la fase, 2026-11-12):
- [x] `hyperframes` 0.9.34 exacto en la raíz (`--ignore-scripts`): `npm audit signatures` verifica los 522 paquetes (127
      con procedencia). `npm audit`: un aviso nuevo, moderado, por su `undici` 7.25.0 fijado (proxies y cookies; el render
      no tiene red).
- [x] El navegador: `chrome-headless-shell` 152.0.7977.30 (la versión que prueba HyperFrames) bajado una vez a
      `tools/plano-video/.navegador/` y fijado por su huella (`sha256:…`) en `navegador.json`; el render se niega con otro.
- [x] **La composición es un dato**, no HTML: escenas con elementos de un catálogo cerrado (texto por su ruta en la
      versión, foto del negocio por su huella, el logo, la acción principal) y entradas de un catálogo. La compila nuestro
      código a HTML con animaciones CSS, sin scripts ni GSAP: el modelo de la fase 7 nunca escribe código que corra en el
      navegador. Un texto que no está en la versión o una foto que no es del negocio no compilan.
- [x] El render: un proyecto en una carpeta temporal sin `.env`, entorno vacío (sin llaves; telemetría, actualizaciones y
      `.env` apagados), `unshare -rn` con solo `lo`, de uno en uno, con tiempo máximo que corta el grupo de procesos;
      9:16 y 16:9; marca de borrador en una zona fija. Antes de rendir se busca toda dirección de red en el proyecto y se
      rechaza con su motivo. El logo se copia byte por byte.
- [x] Hoja de cuadros (RF-52) y huella de cada cuadro (`framemd5`) para comparar dos renders (RF-53).
- [x] Pruebas sin navegador (contrato, compilación, aislamiento, tiempo máximo) y evidencia con navegador: dos renders
      con la misma huella por cuadro, una salida a la red que no llega (con un servidor testigo), el logo idéntico y un
      render cortado que no toca la página. `evidencia/render-navegador.ts`: 21 de 21 el 2026-11-12 (240 de 240 cuadros
      iguales en 9:16 y en 16:9; un render de 8 s tarda unos 20 s).
- [x] C3 del render local, redactado fuera del registro y, firmado, en `docs/goals/plano-c3-render.md`.
- [x] **Firma del C3 del render** (TAR-23): lisagomez (responsable del proyecto), 2026-11-13, con las tres
      recomendaciones tal cual. En el código desde la firma: de HyperFrames solo `render`, y `TIEMPO_MAXIMO_MS` (180 s,
      se puede pedir menos y nunca más, con su prueba). Queda por construir **antes de rendir composiciones de un
      cliente real**: el render en un espacio de archivos propio (solo el proyecto, el navegador y lo que lee HyperFrames).
- [x] **Duración y sonido**, decididos por el laboratorio el 2026-11-13: a lo más 30 s y sin sonido (RF-71 y RF-72, nuevos
      en la spec). `DURACION_MAXIMA_S` deja de ser provisional. Dos defensas para «sin sonido»: la revisión del proyecto
      rechaza `<audio>`, `<video>`, `<source>`, `<track>` y todo archivo de audio o video, y un video que sale con una
      pista de sonido se borra y no se entrega (`mide` cuenta las pistas). En HyperFrames 0.9.34, sin elementos de audio
      el video sale sin pista (no mezcla silencio). Evidencia con navegador: 26 de 26 el 2026-11-13 (los cuatro videos
      sin pista; 32 s no se rinde; un proyecto con audio no pasa la revisión y, rendido saltándosela, el medidor ve su
      pista).
- [x] `npm run validate` completo, **por partes** sobre `1fffdd3` (2026-11-13), porque las corridas de una sola vez
      las detenía la falta de memoria de la máquina, siempre en las pruebas de soporte-sap: primero soporte-sap sola
      (428 de 428, 2 min 33 s, 2,2 GB de memoria) y después los 37 gates en su orden con `prueba:tools` sin ella (37 de
      37). Sin sello: el sello lo pone `validate` de una sola vez.

**Distinto de lo planeado, a propósito (fase 7):**
- **La voz no se vuelve a sintetizar para repetir un video**: la voz Piper no sale idéntica dos veces (ni sin ruido ni
  con un hilo). La pista se guarda por su huella y se reusa; con ella, el mismo video sale igual cuadro por cuadro.
- **Las láminas no las escribe un modelo**: salen del guion. El modelo escribe lo que se dice; lo que se ve son textos de
  la versión, la foto, el logo y la acción.
- **El crítico fresco es una estación del motor, no una regla del Supervisor**: el Supervisor del trío no tiene runner
  `modelo`. Juzga antes de la voz, como en la lámina; el Supervisor queda con reglas en código y vuelve a oír el video.
- **En la galería no hay modelo**: la galería no tiene la llave (solo el proceso del Ejecutor la conoce), así que el
  trío del video corre ahí con el guion de plantilla y el crítico por reglas. El guionista y el crítico de modelo
  necesitan su proceso con la llave, como el Ejecutor de landings, y su capa B; quedan inactivos.
- **El logo no se sube todavía**: el video usa el de la marca del corpus si lo tiene. Subirlo es parte de la apertura.

**Distinto de lo planeado, a propósito:**
- **El borrador y el final no son idénticos fuera de la franja**, sino iguales salvo la compresión: el video es H.264, con
  pérdida, y la franja cambia un poco cómo se comprime el resto (PSNR mínima 54,7 dB). Se compara por PSNR por cuadro con
  umbral de 50 dB, calibrado con un texto cambiado (19,5 y 23,1 dB). La huella exacta queda para «mismo video dos veces».
- **Sin GSAP**: las entradas son animaciones CSS, que HyperFrames adelanta igual. Así no se trae una librería más ni un CDN.
- **El logo no se sube todavía**: el render lo recibe como archivo. Guardarlo (sin pasar por WebP, para no cambiarlo) va
  con la fase 7.
- `ffmpeg` de la máquina es 8.0.1, no 6.1.1 como decía el PRP: el determinismo se probó con este.

### Fase 7: De un encargo a un video, las estaciones locales — CDC
**Reorganizada el 2026-11-13** en las ocho estaciones del flujo de Levy (RF-73 a RF-85): el encargo lo pone una persona;
quien reparte asigna un agente por video con su carpeta; el agente escribe los hechos (solo de la versión y el brief) y
el guion (cada frase apoyada en un hecho); un crítico fresco lo revisa y, si falla, se corrige y se regraba; la voz
local se graba y se verifica transcribiéndola; las láminas son la composición de la fase 6; render por turno; y la cola
deja título, descripción y miniatura para que una persona suba el video aprobado. Lo de servicios externos va en la 7b.
**Objetivo**: el agente escribe el tratamiento (idea, motivo, ideas descartadas con su motivo) y la composición bajo el
contrato; el Supervisor de video la juzga por sus cuadros (destellos, texto quieto al menos 1 s, lo prohibido, logo,
solo textos de la versión, zona segura); «otra idea» genera un tratamiento nuevo y conserva el anterior; aprobar el
borrador rinde el final sin marca y lo compara cuadro por cuadro; lo POR CONFIRMAR bloquea la aprobación y un cambio de
versión deja el video desactualizado. Con la voz de su guion (RF-72): cada frase empieza en el cuadro de su escena y se
mide. RF-16, RF-42, RF-45, RF-47, RF-48, RF-50, RF-51, RF-54, RF-56, RF-57, RF-72 a RF-78, RF-84, RF-85 y la parte de
video de RF-14 y RF-33.
**Validación**: una siembra por regla de video, con el video en rojo y la regla señalada; un video con cuatro destellos
en un segundo no llega a revisión; un texto de otra versión en la composición se rechaza antes de rendir; el detector de
destellos y la medición de sincronía se calibran con clips sintéticos de valor conocido. **Propuesta de CDC** del agente,
su clase de ruteo y las reglas de video, firmada antes de cerrar.

**Lo que se vio al entrar** (2026-11-13):
- **El trío ya es la lámina.** El Orquestador reparte y no ejecuta (quien reparte); el Ejecutor trabaja una tarea por vez
  en su directorio por inquilino, tarea e intento (un agente por video, con su carpeta); el Supervisor juzga de cero sin
  creerle al Ejecutor; un rechazo vuelve con sus hallazgos hasta el tope y luego escala (se corrige y se regraba); y una
  persona aprueba la huella exacta (tu sí). El video es un departamento más del trío.
- **El Supervisor del trío no tiene runner `modelo`** (una regla así no puede estar activa). El crítico fresco va como
  estación del motor, entre el guion y la voz, como en la lámina: otra llamada al modelo que solo ve los hechos y el
  guion. El Supervisor queda con reglas en código.
- **La voz y el transcriptor locales no están en esta máquina.** El dictado los fija por URL y huella: Piper es_MX
  «claude» high (79 MB), Parakeet TDT 0.6B v3 int8 (640 MB, CC-BY-4.0) y `sherpa-onnx-node` 1.13.8.
- HyperFrames mezcla el audio de un `<audio>` del proyecto sin red (evidencia de la fase 6: una pista).
- El estudio de pymes ya revisa formato, zona segura y recursos de fuera de una escena: se toman sus ideas.

**Subtareas** (al entrar a la fase, 2026-11-13):
- [x] La voz local fijada en `voz.json` (runtime, voz y transcriptor por huella) y bajada una vez (`npm run voz`). El
      release de sherpa-onnx **reemplazó el archivo del transcriptor el 2026-11-07** (otra huella, 465 MB en vez de 640):
      se fijó el actual y entra a la propuesta de CDC. La ficha de la voz dice apache-2.0.
- [x] Estación de voz: frase a frase, verificada transcribiéndola (ninguna cifra distinta; una palabra de cada diez) y
      regrabada hasta tres veces; cada frase en el primer cuadro de su escena (`momentos`). Calibrada con una cifra
      cambiada, que no pasa.
- [x] El render con la voz: la revisión admite solo la voz del guion, por su huella y su etiqueta; el video sale con una
      pista y es esa. `evidencia/voz-navegador.ts`: 13 de 13 el 2026-11-13 (desde el MP4, cada escena dice su frase; cada
      frase a 40-50 ms del corte; con la voz guardada, los 316 cuadros y el sonido iguales).
- [x] Hechos (de la versión, la acción y el brief confirmado), guion con respaldo por frase y tratamiento; por
      plantillas sin modelo y por modelo (clase `guion-de-video`). Falta la corrida con el modelo real.
- [x] Crítico fresco (clase `critica-de-guion`): solo ve hechos y frases; un «aprobado» con objeciones es rechazo; hasta
      tres rondas y luego una persona. Falta la corrida con el modelo real.
- [x] Láminas: la composición sale del guion (una escena por frase, voz más 0,6 s de respiro; en pantalla, solo textos
      de la versión que la frase cita).
- [x] Cola de entrega: título, descripción y el segundo de la miniatura, desde los hechos. Falta sacar la imagen.
- [x] El motor del trío (un agente por video, en su carpeta por tarea e intento) y el departamento de video (quien
      reparte deja la verdad en su expediente y no escribe), en un solo proceso (`trioDeVideo`).
- [x] Supervisor de video (`reglas/video.json`, 10 reglas, 7 infirmables), una siembra por regla: las que no miden el
      video en `pruebas/revision.ts`; las que lo miden u oyen, sobre el video real en `evidencia/trio-navegador.ts` (17 de
      17 el 2026-11-13: el encargo aprobado por el Supervisor en 67 s con las diez reglas en verde, la persona aprueba la
      huella y un byte cambiado la revoca; caen una frase que la voz no dice, la voz corrida 0,6 s, cuatro destellos por
      segundo y un formato que falta; dos destellos por segundo pasan).
- [x] Guardar y aprobar (`lp_video` y `lp_video_archivo`, migración `20261113100000_lp_plano_videos.sql`, en archivo y
      en Supabase): lo guarda una persona a su nombre al mirar (nunca un agente), no se cambia, lo aprueba una persona
      con `aprueba` una vez y solo entonces entran los finales; el final sin marca se compara con el borrador fuera de
      su franja; POR CONFIRMAR bloquea; versión cambiada, desactualizado; «otra idea» conserva el anterior; el guion se
      aprueba con el video. PGlite con seis siembras (una con tres defensas); la galería, 3 pruebas con un trío falso.
- [x] La pantalla: el panel «Video» del editor (pedir, «otra idea», lo que el trío está haciendo, el reproductor, la
      hoja de cuadros, el guion y su idea, lo que lleva para subirlo y aprobar). La prueba en navegador, en la fase 10.
- [x] Propuesta de CDC redactada fuera de la bitácora con las clases de ruteo `guion-de-video` (capaz) y
      `critica-de-guion` (razonamiento) ya en `routing-modelos.json`, y la revisión 1 del C3 del render con la voz.
- [x] **Firma del CDC del video** (TAR-28) y de la revisión 1 del C3 del render: lisagomez, 2026-11-13, con las cuatro
      recomendaciones tal cual y «capa A basta» con los prompts del guionista y del crítico inactivos hasta su capa B.
      El CDC está en la bitácora; la revisión, al final de `docs/goals/plano-c3-render.md`.
- [x] `npm run validate` por partes sobre `c50f28e`: 37/37 gates en verde; `prueba:tools`, 24 suites y 2 965 pruebas
      (soporte-sap sola y las demás en dos tramos, cada tramo en primer plano y en menos de 10 minutos).

### Fase 7b: Servicios externos por cliente — C4 y AISIA
**Objetivo**: con el permiso de cada cliente, servicio por servicio y apagado por defecto: la voz con ElevenLabs (su
adaptador ya existe, apagado, en el dictado), en cámara un clip de alguien del cliente o un avatar de HeyGen, y láminas
con el generador de imágenes de OpenAI. A cada servicio va solo el guion o la indicación de su estación; lo que devuelve
se guarda por huella y el render sigue sin red y repetible. Tope de gasto por cliente y servicio; una persona real en
cámara, con la declaración de su permiso. RF-79 a RF-83.
**Validación**: sin permiso, ninguna llamada sale (testigo de red); con permiso, lo que sale es solo el guion o la
indicación (siembra con datos de visitantes que no salen); volver a rendir no vuelve a llamar al servicio; pasado el
tope, se detiene y lo dice. **C4** de cada servicio y **AISIA** de los medios sintéticos firmados antes de encenderlos.

**Lo que se vio al entrar (2026-11-13)**: el laboratorio decidió quién enciende cada servicio (una persona del cliente
con permiso de aprobar; lo apaga ella o el laboratorio; el tope, el laboratorio): RF-86 a RF-89. La galería no tiene
llaves y el trío del video corre en ella; las llaves de los tres servicios necesitan su propio proceso. HyperFrames
0.9.34 sí pone un `<video muted>` en la composición, cuadro a cuadro y sin su sonido (experimento con un tono de 1 kHz).

- [x] Spec: RF-86 a RF-89 y la duda de quién enciende, resuelta.
- [x] La puerta (`tools/plano-video/src/externos/`): encendido → tamiz → caché por huella y negocio → tope → llamada →
      bitácora sin contenido ni llave; adaptadores de ElevenLabs, OpenAI imágenes y HeyGen (sin probar contra el real);
      `externos.json` con modelos fijados, precios declarados y topes (5, 5 y 10 USD). Diez pruebas con testigo de red y
      seis siembras.
- [x] El proceso de medios (`servicios/medios.ts`), el único con las llaves, en 127.0.0.1 con secreto; se levanta solo
      con `--medios`. La galería le pide sin llaves (`clienteMedios`).
- [x] Voz de ElevenLabs verificada como la local; si no dice el guion o no se puede, todo el video con la local y dicho.
- [x] Imagen generada solo sin fotos del negocio, convertida a WebP sin red; regla `video_imagenes`.
- [x] Avatar de HeyGen con la voz ya verificada, mudo, en un recuadro que aparta el texto; regla `video_avatar`;
      `evidencia/avatar-navegador.ts` 11 de 11 (una pista, el tono del clip 35 dB debajo, mismos cuadros, el final es el
      borrador fuera de la franja).
- [x] Quién enciende, apaga y fija el tope: archivo, Supabase (`20261113200000_lp_plano_servicios.sql`, rol `lp_medios`,
      siete siembras), rutas de la galería y de la app, y «Servicios externos del video» en el panel «Video».
- [x] De punta a punta: `evidencia/trio-externos-navegador.ts` 7 de 7 (doce reglas en verde con los tres servicios
      simulados en la máquina; el mismo encargo otra vez, cero llamadas); 8 de 8 desde el aviso de contenido sintético.
- [x] Propuestas fuera de la bitácora: AISIA de los servicios externos (con la salida del perímetro de cada uno), C3 del
      proceso de medios, revisión 2 del C3 del render y CDC de lo que se les manda.
- [x] **Firmas** de las cuatro propuestas (TAR-41), el 2026-11-13, con las recomendaciones tal cual: la AISIA
      (`docs/goals/plano-aisia-servicios-externos.md`), el C3 del proceso de medios
      (`docs/goals/plano-c3-servicios-externos.md`), la revisión 2 del C3 del render y el CDC en la bitácora.
- [x] El aviso de contenido sintético (decisión 1 de la AISIA y su revisión 1, que lo lleva a todos los videos porque
      la voz local también es sintética): la descripción para subirlo termina con «La voz de este video se generó con
      IA» o, con avatar o imagen generada, «La voz, el presentador y una imagen de este video se generaron con IA» (solo
      lo que lleve), sin cortarse nunca; y «Para subirlo» recuerda marcar la declaración de contenido generado con IA de
      la red. Prueba en la suite del video y en las dos de punta a punta.
- [x] Visto al validarlo: el transcriptor oye «un diagnóstico» en la toma y «1 diagnóstico» en el video, y
      `video_voz_dice_el_guion` lo contaba como cifra distinta. Con la voz guardada de un servicio, los tres intentos
      repiten el mismo audio y el video se escala. Arreglo: un número dicho con una palabra cuenta como su cifra, de los
      dos lados (49 de 49; los dos videos rechazados, juzgados otra vez, pasan). Cambia una regla infirmable: su CDC
      lo firmó el laboratorio el 2026-11-14, tal cual, en la bitácora.
- [x] `npm run validate` por partes sobre `89072ef`: 37/37 gates en verde; `prueba:tools`, 24 suites y 2 991 pruebas
      (soporte-sap sola y las demás en dos tramos, en primer plano).
- [x] Tras las firmas y el aviso, `npm run validate` por partes sobre `2788193`: 37/37 gates en verde; `prueba:tools`,
      24 suites y 2 992 pruebas. Con el aviso en todos los videos y los números dichos, sobre `6ec9a62`: 37/37 y 2 993.

**Distinto de lo planeado (fase 7b)**:
- El clip de alguien del cliente (subido por el negocio) no entra: es una subida de video, con su propio C3. En cámara,
  por ahora, solo el avatar de HeyGen.
- La imagen generada entra solo si el negocio no tiene fotos: las suyas van primero.
- Dos reglas nuevas del Supervisor (de 10 a 12), no previstas: sin ellas, nadie juzgaba una imagen o un video que no son
  del negocio.
- El avatar lo hace HeyGen con nuestra voz verificada, no con la suya: así el único sonido sigue siendo una voz que se oyó
  decir el guion.

### Fase 8: Agentes por MCP y por CLI — C3 de la entrada de agentes
**Objetivo**: `tools/plano-mcp` con un servidor MCP y el CLI `plano` sobre las mismas rutas de la app; credenciales de
agente por cliente (el secreto se muestra una vez y se guarda su huella), revocables al instante; bitácora de cada
acción; rol `lp_agente` sin acceso a contactos; aprobar, publicar o entregar video rechazados y registrados.
RF-58 a RF-63, RF-65 y la parte de agentes de RF-14 a RF-16.
**Validación**: el flujo de la demo conducido por un agente por MCP y por CLI; tras revocar, la acción siguiente se
rechaza; una credencial de un cliente no ve lo de otro; los tres intentos prohibidos quedan en la bitácora. **C3** de la
entrada de agentes y **propuesta de CDC** de la superficie MCP, firmados.

**Decisión del laboratorio del 2026-11-14** (lo que la spec no decía): la credencial la da **solo el laboratorio**, para
un solo cliente; la revoca, al instante, el laboratorio o una persona del cliente con permiso de aprobar; el cliente ve
la bitácora de lo que hizo cada agente, también lo rechazado.

**Subtareas** (al entrar a la fase, 2026-11-14):
- [x] Almacén: `Agentes` (lista, da, revoca, bitácora) y `EntradaDeAgentes` (la credencial por su huella, anotar con la
      huella), en archivo (`.agentes.json`, 0600) y en Supabase (`20261114100000_lp_plano_agentes.sql`: disparador, RLS,
      la huella sin privilegio de lectura, rol `lp_agente` que solo ejecuta `lp_agente_api`). Escenario compartido y diez
      siembras (RF-61 a RF-63, RF-65).
- [x] Sesión: la credencial (`plano_ag_` y 256 bits), su huella y la firma del agente para la galería, con otra clase de
      sello que la de una persona (`x-plano-agente`).
- [x] Galería: la identidad del agente (miembro solo de su negocio, sin permisos, `agente:<credencial>`), la lista
      cerrada (`servicios/entrada-agente.ts`), la constancia de cada petición antes de terminar la respuesta, las rutas de
      las credenciales (`servicios/agentes.ts`) y el candado de contactos para agentes. La versión y el comentario de un
      agente llevan el nombre de su credencial (RF-17).
- [x] App: la credencial en `abre()` (firma su huella; algo que no es una credencial, 401), el proxy que solo la deja pasar
      con esa forma en `/api/landing-pages`, la ruta `agentes/[inquilino]` y la sección «Agentes» en «Personas y permisos»
      (dar con el secreto una sola vez, revocar, bitácora).
- [x] `tools/plano-mcp`: el servidor MCP por stdio y el CLI `plano`, doce herramientas con zod (el esquema que se anuncia
      es el que valida), sin aprobar, publicar ni entregar. La credencial no se imprime; sin TLS solo va a esta máquina.
- [x] Pruebas: `tools/landing-nicho` 311 de 311; `tools/plano-mcp` 6 de 6 (MCP y CLI como procesos aparte).
- [x] Evidencia con la app de verdad (`tools/plano-mcp/evidencia/agente-en-la-app.ts`, `next start`, trío con plantillas,
      Supervisor en Chromium, trío del video): 28 de 28. Por MCP el agente genera, abre, ajusta, comenta, pide la revisión
      y el video; por CLI ve, abre y comenta; aprobar, publicar y descargar el video final, 403; otro negocio, 404;
      revocada por alguien del cliente, 401 por MCP y CLI; la bitácora con cada paso.
- [x] Fila en `docs/REVISION-rutas-publicas.md` (la ruta de las credenciales y la entrada con credencial, sin firmar).
- [x] `npm run validate` por partes sobre `6ad03b2`: 37/37 gates en verde; `prueba:tools`, 25 suites y 3 008 pruebas
      (soporte-sap sola y las demás en dos tramos, en primer plano). Antes, tres gates en rojo por lo nuevo: el asiento
      del inventario (la herramienta y la migración), la ruta sin declarar en `prueba:a2a` y el README de `plano-mcp`.
- [x] Tras las firmas, los gates sobre `498c5fd`: 36/36 en verde (solo cambiaron documentos; las suites de herramientas
      son las de `6ad03b2`).
- [x] C3 de la entrada de agentes y CDC de la superficie MCP, redactados fuera del registro.
- [x] **Firmas** (TAR-31): lisagomez (responsable del proyecto), 2026-11-14, con las recomendaciones tal cual. El C3, en
      `docs/goals/plano-c3-entrada-agentes.md`; el CDC, en la bitácora («capa A basta»). Quedan por construir **antes de
      dar una credencial para un cliente real**: que venzan a los 90 días (con aviso la semana antes), el tope de 600
      peticiones por hora por credencial y la bitácora en la base. Y desde ya: Plano se conecta solo a agentes sin
      terminal ni ejecución de código en la misma sesión (en Hermes, un perfil aparte, nunca el canal de Telegram).
- [x] Visto al validarlo: los negocios sintéticos usan fuentes del sistema sin archivo, y el render del video solo usa las
      que trae la marca: su video se escala («la familia «Georgia» no tiene archivo»), lo pida una persona o un agente. Es
      de la fase 7; Turno 25 trae sus fuentes y rinde.

**Distinto de lo planeado, a propósito (fase 8):**
- En la base, `lp_agente_api` **solo** busca la credencial y anota: las escrituras del agente (versiones, comentarios)
  pasan por el almacén de la galería, como las de las personas, porque la galería todavía no habla con Supabase (ni
  con la sesión de una persona). Entran a `lp_agente_api` cuando Plano pase a la base real.
- La pantalla «Agentes» compila y la llama la ruta que prueban la galería y la evidencia, pero no la vi en un navegador:
  esta app no tiene sesión de Supabase en la máquina.

### Fase 9: Publicación probada en el laboratorio
**Objetivo**: registrar que una persona del laboratorio probó la versión aprobada en su vista de laboratorio (con su
huella), exigirlo para publicar en el dominio del cliente y reservar publicar al permiso `publica`, sin tocar las tres
reglas del 2026-11-10. RF-5, RF-23, RF-64, RF-68 y RF-69.
**Validación**: sin la prueba del laboratorio de esa huella no se publica; con ella, Caddy de prueba sirve byte por byte
lo aprobado; una página con formulario y aviso sin vigencia no se publica.

**Subtareas** (al entrar a la fase, 2026-11-14): ya estaban RF-5 (publicar pide `publica`), RF-23 (nada POR CONFIRMAR),
RF-64 (con formulario, el aviso vigente) y RF-69 (la huella aprobada, recalculada al armar el sitio). Faltaba RF-68.
- [x] Almacén: `PruebasDeLaboratorio` (leer y dejar la prueba), en archivo (`pruebas/000005.json` por versión, creada en
      exclusiva) y en Supabase (`20261114200000_lp_plano_prueba.sql`): la deja solo una persona del laboratorio, miembro
      del negocio, sobre una versión con una aprobación de esa huella; quién y cuándo los pone la base; no se cambia ni
      se borra. `lp_exige_publicable` la exige: sin ella, el publicador no registra la publicación. Seis siembras.
- [x] Reglas: `revisaPublicacion` no deja publicar sin la prueba de esa versión y esa huella, en ningún dominio.
- [x] Galería: `POST /api/publicacion/<negocio>/<landing>/prueba` (la versión que sirve la vista de laboratorio, con la
      huella recalculada del render; no pide `publica`); la previa trae la prueba, la dirección de la vista y si quien
      mira puede probar; un agente, 403 (`prueba-laboratorio` en la lista cerrada).
- [x] App: la ruta y, en «Publicar», el bloque «Antes de publicar, el laboratorio la prueba» (abrir la vista y «La probé
      en el laboratorio»; probada, quién y cuándo). Fila en `docs/REVISION-rutas-publicas.md`.
- [x] Pruebas: `tools/landing-nicho` 314 de 314 (la prueba en las reglas, en la galería y en la base; la de acceso de la
      fase 1 deja ahora la prueba antes de publicar).
- [x] Evidencia `evidencia/publica-probada-caddy.ts`, 21 de 21, con el trío (plantillas), el Supervisor en Chromium y
      un Caddy real: sin la prueba, 422 con el motivo; alguien del cliente no la deja; la persona del laboratorio abre la
      vista y la deja; se publica y por HTTPS se sirve **byte por byte lo que se probó**; sin `publica` no se publica; una
      versión nueva no se publica con la prueba de la anterior.
- [x] Visto al validarlo: `evidencia/publicacion-caddy.ts` y `recorrido-final.ts` (PRP-014) ya no corren tal cual desde
      la fase 1 (la galería pide la firma de la persona y la app su sesión); quedan marcadas y las sustituyen la de esta
      fase y la de la fase 10. Dos corridas de la suite de `tools/plano-mcp` no terminaron con sus seis pruebas en verde;
      cinco seguidas después, 3-4 s cada una, sin procesos sueltos: no se reprodujo.
- [x] `npm run validate` por partes sobre `b49c933`: 37/37 gates en verde; `prueba:tools`, 25 suites y 3 011 pruebas
      (`plano-mcp` terminó normal en su tramo). Antes, `verifica:gates` en rojo: la evidencia se llamaba
      `prueba-laboratorio-caddy.ts` y el verificador toma como archivo de pruebas todo lo que empieza con `prueba-`;
      ahora es `publica-probada-caddy.ts`.

**Distinto de lo planeado (fase 9):**
- RF-64 (formulario sin aviso vigente) no entra a la evidencia: Turno 25, el único con formulario, no llega a aprobarse
  con textos POR CONFIRMAR. Lo prueban las reglas («Turno 25 no se publica») y no cambió.
- La prueba se exige en **todos** los dominios, también los de prueba: el Caddy del laboratorio hace de dominio del
  cliente.

### Fase 10: Validación Final
**Objetivo**: Plano funcionando de punta a punta en el laboratorio.
**Validación**:
- [x] `npm run validate` por partes sobre `0485148`: 37/37 gates en verde; `prueba:tools`, 25 suites y 3 011 pruebas
      (soporte-sap 428 en 213 s; la primera mitad 768 en 345 s; la segunda en dos tramos, 1 315 en 120 s y 500 en
      107 s). En segundo plano el sistema la detuvo dos veces por memoria, sin un solo rojo; se corrió en primer plano.
- [x] Playwright: brief → borrador revisado → video → ajustar → comparar → comentar → aprobar → probar en el laboratorio
      → publicar en un dominio de prueba, y el mismo flujo por MCP y CLI
- [ ] Criterios de éxito cumplidos; el de los 10 minutos lo mide el laboratorio con una persona

**Subtareas** (2026-11-14):
- [x] Sesiones de verdad en el navegador: una Supabase LOCAL propia del laboratorio de Plano
      (`tools/landing-nicho/laboratorio/supabase`, proyecto `plano-lab`, puertos 5463x; solo base, GoTrue, PostgREST y
      Kong), como la del laboratorio de la clínica. No toca la base compartida ni los stacks `sgi-local` y
      `clinica-dental-lab`. La app se construye con su URL y su llave anónima (las de demo de todo Supabase local; no se
      imprimen). Las páginas siguen en el almacén del laboratorio.
- [x] Las 13 migraciones `lp_`, aplicadas dos veces en ese Postgres de Supabase real (no solo en PGlite): sin error;
      28 tablas `lp_`, todas con RLS; `anon` sin privilegios en ninguna y sin poder ejecutar ninguna función `lp_`;
      ninguna función `SECURITY DEFINER` en `public`; los cinco roles de servicio sin `bypassrls`.
- [x] Evidencia `tools/landing-nicho/evidencia/plano-de-punta-a-punta.ts` (con `_entorno-final.ts`): **65 de 65** el
      2026-11-14, dos corridas seguidas, 145 s. Tres personas crean su cuenta en la app y recorren la guía de la capa; la
      primera se queda como laboratorio y da de alta a Ana (Nogal y Sal: aprobar y publicar) y a Tere (Turno 25:
      aprobar); cada una ve solo su negocio.
      · Nogal y Sal, en la pantalla: Ana llena el brief (con su funnel) → cuatro páginas «Por aprobar» (el Supervisor
        del trío) → pide el video → ajusta → compara la 1 con la 2 → comenta → revisa (aprobado) → aprueba → da de alta
        `nogal-y-sal.test`; sin la prueba no puede publicar ni dejarla; el laboratorio abre su vista y la deja; Ana
        publica y Caddy sirve por HTTPS **byte por byte** lo probado. Del brief a publicada, 19 s de máquina.
      · Faro Textil, conducido por un agente: el laboratorio define su marca y da la credencial en la pantalla (se ve
        una vez); por MCP el brief (madre y tres nichos) y una página, por el CLI el mismo brief y otra página: revisión,
        video, ajuste, comparación y comentario. Aprobar, publicar y dejar la prueba con la credencial: 403, en rojo en
        la bitácora de la pantalla. El laboratorio ve lo del agente a su nombre, lo aprueba y lo prueba, y no se publica:
        lleva formulario y el aviso no está vigente (RF-64). Otro agente, por el CLI en Nogal y Sal, ajusta una página
        que Ana aprueba, el laboratorio prueba y Ana publica (`/capacitaciones-y-juntas/`), servida byte por byte.
      · Turno 25: Tere llena el brief → cuatro páginas «Por aprobar» → pide el video → **9:16 y 16:9 con «BORRADOR · sin
        aprobar» en cada cuadro, su idea y su hoja de cuadros** (el final no se descarga sin aprobar); ajusta, compara,
        comenta, revisa y aprueba; el laboratorio la prueba, y no se publica: dirección canónica por confirmar y
        formulario sin aviso vigente (las reglas del 2026-11-10).
- [x] La pantalla de entrar decía «para revisar tus reels» también al volver a Plano: ahora dice para qué es la cuenta
      según a dónde vuelve (`paraQueEsLaCuenta`; reels y sistema de gestión, sin cambios).

**Criterios de éxito**, al cerrar la fase:
- Demo agent-first de Turno 25: sí (borrador revisado, video 9:16 y 16:9 marcado, idea y hoja de cuadros). El video lo
  pide una persona con un clic o un agente con `plano_pide_video`; no sale solo al terminar el brief.
- Demo por MCP y por CLI, con los rechazos en la bitácora: sí.
- Datos de visitantes: las siembras de las fases 3 (modelo) y 7b (servicios externos); el video solo lee los textos de
  la versión (`hechos`, `textos`, logo, imágenes). Sin siembra propia en composición y cuadros.
- Render sin red: la prueba de la fase 6.
- Los 10 minutos con una persona: **pendiente, lo mide el laboratorio**.
- `validate`: en verde (arriba). Firmas: las de cada fase, todas del laboratorio; esta fase no cambió prompts, modelos,
  gates ni ruteo, así que no pide una nueva.
- La build de `validate` reemplaza la de la evidencia: para volver a correr `plano-de-punta-a-punta.ts` hay que
  construir otra vez con la URL de `plano-lab` (el script lo comprueba y, si no, se detiene y lo dice).

**Visto al validarlo (sin cambiar, para decidir):**
- El editor dice «La versión 1 no se ha revisado» de un borrador que el Supervisor del trío ya aprobó («Por aprobar»), y
  aprobar pide revisarlo otra vez en el editor. Es más estricto, no menos; importar la revisión del trío cambiaría qué
  cuenta para aprobar (superficie de CDC).
- El Supervisor exige que cada página enlace a las de todos los nichos del negocio: un brief con una parte de los nichos
  sale rechazado (`seo_completo`). Para un agente que pide un solo nicho, eso es un rechazo sin aviso previo.
- De los negocios sintéticos, solo Nogal y Sal se publica de punta a punta: Sonrisa Norte es de salud y el Supervisor
  no la aprueba sin el dictamen de su giro; Faro Textil lleva formulario con un aviso ficticio. Los videos de Nogal y Sal
  y de Faro Textil se escalan por la fuente sin archivo (Georgia), como en la fase 8.
- RF-64 sí entra ahora a la evidencia (Turno 25 y Faro Textil), al revés de lo que dijo la fase 9: la página de
  despachos de Turno 25 llega a aprobarse.
- Detalles de pantalla: en «Agentes», «La dio 9c57…2aa5» en vez de «tú»; en «Comentarios», «1 abiertos» y debajo «Nadie
  ha comentado la página» cuando el comentario es de una sección.

---

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

> Esta sección CRECE con cada error encontrado durante la implementación.

### 2026-11-11: una herramienta de terceros puede hablar por su cuenta
- **Error evitado**: la spec decía «render solo en local», y HyperFrames manda telemetría a PostHog por defecto.
- **Fix**: telemetría apagada **y** render sin red; una prueba demuestra que no sale nada.
- **Aplicar en**: todo paquete que entre a una ruta con datos de un cliente: buscar telemetría antes de adoptarlo.

---

### 2026-11-12: una regla nueva sobre una tabla vieja se suma, no se reescribe
- **Error evitado**: las migraciones se aplican a mano y se repiten. Reescribir la política «miembro: ver» de los
  contactos en la migración nueva se deshacía al volver a aplicar la del PRP-014 (que hace `drop policy` y la recrea).
- **Fix**: los permisos nuevos son políticas `as restrictive` con nombre propio y disparadores aparte
  (`lp_aprobacion_revisada`, `lp_*_exige_publica`). Las de antes siguen intactas y la regla nueva se suma.
- **Aplicar en**: toda migración que endurezca una tabla de otra fase.

### 2026-11-12: una siembra que no compila no prueba nada
- **Error**: dos siembras de `acceso-base.ts` buscaban un texto con un salto de línea distinto o dejaban un paréntesis de
  más; la prueba cayó por sintaxis, no por la garantía.
- **Fix**: cada siembra exige primero encontrar su texto en la migración y la prueba dice cuál garantía no cayó.
- **Aplicar en**: siembras sobre SQL.

### 2026-11-12: con dos defensas, una siembra tiene que quitar las dos
- **Error**: la siembra que quitaba el chequeo «solo una persona cierra» no cayó: la restricción de la tabla (quién cerró y
  cuándo, los dos o ninguno) seguía rechazando el cierre sin persona.
- **Fix**: las siembras aceptan varios cambios; esa quita el disparador y la restricción. Que cada defensa sola no rompa la
  garantía es bueno; la siembra prueba que la garantía depende de ellas.
- **Aplicar en**: toda garantía con defensa en profundidad.

### 2026-11-12: SQL con `$$` dentro de un comando de shell
- **Error**: un comando con un heredoc de Python que llevaba SQL con `$$` y comillas invertidas no lo pudo analizar el
  chequeo de seguridad del entorno y no se ejecutó.
- **Fix**: el código largo va a un archivo con la herramienta de escribir y se ejecuta aparte.
- **Aplicar en**: cualquier edición que mueva bloques de SQL o de plantillas.

### 2026-11-12: una huella pública va con su prefijo `sha256:`
- **Error**: el segundo `validate` de la fase 6 se paró en `audita:secretos`: la huella del navegador en `navegador.json`
  eran 64 hex sueltos, la forma de un token de Hetzner. La auditoría ya exceptúa `sha256:<hex>`, el ancla pública.
- **Fix**: `huella: "sha256:<hex>"` en el archivo y en el código. Como la auditoría lee toda la historia, los dos commits
  locales de la fase (sin subir a ningún remoto) se rehicieron en uno sin ese blob; no era un secreto: nada que rotar.
- **Aplicar en**: toda huella que se guarde en el repo: siempre `sha256:<hex>`, y `npm run audita:secretos` antes de
  cerrar la fase.

### 2026-11-12: una herramienta nueva trae su README con las secciones de producto
- **Error**: el primer `validate` de la fase 6 se paró en `revisa:readmes`: el README de `tools/plano-video` no tenía «Casos de
  uso» ni «Requerimientos de infraestructura» con sus viñetas (Runtime, Dependencias del sistema, CPU…, Almacenamiento,
  Salida del perímetro), en ese orden y antes de «Uso».
- **Fix**: las secciones, con datos medidos (tamaño del video, tiempo de render).
- **Aplicar en**: toda herramienta nueva en `tools/`: `npm run revisa:readmes` antes del commit.

### 2026-11-12: la tipografía de la marca es una pila CSS, no una familia
- **Error**: el video pedía «Source Sans 3, ui-sans-serif, …» como familia; el compilador la rechazó por su nombre.
- **Fix**: se toma la primera familia de la pila (`primeraFamilia`) y el compilador exige que tenga archivo: una fuente de
  la máquina cambiaría los cuadros de una máquina a otra.
- **Aplicar en**: todo lo que rinda la marca fuera de la página: fuentes con archivo, nunca del sistema.

### 2026-11-12: comparar dos videos con pérdida pide una tolerancia, no una huella
- **Error**: «borrador y final iguales fuera de la franja» con `framemd5` dio 240 de 240 distintos.
- **Fix**: se midió (PSNR 54,7 dB: ruido de compresión) y se compara por PSNR por cuadro con un umbral calibrado contra un
  cambio real. La huella exacta sí vale entre dos renders iguales.
- **Aplicar en**: toda comparación de videos o imágenes con pérdida.

### 2026-11-12: «sin persona» tenía cuatro defensas, no dos
- **Error**: la siembra que quitaba el disparador y el `not null` de quien sube no cayó: sin `auth.uid()`, la política de
  membresía y la de las variantes también rechazan.
- **Fix**: la garantía se prueba además «por debajo» (como el dueño de la base, sin RLS), donde solo quedan el disparador
  y el `not null`. Así la siembra prueba lo que dice.
- **Aplicar en**: toda garantía que también cubra el RLS: probarla por debajo para que su siembra signifique algo.

### 2026-11-12: el chequeo de tipos corrió antes de la última prueba
- **Error**: `tsc` del repo pasó, y después se escribió `pruebas/imagenes-galeria.ts`; `node --test` la corre sin revisar
  tipos, así que el `validate` de `a799f21` se paró en ella (un `Uint8Array` como cuerpo de `fetch`).
- **Fix**: el cuerpo va como `Blob`. Y el `tsc` del repo se corre después del último archivo, no a mitad.
- **Aplicar en**: toda fase: `npx tsc --noEmit` justo antes del commit, no antes de las pruebas.

### 2026-11-12: una aserción sobre toda la página prueba de más
- **Error**: «la foto va en lugar del mosaico» buscaba el mosaico en todo el HTML, y el cierre también lo lleva.
- **Fix**: la aserción mira solo la sección de la primera pantalla.
- **Aplicar en**: pruebas del render: acotar a la sección que se cambió.

### 2026-11-12: una validación larga corriendo mientras se edita no prueba la foto que se cree
- **Error**: el `validate` tras el commit de la firma del CDC siguió corriendo mientras empezaba la fase 4 en el mismo
  worktree: su verde es de un árbol a medias, no del commit.
- **Fix**: se dice así y se corre otro completo al cerrar la fase. Mejor: no editar el worktree hasta que termine.
- **Aplicar en**: todo `validate` que se cite como evidencia de un commit.

### 2026-11-13: una prueba de otra herramienta en rojo, y el resumen sin decir cuál
- **Error**: el `validate` de `de20329` se paró en `prueba:tools` con «tools/dictado: 1 falladas de 169» y nada más. Sola
  pasaba 169 de 169, 44 veces seguidas. El resumen filtraba `✖` y `Error:` al principio de la línea, y `node --test` sin
  terminal escribe TAP (`not ok N - nombre`, con `error:` sangrado): no mostraba ninguna línea.
- **Fix**: el resumen también muestra `not ok` y `error:`. Con ocho corridas a la vez se reprodujo: la prueba del hook de
  voz medía una sola corrida de bash contra 100 ms y con la máquina cargada dio 106 (arreglo en el PRP-003).
- **Aplicar en**: toda prueba roja que no es de la fase: reproducirla con carga antes de llamarla «inestable», y que el
  resumen nombre la prueba.

### 2026-11-13: un commit que no depende del chequeo de tipos corre aunque falle
- **Error**: dos veces el mismo día. Primero `tsc; eslint; git commit` (con «;»); después `tsc | tail -3 && … && git
  commit`: con el tubo, el código que cuenta es el de `tail`, no el de `tsc`. Las dos guardaron errores de tipos.
- **Fix**: se corrigieron y se rehicieron los commits locales. El chequeo va sin tubo, o con `set -o pipefail`, y el
  commit después de `&&`.
- **Aplicar en**: todo commit: `set -o pipefail; npx tsc --noEmit | tail && … && git commit`.

### 2026-11-13: la casa temporal del render dejaba un enlace dentro del paquete
- **Error**: con voz, el render deja el directorio de PulseAudio como enlace en su casa temporal, que vivía junto al
  video; el trío, al sacar la huella del paquete, lo leyó como archivo (`EISDIR`) y la corrida escaló.
- **Fix**: el render borra su casa al terminar, también si falla; la prueba del render lo comprueba.
- **Aplicar en**: todo proceso que escriba dentro de un paquete que se va a firmar por huella: lo temporal, fuera.

### 2026-11-13: un validate que el sistema detiene por memoria se corre por partes
- **Error**: cuatro `validate` seguidos los detuvo la falta de memoria de la máquina, siempre en las pruebas de
  soporte-sap (su `node --test` llega a 2,2 GB); ninguno llegó a un rojo de verdad.
- **Fix**: con el sí del laboratorio, por partes: soporte-sap sola y luego los gates en su orden, con `prueba:tools`
  sin ella. Verde en 37 de 37 más 428 de 428, unos 13 minutos en total.
- **Aplicar en**: toda validación en esta máquina con la sesión abierta: si el sistema la detiene, no relanzarla igual;
  proponer las partes.
- **Y si la detiene incluso por partes** (fase 7: en segundo plano la cortó en soporte-sap, con 12 GB libres y la swap
  casi llena): en primer plano, en tramos de menos de 10 minutos cada uno: soporte-sap sola (2 min 22 s), los gates
  sin `prueba:tools` (unos 6 min) y `prueba:tools` en dos mitades (4 min y 2 min 20 s). Verde, sin cortes.
- **Fase 10 (2026-11-14)**: la swap llena por procesos de días la cortó dos veces en segundo plano, incluso soporte-sap
  sola. Con el sí del laboratorio se cerraron una sesión de agente quieta, el gateway de Hermes y un servidor de
  desarrollo de otro proyecto (de 4 095 a 2 969 MB de swap), y en primer plano pasó todo. La segunda mitad de
  `prueba:tools` va en dos tramos (`extractor-documental` y `landing-nicho` son las más largas).

### 2026-11-15: verde aquí no es verde en el CI, y un gate cortado seguía corriendo
- **Error**: el CI del PR #305 salió en rojo con lo que aquí pasaba. La máquina de GitHub no tiene FFmpeg y su AppArmor
  no deja al render aislarse sin red (cinco pruebas); `prueba:tools` pasó de su tope; y el tope mataba solo al `sh` de
  fuera, así que soporte-sap siguió corriendo y tumbó al buzón, que venía detrás.
- **Fix** (CDC del 2026-11-15): el CI instala FFmpeg y abre los espacios de nombres en su máquina desechable;
  `prueba:tools` sube a 1 800 s; el runner corta al grupo de procesos entero, con cinco pruebas y sus siembras.
- **Aplicar en**: toda dependencia del sistema que una herramienta pida (su README la declara) entra en el mismo
  cambio al paso del CI que la instala. Antes de pedir un merge, se mira cuánto le queda a cada tope en el CI de
  `main`, no en esta máquina: el runner de GitHub es más lento.

## Gotchas

- [ ] HyperFrames publica casi a diario: fijar exacto y no seguir `latest` (subir es su propio CDC)
- [ ] El navegador de HyperFrames se baja solo si falta: proveerlo antes, por huella, o el render sin red falla
- [ ] El Supervisor mide en Chromium: sin navegador, sus reglas quedan `no_ejecutable`, que es rechazo
- [ ] Una tabla nueva entra al contrato del producto (§4) antes de construirse, y cada migración al `cubre` de su activo
- [ ] Un PRP, una spec o una migración nuevos cambian el inventario: `npm run inventario:vista` en la misma entrega
- [ ] Nada se llama `T` + número (el verificador lo lee como caso-trampa): Turno 25 va como `TURNO_25` o `DOMINIO_TURNO`
- [ ] Los recorridos contra Next en desarrollo abren `localhost`, no `127.0.0.1`
- [ ] Copiar algo de god-animation, edicion-de-video o sfstudio: no (sin licencia); sus ideas, sí

## Anti-Patrones

- NO crear nuevos patrones si los existentes funcionan
- NO ignorar errores de TypeScript
- NO hardcodear valores (usar constantes)
- NO omitir validación Zod en inputs de usuario
- NO usar `service_role` en superficies de negocio (control C7: tiene BYPASSRLS)
- NO editar un skill, un prompt, una regla del Supervisor o el ruteo sin CDC (control C1)
- NO dar a un agente una ruta que apruebe, publique o entregue, ni «por ahora»
- NO mandar contenido del cliente a un servicio de video, de imágenes o de visión

---

*PRP pendiente aprobación. No se ha modificado código.*
