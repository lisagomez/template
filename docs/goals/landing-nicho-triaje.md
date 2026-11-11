# Triaje: del trío de hermes-os-a2a a este repo

Lazo L1 («nada se trae a ciegas»). Leído el 2026-11-05 sobre `~/code/a2aboths` en `97d9f9e`, de solo lectura. Cada módulo
lleva un veredicto: **se trae** (contrato o lección sin cambios), **se rehace** (misma conducta, otro código) o **se queda**
(no entra en este trabajo). Ningún archivo se copió: se trae el contrato y las lecciones.

## Módulo por módulo

| Módulo de Hermes | Veredicto | Dónde vive aquí | Por qué |
|---|---|---|---|
| `trio-contrato/contrato.py` (TAREA, RESULTADO, VEREDICTO, estados, transiciones) | se rehace | `tools/trio/src/contrato.ts` | Paridad medida con fixtures que genera el propio `contrato.py`. `DEPARTAMENTOS` deja de ser lista cerrada: se inyecta, porque un departamento nuevo es configuración |
| `trio-contrato/contrato.py` (PLAN del enjambre) | se queda | — | Es la fase 7. Ninguna landing lo pide. Se migra cuando exista un caso real |
| `trio-contrato/errores_proveedor.py` | se rehace | `tools/trio/src/errores.ts` | Se trae el criterio transitorio contra definitivo, sin la dependencia del SDK de Claude |
| `supervisor-a2a/gates.py` | se rehace | `tools/trio/src/supervisor/` | Mismas tres propiedades. TOML pasa a JSON con Zod (Node no trae lector de TOML). Los archivos los lista el Supervisor del disco, no de `git` |
| `supervisor-a2a/veredicto.py` | se trae | `tools/trio/src/supervisor/motor.ts` | Aprobado si y solo si todos los gates activos pasaron, y el veredicto se valida antes de emitirse |
| `supervisor-a2a/executor.py`, `app.py`, `card.py` | se rehace | `tools/trio/src/a2a/` | Con `@a2a-js/sdk` 1.1.0 y Agent Card firmada, como la pasarela de `ventas-whatsapp` |
| `supervisor-a2a/chequeos_adquisicion.py` (`claims_aprobados`, `precio_en_rango`) | se rehace | `tools/landing-nicho/src/chequeos/` | El patrón se trae. Aquí se juzga HTML renderizado, no líneas `CLAIM:` en Markdown |
| `supervisor-a2a/chequeos_adquisicion.py` (`plantilla_contrato_intacta`, `salientes_con_aprobacion`, `politica_intocable`) | se queda | — | Son de contratos y correos. La idea de `politica_intocable` sí entra: la referencia la lee el Supervisor de su lado y el Ejecutor no la escribe |
| `supervisor-a2a/chequeos_buzon.py`, `chequeos_fabric.py`, `chequeos_procesos.py` | se queda | — | Departamentos de Hermes que no entran |
| `supervisor-a2a/reglas/*.toml` | se rehace | `tools/landing-nicho/reglas/landing.json` | `adquisicion.toml` es el modelo. `software.toml` espera a la corrida 2 |
| `ejecutor-a2a/engine.py` (interfaz y `MockEngine`) | se rehace | `tools/trio/src/ejecutor/ejecutor.ts` | El motor se inyecta. El de pruebas vive en las pruebas |
| `ejecutor-a2a/claude_engine.py`, `fabric_engine.py`, `contratos_sc.py`, `smoke-engine-real.py` | se queda | — | Decisión 8 del spec: sin motor real con shell. Darle un agente de código es un CDC aparte |
| `ejecutor-a2a/cola.py` | se rehace | `tools/trio/src/ejecutor/ejecutor.ts` | Se trae: FIFO, reintento al final, concurrencia 1, encolado autoritativo. `ColaSupabase` no entra porque usa `service_role` (C7) |
| `ejecutor-a2a/worker.py` | se rehace | `tools/trio/src/ejecutor/ejecutor.ts` | Se trae el transitorio que no consume intento, el backoff y el fusible |
| `ejecutor-a2a/pipeline.py` | se rehace | repartido entre Ejecutor y Orquestador | Desviación con motivo: ver «Quién entrega al Supervisor» |
| `ejecutor-a2a/estado.py` | se rehace | `tools/trio/src/orquestador/` y `src/pglite/` | El escritor único pasa al Orquestador, sobre PGlite con RLS forzada |
| `ejecutor-a2a/presupuesto.py` | se rehace | `tools/trio/src/ejecutor/gasto.ts` | Pasa de tope diario de tokens a tope por tarea, techo por ventana y techo por inquilino, fail-closed |
| `ejecutor-a2a/workspace.py` | se rehace | `tools/trio/src/ejecutor/workspace.ts` | Un directorio por inquilino, tarea e intento. No hace falta `git worktree`: lo producido es un paquete, no un diff |
| `ejecutor-a2a/supervisor_cliente.py` | se rehace | `tools/trio/src/a2a/cliente.ts` | Cliente del SDK con verificación de la firma de la Agent Card |
| `ejecutor-a2a/executor.py`, `app.py`, `card.py` | se rehace | `tools/trio/src/a2a/` | Valida y encola en segundos; la corrida no vive dentro de la petición |
| `crm-canales/calificador.py` | se trae | `tools/landing-nicho/src/contexto.ts` y el gate de giro | Tres reglas: «indeterminado» escala, nadie escribe la etapa desde aquí, y el texto entrante es dato |
| `departamentos/SPEC-trio.md` | se trae | contrato y fronteras | Roles, dos capas de control, propiedades del motor de reglas |
| `departamentos/white-label.md` | se trae | `clasificacion` y asiento de costeo | §5: toda feature de marca blanca entra al inventario con su costo |
| `departamentos/adquisicion-clientes.md` | se trae | `tools/landing-nicho/datos/perfiles/` | Sus 10 etapas son el perfil `consultivo-b2b` |
| `PENDIENTES-TRIO.md` | se trae | lazos L4 y L5 | Los cinco arreglos de la autopsia y el del 429 son requisitos |
| `activos-clientes/<slug>/branding/` | se trae la forma | `tools/landing-nicho/corpus/` | Guía, tokens y reglas por cliente. Nada de GAL México se copia, ni como fixture |

## Lo que ya existe aquí y no se duplica

| Pieza | Uso |
|---|---|
| `@a2a-js/sdk` 1.1.0 | Se usa tal cual, como peer opcional pineado |
| `tools/ventas-whatsapp/src/a2a` | Patrón del token, de la Agent Card firmada y de «ajeno igual a inexistente». No se importa: arrastra su modelo de dominio y su `Destino`. Es la tercera copia del token HMAC (ventas, crecimiento, trío): extraerlo a una pieza común queda como siguiente paso |
| `tools/pymes-marketing` | `capturaDeSitio`, `capturaDeDescripcion`, `confirmaMarca`, contraste, datos personales y `revisaTextoDeTerceros` se importan. `visibilidad` no: el render ya escribe `robots.txt` y `sitemap.xml` por página |
| `scripts/marca/capturas.mjs` | La medición de naranja píxel a píxel se saca a un módulo que usan los dos |
| `tools/grafo-conocimiento` y `tools/conocimiento` | El gate de giro regulado consulta el motor. No se siembra nada |
| `src/lib/ai/routing.ts` y `contabilidad.ts` | El modelo y su costo salen de aquí, inyectados desde los servicios |
| `tools/sala-a2a` | Lección: una aprobación es de una persona y ningún componente con modelo la fabrica. La sala no se monta: la «Espera tu clic» de esta corrida es la galería |
| `tools/soporte-sap`, `tools/agora`, `tools/crecimiento-demostrado` | Sus pares ejecutor-supervisor no se migran. Queda como siguiente paso |

## Cada hueco de las auditorías, con su cierre

| Hueco | Dónde lo señalan | Cierre en este trabajo |
|---|---|---|
| C7: `tareas` «solo `service_role`» | SDD fase 6 §5, fase 7 §5 | Sin `service_role`. El Orquestador escribe con el rol `trio_orquestador` (sin `bypassrls`), RLS forzada por `app.inquilino`, y la recuperación de huérfanas va inquilino por inquilino. Migración propuesta sin aplicar en `tools/trio/migraciones/` |
| C3: sin modelo de amenazas | fase 6 §5, fase 7 §5 | Borrador en `docs/goals/landing-nicho-propuestas/` en la corrida 2, con su catálogo O1-O6 |
| C4: sin AISIA | fase 6 §5, fase 7 §5 | Borrador en la misma carpeta en la corrida 2. El visitante es la parte afectada que no firmó |
| C5: decisiones sin registro | fase 6 §5, fase 7 §5 | Lo firmable va a borrador de riesgo en la corrida 2. Lo que daña a quien no firmó no tiene apagador: una regla `infirmable` no puede quedar inactiva y el servicio no arranca |
| C1: reglas sin gate | fase 6 §5, fase 7 §5 | Reglas como archivos versionados, con la huella de las reglas en cada veredicto. Propuesta de vigilancia para el padrón en la nota de la parada |
| C2: sin capa adversarial | fase 6 §5, fase 7 §5 | Sabotajes propios del trío y una siembra por chequeo, cada uno en rojo |
| O1: inyección de requerimientos | fase 6 §5 | Lo que manda otro agente es dato: viaja delimitado y el Supervisor juzga el artefacto, no la intención |
| O3: fatiga de aprobación, gate inactivo que se lee como pasado | fase 6 §5 | Un gate inactivo no entra al veredicto como pasado: el veredicto lista solo lo que corrió y dice cuántos quedaron inactivos |
| O4: presupuesto solo por tarea | fase 6 §5, fase 7 §5 | Tope por tarea, techo por ventana y techo por inquilino, comprobados antes de cada llamada al modelo |
| O5: motor sin pinear | fase 6 §5, fase 7 §5 | El motor se inyecta y el modelo sale de `routing-modelos.json`, pineado |
| O6: compromiso del workspace | fase 6 §5 | Directorio por inquilino, tarea e intento. El Supervisor lee del volumen y lista por su cuenta |
| Frontera de departamentos por radio de daño | fase 6 §5, fase 7 §5 | Landings llega a terceros: sus reglas son propias y más estrictas que las de software |
| Colisión del nombre «Hermes» | fase 6 §5 | Los roles se llaman Orquestador, Ejecutor y Supervisor. «Hermes» aparece solo al citar el origen, y el chequeo de huellas lo rechaza en un paquete |
| Enjambre: alcances solapados, fan-out | fase 7 §5 | No aplica: no entra el enjambre. Motivo arriba |

## Lo que la autopsia del 12 de julio exige

| Lección | Cierre | Prueba |
|---|---|---|
| Un cliente que cuelga mató la corrida | La corrida no vive dentro de la petición: el servicio responde `WORKING` y sigue | Sabotaje en tres procesos |
| El fallo no quedó registrado | Todo fallo se escribe en `fallos.jsonl` antes de viajar | `ejecutor.ts` en pruebas |
| Sin registro del gasto | Cada llamada se anota en `gasto.jsonl` al terminar, antes de seguir | Corrida muerta a media faena |
| El bot dijo lo contrario de lo que pasó | Un timeout produce «aún no tengo estado confirmado», y no consume intento | `orquestador.ts` en pruebas |
| Un 429 tumbó cinco tareas | Transitorio con backoff y fusible, sin consumir intento | `ejecutor.ts` en pruebas |

## Desviaciones de Hermes, con su motivo

**Quién entrega al Supervisor.** En Hermes el Ejecutor le manda el RESULTADO al Supervisor y escribe el veredicto. Aquí lo
reparte el Orquestador: el Ejecutor devuelve su RESULTADO, y el Orquestador se lo pasa al Supervisor. Dos razones. El
Ejecutor no conoce la dirección del Supervisor, así que no puede usarlo de oráculo y reintentar hasta pasar. Y el veredicto
llega al que lleva el estado sin pasar por las manos de quien está siendo juzgado.

**Quién escribe el estado.** En Hermes es el Ejecutor. Aquí es el Orquestador, que es quien lleva estado y reintento según el
propio `SPEC-trio`. Sigue habiendo un solo escritor por fila.

**La solicitud.** Hermes empieza en la TAREA. Aquí antes de la TAREA hay una conversación (marca, funnel, mapa de nichos).
Esa espera no es un noveno estado del ciclo: vive en la solicitud, y en A2A se ve como `INPUT_REQUIRED`. Así el ciclo sigue
en paridad con `contrato.py`.
