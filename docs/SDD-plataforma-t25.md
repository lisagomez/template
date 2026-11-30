# SDD — La plataforma t25 (`tools/plataforma`): llevar un producto a clientes B2B sin romperles sus cifras

> **Estado al 2026-11-24:** `@tu-scope/plataforma` **0.5.1**. Blueprint con el laboratorio completo: **todo escucha en
> `127.0.0.1`, con tenants sintéticos; no se publicó ni se expuso nada**. En `main` desde el 2026-11-22 (#350, #352);
> 0.4.4 por el #355; 0.4.5 (N21 y `./superficies`) y 0.5.0–0.5.1 (el guarda de saltos y lo del revisor fresco) por el PRP-020.
>
> **Qué es este documento.** El CÓMO y el PORQUÉ del diseño: piezas, fronteras, decisiones y lo que se aprendió al
> construirlo. El QUÉ (requisitos EARS, actores, impacto C4, fuera de alcance) está en la **spec 019**
> (`.claude/specs/019-plataforma-t25/`, aprobada por el laboratorio el 2026-11-23 con el número 018, que el 24/11 se
> quedó `018-motores-de-video`; hasta que entre a `main`, justo después de aquella, vive en la rama `specs/019-plataforma`). El plan de trabajo está en `.claude/PRPs/PRP-020-plataforma-t25.md`. Cómo se
> instala y se usa está en `tools/plataforma/README.md`.
>
> **Fuentes.** El goal `docs/goals/plataforma-t25.md`, la propuesta del laboratorio
> `docs/goals/plataforma-t25-propuesta.md`, el reporte de cierre `docs/goals/plataforma-t25-reporte.md` (la tabla de
> riesgos de ese reporte es la fuente del estado de cada riesgo; aquí no se copia), la evidencia de
> `tools/plataforma/evidencia/` y el código. Nada de lo que sigue sale de otro lado.

## 0. El veredicto, primero

- **Lo que existe y está probado.** El camino completo de un producto (el Oráculo y el Estudio de dashboards) hasta un
  tenant: contrato único, plano de control con RLS forzada, releases firmados, agente de sync con preflight en sombra,
  aprobación humana y rollback por SLO, cuatro superficies (MCP por stdio, MCP remoto OAuth 2.1, A2A con sala de
  aprobación, web por rol), trazas sin contenido, grafo de soluciones y operación celular. Las pruebas son 55 (0.5.1; 41 en 0.4.4) y
  los sabotajes 43, todos en rojo. Un revisor que no construyó nada lo revisó en seis pasadas y cerró «sin bloqueantes
  y sin menores abiertos» (`evidencia/veredicto-revisor.md`).
- **Lo que no es.** No está en producción ni puede estarlo todavía. El IdP es sintético: demuestra el flujo y no
  autentica a nadie. La llave de releases es la del laboratorio. Cloudflare solo está emulado. Publicar cualquier
  superficie espera el C3, la AISIA de los agentes y un IdP real, y lo decide el laboratorio (sección 8).
- **La idea que lo sostiene.** **Ninguna actualización llega a un cliente sin su prueba y sin su aprobación**, y
  ningún tenant ve nada de otro. Todo lo que toca a terceros (publicar, exponer, datos reales, firmas) queda **listo
  para decidir, no decidido**.

## 1. El problema

Turno 25 tiene productos que funcionan en el laboratorio, pero no tenía el camino por el que un producto llega a un
cliente B2B y se mantiene vivo ahí. Sin ese camino, cada cliente tendría su copia y sus roles inventados, y las
actualizaciones a mano podrían cambiarle una cifra sin que nadie lo note. Tampoco quedaría rastro de qué se arregló
dónde (spec 019, «Contexto y objetivo»).

Tres formas de despliegue, las tres en el mismo código:

| Forma | Dónde corre | Qué la distingue | Evidencia |
|---|---|---|---|
| **F1 · en su red** | la red del cliente, `docker compose` con redes `internal: true` | el agente de sync y el runtime sin internet; la **puerta** es la única salida (GET de releases, POST de reportes sin cifras) | `evidencia/f1-recorrido.txt`, `f1-mcp-stdio.txt` |
| **F2 · pool y silo** | la plataforma, multitenant (pool) o un tenant solo (silo, anillo LTS) | SSO, MCP remoto y web por rol; aislamiento por base | `f2-mcp-remoto.md`, `f2-web-por-rol.txt`, `f2-silo-lts.txt` |
| **F3 · agente partner** | un agente ajeno que llama por A2A | encarga aplicar un arreglo; una persona lo aprueba en la sala | `f3-a2a-grafo.txt` |

## 2. Lo que se descubrió al construirlo

Cada punto cambió el diseño. El detalle y la prueba de cada uno están en el reporte («Dónde la propuesta estaba mal» y
«Hallazgos del recorrido»).

### 2.1 Sigstore keyless no cabe en «nada se publica»
La propuesta pedía Sigstore/cosign. El modo keyless sube cada firma a un log público, y eso choca con la regla de no
publicar nada. **Se firma con SSH**: `ssh-keygen` firma y Node verifica SSHSIG con `node:crypto`, así que el tenant no
necesita binarios para verificar. Sigstore quedó como propuesta (CDC 5).

### 2.2 El preflight no ve las fallas de carga, y por eso existe el SLO
El release 1.3.0 lleva un defecto sembrado: sube MetricFlow a 12 procesos. Las cifras no cambian, así que **pasa el
preflight**. Pero aplicado ocupa 2246 MB contra un presupuesto de 1536 MB. Solo lo caza el SLO tras aplicar, que lo
revierte solo. **El SLO tras aplicar no es opcional**: es la única defensa contra lo que una copia en sombra no puede
reproducir.

### 2.3 Un contract sin expand bloqueaba instalar desde cero
La regla «expand en un release anterior» impedía instalar la última versión en una base nueva. Ahora, en base nueva,
**el contract se salta y se anota**. Al principio se saltaba sin anotar, y el release siguiente lo reclamaba (hallazgo
2, con regresión en `pruebas/sync.ts`).

### 2.4 El reporte saliente filtraba una cifra
El motivo del reporte que sale del tenant citaba una cifra dorada. Ahora **solo lleva nombres de pasos, estados,
huellas y conteos** (`motivoSaliente`, prueba en `sync.ts`). Es la regla C4 de todo lo que cruza el perímetro.

### 2.5 El redondeo escondía una dorada distinta
El informe mostraba «10.4541 | 10.4541 | ✗ DISTINTA». La diferencia era real (10.454084 contra 10.454098), pero quien
aprueba no la veía. **Una dorada distinta se escribe con la precisión que la haga visible** (hallazgo 21). Al hacerlo,
una cifra de 1000 o más perdía el separador de miles: era el N21, cerrado en 0.4.5 (`maximumSignificantDigits` en vez de
`toPrecision`).

### 2.6 Un sabotaje solo prueba el camino que alguien imaginó
Los 29 sabotajes del constructor pasaban y aun así el revisor fresco entró por dos puertas que nadie había sembrado.
La primera: el frente A2A no comprobaba el permiso de la herramienta. La segunda: con `task_id`, un tenant tomaba la
tarea de otro. Los dos bloqueantes se cerraron en 0.4.0 (release 1.8.0) con siete sabotajes vivos nuevos. **El
revisor fresco va DESPUÉS de la suite, no en su lugar.**

### 2.7 Un release reconstruido en el mismo número
El 1.7.1 se construyó con cambios sin commit, y durante el desarrollo se reconstruyeron versiones ya publicadas con el
mismo número. **El constructor rechaza ahora las dos cosas** (prueba en `release.ts`). Los releases ya publicados del
laboratorio (1.0.0–1.7.1) no se rehacen, y la procedencia del 1.7.1 queda declarada como inexacta.

### 2.8 Mover un tenant podía borrarlo
`mueveTenant` empezaba borrando el destino. Con origen igual a destino, con enlaces simbólicos o con el destino
ocupado por otro tenant, el tenant se borraba. Ahora **el destino no se borra nunca**: si existe, no se mueve. Las rutas
se comparan reales y solo se deshace la copia propia (0.4.2, M6 del revisor). Desde 0.4.4, el cambio de celda y su
línea de bitácora van **en una sola transacción** (N22).

### 2.9 El código de error tenía forma de caso-trampa
Los errores visibles se escribían `«T»+«25-DAT-004»`. Ese formato («T» y dos dígitos) coincide con el de un
identificador de caso-trampa, y `verify:gobernanza` lo rechazó. Ahora se escriben en minúsculas: `t25-dat-004`.

### 2.10 El release que todos rechazaron (1.9.0, 2026-11-24)
El 1.9.0 llevaba el Oráculo 1.6.1, la 1.6.0 con su contrato corregido y la misma huella que firmó el CDC. El preflight lo
rechazó en los tres tenants de la pool: frente al contrato que tenían instalado (el primero de 1.6.0), las entradas
estrictas y los efectos nuevos son un cambio **mayor**, y el release lo declaraba como parche. Las doradas salieron 6/6
iguales: las cifras no cambiaban, y aun así un cliente que mandaba campos de más se habría roto sin aviso. El CDC lo había
llamado «menor». Como un release publicado no se rehace, el 1.9.0 quedó en el registro, rechazado. **El constructor
aplica ahora la misma regla antes de publicar**, con las funciones del preflight. La primera versión (0.5.0) comparaba
con el release al que apunta el canal y solo al construir. El revisor fresco la esquivó por los dos lados, y en 0.5.1
compara con cada release desde el que un tenant puede llegar y vive también en `publicaCanal`. El 2.0.0 lleva el
Oráculo 2.0.0 y la plataforma 0.5.0.

## 3. Principios de diseño

1. **Un contrato, todas las superficies.** Un esquema zod por producto genera el `tools/list` del MCP (stdio y remoto),
   el `--help` del CLI y las skills de la Agent Card. La prueba de contrato lee **la superficie que corre**, no el archivo
   (`src/contrato/superficies-reales.ts`).
2. **Núcleo sin plataforma.** El núcleo (`.`) no importa React, Next, Supabase ni Cloudflare. Lo que los necesita vive
   en subpaths aparte (constitución, principio 3; prueba L9).
3. **El tenant sale del token, nunca de un argumento.** Un `tenant` en los argumentos, en una cabecera o en la query se
   ignora. El runtime de un tenant solo tiene su base: no hay forma de nombrar otro.
4. **Nada se aplica sin prueba en sombra y sin aprobación atada a una huella.** El admin firma la huella sha256 del
   informe: aprobar un informe no aprueba otro.
5. **Revertir es volver a una ranura que nunca se tocó.** Aplicar es un `rename` atómico del puntero.
6. **Solo conteos, huellas y nombres fuera del perímetro.** El reporte del sync, las trazas y el grafo no llevan
   contenido de negocio.
7. **Medido o «por medir».** RPO/RTO, coste y latencia se declaran solo con medición, y la del laboratorio vale solo
   para el laboratorio.
8. **Cada control con su sabotaje.** Un control que nadie rompió a propósito no está probado.

## 4. Arquitectura, pieza por pieza

```
  laboratorio (Turno 25)                           tenant (F1 en su red, o ranura en la pool/silo)
  ───────────────────────                          ─────────────────────────────────────────────
  contrato zod ─► Oráculo / Estudio                agente de sync (un ciclo por invocación)
  construye release ─► release.json firmado          verifica firma contra el ancla fijada (sha256)
        │            (SSH, SBOM, procedencia)        preflight EN SOMBRA sobre una copia
        ▼                                            informe ─► aprobación del admin (firma la huella)
  registro + canales (lab · canario ·                aplica: ranura nueva + rename del puntero
  estable · lts), estado de celda firmado ──────►    vigila el SLO con tráfico ─► revierte solo
                                                     reporte sin cifras ─► plataforma
                                                   runtime (MCP stdio) sobre su base y su capa
  plataforma (pool)
  ─────────────────
  IdP :7401 ─► MCP remoto :7410 ─► runtime del tenant      web por rol :7430 (BFF) ─► MCP remoto
  A2A :7420 + sala de aprobación ─► grafo de soluciones    colector OTLP :7440 (lista blanca)
  plano de control (Postgres; PGlite en el laboratorio): tenants, celdas, RBAC, credenciales, bitácora
```

Todos los puertos son los del laboratorio, siempre en `127.0.0.1`. Exponer cualquiera es gate humano (C3 + C4).

| Pieza | Código | Qué hace | Prueba o evidencia |
|---|---|---|---|
| Contrato único | `src/contrato`, `src/contratos` | zod → `tools/list`, `--help`, Agent Card; contratos de `oraculo`, `estudio` y `plataforma`; el Oráculo lee un JSON **generado** (`t25 genera-contratos`) y sigue sin dependencias | `pruebas/contrato.ts` |
| Plano de control | `migraciones/001-004`, `src/control` | celdas, tenants, RBAC común (8 roles sobre un catálogo de permisos), credenciales de agente con alcance y revocables, break-glass con caducidad, enrutador `tenant → celda → región`, bitácora append-only encadenada, presupuestos de LLM; RLS forzada | `pruebas/control.ts` |
| Release firmado | `src/release`, `src/laboratorio/construye-release.ts` | `release.json` con versiones, digests, migraciones expand/contract, paquete semántico, runtime, SLO, modelos pineados, SBOM CycloneDX 1.6 y procedencia in-toto/SLSA (L1 a lo sumo: builder local); productos **autocontenidos** en tar.gz determinista; punteros de canal firmados con caducidad | `pruebas/release.ts` |
| Agente de sync | `src/sync` | `al_dia`, `firma_rechazada`, `ancla_cambiada`, `anillo_congelado`, `preflight_rechazado`, `esperando_aprobacion`, `aplicado`, `revertido`; se instala en el tenant **autocontenido** (`cli-agente.js`, su `dist` y `zod`) | `pruebas/sync.ts`, `f1-recorrido.txt` |
| Preflight en sombra | `src/sync/preflight.ts`, `src/semantica` | migraciones en copia, `dbt build` + `test`, `mf validate-configs`, diff semántico transitivo (tableros tocados), consultas doradas contra un **conteo directo propio** (`laboratorio/directo-doradas.py`), contrato por salto de versión y huella, regresión de conducta | `pool-1.8.0.txt` |
| Ranuras y runtime | `src/sync/ranuras.ts`, `src/runtime` | cada versión en `ranuras/<version>/`; `actual.json` dice cuál corre; el runtime importa los productos **de su ranura**, mantiene MetricFlow caliente y expone el MCP por stdio; mantenimiento con lista cerrada de operaciones | `f1-mcp-stdio.txt` |
| Superficies | `src/superficies` | IdP sintético (código + PKCE S256, `client_credentials`, RFC 8414), MCP remoto stateless como resource server OAuth 2.1 (RFC 9728 y 8707, filtro por rol, cuotas, presupuesto fail-closed), A2A con `@a2a-js/sdk` 1.3.0, Agent Card firmada (JWS ES256) y sala `tools/sala-a2a`, web BFF por rol | `f2-*.md/txt`, `f3-a2a-grafo.txt`, `pruebas/superficies.ts` |
| Observabilidad | `src/obs` | trazador OTLP propio sin contenido (lista blanca en la fuente **y** en el colector), `traceparent` de la web al almacén, errores `t25-<área>-<n> · traza <id>` con huella en el span | `otel-trazas.txt` |
| Grafo de soluciones | `src/grafo` | incidente (huella) → solución@versión → aplicación aprobada por una persona → verificación; ranking entre tenants solo por conteos; regla candidata con 3+ tenants verificados (borrador sin firmar) | `f3-a2a-grafo.txt` |
| Operación | `src/operacion` | error budget que congela el anillo (solo entran arreglos), mover tenant de celda, restaurar una celda, baja con exportación abierta y constancia, matriz de compatibilidad, costo con `null` donde no hay dato | `operacion-9.md`, `operacion-9-salida-y-baja.md`, `f9-anillo-congelado.txt` |
| Borde emulado | `borde/`, `src/borde` | el Oráculo en D1 por binding con Miniflare del wrangler pineado (4.143.1), telemetría apagada; una base por tenant, prefijo R2 por tenant | `borde-8-6.md` |
| Borde en cuenta real (laboratorio) | `src/laboratorio/cli-borde-real.ts`, `cloudflare-cuenta.ts` | el mismo Worker en una cuenta nueva (plan gratuito, jurisdicción `us`, solo sintéticos): crea, mide y borra; guarda contra la cuenta equivocada y token que no se imprime | `borde-cuenta-real.md` |

### 4.1 Por qué el sync vive en el tenant
El tenant de F1 no tiene internet. El agente llega **autocontenido**, con su `dist` y `zod` pineado, sin el repo ni el
laboratorio. Corre un ciclo por invocación, disparado por un temporizador del cliente o por una persona:

```
node agente/dist/sync/cli-agente.js --tenant <dir> --registro <url|dir> [--reportes <url|dir>] [--informe]
```

Verifica con Node, sin binarios. Habla solo con la puerta: GET de releases, canales y celdas, y POST de reportes. La
puerta registra lo que niega. Lo único que sale del tenant es el reporte: estados, huellas y conteos, nunca cifras.

### 4.2 Por qué el estado de celda va firmado aparte
El error budget congela un anillo cuando un release se revierte por SLO. Ese estado viaja firmado bajo el namespace
`t25-canal`, así no hay que editar el ancla: un ancla editada deja a todos los tenants en `ancla_cambiada`. Sin firma
válida, la celda se trata como congelada (falla cerrada). Un espejo que repite un estado «en verde» viejo es un replay
y la celda sigue congelada: el tenant recuerda el `desde`.

### 4.3 Por qué un MCP remoto y un trazador propios
El MCP remoto es un resource server sin sesión, con RFC 9728 y 8707: no necesitaba el SDK oficial. El trazador exporta
OTLP estándar sin cargar el SDK de OpenTelemetry en el tenant. El precio: las convenciones GenAI y MCP se siguen por
nombre, pero no se validaron con herramientas oficiales. La versión va pineada en el `schemaUrl` (riesgo 11 del
reporte).

### 4.4 Por qué la web vive en la herramienta y no en Next
Es la consola del laboratorio, un BFF: el token se queda en el servidor, la cookie es HttpOnly con SameSite=Lax, hay
CSRF en los POST y CSP. La web de producción iría en `src/` (golden path del repo) y hablaría con el mismo MCP remoto.

## 5. Contrato del paquete

| Campo | Valor | Nota |
|---|---|---|
| Nombre y versión | `@tu-scope/plataforma` 0.5.2 | `private: true`, `UNLICENSED`: no se publica; publicar es gate humano |
| Runtime | Node `>=22.18` | medido con 26.13.1 |
| Dependencia | `zod` 4.6.7 | la única del núcleo |
| Peers opcionales | `@a2a-js/sdk` 1.3.0, `@electric-sql/pglite` 0.5.8, `@tu-scope/estudio-dashboards` 0.1.0, `@tu-scope/sala-a2a` 0.1.0 | pineados exactos |
| `bin` | `t25` → `dist/cli.js` | `genera-contratos [--aplicar]` (en seco por defecto) · `ayuda <producto>` |
| `.` | `dist/index.js` | contrato (tipos, generadores, comparador) y permisos |
| `./contratos` | `dist/contratos/index.js` | los contratos de `oraculo`, `estudio` y `plataforma` |
| `./pglite` | `dist/base/pglite.js` | el plano de control sobre PGlite |
| `./superficies` | `dist/superficies/index.js` | los cuatro servidores y sus metadatos; estaba roto hasta 0.4.4 (el archivo no existía). `pruebas/paquete.ts` importa cada subpath por el nombre del paquete |
| `./borde` | `dist/borde/index.js` | el adaptador D1 |

**Límite conocido.** `./contratos` y las superficies leen el `dist` de `tools/estudio-dashboards` y `tools/sala-a2a` por
ruta relativa. Solo cargan **dentro del monorepo**, con esas dos herramientas construidas (`npm run prepara:gate` las
construye en orden de dependencias, #352). Empaquetarla fuera exige importarlas como peers por nombre. Está pendiente.

## 6. Modelo de amenazas (C3)

El modelo de amenazas de cada superficie nueva es un **borrador sin firmar**:
`docs/goals/plataforma-t25-propuestas/c3-modelo-amenazas.md`. Sin su firma, nada sale de loopback. Resumen de lo que ese
borrador da por **demostrado** en el laboratorio:

| Superficie | Amenaza | Control |
|---|---|---|
| MCP remoto | token de otro recurso; tenant por argumento; herramienta fuera del rol; volumen; `ATTACH` | audiencia = este servidor (RFC 8707); tenant del token; filtro por permiso en `tools/list` y `tools/call`; cuotas (429) y presupuesto fail-closed; solo `SELECT`/`WITH` |
| A2A | agente que se aprueba solo; plan cambiado tras aprobar; tarea de otro tenant; Agent Card falsa | la sala solo acepta una persona con `solucion:aplicar`; sha256 recalculado del plan guardado; dueño antes de trabajar; JWS ES256 con la llave en `/.well-known/jwks.json` |
| Sync y registro | release manipulado; canal congelado o rollback; saltarse el error budget | manifiesto firmado + sha256 por artefacto + ancla fijada; puntero firmado con caducidad, nunca hacia atrás; estado de celda firmado |
| Puerta (F1) | exfiltración desde la red del tenant | redes `internal: true`; solo GET de releases y POST de reportes |
| Trazas y reporte | contenido de negocio fuera del perímetro | lista blanca en la fuente y en el colector; motivo saliente = nombres de pasos |

Lo que el borrador declara **implementado, sin probar a fondo**: la web (sin pentest), el IdP (sintético, **no es para
producción**) y el HTTP interno del runtime (secreto por arranque, bind a `127.0.0.1`).

## 7. Impacto sobre terceros (C4)

La respuesta a «¿a quién daña esto funcionando bien?» está en la spec 019 («Impacto sobre terceros»). En corto:

- Si una actualización le cambia una cifra a un cliente, la frenan el preflight, la aprobación y el SLO. Las doradas
  cubren **6 cifras por tenant**; el resto solo aparece en el diff semántico, y así lo dice cada informe.
- Para las personas cuyos datos estarían en un tenant real, el reporte, las trazas y el grafo solo llevan conteos y
  huellas. **Con datos reales, antes, la AISIA de cada producto.** Es daño sobre quien no firmó: no se cubre con el
  registro de riesgo (límite de C5).
- El corte de presupuesto tiene víctima. En el laboratorio corta al 100 %; con clientes reales, el umbral lo decide la
  app por plan.
- El borde elástico no ofrece jurisdicción en México. Por eso solo está emulado y bloqueado para datos reales.

Hacia OpenRouter sale solo lo de `agente_tablero`: el catálogo de métricas, la especificación del tablero y la
instrucción, con el modelo pineado del release y presupuesto por tenant. En todo el goal se gastaron 0,007928 USD en 12
llamadas.

## 8. Qué cierra y qué no

**Lo que decidió el laboratorio (2026-11-22)**, con el detalle en `docs/goals/plataforma-t25-propuestas/` y
`BITACORA-CDC.md`:

- Firmados con «capa A basta»: el Oráculo 1.6.0 lee su contrato generado, y ese contrato entra al registro `generados`
  del padrón (plataforma 0.4.3).
- La plataforma en el `validate`: cerrado sin entrada, porque no es CDC. `prueba:tools` la corre por patrón.
- **Cloudflare como borde, solo con sintéticos** (2026-11-28): AISIA del borde firmada con su C3
  (`.claude/gobernanza/AISIA-borde-cloudflare.md`); para un cliente, otra revisión antes de cargar nada.
- **Sin firmar todavía**: publicar el MCP remoto y el A2A (esperan el C3, la AISIA de los agentes y un IdP real).
- **Aplazados al primer cliente real**: la llave real de releases (custodia, rotación, firma múltiple) y exigir un CDC
  firmado cuando un release cambia el runtime o los modelos.

**Lo abierto** (el plan está en PRP-020):

| Qué | De quién | Estado |
|---|---|---|
| Firmar el C3, las dos AISIA, la entrada del decision tree y la regla candidata `reconstruye-indice-1` | laboratorio | borradores en `plataforma-t25-propuestas/` |
| Las dudas abiertas de la spec 019: primer producto y modo, IdP y backend de observabilidad de producción, residencia en México, umbrales de celda, cadencia del canal estable y del LTS, calendario de simulacros | laboratorio | `[NECESITA ACLARACIÓN]` |
| El release con el Oráculo de contrato corregido | agente | hecho el 2026-11-25: el 2.0.0, aplicado en la pool (§2.10). t-sureste lo recibirá cuando se descongele su celda (21/12) y t-occidente cuando el canal LTS avance |
| Las hermanas por ruta relativa (`./contratos` y `./superficies` solo cargan dentro del monorepo) | agente | pendiente: ningún consumidor lo pide. El subpath roto se cerró en 0.4.5 |

## 9. Formas en que esto podría estar mal

La tabla completa, con el estado de cada riesgo, está en el reporte («Cómo podría estar mal o incompleto»). Los que
más pesan al pensar en producción:

- **El IdP es sintético**: el SSO demuestra el flujo, no la autenticación.
- **«Cualquier instancia atiende»** (MCP sin sesión) se probó con **una** instancia.
- **Las tareas A2A viven en memoria**. La sala sí persiste, pero reiniciar pierde las tareas en curso.
- **El SLO se mide con tráfico sintético**, no con carga real, y las doradas cubren 6 cifras.
- **SBOM sin escaneo de vulnerabilidades**; procedencia SLSA L1 a lo sumo.
- **Las celdas del laboratorio comparten máquina**: solo el tenant movido tiene raíz de celda propia.
- **RLS cubre el plano de control**; los datos de producto se aíslan **por base** (SQLite y DuckDB por tenant). La fuga
  medida es 0 por SQL, MCP, A2A, web y D1, pero el aislamiento de producto no es RLS.
- **El compose de F1 lleva rutas absolutas de la máquina** que lo genera.
