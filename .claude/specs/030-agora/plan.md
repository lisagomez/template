# Plan 030 — Ágora: canal interno único entre equipo y agentes, con control financiero y de costos

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe lo que quedó en `main` con el
> #287 (`65072f1`, 2026-10-29) y los arreglos de pruebas del #293 y el #297 (`98aad13`), tal como lo cuentan el reporte
> de decisiones (`docs/goals/agora-a2a-decisiones.md`), el README de `tools/agora` y el código. Después del 2026-11-04
> solo cambió el formato de las capturas de sus guiones (`aac59d6`). La libertad técnica del goal dejaba elegir el
> stack: todo lo de abajo es lo que se eligió, no lo que el goal sugería.

## Dónde vive

| Pieza | Ruta | Por qué ahí |
| --- | --- | --- |
| Núcleo `@tu-scope/agora` 0.1.0 (privado, sin publicar) | `tools/agora/` | El patrón del repo: herramienta con núcleo sin React, Next ni Supabase (constitución §3). Postgres + `pg` 8.16.3 + `zod` 4.6.1, versión exacta |
| Pantallas | `src/features/agora`, `agora-tablero`, `agora-buzon`, `agora-costos`, `agora-contabilidad`, `agora-agentes`, `agora-metricas` | Siete módulos, cada uno con su `enchufe.json` y `sale: []` |
| Rutas | `src/app/(productos)/agora/` (inicio, `tablero`, `buzon`, `costos`, `contabilidad`, `agentes`, `metricas`, `alta`) | Montadas en la ventana de `tools/capa` desde la primera pantalla |
| Puerta A2A | `src/app/api/agora/a2a/[org]/route.ts` | Superficie de entrada; declarada en `RUTAS_FUERA_DEL_BRIDGE` de `scripts/prueba-a2a.ts` con su motivo |
| Composición | `productos/composiciones/agora.json` | Marca Ágora, asistente Atenea, acento `#2a5db0`, `datosSensibles: true`, `nube: []`, modelo `sin-llm` |
| Laboratorio | `scripts/agora/` (`laboratorio.ts`, `entorno.ts`, `dev.mjs`, `pg.ts`, `e2e-capa.ts`, `capturas.ts`, `mide-intenciones.ts`, `mira.ts`, `segregacion-quitada.ts`, `voz-apruebalo.ts`) | Guiones de laboratorio y de evidencia, fuera del núcleo |

## Núcleo (`tools/agora/src`)

| Módulo | Qué hace | Cubre |
| --- | --- | --- |
| `base/` (`pg.ts`, `pglite.ts`, `migra.ts`, `como.ts`) | La misma interfaz sobre PostgreSQL real y sobre PGlite; `como` fija el principal de cada operación (persona, agente, Puerta) | RF-2 a RF-5 |
| `propuesta.ts`, `huella.ts` | Payload validado con Zod, texto canónico (JCS) y su sha256 | RF-13, RF-14 |
| `supervisor.ts` | Supervisor de reglas y supervisor financiero, deterministas: fechas hábiles, inicio antes del fin, datos personales (CURP, correo, teléfono, tarjeta) y el monto contra el presupuesto del mes | RF-37, RF-75 |
| `coordinador.ts`, `modelo.ts` | Grafo con puntos de control en la base (se interrumpe y se reanuda releyéndola) y un modelo determinista inyectado (`agora-determinista-0.1`) | RF-91 a RF-93 |
| `puerta.ts`, `llaves.ts`, `tarea.ts` | La Puerta: nueve comprobaciones en orden, «no existe» uniforme; tokens de tarea con HMAC para los agentes internos | RF-52 a RF-60 |
| `vigia.ts`, `fechas.ts` | Calendario con clave por versión, recordatorios, atrasos, topes al 80 %, deriva de tarjeta y calendario de cierre | RF-94 a RF-99 |
| `metricas.ts` | Catálogo declarado de métricas y su intérprete sin LLM, compilado a SQL sobre los modelos semánticos | RF-100 a RF-104 |
| `lecturas.ts`, `operaciones.ts` | Lecturas y acciones que usan las pantallas, siempre con la sesión de quien actúa | RF-105, RF-106 |
| `laboratorio/` | Datos ficticios, siembra con sus guardas y el socio simulado | RF-123 |

## La base: 14 migraciones, dos esquemas

`agora` guarda los datos con RLS **forzada** en cada tabla; `agora_priv` guarda las funciones. Roles al estilo Supabase
(`anon`, `authenticated`, `service_role`) más dos propios: `agora_agente` (la base verifica su identidad con el token
de tarea) y `agora_puerta` (solo sus funciones, sin `bypassrls`). `auth.uid()` es un shim: el día que viva en Supabase,
la sesión sale de ahí.

| Migración | Contenido |
| --- | --- |
| `001_base` | Roles, jerarquía (`nodo`), personas, membresías, configuración de la organización, matriz de aprobación, `decision_org`, la marca `ficticia` y `guarda_siembra()` |
| `002_agentes` | idCard con huellas fijadas, alcance, versiones, doble firma del alta, topes, revocación, `jti_visto` y el registro de la Puerta |
| `003_tablero` | Ítems con campos tipados, dependencias sin ciclos, historial por campo (solo agrega), recordatorios y avisos |
| `004_buzon` | Un canal por categoría, hilos de un nivel, propuestas inmutables con su sha256 y aprobaciones según la matriz (`caben`, `firmas_completas`) |
| `005_libro` | Libro por compromisos: periodos, presupuesto versionado, compromisos, costos con evidencia, gasto de modelo, tipo de cambio, topes y `puede_llamar_modelo` |
| `006_contabilidad` | Catálogo de cuentas con código agrupador SAT, plantillas de asiento, póliza con partida doble diferida, decisión de Contabilidad, `exporta_poliza` y `huella_poliza` |
| `007_operaciones` | Bitácora encadenada, aplicar y deshacer, ciclo del agente, topes, segregación, liberar compromisos y cierre del periodo |
| `008_agentes_escriben` | Mensajes y propuestas de agentes solo en su alcance y con cupo, tomado bajo un candado por agente; avisos al 80 % |
| `009_rls` | RLS forzada, políticas por principal y privilegios |
| `010_lecturas` | Lecturas para las pantallas, `security invoker` salvo agregados que la persona tiene derecho a ver |
| `011_desviacion` | Alerta de desviación contra el presupuesto (umbral de la organización, 10 % por defecto) |
| `012_grafo_y_puerta` | Puntos del grafo del coordinador (únicos por organización, agente, hilo y paso) y lo que leen la Puerta y las métricas |
| `013_vigia_y_metricas` | Escrituras idempotentes del vigía y los modelos semánticos `sem_*` (`security_invoker`) |
| `014_testigo_del_freno` | El testigo del freno: huella de cada mensaje de la persona, de un solo uso y con 15 minutos de vida |

## Decisiones y su porqué

| Decisión | Por qué |
| --- | --- |
| La base impone cada control (disparadores, restricciones y RLS), no la app | El goal exige que cada mal sembrado lo bloquee la base o el supervisor, nunca solo la UI |
| Compromisos al estilo encumbrance: disponible = presupuesto − comprometido vigente − ejercido sin compromiso | Así el ejercido que consume un compromiso no se cuenta dos veces |
| Tipo de cambio: Banxico FIX (serie SF43718) con valores ficticios, el publicado más reciente de los cinco días anteriores | Una cifra sin fuente es peor que un nulo declarado (constitución §5) |
| El gasto se imputa al socio si el mensaje entró por la Puerta y, si no, al coordinador | Lo decidió el laboratorio: se cobra a quien originó la llamada |
| La guardia de gasto va antes de llamar y falla cerrado | Sin cupo no hay llamada; qué se degrada lo decide la app (AISIA §5) |
| La Puerta implementa JSON-RPC de A2A 1.0 con sus nueve comprobaciones, sin `@a2a-js/sdk` | Necesita el idCard sin caché, las huellas fijadas y el `jti` por llamada; el SDK quedó como sugerencia descartable |
| Testigo del freno en la base | El clic humano lo comprueba el navegador (`isTrusted`); lo que el servidor sí puede garantizar (cita de esta persona, un uso, 15 min) lo exige la base. Se quitaron las acciones del servidor que cerraban o revocaban con una cita libre |
| El vigía es A1, con 10 propuestas al día y sin modelo | Con A0 la base le negaba proponer el seguimiento |
| Las funciones definer deciden con `rol_que_llama()` y nunca con `current_user` | Dentro de una definer, `current_user` es el dueño y todo pasaba |
| Comprobaciones de acceso con `coalesce(…, false)` | En plpgsql, un `if` con null no rechaza |
| Parámetros con prefijo `p_` | Un parámetro con nombre de columna la sombreaba y abonaba a la cuenta equivocada |
| `agora_priv.uid()` en vez de `auth.uid()` | Un agente que se ponía los claims de una persona pasaba por ella |
| Clave de idempotencia por autor | Otro autor ocupaba la clave predecible del coordinador |
| La memoria de la capa niega un valor que parece monto | La memoria no puede volverse un segundo libro |
| Ningún ejemplo de una intención que escribe lleva nombre propio | En el corpus 1, el nombre de un socio decidía la acción |

## La capa común

| Ranura | La llena |
| --- | --- |
| Explorador | `agora`: la jerarquía, que también es el árbol de centros de costo |
| Lienzo | Los siete módulos |
| Panel | `agora`: «Espera tu clic» |
| Conversación | `agora-buzon`: el hilo de la categoría, arriba del hilo de la capa |
| Plan | `calendario` (`tools/calendario`) |
| Voz | `dictado`: Parakeet, Piper y Silero, locales |
| Memoria | La capa, por organización, en el navegador: solo preferencias |
| Freno y primer arranque | La capa (más `/agora/alta`, que guía cinco pasos) |

Dos cambios fuera de Ágora, firmados en el CDC del 2026-10-29: la ventana pinta el componente del módulo dueño de
`explorador` y `conversacion` (commit `2561724`, genérico, con 3 pruebas nuevas), y `scripts/capa/verifica-enchufes.mjs`
toma como dueña de una ruta sin enchufe a la feature más específica. Desde `2561724`, intercambiar el plan deja
`git diff --stat -- tools/capa` vacío.

## Pruebas y gates

- Una suite por fase en `tools/agora/pruebas/` (núcleo, buzón, tablero, libro, contabilidad, coordinador, Puerta,
  vigía, métricas y `capa`, que es la del testigo del freno), más `composicion.ts` (los 8 malos de la capa y el
  intercambio) y el reloj: **135 pruebas**. Cada comprobación corre en una base nueva.
- `tools/agora/evidencia/sabotajes.ts` siembra **91 defectos** en SQL, cada uno en una base nueva; cada uno tiene que
  tumbar la comprobación que apunta.
- Reloj fijo (`pruebas/_reloj.ts`): en PGlite las pruebas empiezan el 2026-10-29 a mediodía de Ciudad de México,
  porque la siembra vive en octubre. Contra PostgreSQL real manda el reloj del servidor.
- Dentro del `validate`, por `prueba:tools`: la suite en PGlite. Fuera: `agora:pg`, la misma suite y los sabotajes en
  PostgreSQL 17.11 real, inactivo en `.claude/gates.json` con su `motivo` (Docker) y su `falta` (un perfil con Docker o
  un servicio Postgres en el CI).
- El `prebuild` de `tools/agora` construye antes `tools/calendario` y `tools/capa`, de los que importa el `dist`.

## Laboratorio

`npm run agora:laboratorio` levanta el contenedor propio `agora-pg-lab` (imagen `supabase/postgres` 17.11.0.002, solo
en `127.0.0.1:55439`, base `agora_lab`), aplica las migraciones y la siembra ficticia, y deja el entorno en
`tools/agora/.laboratorio/entorno` (ignorado por git) diciendo solo si cada variable está presente. `npm run
agora:dev` sirve la app solo en `127.0.0.1` (el 3021 o el primer puerto libre). Variables: `AGORA_LABORATORIO`,
`AGORA_PG_URL` y `AGORA_SECRETO`. Leer el entorno no tiene efectos y nunca se borra un contenedor cuya clave no abre
este árbol.

## Modelo de amenazas (C3)

Existe y está firmado por el laboratorio el 2026-10-29: `docs/goals/agora-a2a-propuestas/C3.md`. Cubre la Puerta
(P-1 a P-12: repetición, tarjeta re-firmada, llave cambiada o confusión de algoritmo, sondeo, revocado que sigue,
suspendido, inundación y denial-of-wallet, escritura directa, exposición por descuido, `service_role` alcanzable,
filtrado de datos y deriva de tarjeta), el buzón (B-1 a B-12), los espejos no conectados (E-1 a E-3) y lo que destapó
la construcción (D-1 a D-11), cada amenaza con el sabotaje que la demuestra. Quedan abiertos: un rol de conexión por
tipo de principal sin superusuario para producción (D-4), exigir el mensaje de origen a todo agente salvo el vigía
(D-5) y la fatiga del aprobador, que no se demuestra con un sabotaje (B-12). Su §6 fija la condición para abrir la
Puerta a un socio real.

## Gobernanza

- AISIA (C4): `docs/goals/agora-a2a-propuestas/C4-AISIA.md`, firmada el 2026-10-29.
- CDC (C1, C8): entrada del 2026-10-29 en `.claude/gobernanza/BITACORA-CDC.md`: `agora:pg` inactivo, el cambio a la
  capa, el verificador de enchufes más estricto y el coordinador **sin** clase de routing.
- Riesgo aceptado (C5): siete entradas del 2026-10-29 en `.claude/gobernanza/REGISTRO-RIESGO.md` (la siembra con la
  conexión dueña, la segregación desactivable, las suites en Postgres real fuera del `validate`, topes y umbrales sin
  calibrar, el tipo de cambio de un fixture, el modelo real sin medir y la fatiga de aprobación).
- C7: la Puerta conecta como `agora_puerta`, sin `bypassrls`; ninguna superficie de Ágora usa la llave `service_role`.
