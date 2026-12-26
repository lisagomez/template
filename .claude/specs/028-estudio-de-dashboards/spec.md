# Spec 028 — Estudio de dashboards: pedir una vista en una frase y que cada cifra salga de una métrica gobernada

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
> Registra el QUÉ del goal `docs/goals/estudio-dashboards.md`, compilado y construido el 2026-10-20, que no tuvo spec
> propia. Lo construido entró a `main` por el #275 (`c35fdf5`, 22/10) y el #277 (`2d4606d`, 24/10: set v3 a ciegas y
> los dos arreglos). Después llegaron el arreglo de Turbopack (`935d812`, 29/10) y las métricas de una fuente ya
> agregada de la spec 021, fase 7 (`a939266`, `2baf7aa` y `01666d4`, 02/12). Se construyó el núcleo
> `tools/estudio-dashboards` 0.1.0 con su CLI, el laboratorio Golfo Norte (empresa y datos ficticios) y el lienzo
> `/laboratorio-estudio-dashboards`. Evidencia: el reporte `docs/goals/estudio-dashboards-reporte.md`, el set v3
> `docs/goals/estudio-dashboards-set-v3.md`, la medición `docs/goals/estudio-dashboards-medicion/` (`cifras.md`,
> `recorrido-cli.md`), las 28 capturas que `evidencia.manifest.json` ata al release, el grafo
> `docs/grafos/estudio-dashboards.json` (17 nodos morados y 1 ámbar, el de la medición) y la entrada del CDC del
> 2026-10-22 en `.claude/gobernanza/BITACORA-CDC.md`.
>
> **Decisiones del laboratorio que esta spec conserva como decisiones** (literales del goal, del reporte y del CDC):
> 1. (20/10) «**El agente se mide con un LLM real.** Va por OpenRouter, con el modelo pineado y un **tope duro de
>    US$2**. Se mide primero el nivel más barato […] y solo se sube de nivel si no llega al 90 %. […] Los datos son
>    ficticios, así que no hay decisión C4 de por medio.»
> 2. (20/10) «**Luego lo pasas a CLI.**» Las herramientas salen como CLI y no como servidor MCP; que un arnés lo
>    adopte es un CDC aparte.
> 3. (21/10) El gate «≥ 90 % por nivel y tipo» sobre el set v1 se **cierra con el fallo reportado**: el v1 no se relaja
>    y el agente no se ajusta sobre la partición retenida.
> 4. (22/10) La clase de routing nueva va al nivel `voz` **con su «para» ampliado**, no a un nivel nuevo. Firmado con
>    el CDC (capa A basta).

## Contexto y objetivo

Quien dirige una empresa le pide a un analista cada vista que necesita y espera días. Si se la pide a un generador de
gráficas con un modelo de lenguaje, la tiene en segundos, pero el modelo escribe el SQL y las cifras: «ventas» puede
significar algo distinto en cada gráfica, y nadie sabe de dónde salió un número. El repo ya tenía dos capas semánticas
(soporte-sap y clinica-dental) y ninguna forma de preguntarles nada en lenguaje natural.

El objetivo es **el Estudio**: una herramienta reutilizable sobre cualquier capa semántica. Quien dirige pide la vista
en una frase y el agente no dibuja ni calcula: edita una especificación declarativa del tablero, validada y
versionada, y pide los datos a la capa por nombre de métrica. Así cada cifra tiene procedencia a un clic, lo que no
existe se dice en vez de inventarse, y lo que movería algo fuera del lienzo (una alerta, una métrica nueva) se propone
y no se ejecuta. Es una herramienta de growth: cada vista se ata a una palanca (adquisición, frecuencia, retención o
ticket), el margen hace de guardarraíl y el ciclo detectar → diagnosticar → actuar → aprender busca las señales solo.

## Usuarios / actores

- **Quien dirige** — pide vistas en una frase, corrige lo que el agente entendió y fija la versión oficial.
- **Growth y operación** — leen las señales, sus hipótesis y los experimentos propuestos.
- **Otro agente o una persona en la terminal** — usa las mismas herramientas por el CLI, sin el lienzo.
- **Integrador de otro proyecto con capa semántica** — inyecta su catálogo y su puerto de consulta.
- **Dueño de la capa semántica** — recibe las métricas propuestas como diff y decide si abre el PR.
- **El laboratorio** — firma el CDC, decide sobre los sets de referencia y abre las fases fuera del alcance.
- **Quien sufre una decisión tomada con una cifra** (tiendas, su personal, los clientes de la empresa) — no usa el
  sistema. Hoy no existe: los datos son ficticios.

## Historias de usuario

- H1: Como quien dirige, quiero pedir «margen por región en 2026, sin mayoreo, y resalta las tiendas debajo del 23 %»
  y verlo en segundos, para no esperar a un analista.
- H2: Como quien dirige, quiero ver lo que el agente entendió antes de que lo aplique, para corregirlo con otra frase o
  con un clic.
- H3: Como quien dirige, quiero abrir cualquier cifra y ver su métrica, su definición, su dueño, sus filtros y su
  consulta, para fiarme de ella.
- H4: Como quien dirige, quiero volver a una versión anterior y comparar dos, para saber qué cambió.
- H5: Como responsable de un área, quiero seleccionar tiendas en el mapa y preguntar «¿por qué estas bajaron?», para
  recibir un hallazgo con cifras.
- H6: Como growth, quiero que el sistema encuentre solo las señales que pasan su umbral y me proponga un experimento.
- H7: Como agente o persona en la terminal, quiero las mismas herramientas en seco por defecto, para consultar y
  editar sin el lienzo y sin riesgo.
- H8: Como integrador, quiero cargar mi capa semántica sin cambiar el núcleo.

## Requisitos funcionales (criterios de aceptación en EARS)

**El contrato: especificación, agente y cifras**

- RF-1: EL SISTEMA representará cada tablero como una especificación declarativa versionada, y el lienzo solo
  dibujará lo que esa especificación declare.
- RF-2: EL SISTEMA validará todo tablero y todo cambio contra su esquema y contra el catálogo de la capa semántica
  antes de aplicarlo.
- RF-3: EL SISTEMA no aceptará del agente HTML, SQL ni cifras: el agente entrega un plan que el sistema valida y
  traduce en cambios.
- RF-4: EL SISTEMA obtendrá cada cifra de la capa semántica por nombre de métrica, sin que el lienzo ni el agente lean
  tablas crudas.
- RF-5: SI un cambio nombra una métrica que no existe en el catálogo, ENTONCES EL SISTEMA lo rechazará como error de
  esquema sin tocar el tablero.
- RF-6: SI un cambio pide una dimensión que la métrica no alcanza o un valor fuera del dominio de su dimensión,
  ENTONCES EL SISTEMA lo rechazará.
- RF-7: SI un cambio trae SQL libre en un campo, en un texto o en un filtro, ENTONCES EL SISTEMA lo rechazará.
- RF-8: SI un cambio toca o borra un componente que no declaró en su alcance, ENTONCES EL SISTEMA rechazará el cambio
  entero.
- RF-9: EL SISTEMA dejará idénticos, byte a byte, los componentes que un cambio no toca.
- RF-10: SI una consulta pasa el límite de métricas, de agrupaciones o de filas, ENTONCES EL SISTEMA la rechazará antes
  de llegar a la capa.

**Versiones**

- RF-11: CUANDO se aplica un cambio, EL SISTEMA registrará una versión nueva con su autor, su instrucción y su resumen.
- RF-12: CUANDO una persona vuelve a una versión anterior o deshace, EL SISTEMA registrará otra versión con ese
  contenido sin reescribir la historia.
- RF-13: CUANDO se comparan dos versiones, EL SISTEMA devolverá qué componentes y qué cifras cambiaron entre ellas.
- RF-14: CUANDO una persona fija una versión como oficial, EL SISTEMA la marcará como la oficial del tablero.
- RF-15: SI una escritura llega sobre una versión que otro ya movió, ENTONCES EL SISTEMA la rechazará en vez de pisarla.

**Instrucciones y «lo que entendí»**

- RF-16: CUANDO el agente interpreta una instrucción, EL SISTEMA mostrará antes de aplicarla el tipo, las métricas, las
  dimensiones, los filtros, el periodo y los componentes que toca.
- RF-17: EL SISTEMA aceptará la corrección por otra frase o por clics (filtro, orden, tipo de gráfica), y las dos vías
  editarán la misma especificación.
- RF-18: CUANDO la instrucción es de crear, EL SISTEMA armará un tablero con indicadores, tendencia y desglose.
- RF-19: CUANDO la instrucción es de modificar, EL SISTEMA cambiará solo los componentes afectados.
- RF-20: CUANDO la instrucción es de filtrar, EL SISTEMA aplicará filtros globales que se ven como chips.
- RF-21: SI la métrica de un componente no alcanza un filtro global, ENTONCES EL SISTEMA omitirá ese filtro en ese
  componente y lo dirá.
- RF-22: CUANDO la instrucción es de analizar, EL SISTEMA descompondrá la variación en mezcla y tasa o en volumen y
  precio, y dejará una tarjeta de hallazgo con las cifras de sus consultas.
- RF-23: CUANDO la instrucción es de explicar, EL SISTEMA devolverá la definición de la métrica tal como la declara la
  capa, sin parafrasearla.
- RF-24: CUANDO la instrucción es de alertar, EL SISTEMA propondrá una regla de monitoreo y no la registrará sin que una
  persona la confirme.
- RF-25: DONDE haya tiendas seleccionadas en el mapa, EL SISTEMA pasará esa selección al agente como contexto de la
  instrucción.

**No inventar**

- RF-26: SI lo pedido no se puede responder con las métricas del catálogo, ENTONCES EL SISTEMA lo dirá y ofrecerá
  proponer la métrica.
- RF-27: EL SISTEMA no sustituirá una métrica pedida que no existe por otra parecida.
- RF-28: EL SISTEMA solo pondrá en el texto que redacta números que salgan de las consultas de esa misma vuelta o del
  texto del catálogo.
- RF-29: CUANDO una persona abre la procedencia de una cifra, EL SISTEMA mostrará la métrica, su definición, su dueño,
  los filtros que aplicaron y la consulta que compiló la capa.

**Métricas que no suman**

- RF-30: EL SISTEMA no sumará en el cliente métricas no aditivas, como clientes distintos, razones o fotos de
  inventario.
- RF-31: EL SISTEMA comparará contra el año anterior con una segunda consulta de la misma métrica sobre el periodo
  corrido doce meses.
- RF-32: SI un componente pide una métrica con desfase sobre un periodo de varios meses sin eje de tiempo, ENTONCES EL
  SISTEMA lo rechazará y sugerirá usarla por mes o comparar periodos.
- RF-33: CUANDO se pide analizar una métrica con desfase sobre un periodo, EL SISTEMA descompondrá su métrica base
  contra el año anterior y lo dirá.
- RF-34: CUANDO una tarjeta de señal usa una métrica cuya definición advierte de una aproximación, EL SISTEMA incluirá
  esa advertencia en la tarjeta.

**Métricas de una fuente que llega ya agregada (añadido por la spec 021)**

- RF-35: DONDE una métrica declara su nivel, EL SISTEMA solo la consultará agrupada por ese nivel.
- RF-36: DONDE una métrica declara su frescura, EL SISTEMA mostrará en su componente la fecha de sus datos y la marcará
  como desactualizada pasadas sus horas.
- RF-37: DONDE una métrica declara que su fuente cambia sin reconstruir la capa, EL SISTEMA no guardará sus consultas en
  caché.
- RF-38: DONDE una métrica declara que no admite alertas, EL SISTEMA rechazará toda alerta sobre ella.

**El mapa**

- RF-39: EL SISTEMA ofrecerá el mapa como componente: las tiendas como nodos sobre una matriz de puntos que se arrastra
  y se acerca.
- RF-40: CUANDO una persona selecciona tiendas con un clic o con un lazo, EL SISTEMA filtrará todo el tablero por esa
  selección.
- RF-41: EL SISTEMA dimensionará los nodos por la métrica activa y los coloreará por su variación contra el año
  anterior.
- RF-42: DONDE la capa no tenga el dato de una capa del mapa, EL SISTEMA dejará esa capa apagada.
- RF-43: EL SISTEMA unirá cada tarjeta de señal con las tiendas que la originan (en celular, como lista bajo el mapa).

**El ciclo de growth**

- RF-44: EL SISTEMA recorrerá frecuencia, valor, retención y riesgo por entidad, cohorte y origen, y publicará una
  tarjeta «vigilando» cuando un cambio pase su umbral.
- RF-45: EL SISTEMA detectará con umbrales estadísticos declarados, sin que ninguna regla ni configuración nombre una
  tienda, una región, una campaña o un segmento concretos.
- RF-46: CUANDO detecta una señal, EL SISTEMA la diagnosticará con consultas a la capa y redactará la hipótesis con las
  cifras de esas consultas.
- RF-47: CUANDO hay una hipótesis, EL SISTEMA propondrá un experimento con métrica guía, guardarraíl, población y
  duración, priorizado por ICE.
- RF-48: SI una tarjeta llevaría una cifra sin respaldo en sus consultas, ENTONCES EL SISTEMA no la publicará.
- RF-49: EL SISTEMA mostrará la contabilidad de clientes (nuevos, reactivados y perdidos) y la retención por cohorte y
  origen con las definiciones de la capa.

**Lo que sale del lienzo se propone**

- RF-50: EL SISTEMA no enviará ninguna alerta por ningún canal: una alerta confirmada queda solo como regla registrada.
- RF-51: CUANDO se propone una métrica que se arma con piezas que la capa ya tiene, EL SISTEMA devolverá un diff del
  proyecto semántico sin aplicarlo ni abrir ningún PR.
- RF-52: SI la métrica propuesta necesita datos que la capa no tiene, ENTONCES EL SISTEMA dirá qué falta en vez de armar
  un diff.

**Portabilidad y dos puertas**

- RF-53: EL SISTEMA recibirá inyectados el catálogo semántico y el puerto de consulta, sin conocer ninguna empresa
  concreta.
- RF-54: DONDE se cargue el catálogo de otra capa semántica, EL SISTEMA listará sus métricas y armará un tablero válido
  sin cambiar el núcleo.
- RF-55: EL SISTEMA expondrá las mismas herramientas en proceso y por línea de órdenes, con la misma salida para las
  mismas entradas.
- RF-56: MIENTRAS no se pase la bandera explícita de aplicar, EL SISTEMA ejecutará en seco toda orden que escribe.
- RF-57: SI se aplica una alerta sin nombrar a quien la confirma, ENTONCES EL SISTEMA la rechazará con el código de
  rechazo.
- RF-58: EL SISTEMA saldrá con 0 al terminar bien, 2 ante un error de uso, 3 ante un rechazo del esquema o del
  catálogo, 4 ante una falla de la capa y 5 si el modelo no está disponible.
- RF-59: SI la capa no responde, ENTONCES EL SISTEMA dirá la falla en el componente o en la orden afectada, sin inventar
  una respuesta ni tirar el resto del tablero.

**El lienzo y el gasto**

- RF-60: MIENTRAS el entorno no esté marcado como laboratorio, EL SISTEMA responderá 503 a toda acción del lienzo.
- RF-61: SI falta la llave del modelo en el servidor, ENTONCES EL SISTEMA responderá 503 a la acción que llama al
  modelo.
- RF-62: CUANDO el gasto del lienzo llega a su tope de US$0.25, EL SISTEMA apagará el agente y lo dirá.
- RF-63: SI una petición declara un origen distinto del propio, ENTONCES EL SISTEMA la rechazará.
- RF-64: SI desde una misma IP llegan más de 20 instrucciones o 240 lecturas en un minuto, ENTONCES EL SISTEMA rechazará
  las que excedan.
- RF-65: EL SISTEMA registrará cada llamada al modelo con su coste, y con coste nulo, nunca cero, cuando falte el dato
  de uso.

**La medición del agente**

- RF-66: EL SISTEMA medirá al agente contra un set de referencia congelado por huella en un commit anterior al primer
  prompt, y dará la precisión por nivel de modelo, por tipo de instrucción y por partición.
- RF-67: SI el gasto acumulado de la medición llega a su tope, ENTONCES EL SISTEMA detendrá la medición y conservará lo
  medido hasta ahí.

## Requisitos no funcionales

Cada umbral es del goal; cada cifra medida tiene su fuente.

- **Precisión ≥ 90 %, total y por cada uno de los seis tipos**, en el nivel que se proponga. Medido con el nivel más
  barato y la configuración firmada: set v1, el oficial, 95/100 y 97/100, con analizar en 14/16 en 7 de 8 corridas:
  **no se cumple de forma estable** (decisión 3). Set v2 adjudicado: 98/100 y 97/100, los seis tipos ≥ 90 %. Set v3 a
  ciegas: 95 y 96/100, con crear y filtrar bajo 90 % (reporte y set v3).
- **Latencia**: regeneración p95 < 5 s con caché caliente y consulta a la capa < 3 s. Consulta p95 31–81 ms. Con tres
  lectores, regeneración p95 4.63 s (v1) y 4.79 s (v2); en el v3, 5.56–6.31 s: no se generaliza a una muestra nueva.
- **Gasto**: tope duro de US$2 para la medición del goal. Gastado por diferencia de saldo: US$1.4797 en el goal, y
  US$1.7324 sumando la fase del v3 (incluye US$0.0015 de otra sesión en la cuenta compartida).
- **Pineo exacto**: el modelo con fecha y sin alias, el entorno de la capa con lock y hashes, las dependencias npm
  exactas. `latest` se rechaza (C1).
- **Núcleo separado de interfaz** (constitución §3): el núcleo no depende de la interfaz, del framework web ni de la
  base de la app.
- **Accesibilidad**: axe sin violaciones serias ni críticas en escritorio (1440×900) y celular (390×844), WCAG 2.2 AA.
- **Secretos**: la llave del modelo vive solo en el servidor y su valor no se imprime.
- **Datos**: ficticios (Distribuidora Golfo Norte). Los 7 CSV quedan fuera de git, fijados por sha256, y regenerarlos
  con semilla da los mismos 7 hashes.
- **Idioma**: mensajes y documentación en español; identificadores en el idioma del código.

## Casos límite

- **La trampa del desfase**: el crecimiento interanual a grano año sobre ene–sep compara 9 meses contra 12 y da
  −17.02 % donde el conteo directo da +22.72 %. Por eso existen RF-31 a RF-33.
- **Redondeos**: el margen pasa de 24.8 a 23.8 % y se publica −0.9 pp, porque sin redondear es −0.924. Se compara el
  valor sin redondear.
- **La base inicial**: los 3,395 clientes de enero de 2025 no son nuevos; contarlos infla el crecimiento de clientes.
- **Dos ventanas en una cifra**: la retención M+3 da 72.50 % con todas las cohortes y 69.97 % con las de 2026; la
  propuesta mezcla las dos.
- **Una instrucción que es crear o modificar** («Muéstrame margen por región…»): las dos lecturas son válidas y el
  agente cambia de una a otra entre corridas.
- **Una gráfica que el esquema no tiene** («cámbiala a dona»): el agente contesta que no puede y el set esperaba que
  modificara. Es una tensión del contrato, no se ajustó.
- **Respuestas que llegan desordenadas** con las consultas en paralelo: las cifras, los avisos y el orden no cambian.
- **La misma consulta pedida dos veces a la vez**: va una sola vez a la capa.
- **El modelo trunca el plan** porque razona dentro de su tope: una segunda llamada con razonamiento propio acotado.
- **Dos escrituras sobre la misma versión**: gana la primera, la segunda se rechaza (RF-15).
- **Una pregunta sin métrica** (NPS): se dice y se ofrece proponerla; si faltan datos, se dice qué falta.

## Impacto sobre terceros (control C4)

**No hay AISIA del Estudio.** La decisión 1 lo descarta para el laboratorio porque los datos son ficticios. La
`aisia-propuesta.md` de la spec 021 cubre solo las métricas de Jira dentro del Estudio. Con datos reales, la C4 va
antes de encender el agente (README del paquete y CDC del 22/10).

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| Quien sufre una decisión tomada con una cifra (una tienda, su personal) | Una cifra correcta según su definición pero mal leída (desfase, no aditiva, redondeo, ventana) lleva a cerrar, recortar o premiar lo que no toca | Toda cifra viene de la capa y trae su procedencia (RF-4, RF-29); no suma lo que no suma (RF-30); rechaza el desfase sobre un periodo (RF-32); la tabla de cifras contra un conteo directo independiente |
| La tienda y su gente, señaladas por una tarjeta | Un umbral que deja fuera una caída real o marca una tienda que no lo merece; los umbrales se fijaron después de ver los datos | Umbrales estadísticos declarados y ninguna regla con nombres (RF-45); cifras respaldadas (RF-48). Abierto: no se probó contra otra capa con otras señales |
| Clientes de la empresa cuyos datos estén en la capa | Con datos reales, el prompt (catálogo con los dominios de cada dimensión), el tablero y la instrucción salen a un proveedor externo, y la preferencia por latencia elige la nube en cada llamada | Hoy los datos son ficticios; las cifras y las tablas no salen de la máquina. **Límite**: una dimensión con datos personales de clientes no puede salir en un prompt por firma del dueño; se rediseña antes o no se usa |
| Quien recibiría una alerta | Ninguno: ninguna alerta sale por ningún canal (RF-50) | Las alertas por un canal externo están fuera de alcance (C3 + C4) |
| El dueño de la capa | Un diff de métrica aplicado sin revisar cambia lo que significa una cifra en todos los tableros | El sistema no aplica el diff ni abre el PR (RF-51) |
| Integrantes de un equipo medido por Jira (spec 021) | Métricas de rendimiento leídas como evaluación de una persona | Sin alertas (RF-38) y solo al nivel declarado (RF-35); el detalle está en la AISIA propuesta de la 021 |

## Fuera de alcance

Del goal (§FUERA DEL HECHO), cada uno lo abre el laboratorio: adoptar el CLI en un arnés (CDC aparte); fuentes reales
(ELT, warehouse en la nube, ERP del monorepo) con su C3 y su AISIA; seguridad por fila por región heredada del usuario;
el job nocturno de detección; alertas por un canal externo; publicar el paquete; desplegar; el piloto con usuarios
reales. Además:

- Guardar versiones o alertas en la base de la app: van por un puerto (memoria o archivo).
- Las 8 cifras de la propuesta sin métrica en el catálogo (combinaciones totales, meses con compra, días entre compras,
  valor a 6 meses, días en campaña): solo las da el conteo directo.
- La capa de cobertura del mapa (la capa no tiene ese dato), el medidor circular (se dibuja como KPI con meta) y el
  marco geoestadístico oficial (la rejilla es la del prototipo).

## Criterios de finalización

Se trasladan del HECHO del goal con su estado. Fuera del primero, todo pasó antes de redactar esta spec.

- Datos fijados: los 7 sha256 iguales a los del zip y la regeneración con semilla reproducible. **Cumplido.**
- Plano de datos: `dbt build` PASS=67 (22 modelos, 45 pruebas) y la validación de la capa sin errores. **Cumplido.**
- Tabla de cifras: 62 filas, 53 iguales al conteo directo, 8 sin métrica y 1 trampa, con las divergencias explicadas y
  ninguna definición ajustada. **Cumplido.**
- Suites del núcleo con los casos malos: 50 en verde en el goal; hoy 53, con 51 en verde y 2 saltadas por falta de la
  capa real (corrida del 2026-12-25 en este worktree). **Cumplido.**
- Señales: las 3 sembradas reencontradas contra la capa real sin nombrarlas, y ninguna inventada. **Cumplido.**
- Medición con el LLM real: el set congelado antes del primer prompt, gasto ≤ US$2 y **≥ 90 % por tipo: no cumplido de
  forma estable sobre el v1**, cerrado con el fallo reportado (decisión 3).
- Capturas: los 7 flujos en escritorio y celular, y axe sin violaciones serias. **Cumplido.**
- CLI: el recorrido de cada subcomando, en seco por defecto, paridad con el núcleo y grado «no medido». **Cumplido.**
- Portabilidad: la capa de soporte-sap con 38 métricas, un tablero válido y el diff del núcleo vacío. **Cumplido.**
- Empaquetado verde y validate completo (32/32 tras el commit del «para» ampliado). **Cumplido.**
- CDC firmado el 2026-10-22. README del paquete hecho; quedan sin firmar el inventario, la fila de rutas públicas y el
  README de la feature.
- Esta spec queda cerrada cuando el laboratorio la aprueba o la corrige.

## Dudas abiertas

- [NECESITA ACLARACIÓN: ¿el merge del #277 fue la adopción de los dos arreglos (el eje de tiempo en «lo que entendí» y
  analizar la métrica base de una con desfase)? `estudio-dashboards-propuestas-firma.md` §5 y el set v3 dicen que
  adoptarlos es decisión del laboratorio, pero el código de `fbd3864` está en `main` y el README los describe como
  conducta vigente. RF-33 registra lo que hace hoy el código.]
- [NECESITA ACLARACIÓN: el goal dice «Aprender: registra el resultado», pero el código no tiene cómo registrar el
  resultado de un experimento: la etapa «aprender» saca tarjetas del mejor y el peor caso de una métrica de eficiencia,
  y la columna del lienzo dice «resultados registrados». ¿Se construye ese registro, o se corrigen el goal y la
  etiqueta?]
- [NECESITA ACLARACIÓN: ¿se adopta el set v2 como set de regresión? ¿O primero se resuelven las tensiones del contrato
  que ya son fallos (gráficas que el esquema no tiene, `metricas` en filtrar, el eje de tiempo) y se elige entre más
  preguntas por tipo y un umbral con intervalo?]
- [NECESITA ACLARACIÓN: la regeneración p95 < 5 s se cumple en v1 y v2 y no en el v3 (5.56–6.31 s). ¿Contra qué
  muestra se mide el objetivo, y sigue siendo de 5 s?]
- [NECESITA ACLARACIÓN: el goal pide que el agente diga la advertencia del ROAS incremental cuando lo use. El código la
  muestra en la definición literal (explicar, procedencia) y en la tarjeta de aprendizaje, pero ninguna regla la pone
  en un hallazgo ni en un componente. ¿Basta así?]
- [NECESITA ACLARACIÓN: el goal dice que la capa de cobertura del mapa se puede encender, y queda apagada porque la capa
  no tiene el dato. ¿Se propone esa métrica o sale del alcance, como la deja esta spec?]
- [NECESITA ACLARACIÓN: ¿los requisitos de la spec 021 (RF-35 a RF-38) se quedan registrados aquí, o solo en la 021?]
- [NECESITA ACLARACIÓN: no hay modelo de amenazas (C3) del Estudio ni AISIA. La fila de rutas públicas pide sesión y C3
  antes de encenderlo fuera del laboratorio. ¿Lo cubre el C3 de la plataforma, que hoy no lo nombra, o lleva el suyo?]
