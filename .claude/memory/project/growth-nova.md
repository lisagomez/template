# Growth NOVA: en qué quedamos

**Al día al:** 2026-12-29

> 29/12: **las dos advertencias de anuncios del Centro de seguridad** (Business Suite → Configuración, donde se vio la
> verificación), resueltas por el laboratorio: `turno25.com` quedó como dominio de confianza, y la aprobación de
> anuncios por otra persona queda **apagada** mientras el laboratorio sea la única persona con acceso a la cuenta
> publicitaria. Esa advertencia seguirá a la vista y es esperado. Se enciende al dar acceso a una segunda persona.

> 13/12 (tarde): **firmados el anexo B (clínica dental, DD-1 a DD-5) y el CDC del catálogo 0.3.0** (rama
> `growth-nova/firmas-pendientes`). DD-1 solo «contacto»; DD-2 conteos chicos con condiciones; DD-3 y DD-4 como se
> propusieron; DD-5 regla `deny` de la carpeta, su CDC antes de la primera clínica. Falta para una clínica: contrato,
> acuerdo, el CDC de DD-5, la carga solo con «contacto» y el cambio que abra ese inquilino.

> 13/12: **AISIA de datos reales firmada** (lisagomez, la línea dice 12/12; firmó a las 03:23 del 13) y su **anexo A,
> la conexión con Meta, firmado el 13/12**. Viven juntas en `.claude/gobernanza/AISIA-growth-nova-anuncios.md`; los dos
> borradores se borraron (rama `growth-nova/aisia-anuncios-firma`).
> - **D-3**: 30 días desde la carga, como mucho 90 con prórrogas. Lo exigen la carga, el contrato, la prórroga, el
>   almacén y la base (`gn_lotes_plazo_maximo`, `NOT VALID`). D-4 y D-5, como se propusieron.
> - **DM-1**: (b), el cliente comparte su cuenta con el Business del laboratorio (`ANALYZE`, token `ads_read`), con la
>   condición de verificar el negocio (hecho: Meta lo aprobó, visto el 28/12), acceso avanzado a `ads_read` y el nivel Full de Meta (pide 500 llamadas en 15
>   días: cómo llegar sin cliente, preguntarlo a Meta). DM-2: 60 días. DM-5: usuario de Linux aparte, lo crea el
>   laboratorio (sin `sudo` aquí). DM-3, DM-4 y DM-6, como se propusieron.
> - **Abierto**: antes del primer cliente, el contrato con `/new-app` y la aceptación escrita (D-5). Para abrir la
>   conexión, además, lo de DM-1, el código de DM-4, el usuario de DM-5, el acuerdo (DM-6) y el cambio que abra solo ese
>   inquilino.
> - **Muse Spark de Meta** (decidido el 13/12): solo del lado del cliente, si lo elige con su cuenta (D-1). Es cerrado, no ve
>   los anuncios, retiene «as needed», México sin confirmar. Redactar o atender con él desde el laboratorio reabre la AISIA.
> - **Insights asíncronos** (decidido el 13/12): no entran (son POST). El cliente reconoce «demasiado para una llamada»
>   (100/1504018, 2/1504038, 100/1487534) y pide un periodo más corto (rama `growth-nova/meta-consulta-demasiado`).

> 12/12: **PRP-026, conexión de solo lectura con Meta probada con una sandbox: fases 1 a 5**. Las 1 a 3 entraron con
> el #430 a #432, la preparación de la 4 (regla `deny` firmada) con el #433, `public_profile` con el #435 y la medición
> con el #436. La app «analisis» vive en un portafolio aparte, con el token `ads_read` de un usuario del sistema
> (caduca el 2027-02-10). `sandbox-meta` quedó conectado (confirmó lisagomez). `evidencia/sandbox-meta.json` midió:
> - permisos exactos y una cuenta; sin `appsecret_proof`, 400/100;
> - token en cabecera aceptado y `v27.0` servida;
> - Insights aceptados con 0 filas; uso del negocio sin `x-app-usage`.
>
> La fase 5 (#437, más H10 en el #438) trae el README, `terceros`, la propuesta de AISIA de la conexión (firmada el
> 13/12 como anexo A: D-2 por omisión, DM-1 a DM-6) y lo que halló el revisor fresco:
> - **H1, el más grave**: `--meta` hacia otro puerto recibía el token. Ahora `gn_conexiones.host`; una conexión sin
>   host es de Meta.
> - **Solo inquilinos del repo** conectan.
> - 6 sabotajes en verde cerrados con prueba.
>
> - **H10**: `ads_management` ya no se declara (decidido por el laboratorio el 12/12).
>

> 08/12 (fase 8: el PRP-025, completo y en main con el #428; la 7 entró con #426 y #427): el revisor fresco
> halló H1 a H4 (anulación de después en una semana pasada, «la última entrega» por semana y no por anotación —
> `gn_entregas.semana`—, el escrito que dice lo contrario —`loQueDice`— y anular lo ya aplicado) y 14 sabotajes en verde:
> todos cerrados con prueba y contraprueba. La página publica sus datos (`data-prueba="origen"`) y el recorrido exige la
> procedencia. Sin firmar: la revisión de la AISIA para clínicas dentales (DD-1 a DD-5) y el CDC del catálogo 0.3.0.
> Abierto para el laboratorio: «no pausar lo que otra manda probar» no se dispara con los lotes de hoy (Gotchas del PRP).

> 07/12 (noche, fase 7): la vista del laboratorio del PRP-025 (rama `growth-nova/cerebro-vista`; la 6 entró con el
> #425): `/laboratorio-cerebro-anuncios` (`src/features/cerebro-anuncios`) sobre `VistaDelCerebro`
> (`src/laboratorio/vista-cerebro.ts`): la skill en proceso, almacén PGlite en memoria, solo sintéticos, se decide solo
> en el presente. PGlite va en `serverExternalPackages`, y el `dist` que importa Next no usa `new URL(rel,
> import.meta.url)` (`src/comun/ruta.ts`). Recorrido con Playwright: `src/features/cerebro-anuncios/pruebas/recorrido.mjs`.

> 07/12 (noche): la fase 6 del PRP-025 (rama `growth-nova/cerebro-lazo`; la 5 entró con el #424): el seguimiento de
> cada orden abierta (`src/cerebro/seguimiento.ts`): «aplicada» leída del export o «no se puede saber», y la regla de la
> orden tal cual, con el rango al nivel del catálogo. El laboratorio eligió el 95 % al ver `evidencia/seguimiento-cerebro.json`
> (con el 90 %, 6.7 % de los concluyentes al revés) y lo puso en el catálogo (0.3.0, `metodo.nivelDelSeguimiento`): su CDC
> sin firmar creció. `correLazo` corre el lazo semanal; por el CLI y la base da las mismas entregas.

> 07/12 (tarde): la fase 5 del PRP-025 (rama `growth-nova/cerebro-cli`): `anuncios-propuestas` y `anuncios-decide`
> (contrato 0.4.0). Decidir re-deriva la última entrega: lo que no está en ella está superado, y lo que no se reproduce
> no se decide. Una por una, por huella exacta, con el escrito que cita el id corto, y motivos de una lista cerrada
> (`MOTIVOS_DE_DECISION`). La orden va a `workspaces/<agencia>/<ws>/ordenes/`. Borrar un lote vacía las órdenes de toda
> entrega que lo leyó. `--persona` es un id: validarlo contra el acuerdo espera D-5.

> 07/12: la fase 4 del PRP-025 entró con el #423 (y la 3 con el #422): la skill A2A `anuncios_propuestas` (contrato
> 0.3.0), solo para workspaces ficticios. Trae los lotes `semanas`, `clinica` y `embudo`, las tablas `gn_decisiones` y
> `gn_ordenes`, y en el registro de entregas la huella del catálogo, los lotes y las órdenes. El análisis no importa el
> cerebro: los tipos de lote viven en `src/anuncios/tipos.ts`.

> 06/12 (tarde): **el cerebro para clínicas dentales**, PRP-025 **aprobado el 06/12** con la propuesta de las nueve preguntas: sobre el PRP-024, propone,
> se aprueba una por una con el escrito del cliente y se sigue con el export siguiente; vista del laboratorio con
> sintéticos. Sale del prototipo de otra persona (https://claude.ai/artifact/QvXGJrmtoEj5NTL2ZGhT97), que esta sesión no
> pudo abrir: el laboratorio lo pasó en capturas, transcritas y revisadas en `docs/goals/growth-nova-cerebro-prototipo.md`
> (las imágenes, en el almacén de evidencia, sin subir). La fase 1 (clínica sintética, lectura de la clínica, embudo y
> semanas por anuncio) está en main (#420), y la 2 (catálogo, `propone`, coherencia, orden manual y supervisor), también
> (#421). La fase 3 (07/12, rama `growth-nova/cerebro-calibracion`) calibró contra la verdad plantada (en main, #422). El laboratorio fijó
> los umbrales con el criterio «dañinas hasta 5 %» (catálogo 0.2.0). `mover_presupuesto` queda sin umbral: se confía de más
> con campañas chicas, y su arreglo es una previa compartida. Falta firmar el CDC del catálogo
> (`docs/goals/growth-nova-propuestas/cdc-catalogo-propuestas.md`).

> 06/12: **el análisis de anuncios con datos reales**, por pasos (PRP-024, aprobado el 05/12): skills A2A de solo
> lectura por workspace. Las fases 1 y 2 entraron con el #414 (almacén con RLS forzada en agencia y workspace, las
> tres skills, el glosario de la entrega) y la 3 y la 4 con el #416 (registro de entregas con huellas, el CLI del
> laboratorio, borrado verificado y RF-123). La 5 (trazas sin contenido, con la plataforma 0.7.0 y su `./obs`) entró
> con el #417 y la 6 (p95 medido, con la plataforma 0.7.1) con el #418. La 7 (manifiesto, README, revisor fresco, el
> agrupado lineal del kernel, `anuncios-prorroga` y `anuncios-vencidos`) va en la rama `growth-nova/anuncios-cierre`.
> El 06/12 el laboratorio decidió no respaldar la base del análisis (pregunta 2), en lugar de lo del 05/12 (entregas y
> constancias). La AISIA sigue sin
> firmar (#412). El laboratorio decidió D-1 (el cliente lee sus resultados en el modelo que elija, con su cuenta), D-2
> (el cliente baja el export de Meta), D-6 (marca blanca, el cliente solo como id opaco) y D-7 (A2A en 127.0.0.1, sin
> modelo); faltan D-3 (retención), D-4 (el margen por escrito con su base) y D-5 (el acuerdo escrito). La spec 019 lo
> ampara con la enmienda B2B2C (#411).

> 04/12: **análisis de anuncios de Meta en `main`**: el Poisson exacto del kernel (#404), los componentes del anuncio
> con el catálogo de dimensiones del glosario (#405), la prueba A/B (#406) y la conciliación de ventas con ROAS de
> equilibrio (#409), todo en `src/creativos/` con su CLI. Su QUÉ en la plataforma es la enmienda de la spec 019
> (RF-97 a RF-105, #408). Datos sintéticos en el tablero bayesiano (https://claude.ai/artifact/BdppAStP6hfoqELbHsS55a),
> con la pestaña Ajustes como prototipo, y la conversación por escrito
> (https://claude.ai/artifact/RCMz9KZQEDniPWjF4p3rDG).

> Goal construido el 2026-11-29 y en `main` desde el #388 (`f04b000e`, CI 7/7 en verde); la rama y el worktree se borraron.

`tools/growth-nova` cierra el goal `docs/goals/growth-nova.md`: la entrevista A2A es un `Departamento` del trío, el
expediente es el catálogo de `src/expediente/campos.ts`, el Estratega 360 entra como pieza (no se toca) y la cola
HIL es la sala de `tools/sala-a2a`. La evidencia vive en `docs/goals/growth-nova-evidencia/` y se regenera con
`node tools/growth-nova/evidencia/genera.ts <dir>`; el reporte es `docs/goals/growth-nova-reporte.md`.

**Lo que no se deduce del código:**
- El motor del Estratega lee `tarifa` como un mes de tiempo completo (×horas/180): la derivación del caso normaliza
  lo que el eslabón ganaría por sus horas. Sin eso, el equilibrio de un aliado sale disparado (6.8).
- La `VistaSolicitud` del trío no expone `datos`: lo que ve un cliente A2A va en `vistaPrevia`.
- El narrador de crecimiento lee el «25» de «Turno 25» como cifra: los nombres propios se quitan antes de leer.
- La pyme sintética lleva 90 restaurantes por la distribuidora: con 24, la falla plantada no movía la elección.
- El núcleo no puede importar `crecimiento-demostrado/dist/sinteticos` (trae su verdad plantada): lo caza el lazo L2.
- `verifica:gates` toma por prueba todo archivo `prueba-*.ts` y lo marca huérfano: por eso el módulo A/B se llama
  `estudio-ab.ts` (04/12).
- `verify:gobernanza` lee la letra `T` seguida de uno o dos dígitos como identificador de caso, así que la hora ISO
  pegada a una fecha en el código lo puso en rojo (y lo pondría también escrita aquí). Las fechas `AAAA-MM-DD` se leen
  con `Date.parse(f)`, que ya es UTC (04/12).
- Las citas de Meta (`CITAS_PRUEBA_AB`, `CITAS_CONCILIACION`) salen de las entradas de `tools/glosario-meta` con
  `citaDelGlosario`, no de copias. Las 9 que faltaban entraron al glosario por el #413 (05/12); una cita nueva se
  agrega allí primero.
- El aislamiento que importa probar es entre dos workspaces de la misma agencia, no entre dos agencias: una agencia
  atiende a competidores, y una política que filtre solo por agencia pasa las pruebas entre agencias distintas.
- Las trazas del CLI usan dos trazadores, el del CLI y el del agente: con uno compartido, el contexto del proceso une
  al agente con el comando aunque el `traceparent` no viaje, y la prueba del árbol no lo vería (06/12).
- El plazo de un lote cuenta desde la carga, y la recomendación de D-3 lo pide desde la entrega: lo decide el
  laboratorio al firmar (06/12). Firmar D-3 como plazo por omisión y máximo deja prorrogar sin reabrir la AISIA.
- El p95 del análisis de anuncios se mide con `node tools/growth-nova/evidencia/p95-anuncios.ts` (unos 50 s) y deja
  `evidencia/p95-anuncios.json`. Con la máquina quieta: correrlo justo después de las suites mide la carga de ellas.
  Generar las 13,500 filas sintéticas tarda ~8 s, porque la binomial del sorteador suma uniformes (06/12).
- Los datos del tablero salen de guiones del scratchpad de la sesión. La copia durable de cada guion va en la `meta` de
  su archivo (Fuentes del tablero).

**Firmado el 2026-11-29:** la AISIA con su C3 dentro (`.claude/gobernanza/AISIA-growth-nova.md`, solo laboratorio) y
el CDC de las reglas del supervisor (bitácora, «capa A basta»). **Abierto (decide el laboratorio):** contestar la entrevista de Turno 25 (22 campos, entre ellos ingresos, pesos y tope de caja); la política COD-02 de la
pyme choca con su promesa y la estrategia todavía no cruza promesas con reglas.

**Why:** retomar sin rehacer el rastreo de cinco piezas ni volver a tropezar con la tarifa o la vista del trío.
**How to apply:** al retomar, correr `npm --prefix tools/growth-nova run prueba` antes de tocar (193 con la fase 8 del
PRP-025, al 08/12), y antes de cada commit `npx tsc --noEmit` en la raíz: revisa `pruebas/`, que el `tsc` de la
herramienta no ve (rojo en el validate de las fases 1 y 2). El plan por fases y sus aprendizajes viven en el PRP-024.
