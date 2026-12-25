# Plan 027 — Portal del paciente para clínicas dentales (laboratorio, pacientes sintéticos)

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe lo que entró a `main` en el #271
> (2026-10-17), con las decisiones y su porqué, tal como las cuenta `docs/goals/clinica-dental-reporte.md` §2. El plan de
> orquestación del goal (10 fases derivadas del grafo) está en `docs/goals/clinica-dental-plan.md`. Este documento no lo
> repite.

## Módulos

| Pieza | Dónde | Qué lleva | Cubre |
|---|---|---|---|
| Núcleo `@tu-scope/clinica-dental` 0.1.0 | `tools/clinica-dental/src/` | Clínicas declaradas, cuestionario y consentimientos, agenda, portal (registro, citas, avisos, despacho, envío y plantillas), canales (correo, `.ics`, Telegram y el gate), asistente (urgencias, guardas, órdenes, guía, intérprete, prompts y conocimiento), contrato de eventos, seudónimo, libro (JCS, Merkle), dataLayer y analítica. Su única dependencia es `zod` 4.6.1 | RF-1..RF-67 (lógica) |
| Entry `./servidor` | `tools/clinica-dental/src/servidor.ts` | Lo que solo corre en el servidor | — |
| Migración propuesta | `tools/clinica-dental/migraciones/propuesta-clinica-dental.sql` | Las tablas, todas con RLS forzada. El dato de salud va en una tabla aparte. El operador `clinica_operador` no tiene `bypassrls` ni es `service_role`. Una restricción de exclusión impide la doble reserva. **No se aplica** | RF-16, RF-69, RF-70 |
| Capa semántica | `tools/clinica-dental/semantica/` | dbt-core 1.12.5, dbt-postgres 1.11.0 y dbt-metricflow 0.15.0, con el lock y sus hashes. El staging se **genera** del contrato (`genera.ts`) y lleva su banner (`verifica:generados`, entrada `clinica-dental-staging`). El conteo directo va aparte, en `directo.ts`. Hay 8 marts y la prueba singular `libro_igual_staging` | RF-63..RF-65 |
| Laboratorio | `tools/clinica-dental/laboratorio/` | 8 pacientes sintéticos, el corpus de 58 preguntas y un Supabase local propio (proyecto `clinica-dental-lab`, puertos 545xx) | RF-71 |
| App | `src/features/clinica-dental/` | Componentes (registro, guía de voz, agenda, citas, asistente, cookies y laboratorio), `hooks/use-voz.ts`, servicios del cliente (dataLayer, visitante y voz), servicios del servidor (acciones, asistente, borde, datos, gasto y sesión) y `store/preferencias.ts` | RF-1..RF-53 (interfaz) |
| Rutas | `src/app/(paciente)/clinica/[clinica]/`, `src/app/api/clinica-dental/*`, `src/app/(main)/laboratorio-clinica-dental/` | Portada, `entrar`, `recuperar`, `registro`, `agenda`, `mis-citas` y `privacidad`. Las API son `huecos`, `eventos`, `asistente`, `voz/transcribir`, `voz/sintetizar`, `baja/[token]`, `telegram/[clinica]`, `reel/[clinica]` y `laboratorio`. Las pantallas del laboratorio son el buzón, Telegram, el tablero y el grafo | — |
| Recorridos y mediciones | `scripts/clinica-dental/` | El recorrido por pasos y vistas, las mediciones del asistente y de la voz, la búsqueda de PII, el reel, el saldo y la analítica | RF-72, RF-73 |

### Puertos del núcleo

El calendario (`PuertoReservas`, con la forma de `Reservas` de `tools/calendario`), el correo, el transporte de Telegram,
el cerebro, el enrutador, el almacén (`AlmacenPortal`) y el libro se **inyectan**. Así las pruebas montan el portal sobre
las piezas **reales** de la casa: las `Reservas`, la Pluma y el simulador de Google de `tools/calendario`, más el enrutador
de `tools/bucle-voz`, importados de su `dist/`. Aun así, el paquete no depende de ellas para ejecutarse.

## Decisiones (las que cuestan si se olvidan)

| Decisión | Por qué |
|---|---|
| La agenda es sillones × duración: cada sillón es un calendario y cada par (sillón, duración) es una instancia de `Reservas` | La doble reserva la impide el almacén de `Reservas` por sillón, que comprueba e inserta en un solo paso. En la base propuesta, la restricción de exclusión es la última línea |
| El laboratorio guarda en archivo (`CLINICA_DATOS`, por defecto `~/.clinica-dental`) detrás de `AlmacenPortal`, y la migración solo se valida en PGlite | Aplicar un esquema con datos de salud es un gate humano. El adaptador de Supabase para el puerto es el paso siguiente, no este |
| La auth se hace contra un Supabase LOCAL propio, nunca contra la base compartida ni contra el `sgi-local`, y las cuentas se vacían con `db reset` en cada corrida | «La base compartida no se toca» (goal, restricciones) |
| El asistente sigue este orden: urgencia por regla → inyección evidente → diagnóstico pedido → enrutador sin LLM → cerebro con la base de SU clínica, con cada frase revisada | El orden es la seguridad: lo que decide sobre riesgo nunca llega al modelo |
| La clase de routing es `asistente-paciente` → nivel `voz` (`anthropic/claude-haiku-5.5-20261007`) | Es el mismo perfil que la voz del centro de mando, con frases cortas y sin herramientas, pero lleva contabilidad propia por producto. CDC firmado el 2026-10-16 |
| El prompt es `chatbot-paciente-1`, con `max_tokens` 220, temperatura 0,2, historial de 6 turnos como máximo y un canario | El canario delata una filtración del prompt. La revisión de frases corta antes de mostrar |
| La guía de voz funciona sin LLM, como una máquina de estados con intérpretes deterministas | Por voz no se envía nada que una persona no haya confirmado. La contraseña y los consentimientos nunca se dicen |
| La guía pide «sí, correcto» y envía con «sí, envíalo» | Medido: el ASR local transcribe un «sí» suelto como inglés («See.», «Steve.») |
| El libro usa el diseño de la casa (JCS + sha256 por eslabón + raíz Merkle RFC 6962) más un sello Ed25519 aparte | El sello delata una reescritura completa, que la cadena sola no ve |
| El contrato de eventos v1 tiene 20 tipos, objetos `.strict()`, enums e identificadores de forma fija, y seudónimos `pac_` (HMAC) o `vis_` (al azar por pestaña) | Un nombre, un correo o un celular no caben en ningún campo. La categoría y el servicio viajan solo en el libro interno |
| El dataLayer usa una lista de **permitidos** (6 tipos y 9 claves) | Así un campo nuevo no se filtra por defecto |
| Hay un gate `CLINICA_C3_C4_FIRMADOS==='1'` para los adaptadores reales de Gmail y Telegram, y `CLINICA_LABORATORIO` para todo el portal | Es el patrón de ventas-whatsapp: sin la firma, el canal real ni se construye, y sin el modo laboratorio, el portal falla cerrado |
| El tope de gasto se lleva con un libro (`gasto.jsonl`) que sobrevive al reinicio | Antes el reinicio lo borraba y el tope volvía a cero (post-mortem 22) |
| `logging.serverFunctions: false` en `next.config.ts` | Next 16 imprimía en el log los argumentos de cada server action, PII incluida (post-mortem 1) |
| Las rutas del portal van declaradas en `RUTAS_FUERA_DEL_BRIDGE` (`scripts/prueba-a2a.ts`) | No son superficie A2A, y el puente obliga a decidir cada ruta (post-mortem 31) |
| El reel sale del render determinista de la casa (Chromium sin red + ffmpeg) y se genera dos veces | Así se prueba que el archivo sale igual |

## Modelo de amenazas (C3)

**Sí lo hay**: `docs/goals/clinica-dental-c3.md`, firmado por el laboratorio el 2026-10-16 con alcance de **solo
laboratorio**. Tiene 13 amenazas con su control probado y la brecha que queda. Las que siguen abiertas son estas:
- **T-6**: el enlace de Telegram reenviado y usado antes que el paciente. Falta confirmar el vínculo desde el portal.
- **T-3 y T-4**: el límite por IP vive en memoria y `x-forwarded-for` se puede falsificar. En producción va en el borde y
  por cuenta.
- **T-8**: en el laboratorio el aislamiento es de código, no de base.
- **T-13**: conectar un canal real pide revisar la C3 y la AISIA. Firmar esta versión **no** abre el gate.

## Pruebas y evidencia

- **Núcleo**: `tools/clinica-dental/pruebas/` tiene 92 pruebas y el banco compartido, en 9 archivos: `consentimientos`,
  `disponibilidad`, `canales`, `esquema` (PGlite), `asistente`, `guia-voz`, `libro`, `privacidad` y `analitica`. Corren
  dentro de `prueba:tools`. El 2026-12-25 dieron **93/93** con `node --test pruebas/*.ts` sobre este árbol.
- **Mediciones** (`docs/goals/clinica-dental-medicion/`): asistente (4 corridas), voz (2), corte semántico, unit
  economics, búsqueda de PII, gasto, reel y recorrido.
- **Capturas**: hay 24, de 11 flujos y con el correo en dos capturas, en escritorio y celular. Salieron del árbol al release
  el 2026-11-24 (las ata `evidencia.manifest.json` y se traen con `npm run evidencia -- trae`).
- **Grafo de atención**: `docs/grafos/clinica-dental-atencion.json`, con 13 nodos y 13 aristas que llevan n y p50.

## Lo que este plan no cubre

El canal de WhatsApp (rama `clinica/whatsapp`, último commit `ec3bf76`, sin merge) añade un canal al núcleo y cambia el
portal en dos cosas: las urgencias por voz en dos lecturas y la regla U7. Su CDC del juez está firmado solo en la bitácora
de ese worktree. Hasta que se mergee, nada de eso es parte de este plan.
