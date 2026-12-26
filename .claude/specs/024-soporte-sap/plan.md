# Plan 024 — Soporte SAP: el producto de tres niveles, su AISIA y su C3, la vitrina y la mesa del experto

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe lo que ya está en `main`, con las
> decisiones y su porqué tal como las dejaron el SDD (`docs/SDD-soporte-sap.md`), el informe de la corrida A
> (`docs/goals/soporte-sap-informe-a.md` §2), las tablas «Lo que se decidió al construirlo» de los goals de la vitrina
> y de la mesa, y el PRP-008. El plan de ejecución fueron las 13 fases de la corrida A, derivadas del grafo
> `docs/grafos/soporte-sap.json`, más el PRP-010 (cierre de controles), el PRP-011 (D1) y el PRP-012 (D8).

## Módulos

| Pieza | Dónde | Qué hace | RF que toca |
|---|---|---|---|
| Núcleo del dominio | `tools/soporte-sap/src/` (`@tu-scope/soporte-sap` 0.1.0, privado, sin dependencias) | categorizador, matriz y simulador, enjambre, anonimizador, generalización, cadena, ingesta, mapeo y limpieza, SLA, pricing, impactos, presupuesto, respaldo, retención, FDE, chat, política de modelo, corte semántico | RF-1 a RF-70 |
| Corpus sintético | `tools/soporte-sap/src/laboratorio/`, `tools/soporte-sap/documentos/` | SAP simulado, matriz del laboratorio, exportes sucios de dos herramientas de tickets, datos sembrados; las tres muestras (captura de MIGO, CFDI rechazado, spool) y sus versiones con instrucciones sembradas | casos límite |
| La sala | `tools/sala-a2a/` | la sala A2A alineada con `SPEC-sala-a2a` r2 (hermes-os-a2a@e122f54): canal por consultora, aprobación como fila humana, hilos de un nivel, superficie opaca y presupuesto fail-closed | RF-30, RF-31, RF-35, RF-36, RF-37 |
| Esquema | `tools/soporte-sap/migraciones/propuesta-soporte-sap.sql` | 23 tablas con RLS `enable` + `force`, tenencia en árbol impuesta por disparadores, funciones de visibilidad en `ss_priv`, cuatro roles de servicio sin `bypassrls` (más `sala_agente`), tres buckets privados. **Propuesta, validada en efímero (PGlite), no aplicada** | RF-1 a RF-7, RF-24, RF-27, RF-39, RF-52 |
| Capa semántica | `tools/soporte-sap/semantica/` | dbt Core + MetricFlow locales por `requirements.lock` con hashes, Postgres efímero por digest; staging → intermedio → marts → modelos semánticos; 21 métricas; escribe `corte.json` (laboratorio) o `ss_metrica` (producto) | RF-50, RF-56 a RF-58, RF-6 (`grupo-minimo.ts`) |
| CLIs | `tools/soporte-sap/clis/` | `ss-reuso`, `ss-triage`, `ss-simulador`, `ss-mapea`, `ss-cadena`, `ss-ingesta`, `ss-respaldo`, con su `manifiesto.json`; dry-run por defecto, grado «no medido» | RF-54, RF-65 |
| Contratos | `tools/soporte-sap/contratos/plantilla-contrato-sla.md` | la plantilla N1–N2 y N2–N3, cada cifra y cláusula como `[POR DECIDIR]` | RF-51 |
| App de laboratorio | `src/features/soporte-sap/` (`services/runtime.ts`, `components/`), ruta `/soporte-sap` y API `/api/soporte-sap` | un bento por nivel sobre un runtime **en memoria** que compone las herramientas tal cual; identidades de laboratorio; OCR local por proceso | RF-8 a RF-49 de punta a punta, RF-72 |
| Matriz de firmas | `tools/soporte-sap/firmas/matriz.ts`, `tools/soporte-sap/evidencia/firmas.ts`, `tools/soporte-sap/firmas/aterriza.mjs` | cada afirmación de la AISIA y del C3 con su control, su prueba, su sabotaje y su estado; el arnés corre la prueba sin y con sabotaje; `aterriza` mueve lo firmado, todo o nada | RF-75 a RF-78 |
| Vitrina | `src/features/soporte-sap/vitrina/`, rutas `/vitrina/soporte-sap/{niveles,journey,deck,manual,en-vivo}`, API `/api/vitrina/soporte-sap/en-vivo` y `/estado`, `scripts/vitrina/` | el mismo componente de la app con dos fuentes (`vitrina` y `en-vivo`); `genera.mjs` congela 9 momentos × 4 vistas por la API real; deck en HTML 16:9 con PDF por Playwright; manual con una sola fuente (`contenido/manual.ts` → `MANUAL.md`); firma por petición (`en-vivo/firma.ts`, `proxy.ts`) y portero (`en-vivo/portero.ts`) | RF-79 a RF-90 |
| Mesa del experto | `src/features/soporte-sap/mesa/`, rutas `/mesa/soporte-sap`, `/kit`, `/laboratorio` y API `/api/mesa/soporte-sap`; `scripts/laboratorio-alojado/` (`puerta.ts`, `Dockerfile`, `candado.mjs`, `despliega.sh`, `wrangler.jsonc`) | identidad por JWT de Access (`mesa/services/acceso.ts`), filtro de toda la acción (`filtro.ts`), línea de tiempo como función de la cadena (`linea.ts`), fila por caso (`fila.ts`), almacén de objetos con disco y S3 (`almacen.ts`), vista y export del laboratorio (`laboratorio.ts`) | RF-91 a RF-105 |
| Despliegue | `scripts/configura-deploy.mjs` (perfil del manifiesto, `predeploy`), `docker-compose.yml` (perfiles `app`, `caddy`, `ocr`, `semantica`), `next.config.ts` (guardas `VITRINA_SOPORTE_SAP` y `LABORATORIO_ALOJADO`) | mide la máquina contra el perfil `despliegue` de `productos/soporte-sap.json`; rechaza `SOPORTE_SAP_LABORATORIO=1` y una región gestionada distinta de D10 | RF-71 a RF-74, RF-81, RF-82 |

## Decisiones de diseño (las que cuestan si se olvidan)

| Decisión | Por qué |
|---|---|
| Ningún modelo: triage, chat y supervisor deterministas | Con modelo, el texto de los tickets saldría del perímetro (D7); sin él, todo se prueba sin gasto |
| La sala como herramienta aparte, con dos cierres (política `as restrictive` + ningún `insert` a servicios) | Su invariante sirve a más de un producto, y quitar cualquiera de los dos cierres tiene que poner la suite en rojo |
| Par ejecutor → supervisor, no el trío de hermes-os-a2a | El supervisor re-ejecuta contra el simulador en vez de leer la previsión del ejecutor: así cazó el defecto del periodo |
| El chat no importa la sala ni conoce la tabla de aprobaciones | «No aprueba porque no puede», no porque una instrucción se lo pida |
| Un solo corte semántico, leído por todas las superficies | Una métrica, una definición; una prueba estática y un centinela vigilan que nadie agregue |
| Anonimizador por exclusión, más dos cerrojos que no dependen de él (cuarentena por tipos y CHECK en el sandbox) | Una lista de nombres deja pasar a quien no está en ella; la v1 fugaba 54 de 63 entradas de un revisor |
| A medida por defecto; al núcleo, generalizado y con consentimiento, y la base lo exige | El conocimiento nace de datos de terceros (D1, PRP-011) |
| Contratos como datos versionados y reloj único | El SLA es dinero entre partes: fecha y actor de la base, primera respuesta de una persona |
| Export lógico por tenant, verificado antes del commit, con la lista de bajas aparte de la base | El respaldo del proveedor y el PITR restauran a todos (probado en `pruebas/respaldo.ts`) |
| El laboratorio como runtime en memoria detrás de una variable que `configura:deploy` rechaza | Se recorre de punta a punta sin Supabase y no se despliega por error |
| Vitrina construida en la máquina del laboratorio y subida con `--prebuilt`, en Vercel Hobby con Vercel Authentication en todos los despliegues; `vercel@63.1.2` fijado en los guiones | A Vercel no llega el código fuente; la protección es gratuita en todos los planes (docs de Vercel, 2026-09) |
| Lo en vivo por firma HMAC por petición (método, ruta, cuerpo, instante; 60 s; una vez) y un portero en 127.0.0.1:8787 que exige que la vitrina responda «protegida» | La llave no viaja; si alguien apagara la protección, lo en vivo se cierra solo |
| Túnel recomendado: Tailscale Funnel | El TLS termina en la máquina del laboratorio y su relevo no ve el contenido |
| Candado de `.env*` entre el build y la subida de la vitrina | `@vercel/next` mete todo `.env*` de la raíz en cada función (incidente del 2026-10-12, `.claude/gobernanza/INCIDENTES.md`) |
| Mesa: el caso corre por el runtime de siempre, en nombre del N3 y del N2 y marcado así en la cadena | Lo que ve el experto es el producto; DP-3 (el laboratorio solo ve lo escalado) se respeta |
| Mesa: identidad del JWT de Access (RS256, emisor, audiencia, vigencia) verificada en la puerta y en el contenedor con el mismo módulo | Neutraliza el primer motivo de `configura:deploy` (identidades elegibles) sin tocarlo |
| Mesa: almacén de objetos con dos implementaciones (disco y S3 con SigV4 propio); en Cloudflare, R2 con jurisdicción `us` | El disco del contenedor es efímero; S3 deja la imagen portable |
| Mesa: imagen sobre la base del OCR del extractor por el mismo digest, con `LABORATORIO_ALOJADO=1` horneado | «Cambiar la base es CDC»; la ruta de las identidades elegibles no existe en lo alojado |
| Mesa: instancia `basic`, `max_instances: 1`, contenedor en `ENAM` | Medido con `docker run --cpus 0.25 --memory 1g`; Containers no ofrece `jurisdiction: "us"` |
| Mesa: `despliega.sh` construye la imagen del commit, la revisa, la sube con `wrangler containers push` y despliega una config que apunta a ESA imagen | `wrangler` con `image: ./Dockerfile` construiría otra imagen (y exige buildx) |
| Mesa: telemetría de wrangler y registros de peticiones apagados; salida a internet del contenedor abierta y declarada | El texto del experto no va a los logs de un tercero; cerrar la salida pide interceptar el TLS |

## Modelo de amenazas (C3)

Vive en `.claude/PRPs/PRP-008-soporte-sap.md`, sección «Gobernanza → Modelo de amenazas (C3)», **v4** (PRP-010,
2026-10-09), con su revisión 1 (D1), la revisión de la vitrina (2026-10-11, más el candado de `.env` del incidente
del 2026-10-12) y la revisión de la mesa del experto (2026-10-20). Lleva activos, fronteras, flujos, atacantes
(O1–O6), controles y brechas, y la priorización de lo abierto. Los controles que tocan esta spec son, entre otros,
«Alcance de los roles de servicio», «Decisiones humanas», «Tenencia atada», «Inyección», «Archivos maliciosos y
abuso», «La ruta del laboratorio», «Perfil de despliegue», «La vitrina y la sección en vivo» y «La mesa del experto
alojada». Cada frase tiene su fila en la matriz (`tools/soporte-sap/firmas/matriz.ts`, con `doc: 'C3'`: 156 probadas,
25 brechas y 1 «depende» el 2026-12-25). La AISIA (C4) es `.claude/gobernanza/AISIA-soporte-sap.md`.

## Pruebas y evidencia

| Qué | Comando | Último resultado visto |
|---|---|---|
| Núcleo, esquema, aislamiento, app, vitrina y mesa | `npm --prefix tools/soporte-sap run prueba` | 464 de 464, 2026-12-25 |
| La sala | `npm --prefix tools/sala-a2a run prueba` y `node tools/sala-a2a/evidencia/sabotajes.ts` | 20 de 20; base 18 de 18 y 11 de 11 sabotajes cazados, 2026-12-25 |
| La matriz de firmas | `node tools/soporte-sap/evidencia/firmas.ts [--fila <id>] [--md docs/goals/soporte-sap-firmas-matriz.md]` | documento del 2026-10-26: 378 filas; el código declara 418 |
| Recorrido local | `node src/features/soporte-sap/pruebas/recorrido.mjs <url> <carpeta>` | 34 de 34 (goal de la vitrina) |
| Recorrido de la vitrina | `node src/features/soporte-sap/vitrina/recorrido-vitrina.mjs` | capturas contra Vercel, 2026-10-12 (nota de la vitrina) |
| Recorridos de la mesa | `src/features/soporte-sap/mesa/pruebas/recorrido-mesa.mjs`, `recorrido-conversacion.mjs`, `mesa-sin-salida.mjs` | alojado 29 de 29 y 0 errores de consola, 2026-11-15 (nota de la mesa) |
| Capa semántica | `node tools/soporte-sap/semantica/corre.mjs` | `dbt build` PASS=53 y MetricFlow sin errores (SDD §9, 2026-10-04); fuera del `validate` por pedir Docker |
| Evidencias puntuales | `node tools/soporte-sap/evidencia/{aislamiento,anonimizacion,cadena,documentos,datos,respaldo,estimado,pricing,impactos,chat-sla,semantica}.ts` | informe A §1 |

Las pruebas de la suite llevan nombres que dicen lo que comprueban; por ejemplo, RF-31 en `pruebas/chat.ts`, RF-40 en
`pruebas/cadena.ts`, RF-65 en `pruebas/respaldo.ts`, RF-83 a RF-88 en `pruebas/vitrina-en-vivo.ts`, RF-89 en
`pruebas/vitrina-contenido.ts`, la mesa en `pruebas/mesa-experto.ts` (identidad, filtro, línea, fila, retención y la
vista del laboratorio) y la puerta, la imagen y el candado (RF-92, RF-105) en `pruebas/laboratorio-alojado.ts`. RF-94
no tiene prueba en código: lo sostiene el recorrido alojado. El mapa completo de RF a prueba no está escrito (ver
`tareas.md`, TAR-31).

## Despliegue

- **Producto**: no se despliega. El compose queda listo para un VPS de cualquier proveedor (SDD §15), con D10 y D12
  decididos para el modo gestionado; el job de respaldo del servidor no existe todavía (se escribe al contratarlo).
- **Vitrina**: `bash scripts/vitrina/despliega.sh` (candado de `.env*`, comprobación de la protección después de
  subir); lo en vivo, `bash scripts/vitrina/en-vivo.sh`. Guía: `docs/VITRINA-SOPORTE-SAP.md`. Lo en vivo está apagado.
- **Mesa**: `scripts/laboratorio-alojado/despliega.sh` (candado dentro del guion; `docker logout` al salir). Guía:
  `docs/MESA-DEL-EXPERTO.md`. Un `wrangler deploy` o un `vercel deploy` a mano se saltan su candado: brecha del C3.
- Los gates humanos (cuentas, pagos, Access, secretos, firmas, cada despliegue y el push) los corre el laboratorio.
