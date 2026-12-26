# Plan 031 — El trío en el template y las landings de nicho a conversión

> Cierra el **CÓMO** de [`spec.md`](./spec.md). Es un plan **retroactivo**: describe lo que construyó la corrida 1 del goal
> `docs/goals/landing-nicho.md` el 2026-11-05, con sus decisiones y su porqué, tal como lo cuentan el triaje
> (`docs/goals/landing-nicho-triaje.md`), la nota de la parada y el código. Lo que se agregó después en
> `tools/landing-nicho` (editor, almacén, contactos, publicación, sesión e imágenes, del PRP-014 y de Plano) no se describe
> aquí: su plan es el PRP-014 y el PRP-015 (`.claude/specs/016-plano-landings-agent-first/`).

## Módulos

### `tools/trio` → `@tu-scope/trio` 0.1.0 (genérico, sin saber de landings)

| Subpath | Contenido | Dependencias | Cubre |
|---|---|---|---|
| `.` | `contrato.ts` (TAREA, RESULTADO, VEREDICTO, `ESTADOS`, `TRANSICIONES`, `clasificacion`), `errores.ts` (transitorio contra definitivo, `TopeAlcanzado`, `SinEstadoConfirmado`), `supervisor/reglas.ts` y `supervisor/motor.ts`, `ejecutor/ejecutor.ts` y `ejecutor/gasto.ts`, `orquestador/orquestador.ts` y `orquestador/almacen.ts` | `zod` | RF-2, RF-4 a RF-27, RF-33, RF-34, RF-36 |
| `./a2a` | `servicio.ts` (token HMAC con inquilino y skills, Agent Card firmada), `cliente.ts` (verifica la tarjeta antes de delegar), `enlaces.ts` (los tres manejadores; aprobar exige `persona`), `proceso.ts` y `laboratorio.ts` (levanta los tres procesos en `127.0.0.1` con secretos de un solo uso) | `@a2a-js/sdk` 1.3.0, peer opcional | RF-1, RF-3, RF-19, RF-21, RF-28 a RF-31, RF-35 |
| `./pglite` | `AlmacenPglite` y `enInquilino` (cada operación en una transacción con `app.inquilino` y el rol `trio_orquestador`, sin bypass) | `@electric-sql/pglite` 0.5.8, peer opcional | RF-32, RF-33 |

`migraciones/propuesta-trio.sql`: las tablas del trío con RLS forzada para `trio_orquestador`, sin `delete` ni edición de
aprobaciones. Es una **propuesta sin aplicar** (restricción C7 del goal).

### `tools/landing-nicho` → `@tu-scope/landing-nicho` 0.1.0, la parte de la corrida 1

| Pieza | Archivos | Cubre |
|---|---|---|
| Etapas y perfiles | `src/etapas.ts`; `datos/perfiles/{consultivo-b2b,venta-por-whatsapp,clinica-con-citas}.json` | RF-42 a RF-45, RF-53 |
| Inquilinos | `src/corpus.ts`; `corpus/*.json` (ficticias); Turno 25 desde `docs/goals/landing-nicho-casa.json`, `.claude/design-systems/turno-25/tokens.json` y `corpus/_turno-25.extra.json` | RF-62, RF-81 |
| Marca | `src/marca.ts` (usa `capturaDeSitio`, `capturaDeDescripcion` y `confirmaMarca` de `tools/pymes-marketing`) | RF-37 a RF-41 |
| Contexto de funnel | `src/contexto.ts` (adaptadores por fuente, solo agregados, `revisaTextoDeTerceros`) | RF-46 a RF-49 |
| Departamento (lado del Orquestador) | `src/departamento.ts`: marca → contexto → mapa de nichos → una tarea por página | RF-50, RF-51, RF-36 |
| Redactor | `src/redactor/redactor.ts` (`promptsDe`, clase `redaccion-de-marketing`, razonamiento apagado) y `src/redactor/filtro.ts` | RF-54 a RF-56 |
| Generador | `src/generador.ts`, `src/motor.ts` (el motor que se inyecta al Ejecutor) | RF-52, RF-57, RF-58 |
| Render | `src/render/*` (HTML, CSS de marca, SVG del mosaico, `robots.txt`, `sitemap.xml`, CSP) | RF-59, RF-60, RF-53 |
| Chequeos del Supervisor | `src/chequeos/{promesas,forma,calidad,lector}.ts`; `reglas/landing.json` | RF-61 a RF-80 |
| Medición en navegador | `servicios/medidor.ts` (Chromium de Playwright; el naranja con `scripts/marca/proporcion-color.mjs`) | RF-61, RF-69, RF-75 |
| Procesos y galería | `servicios/{laboratorio,orquestador,ejecutor,supervisor,galeria}.ts` | RF-1, RF-82 |
| Evidencia | `evidencia/{matriz,reune,siembras,siembras-navegador,aprueba,marca-choca}.ts` | criterios de finalización |

El rol de cada proceso: el Orquestador corre el departamento sin modelo; el Ejecutor tiene la llave y el redactor; el
Supervisor carga `reglas/landing.json` con los chequeos y el medidor. La galería (`127.0.0.1:4780`) es la «Espera tu clic»
de la corrida 1.

## Decisiones de diseño (las que cuestan si se olvidan)

| Decisión | Por qué |
|---|---|
| Se reconstruyó el contrato, no se copiaron archivos | El goal lo pide; la paridad se mide con fixtures que genera el propio `contrato.py` de Hermes @97d9f9e (66 casos, 64 transiciones) |
| El Orquestador le pasa el RESULTADO al Supervisor (en Hermes lo hace el Ejecutor) | El Ejecutor no conoce al Supervisor y no puede usarlo de oráculo, y el veredicto no pasa por las manos del juzgado |
| El Orquestador escribe el estado (en Hermes, el Ejecutor) | El `SPEC-trio` le da el estado y el reintento; sigue habiendo un solo escritor por fila |
| La espera de la conversación (marca, mapa) vive en la solicitud, no en un noveno estado | Así el ciclo sigue en paridad; en A2A se ve como `INPUT_REQUIRED` |
| «Sin veredicto» es un hallazgo que escala, no un cuarto estado de gate | Mantiene la paridad con los tres estados de gate de Hermes |
| Reglas en JSON validado, no TOML | Node no trae lector de TOML y no valía una dependencia |
| 27 chequeos en vez de las 13 familias del goal | Cada familia se partió en lo que se siembra por separado; se agregaron `textos_con_procedencia` y `pagina_pedida` |
| `tono_de_marca` declarada con `runner: modelo` e inactiva | Un hueco a la vista; activarla sin runner real impide arrancar (RF-11) |
| Las promesas van en ranuras propias; el modelo solo en ranuras sin promesa | Un filtro léxico no sabe qué es una promesa: el diseño no se apoya solo en él |
| `decide` sin índice y fuera del sitemap; `descubre` en la raíz del nicho, `compara` en `/comparar/`, `decide` en `/empezar/` | La política de Google contra páginas parecidas que empujan a un mismo destino |
| Razonamiento del modelo apagado en el redactor | `claude-sonnet-5` razonaba por defecto y agotó 2,000 tokens sin devolver texto |
| Límites de palabra Unicode en el filtro | `\b` de JavaScript no ve la «ú»: «único» pasaba |
| Tope por tarea, techo por ventana, por inquilino y total, antes de cada llamada | El presupuesto solo por tarea de Hermes (O4) deja que ocho tareas chicas sumen sin techo |
| La corrida no vive dentro de la petición: el servicio responde y sigue | La autopsia del 12 de julio en Hermes: un timeout de 30 s del cliente mató la primera corrida real |
| Workspace por inquilino, tarea e intento, sin `git worktree` | Lo producido es un paquete, no un diff |
| `ColaSupabase` de Hermes no entra | Usaba `service_role` (C7) |
| Token HMAC propio (tercera copia, tras `ventas-whatsapp` y `crecimiento-demostrado`) | La pasarela de ventas arrastra su modelo de dominio; extraerlo queda como siguiente paso |
| Turno 25 sin formulario en la corrida 1 | La regla no deja recoger datos sin aviso; desde la AISIA del 2026-11-10 su acción es el formulario del PRP-014 |

## Dónde se comprueba

- **Trío**: `tools/trio/pruebas/` (`contrato`, `supervisor`, `ejecutor`, `orquestador`, `pglite`, `tres-procesos`), 143 de 143
  el 2026-12-25. Los sabotajes del goal viven en `tres-procesos.ts`: gate que no corre, Ejecutor que afirma sin pasar,
  regla activa sin runner, cliente que cuelga, tope de gasto, techo del inquilino, token ajeno, tarjeta con otra llave y
  Ejecutor muerto a media corrida.
- **Departamento**: `tools/landing-nicho/pruebas/`, 314 de 314 el 2026-12-25 (incluye lo del PRP-014 y Plano). Las siembras
  con navegador real (`evidencia/siembras-navegador.ts`, 7 de 7 el 2026-11-05) **no** están en el padrón: piden Chromium.
- **Matriz y evidencia**: `evidencia/matriz.ts` y `evidencia/reune.ts` escriben `docs/goals/landing-nicho-evidencia.md`.
  Paquetes, capturas y PGlite quedan en `tools/landing-nicho/.datos/`, sin versionar.

## Modelo de amenazas (C3)

**No hay un modelo de amenazas propio del trío ni de la generación.** El triaje lo dejó como borrador de la corrida 2 en
`docs/goals/landing-nicho-propuestas/`, y esa carpeta solo tiene la propuesta de CDC del formulario. El C3 firmado el
2026-11-10 (`docs/goals/landing-nicho-c3.md`) cubre el editor, el formulario y la publicación; sus dos primeras amenazas
del editor (inyección por la marca o el contexto hacia el redactor, promesa inventada) también tocan esta generación.

Lo que el triaje cerró desde el diseño contra el catálogo O1-O6:

| Amenaza | Control construido |
|---|---|
| O1, inyección de requerimientos | Lo que manda otro agente o un sitio es dato y viaja delimitado; el Supervisor juzga el artefacto, no la intención |
| O3, fatiga o gate inactivo leído como pasado | Un gate inactivo no entra al veredicto como pasado; el veredicto dice cuáles quedaron inactivos |
| O4, denial-of-wallet | Topes por tarea, ventana, inquilino y total, fail-closed |
| O5, motor sin pinear | El motor se inyecta y el modelo sale de `.claude/routing-modelos.json`, pineado |
| O6, compromiso del workspace o de otro inquilino | Directorio por inquilino, tarea e intento; el Supervisor lista del volumen por su cuenta; ajeno igual a inexistente |
| C7, `tareas` «solo `service_role`» en Hermes | Rol `trio_orquestador` sin bypass y RLS forzada; huérfanas inquilino por inquilino |

Lo que **no** cubre: quién emite el token de `persona` (el trío no autentica personas) y la exposición fuera de
`127.0.0.1`, que pide su propio C3 y C4.

## Gobernanza

- Las reglas (`reglas/landing.json`) y el prompt del redactor son superficie de CDC. Su huella viaja en cada veredicto. Los
  CDC firmados después que tocan las reglas son los del 2026-11-10 (formulario) y del 2026-11-12 (`lo_prohibido`, de Plano,
  que llevó las reglas a 28 activas). No hay entrada que firme el juego inicial ni el prompt: ver las dudas de la spec.
- El cambio del SDK de A2A a 1.3.0 en `tools/trio/package.json` lo firmó el laboratorio el 2026-11-20.
- Asientos en el inventario: `TPL-trio` y `TPL-landing-nicho` (`inventario/activos.json`), en estado `blueprint`.
