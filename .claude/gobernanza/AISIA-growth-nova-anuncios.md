# AISIA — el análisis de anuncios de Growth NOVA con los datos reales de un cliente

> Fecha: 2026-12-04, con D-1, D-2, D-6 y D-7 decididas el 2026-12-05 y D-3 a D-5 el 2026-12-12 · Estado: **firmada**
> por lisagomez el 2026-12-12. La firma es del laboratorio, al final; ningún agente la pone. Lleva dos anexos, firmados
> el 2026-12-13: A, traer de Meta con un token en lugar del export; B, el cerebro de anuncios con una clínica dental.
>
> Es la revisión que pide la AISIA firmada de Growth NOVA (`.claude/gobernanza/AISIA-growth-nova.md`, «antes de
> cualquier cliente real»), **acotada al análisis de anuncios**: no abre la entrevista, el Estratega 360 ni el A2A a
> datos reales. Viene del borrador `docs/goals/growth-nova-propuestas/aisia-anuncios-datos-reales.md`.
>
> Revisión:
> - al sumar un segundo cliente;
> - al publicar fuera de la máquina del laboratorio algo más que cifras agregadas;
> - al sumar un proveedor de modelos, o un tipo de cuenta, que el acuerdo con el cliente no nombre;
> - al subir las cifras de un cliente a un modelo con una cuenta del laboratorio;
> - al darle al modelo herramientas, el token de Meta o algo más que las cifras agregadas;
> - al dejar que la plataforma llame a Meta con un token;
> - al exponer el agente A2A fuera de `127.0.0.1`, o al sumarle una skill que escriba;
> - al cambiar los campos que acepta el registro de ventas;
> - tras un incidente.
>
> Evidencia de lo que ya hace el código (en `main`):
> - `tools/growth-nova/src/creativos/` (#405, #406, #409);
> - sus pruebas `pruebas/creativos.ts`, `pruebas/prueba-ab.ts` y `pruebas/conciliacion.ts`;
> - la enmienda de la spec 019 (RF-97 a RF-105, #408);
> - el agente A2A local (`src/laboratorio/a2a-local.ts`) y la marca blanca por inquilino (`src/marca/inquilinos.ts`).

## Alcance

- **Cubre**:
  - analizar con Growth NOVA el export de Insights de Meta de **un** cliente real: componentes del anuncio, prueba A/B
    y conciliación de ventas con ROAS de equilibrio;
  - junto con el registro de ventas de ese cliente, reducido a fecha, total y número de pedidos, y su margen de
    contribución;
  - el análisis lo corre el agente A2A de Growth NOVA en la máquina del laboratorio, en `127.0.0.1` y en modo manual
    (D-7): recomienda, y el cliente decide y ejecuta en Meta;
  - el cliente, como inquilino de marca blanca (D-6);
  - el cliente ve y consulta los resultados agregados en el modelo de lenguaje que elija (Claude, ChatGPT, Gemini,
    DeepSeek u otro), con su propia cuenta y las condiciones de D-1.
- **No cubre y no autoriza**:
  - que la plataforma o un agente llame a Meta con el token del cliente: el export lo baja quien ya tiene acceso;
  - datos de los compradores del cliente (nombre, RFC, correo, teléfono, dirección);
  - la entrevista, el Estratega 360 o el expediente con datos reales, ni otra skill A2A que las del análisis de anuncios;
  - exponer el agente A2A fuera de `127.0.0.1`;
  - que el laboratorio suba las cifras del cliente a un modelo con una cuenta suya;
  - que un modelo reciba algo más que las cifras agregadas, o que tenga herramientas o conexión a Meta;
  - que la respuesta de un modelo reemplace las cifras o el veredicto de Growth NOVA;
  - el dictado o la voz;
  - los modos mixto y agente: nada se aplica en Meta desde aquí;
  - un segundo cliente.
- **Firmar esto no basta para empezar.** Además hace falta el contrato del producto con `/new-app`, que el verificador
  de gobernanza ya marca como pendiente («antes de cualquier cliente real»), y que el cliente acepte por escrito el uso
  de sus datos (D-5). Las skills A2A del análisis de anuncios (D-7) ya están construidas y probadas (PRP-024).

## 1. Partes afectadas

- **El cliente** (el anunciante): sus cifras de gasto, ventas y margen son confidenciales. Decide gasto con lo que el
  análisis le dice.
- **La agencia**: recomienda con estas cifras y responde ante el cliente por ellas.
- **Los compradores del cliente**, que **no firman nada**: sus pedidos aparecen en el registro de ventas del cliente.
- **Las personas que ven los anuncios**: Meta solo da conteos agregados por anuncio, edad o género, nunca una
  persona. Con los desgloses de edad y género se ve un perfil de grupo, no de alguien.

## 2. Daños posibles SIN atacante

| Daño | Cómo ocurre operando «bien» |
|---|---|
| El cliente gasta de más por leer atribución como causa | el ROAS de Meta pasa el equilibrio y se lee como «los anuncios se pagan», cuando parte de esas compras habrían llegado sin anuncios |
| El cliente apaga lo que sí funcionaba | se lee como causa un componente que solo es correlacional, o se para una prueba A/B en cuanto cruza un umbral |
| Una cifra sale incompleta y se lee completa | días sin fila de Meta, acciones omitidas, configuraciones de atribución mezcladas, o valor con IVA comparado con ventas sin IVA |
| La proyección promete de más | el modelo supone que cada mil gastados rinden lo mismo; al escalar, el costo por compra sube |
| El modelo de lenguaje da otra cifra o lee causa donde no la hay | al explicar los resultados, recalcula, suma o redondea mal, o dice que los anuncios causaron las ventas que Meta se atribuye |
| Las cifras confidenciales del cliente llegan a quien no debe | el tablero o la conversación se comparten de más, o un archivo queda fuera de la carpeta del cliente |
| Las cifras del cliente entrenan un modelo o se guardan donde el cliente no aceptó | se suben con una cuenta cuyos términos permiten entrenar con lo que recibe, o a un proveedor que las guarda en otro país o por más tiempo |
| Datos de compradores entran sin necesidad | el registro de ventas trae nombres o RFC porque sale de una exportación completa de la tienda o de los CFDI |
| Se presenta como real algo que solo existe en sintético | la versión real conserva la «verdad plantada» o el texto que la promete |

## 2 bis. Con atacante: el C3 de esta revisión

**Activos**: el export de Meta del cliente, su registro de ventas, su margen de contribución, los resultados derivados
y, si se usara, el token de Meta.

La columna «Demostrado» de las skills del análisis la propuso la fase 7 del PRP-024 (2026-12-06), y el 2026-12-12 se
comprobó que cada prueba citada sigue existiendo: cada celda nombra la prueba que la demuestra, en
`tools/growth-nova/pruebas/`, con su contraprueba o sabotaje en rojo.

| Amenaza | Control | Demostrado |
|---|---|---|
| El token de Meta aparece en pantalla, en un log o en el repo | el laboratorio no usa token: el cliente baja el export. Si un día lo hace la agencia, el token se carga con `read -rsp` y nunca se imprime (regla de secretos) | regla de AGENTS.md; el CLI no pide token (pruebas de consulta) |
| Un archivo del cliente queda en el repo | la carpeta del cliente vive fuera del repo; `audita:fugas` y el escaneo de credenciales corren en cada validate | gates del validate |
| El enlace del tablero o de la conversación llega a alguien más | privados, compartidos solo con las personas que el cliente nombre (D-1) | no: depende de quién comparte |
| Un registro de ventas con datos personales | el lector acepta solo `fecha`, `total` y `pedidos`, y rechaza cualquier otro campo | `leeRegistro` (zod `strictObject`), prueba de lectura |
| Inyección por el nombre de una campaña o de un anuncio | el modelo recibe los nombres como datos, sin herramientas, sin token y sin conexión a Meta: lo más que logra una instrucción escondida es torcer un texto. Las cifras y el veredicto que valen son los del archivo de Growth NOVA | en parte: sin herramientas por construcción; la respuesta del modelo no se mide |
| Un inquilino lee el análisis o la carpeta de otro | el inquilino sale del token del servicio A2A; la tarea o la carpeta de otro es «no existe». En la base, RLS forzada en dos niveles (agencia y workspace), sin rol con bypass | para la entrevista, lazo L14. Para el análisis, con el caso peligroso, dos workspaces de la misma agencia: `anuncios-a2a.ts` («aislamiento por A2A»), `anuncios-almacen.ts` («aislamiento en dos niveles» y sus dos sabotajes de ámbito) y `anuncios-registro.ts` («aislamiento del registro») |
| Quien llama al agente A2A recibe filas del export o del registro | las skills del análisis devuelven solo agregados, cada uno con su etiqueta: el título del anuncio o el nombre de la celda, que es texto del cliente y lo que él necesita para leer el resultado. Cada salida pasa por su esquema estricto antes de salir | `anuncios-a2a.ts`: «mismo resultado por A2A que directo» (el canario de los nombres y los centavos no sale, y el de la etiqueta sale solo bajo `etiqueta`), «el manejador pasa cada salida por su esquema» y «una salida con un campo de más no pasa su esquema», también dentro de cada semana. En pantalla, `anuncios-cli.ts` |
| Una traza o un mensaje de error lleva un dato del cliente | lista cerrada de claves de atributo, y el colector vuelve a filtrar al recibir; en pantalla solo el código del error y el id de su traza, y el detalle en la carpeta del workspace (o en `GROWTH_NOVA_HOME` si el error llega antes de saber el workspace) | `anuncios-trazas.ts` (sin el canario en el JSONL; la lista cerrada, con su contraprueba en rojo), `tools/plataforma/pruebas/superficies.ts` («el colector re-filtra al recibir») y `anuncios-cli.ts` («un error de carga», con la fecha de una venta en el detalle y no en pantalla; «un error antes de saber el workspace») |
| El agente o el colector quedan abiertos a la red | escuchan solo en `127.0.0.1` | `anuncios-trazas.ts` («nada escucha fuera de 127.0.0.1», leído del socket en la tabla del kernel, no de la URL) |
| Alguien alarga el plazo de un lote sin que el cliente lo pida | la prórroga va en seco salvo con confirmación, con la huella de la petición escrita, y deja constancia. Un disparador de la base rechaza un cambio de plazo sin su constancia, a una fecha distinta de la que ella dice o fechado después del vencimiento: un lote vencido se borra, no se prorroga. El dueño de la base podría quitar el disparador; eso ya no es un descuido sino una decisión | `anuncios-almacen.ts` («el plazo solo se alarga con su prórroga») y `anuncios-plazos.ts` |
| Un lote se guarda más de lo que permite D-3, con prórrogas o sin ellas | como mucho 90 días desde la carga: lo exigen la carga, la prórroga (en seco y al aplicar), el almacén y una restricción de la base (`gn_lotes_plazo_maximo`). Un lote de antes del tope no se alarga, pero se borra igual | `anuncios-almacen.ts` («la carga se detiene con su código…»: 91 días no carga, 90 sí); `anuncios-plazos.ts` («la prórroga… no pasa de 90 días desde la carga (D-3)» y «D-3 en la base…»). Cinco sabotajes en rojo el 2026-12-12 |
| Un lote borrado vuelve: alguien le quita la marca de borrado o le escribe contenido otra vez | un disparador: la marca de borrado no vuelve a nulo, y el contenido de un lote solo se vacía, nunca se reescribe | `anuncios-almacen.ts` («el plazo solo se alarga con su prórroga», sus casos de «no vuelve» y «solo se vacía») |
| La marca o el nombre de un cliente aparecen ante otro | un id no registrado es error, sin marca por omisión; el registro real vive fuera del repo | `lazos-b.ts` (L14: un inquilino sin registrar lanza `InquilinoDesconocido`) y `anuncios-almacen.ts` («inquilinos reales: viven en la carpeta, nunca en el repo») |
| El proveedor del modelo entrena con las cifras o las guarda más de lo aceptado | la cuenta es del cliente y él acepta sus términos; el acuerdo anota el proveedor y el tipo de cuenta, y el laboratorio le avisa por escrito que revise si entrena con lo que recibe (D-1, D-5) | no: depende de la cuenta del cliente y de los términos de su proveedor, que cambian |

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad (con las mitigaciones) | ¿Reversible? |
|---|---|---|---|
| Gasto de más por atribución | alta: es dinero del cliente | media: es la lectura natural del ROAS de Meta | solo hacia adelante: lo gastado no vuelve |
| Apagar lo que funcionaba | media | baja: lo correlacional y el riesgo de parar temprano vienen escritos junto a cada resultado | sí, se vuelve a encender |
| Cifra incompleta leída como completa | media | baja: cada hueco o mezcla se avisa o detiene la lectura | sí, al corregir el export |
| Proyección optimista | media | media | sí, si se mide contra lo que pasó |
| El modelo da otra cifra o lee causa | alta: con eso decide gasto | media: los modelos se equivocan al recalcular, y la atribución invita a leer causa | solo hacia adelante |
| Cifras confidenciales a quien no debe | alta | baja: solo agregados, compartido con nombres | **no**: lo visto no se des-ve |
| Las cifras entrenan un modelo o se guardan donde no se aceptó | alta | media: es la cuenta del cliente; el laboratorio le avisa, no la controla. Es riesgo del propio cliente, que lo acepta en el acuerdo | **no**: lo que aprendió un modelo no se le saca |
| Datos de compradores | alta | muy baja: el lector los rechaza | no, si ya salieron |
| Lo sintético presentado como real | media | baja: la versión real se arma sin esas secciones | sí |

## 4. Mitigaciones

- **Atribución no es causa.** Todo resultado lo dice (`ALCANCE_CONCILIACION`), el único veredicto concluyente es el
  del MER (RF-105) y lo atribuido nunca se presenta como causado. Cuánto vendió de más la publicidad se mide solo con
  una prueba con grupo de control, y así se le dice al cliente.
- **Componentes y prueba A/B.** El desglose por componente lleva su advertencia de correlacional
  (`ADVERTENCIA_CORRELACIONAL`). La prueba A/B avisa si duró menos de lo que Meta recomienda y dice desde qué día se
  sostiene cada regla.
- **Huecos y mezclas.** Un hueco no cuenta como cero salvo declarado; las configuraciones de atribución distintas no
  se suman (RF-102); un día sin fila de Meta se avisa; la base del valor (IVA, envío) se pide igual en las dos fuentes.
- **Proyección.** Se presenta como techo optimista, con la advertencia de que el costo por compra sube al escalar.
- **Confidencialidad.**
  - Los datos del cliente viven en una carpeta suya fuera del repo, con permisos solo para el laboratorio.
  - Se borran al vencer su plazo (D-3), con constancia. El borrado se verifica buscando el contenido del lote en cada
    archivo de la base, WAL incluido (`anuncios-cli.ts`); un lote sin testigos propios sale «NO verificable», nunca
    verificado. Con el lote se van sus paquetes de la carpeta del workspace; el detalle de los errores es del workspace
    y se va con él. Cada comando avisa de los lotes vencidos de su workspace, y
    `anuncios-vencidos` los lista todos (`anuncios-plazos.ts`).
  - La base del análisis **no se respalda** (decidido por el laboratorio el 2026-12-06, pregunta 2 del PRP-024): un
    respaldo sobreviviría al borrado. Si se pierde la máquina, se pierden los lotes y el registro de entregas; el
    cliente conserva su export y su constancia de borrado por escrito.
  - Al tablero o al modelo solo llegan cifras agregadas por campaña, anuncio, semana o celda, nunca filas de pedidos.
  - El tablero o la conversación se comparten solo con las personas que el cliente nombre.
- **El modelo que elija el cliente, con su cuenta (D-1).**
  - Growth NOVA saca un solo paquete para todos los proveedores: las cifras agregadas, el veredicto y su alcance en un
    archivo. El texto de alcance viaja junto a las cifras, para que el modelo lo tenga a la vista.
  - Las cifras y el veredicto los calcula Growth NOVA, que es determinista; el modelo solo los presenta y los explica.
    Si su respuesta da otra cifra, vale la del archivo, y así lo dice el acuerdo con el cliente.
  - El modelo no recibe herramientas, el token de Meta ni filas de pedidos.
  - El proveedor y el tipo de cuenta del cliente se anotan en el acuerdo (D-5). El laboratorio le avisa por escrito que
    revise lo que dicen sus términos sobre entrenamiento, retención y país.
  - Pesos abiertos no es alojado por el laboratorio: con DeepSeek, por ejemplo, por la API del proveedor las cifras
    salen igual. Solo se quedan si el modelo corre en una máquina del laboratorio.
  - Si el paquete lleva instrucciones para el modelo, son un prompt que escribe el laboratorio: entran por CDC (C1),
    aunque corran en la cuenta del cliente.
- **Compradores.** El registro de ventas se arma del lado del cliente con tres columnas. Si viene de CFDI, la
  extracción se queda con fecha y total antes de que el archivo llegue al laboratorio. El lector rechaza lo demás.
- **La versión real del tablero** se arma sin la «verdad plantada»: sin la estrella, sin la línea de «causaron de
  verdad» y sin el texto que la promete. En su lugar dice que esa cifra solo la da un experimento con grupo de
  control.
- **El agente A2A (D-7).** Corre en `127.0.0.1`, sin modelo, con el inquilino del token. Sus skills del análisis
  leen y devuelven agregados; no escriben ni llaman a Meta. Como las demás skills de Growth NOVA, salen del contrato
  y no se escriben a mano en la Agent Card.
- **Modo manual.** Las recomendaciones (pausar un anuncio, mover presupuesto) las decide y ejecuta el cliente en Meta.
- **Apelación.** El cliente puede pedir que se rehaga un análisis con otro export, o que se borren sus datos antes del
  plazo. El borrado se confirma por escrito.

## 5. Decisiones que toma el laboratorio al firmar

- **D-1 · Dónde ve y consulta el cliente el resultado.** **Decidida por el laboratorio el 2026-12-05: en el modelo de
  lenguaje que el cliente elija (Claude, ChatGPT, Gemini, DeepSeek u otro), con su propia cuenta.** El laboratorio le
  entrega el paquete de Growth NOVA y no sube sus cifras a ningún modelo con una cuenta suya. Condiciones:
  - solo cifras agregadas, con el veredicto y el alcance de Growth NOVA, las mismas para cualquier proveedor;
  - el proveedor y el tipo de cuenta del cliente, anotados en el acuerdo (D-5);
  - el modelo, sin herramientas ni conexión a Meta.

  Con su cuenta, los términos de su proveedor los acepta el cliente: el laboratorio le avisa por escrito que revise si
  esa cuenta entrena con lo que recibe, pero no lo controla. Usar una cuenta del laboratorio (un tablero en claude.ai,
  por ejemplo) queda fuera y pide revisión.
- **D-2 · Quién baja el export de Meta.** **Decidida por el laboratorio el 2026-12-05: el cliente**, con su propio
  acceso, y lo entrega por un canal que él elija. Así el laboratorio no maneja ningún token.
- **D-3 · Cuánto se guardan los datos del cliente.** **Decidida por el laboratorio el 2026-12-12: 30 días desde la
  carga, y como mucho 90**, prórrogas incluidas; luego, borrado con constancia.
  - **Cómo está construido (PRP-024)**: el plazo se fija lote por lote al cargarlo (`--plazo-dias`, sin valor por
    omisión: se escribe 30 salvo que el cliente pida otro por escrito) y **cuenta desde la carga, no desde la entrega**.
  - **Prórroga**: solo antes de vencer, con la petición escrita del cliente (se guarda su huella, no su texto) y una
    constancia (`anuncios-prorroga`). Acortar es borrar antes, con su constancia.
  - **El máximo**: 90 días desde la carga. El cliente puede pedir por escrito más tiempo hasta ahí, y eso no reabre la
    AISIA; pasar de 90 sí. El código lo exige (§2 bis).
- **D-4 · Margen de contribución.** **Decidida por el laboratorio el 2026-12-12, tal como se propuso**: lo da el
  cliente por escrito, con la base en que lo calcula (con o sin IVA y envío), porque decide el veredicto.
- **D-5 · Acuerdo con el cliente.** **Decidida por el laboratorio el 2026-12-12, tal como se propuso**: antes de
  recibir un archivo, el cliente acepta por escrito qué se hace con sus datos, dónde viven, quién los ve, en qué modelo
  y con qué tipo de cuenta suya consulta las cifras agregadas, y cuándo se borran (D-3). Si su registro de ventas tiene
  datos personales, la extracción a tres columnas la hace él.
- **D-6 · El cliente.** **Decidida por el laboratorio el 2026-12-05: entra como inquilino de marca blanca**
  (`tools/growth-nova/src/marca/inquilinos.ts`): la agencia le entrega con su marca, y aquí y en el repo se le nombra
  solo por su id de inquilino. Su registro de inquilino (nombre, marca, textos) vive fuera del repo, junto a sus datos y
  al acuerdo; en el repo solo hay inquilinos ficticios. Un id que no está registrado es error, nunca la marca de otro.
- **D-7 · Quién corre el análisis.** **Decidida por el laboratorio el 2026-12-05: por el protocolo A2A.** El agente A2A
  de Growth NOVA corre el análisis en la máquina del laboratorio, en `127.0.0.1` y sin modelo: lee el export y el
  registro de la carpeta del inquilino que dice el token, y devuelve solo agregados. Quien lo llama no ve las filas.
  Condiciones:
  - el inquilino sale del token: el token de un cliente no lee la carpeta ni la tarea de otro (como el lazo L14);
  - las skills del análisis son de solo lectura y no aplican nada en Meta (modo manual);
  - quien llama al agente no pone las cifras en un modelo con una cuenta del laboratorio, porque D-1 lo deja fuera;
  - el agente no sale de `127.0.0.1`. Que lo llame el agente del cliente desde fuera pide lo que la AISIA de Growth
    NOVA pone como condición para salir de loopback (IdP real, tareas persistidas, alta en el registro de la
    plataforma), además del gate humano y el C3 de esa superficie.

  **Construido** por el PRP-024 (fases 1 a 7, del 2026-12-05 al 2026-12-06): las tres skills del análisis salen del
  contrato, de solo lectura, con su registro de entregas, el CLI del laboratorio, el borrado verificado, las trazas sin
  contenido y el p95 medido. Lo que demuestra cada control está en la columna «Demostrado» del §2 bis.

## 6. Decisión

**Mitigar**, solo en el alcance de arriba: un cliente como inquilino de marca blanca, sus datos en la máquina del
laboratorio, el análisis corrido por el agente A2A en `127.0.0.1`, sin token de Meta, el
registro de ventas reducido a tres columnas, solo agregados hacia afuera, hacia el modelo que el cliente elija, con su
cuenta y sin herramientas, y modo manual. La respuesta de un modelo no reemplaza las cifras ni el veredicto de Growth NOVA.

Lo que cae sobre quien no firmó (los compradores del cliente) **no se cubre con el registro de riesgo**: se rediseña,
y aquí el rediseño es que sus datos no entran.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-12-12


---

## Anexo A · Traer de Meta con un token, en lugar del export (revisión de D-2)

> Fecha: 2026-12-12 (PRP-026, fase 5), con DM-1 a DM-6 decididas el 2026-12-13 · Estado: **firmada** por lisagomez
> el 2026-12-13. La firma es del laboratorio, al final de este anexo; ningún agente la pone. Viene del borrador
> `docs/goals/growth-nova-propuestas/aisia-anuncios-conexion-meta.md`.
>
> Es la revisión que pide esta AISIA «al dejar que la plataforma llame a Meta con un token». **No la reemplaza: se
> suma**, y lo que el anexo no cambia sigue como arriba.
>
> **Firmarla no abre la conexión.** El código la cierra a workspaces ficticios, sin bandera que la abra. Abrirla a un
> cliente es un cambio de código posterior, con las condiciones del §A.6.
>
> Revisión:
> - al conectar un segundo cliente;
> - al pedir un permiso distinto de `ads_read`, o al subir la app de nivel de acceso en Meta;
> - al cambiar de versión de la API (y otra vez la evidencia contra la sandbox);
> - al dejar que el agente A2A, el cerebro o un modelo usen la conexión;
> - al programar `anuncios-trae` para que corra sin una persona;
> - al guardar el token en otro lugar que un archivo 600 de `GROWTH_NOVA_HOME/secretos/`;
> - tras un incidente, en particular un token filtrado.
>
> Evidencia de lo que ya hace el código (en `main`, PR #430 a #438):
> - `tools/growth-nova/src/meta/`, `src/laboratorio/meta-cli.ts` y el simulado `src/laboratorio/meta-simulado.ts`;
> - sus pruebas `tools/growth-nova/pruebas/meta-*.ts` y la regla de estructura de `pruebas/estructura.ts`;
> - la medición contra la sandbox del laboratorio, `tools/growth-nova/evidencia/sandbox-meta.json` (2026-12-12);
> - la regla `deny` sobre la carpeta de secretos, CDC firmado el 2026-12-09 (`BITACORA-CDC.md`);
> - la documentación de Meta citada en el §A.2 y el §A.5, revisada el 2026-12-12: Marketing API *Authorization* y
>   *Rate Limiting*, Graph API *Access Levels*, y de Business Management *System Users* (*Permissions* e *Install Apps
>   and Generate Tokens*) y *Business to Business*.

### Qué cambia frente a D-2

Hoy (D-2, decidida el 2026-12-05) el cliente baja su export con su propio acceso, y el laboratorio no maneja ningún
token. Con la conexión, el laboratorio trae las mismas consultas con un token que alcanza la cuenta del cliente.

- **Lo que gana**: la consulta la arma el código desde los `CAMPOS_*`, con el periodo explícito. Lo que el lector no
  declara no se puede pedir (RF-123 también del lado de la petición). Y desaparece el paso manual de cada semana.
- **Lo que cuesta**: el laboratorio pasa a custodiar una credencial del cliente, y lo traído deja de ser lo que el
  cliente vio y bajó.

**D-2 sigue siendo lo normal.** La conexión es una opción para un cliente que la pida por escrito, solo con las
condiciones del §A.6.

### Alcance del anexo

- **Cubre**, sumado al alcance de arriba:
  - traer las consultas que el análisis ya declara para **un** cliente, inquilino de marca blanca (D-6), con un token
    que alcanza solo su cuenta publicitaria y solo con `ads_read`;
  - hacerlo por el CLI del laboratorio, en su máquina, cada vez a mano;
  - cargar lo traído por el mismo camino que un export, con su plazo (D-3), su borrado verificado y su origen en el
    lote.
- **No cubre y no autoriza**:
  - escribir en Meta: ni `ads_management` ni ningún otro permiso de escritura, que la conexión rechaza;
  - que el agente A2A, el cerebro o un modelo usen la conexión (D-7: el agente sigue sin red hacia Meta);
  - un token que alcance más de una cuenta;
  - traer sin una persona que lo corra (un cron o un servicio);
  - un cliente cuyo acuerdo escrito (D-5) no nombre la conexión.

### A.1 Partes afectadas (además de las del §1)

- **El cliente**, como dueño de la cuenta publicitaria y de la credencial o del acceso que entrega.
- **Las personas que trabajan en el Business del cliente**: el usuario del sistema actúa a nombre de ese Business.
- **Meta**, cuyas condiciones de plataforma rigen la app del laboratorio y el uso de lo leído.
- **El laboratorio**, que pasa a custodiar una credencial ajena.

Los compradores del cliente no entran por aquí: Insights entrega cifras agregadas por campaña, conjunto, anuncio y día,
sin datos de una persona. Los nombres de campañas y anuncios son texto del cliente y se tratan como arriba.

### A.2 Daños posibles SIN atacante

- **«Traído» se lee como «lo mismo que el export».** Pueden diferir las columnas, la atribución, la zona horaria de
  la cuenta y las cifras que Meta rehace después (refresco, conversiones tardías). La equivalencia con el export del
  Administrador de anuncios **no está medida**: la sandbox respondió sin filas el 2026-12-12.
- **El token dura más que el acuerdo.** Meta ofrece dos caducidades para el token de un usuario del sistema, «Never
  expires» y «Valid for 60 days» (`set_token_expires_in_60_days`), y se elige al generarlo. El de la sandbox caduca a
  los 60 días porque así se eligió. El código no mira la caducidad: lo hace una persona al generarlo (DM-2).
- **El token alcanza después más de lo que alcanzaba al conectar.** La comprobación de permisos exactos y de una sola
  cuenta corre al conectar (`anuncios-conecta`), no en cada `anuncios-trae`. Si el cliente le da al usuario del
  sistema otra cuenta, el código sigue pidiendo solo la declarada, pero el token custodiado ya alcanza más.
- **Leer a un anunciante real con una app que Meta no habilitó para eso.** Lo que dice su documentación, revisada el
  2026-12-12:
  - Leer las cuentas de otros pide **acceso avanzado** a `ads_read`: «If your app is managing other people's ad
    accounts, you need advanced access» (Marketing API, *Authorization*). Y el avanzado exige la **verificación del
    negocio**, a veces con revisión de la app: «Business Verification is required to get Advanced Access» (Graph API,
    *Access Levels*). No se encontró si una cuenta compartida como socio cuenta como propia; la regla literal dice que
    no.
  - El nivel por omisión de la Marketing API, **Limited**, es «For development only. Not for production apps running
    for live advertisers», con un usuario del sistema y 600 + 400 × anuncios activos llamadas de Insights por hora y
    cuenta. **Full** se obtiene con App Review, al menos 500 llamadas en 15 días y menos del 15 % de errores (*Rate
    Limiting*). La medición del 2026-12-12 contra la sandbox hizo 8.
  - Hacerlo sin eso expone la app del laboratorio a un bloqueo, y al cliente a quedarse sin análisis a mitad del
    acuerdo. Por eso va de condición en DM-1.

### A.2 bis Con atacante: el C3 de esta revisión

**Activos**: el token del cliente, el secreto de la app con que se firma cada llamada y lo traído.

Cada celda de «Demostrado» nombra la prueba en `tools/growth-nova/pruebas/`, con su contraprueba o sabotaje en rojo.

| Amenaza | Control | Demostrado |
|---|---|---|
| El token aparece en pantalla, en una traza, en la base, en un error, en un lote, en argv o en el entorno | solo se lee de un archivo 600 propio; la base guarda su huella; en pantalla, presencia y largo | `meta-conexion.ts`: «el canario del token no sale…», «el secreto solo se lee de un archivo 600 propio…», «ni meta/ ni el CLI de Meta tocan el entorno…»; `meta-trae.ts`: «una traza por llamada a Meta, sin URL, token, cuenta ni nombres» |
| Un agente de Claude Code lee el archivo del token | regla `deny` de `Read` y `Edit` sobre la carpeta de secretos; un `cat` con la ruta escrita también sale negado | medido en sesiones nuevas (PRP-026, Aprendizajes del 2026-12-08 y del 2026-12-09). **Hueco declarado**: un `node -e` que arma la ruta pasa |
| Otro proceso del mismo usuario del sistema operativo lee el archivo | hoy ninguno: los permisos 600 no separan procesos del mismo usuario. DM-5: un usuario aparte, antes de abrir | **no**: brecha declarada, se cierra con DM-5 |
| Un token filtrado se usa desde otra máquina | «Require App Secret»: Meta rechaza la llamada sin `appsecret_proof` | `meta-cliente.ts`: «appsecret_proof en cada llamada…»; **medido contra Meta**: 400 con código 100 (`evidencia/sandbox-meta.json`). No protege si se lleva también el secreto de la app |
| La conexión escribe en Meta | solo GET a una lista cerrada de rutas; los permisos concedidos tienen que ser exactamente los declarados | `meta-cliente.ts`: «solo lectura y lista cerrada…» (sabotajes POST, DELETE, ruta fuera y `fields` fuera); `meta-conexion.ts`: «un permiso o una cuenta de más no conectan…», «H10: ads_management ya no se declara…» y la excepción con nombre de `public_profile` |
| El token alcanza otra cuenta | `/me/adaccounts` al conectar: exactamente una, la declarada | `meta-conexion.ts` (caso de dos cuentas); medido contra Meta: una. Solo al conectar (§A.2); en cada `trae`, con DM-4 |
| El token se manda a otro host, por ejemplo con `--meta` hacia un proceso que escucha en otro puerto de 127.0.0.1 | la conexión guarda su host, y el token va solo ahí; una conexión sin host es de Meta | `meta-trae.ts`: «anuncios-trae no manda el token a otro host…» (el otro simulado no recibe ninguna llamada); `meta-conexion.ts`: «el token va solo al host contra el que se conectó…»; `meta-evidencia.ts`. Lo encontró el revisor fresco de la fase 5 |
| El token sale por la URL de la página siguiente | el token va en la cabecera; la página siguiente se pide con el cursor, nunca con la URL de Meta; otro host, otra ruta o una redirección se rechazan | `meta-cliente.ts`: «trae página por página…» y «la página siguiente hacia otro host u otra ruta no se pide…» |
| Lo traído para un cliente aparece en otro workspace | la conexión es por workspace, con RLS forzada en dos niveles | `meta-conexion.ts`: «la conexión de un workspace no sirve en otro de la misma agencia» (dos sabotajes de la política) |
| El agente A2A o un modelo usan la conexión | solo el CLI del laboratorio y el simulado importan `meta/`; el rol del agente no lee `gn_conexiones` | `estructura.ts`: «la conexión con Meta solo entra por el CLI del laboratorio y el simulado…»; `meta-conexion.ts`: «el agente no lee gn_conexiones…» |
| Un workspace real se conecta por descuido | solo conectan y traen los inquilinos ficticios del registro del repo, que entran por un PR. Uno de la carpeta del laboratorio que se diga ficticio no basta (revisor fresco, hallazgo 9) | `meta-conexion.ts`: «un workspace real no conecta, aunque esté registrado; uno de la carpeta que se diga ficticio tampoco…»; `meta-trae.ts`: «sin conexión, sin el archivo del token o en un workspace real, no se llama a Meta…» |
| Un token revocado o vencido se reintenta hasta bloquear la app | un token inválido no se reintenta y pide reconectar; un límite largo no se espera | `meta-cliente.ts`: «límites…»; `meta-trae.ts`: «un límite largo no se espera…». El subcódigo real de un token revocado **no está medido** |
| Apagar ya | borrar el archivo del token detiene el siguiente `anuncios-trae`; `anuncios-desconecta` deja constancia. En Meta, el cliente quita al socio y el laboratorio anula el token (`oauth/revoke`), las dos cosas a mano | `meta-conexion.ts`: «el interruptor de apagado…» y «desconectar borra el token y deja la constancia…». Anular en Meta: **no** lo hace el código |

### A.3 Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad, con los controles | Reversibilidad |
|---|---|---|---|
| Se filtra el token de un cliente | alta: da lectura de su cuenta | baja: archivo 600, regla `deny`, `appsecret_proof`, canario | parcial: el cliente lo revoca, pero lo leído ya salió |
| Lo traído se toma por el export y cambia una decisión | media | media mientras no se mida la equivalencia | sí: se vuelve a analizar con el export |
| El token sigue vivo después del acuerdo | media | media: depende de que alguien desconecte y revoque | sí: revocarlo |
| El token alcanza otra cuenta después de conectar | alta | baja: depende de un cambio en el Business del cliente | sí, si se ve: hoy no se vuelve a mirar; con DM-4, en cada `trae` |

### A.4 Mitigaciones

Las del §A.2 bis, ya construidas, más las que pide cada decisión del §A.5 antes de abrir.

### A.5 Decisiones del laboratorio

- **DM-1 · De quién es el token.** **Decidida por el laboratorio el 2026-12-13: (b), con condición.**
  - **Cómo**: el cliente comparte su cuenta publicitaria con el Business del laboratorio como socio, solo con la tarea
    `ANALYZE` («Run reports»). El laboratorio la asigna a un usuario del sistema propio, uno por cliente para mantener
    «una sola cuenta», con un token que lleva solo `ads_read`. Es la vía que documenta Meta («proxied assets»).
  - **La condición**: antes del primer cliente, el negocio del laboratorio está verificado ante Meta, la app tiene
    acceso avanzado a `ads_read` y el nivel de la Marketing API que Meta pida para un anunciante real (hoy, según su
    documentación, Full). Sin eso no se abre. Si una cuenta compartida cuenta como propia se pregunta a Meta; no se
    supone.
  - **Cómo corta el cliente**: quitando al laboratorio como socio («Remove partner») o solo esa cuenta
    (`DELETE act_<id>/agencies`). No puede anular el token del laboratorio, porque no tiene el secreto de la app: lo
    anula el laboratorio (`GET oauth/revoke`) al desconectar.
  - **Por qué no (a)**: el laboratorio custodiaría el secreto de una app ajena, y con él y un token válido se renueva
    sin fin. Además el código lee un solo secreto de app.
- **DM-2 · Caducidad.** **Decidida el 2026-12-13: 60 días**, nunca «sin caducidad». Se genera con
  `set_token_expires_in_60_days`, lo renueva una persona con el cliente y la fecha va al acuerdo. Al terminar el
  trabajo, el laboratorio desconecta y anula el token.
- **DM-3 · Equivalencia con el export.** **Decidida el 2026-12-13, tal como se propuso**: con el primer cliente, traer
  y pedir también su export del mismo periodo, y comparar el resultado del análisis sobre los dos lotes. Una diferencia
  se explica (cifras que Meta rehízo, atribución) antes de dejar de pedir el export.
- **DM-4 · Volver a comprobar en cada `trae`.** **Decidida el 2026-12-13: sí.** Son dos llamadas más
  (`/me/permissions` y `/me/adaccounts`), y un permiso o una cuenta de más detienen la carga como al conectar. Es un
  cambio de código con su prueba, antes de abrir.
- **DM-5 · El usuario del sistema operativo.** **Decidida el 2026-12-13: un usuario aparte.** `anuncios-conecta` y
  `anuncios-trae` corren con un usuario de Linux dueño de `secretos/`, y la sesión del agente no puede leer el token ni
  con `node -e`. Lo crea el laboratorio, porque la sesión del agente no tiene `sudo`. Es trabajo antes de abrir, con
  su prueba: desde la sesión del agente, el archivo no se lee.
- **DM-6 · Qué dice el acuerdo (D-5).** **Decidida el 2026-12-13, tal como se propuso**: que el laboratorio tiene
  acceso de socio con `ANALYZE` y custodia un token de 60 días, dónde lo guarda, qué lee (las consultas declaradas,
  solo lectura), cómo corta el acceso el cliente y que el laboratorio desconecta y anula el token al terminar.

### A.6 Decisión

**Mantener D-2 por omisión, y mitigar** la conexión para un cliente solo cuando se cumpla todo esto:

- la AISIA de datos reales, firmada (con D-3 a D-5): hecho el 2026-12-12;
- DM-1 a DM-6, decididas: hecho el 2026-12-13;
- lo que piden antes de abrir: la verificación del negocio, el acceso avanzado y el nivel de Meta (DM-1), la
  comprobación en cada `trae` (DM-4) y el usuario aparte (DM-5), cada cosa con su prueba o su constancia;
- el C3 del §A.2 bis, con su columna «Demostrado» aceptada al firmar, y sus dos «no» cerrados por DM-4 y DM-5;
- el acuerdo escrito del cliente que nombre la conexión (DM-6);
- el cambio de código que abra solo ese inquilino, con una prueba de que los demás reales siguen cerrados;
- con ese primer cliente, la comparación con su export (DM-3).

Hasta entonces, la conexión sirve solo a workspaces ficticios y a la sandbox del laboratorio.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-12-13


---

## Anexo B · El cerebro de anuncios con una clínica dental (PRP-025)

> Fecha: 2026-12-08 (PRP-025, fase 8), con DD-1 a DD-5 decididas el 2026-12-13 · Estado: **firmada** por lisagomez
> el 2026-12-13. La firma es del laboratorio, al final de este anexo; ningún agente la pone. Viene del borrador
> `docs/goals/growth-nova-propuestas/aisia-anuncios-clinicas-dentales.md`.
>
> Es la revisión que pide el PRP-025 para el vertical dental: el §1 de esta AISIA no nombra a los pacientes ni al
> sector salud, y no cubre el cerebro (propuestas, decisiones, órdenes y seguimiento). **No la reemplaza: se suma**, y
> lo que el anexo no cambia sigue como arriba.
>
> Revisión:
> - al sumar una segunda clínica, o una clínica que compite con otra de la misma agencia;
> - al aceptar con una clínica real una etapa de Meta que no sea «contacto» (DD-1);
> - al abrir la vista del laboratorio con las cifras de una clínica real (hoy no: pregunta 6 del PRP-025);
> - al conectar la agenda de la clínica, mandar el mensaje del lunes en automático o recordarle algo a un paciente;
> - al fijar un umbral para `mover_presupuesto`, o al cambiar el catálogo (cada cambio es además su CDC);
> - al aplicar algo en Meta al aprobar (modos mixto y agente);
> - al traer los datos de la clínica con la conexión con Meta del anexo A en lugar del export;
> - tras un incidente.
>
> Evidencia de lo que ya hace el código (en `main`, PR #420 a #427): `tools/growth-nova/src/cerebro/`, la skill
> `growth-nova.anuncios_propuestas` (`src/a2a/propuestas.ts`), los comandos `anuncios-propuestas` y `anuncios-decide`
> (`src/laboratorio/cerebro-cli.ts`) y sus pruebas `tools/growth-nova/pruebas/cerebro-*.ts`. Cada prueba que cita el
> §B.2 bis se comprobó de nuevo el 2026-12-13: existen todas.

### Alcance del anexo B

- **Cubre**, sumado al alcance de arriba:
  - correr el cerebro con los datos de **una** clínica dental real, inquilino de marca blanca de una agencia (D-6);
  - los tres lotes que solo lee el cerebro:
    - el export semanal por anuncio que baja la clínica de Meta (D-2);
    - la clínica: sus contactos diarios de Meta y su registro de RF-104 (fecha, pacientes nuevos que asistieron y lo que
      pagaron, en tres columnas), con su contribución por paciente nuevo por escrito y su base (D-4);
    - el embudo agregado por semana y campaña: citas agendadas, personas que llegaron, pacientes que iniciaron, lo
      cobrado y cuántas dijeron en recepción que llegaron por el anuncio, con la meta de asistencia por escrito y su base;
  - las propuestas del catálogo firmado, a lo más tres para aprobar por semana, que la clínica decide una por una por
    escrito, citando el id corto;
  - la orden en modo manual que la clínica o la agencia ejecutan en Meta, y su seguimiento con el export siguiente;
  - el mensaje para la clínica dentro del paquete, que la agencia manda a mano por el canal que elija la clínica.
- **No cubre y no autoriza**:
  - un dato de un paciente uno por uno: nombre, teléfono, tratamiento, diagnóstico, cita o conversación;
  - que la clínica le mande a Meta eventos de sus pacientes (conversiones offline) para que el cerebro los lea (DD-1);
  - segmentar los anuncios por edad, género u otro atributo de las personas;
  - generar o revisar creativos y textos de anuncio;
  - mandar algo a un paciente (el recordatorio lo propone `mejorar_asistencia` y lo hace la clínica con su agenda);
  - mandar el mensaje del lunes por WhatsApp o correo en automático (el canal de WhatsApp de la clínica lo cerró el
    laboratorio el 2026-10-20);
  - la vista del laboratorio (`/laboratorio-cerebro-anuncios`) con las cifras de la clínica: sigue solo con sintéticos;
  - `mover_presupuesto`: sin umbral firmado, no se evalúa;
  - aplicar algo en Meta, usar un token de Meta o decidir sin una persona;
  - un narrador con modelo, o instrucciones para el modelo de la clínica dentro del paquete (CDC aparte).
- **Firmar esto no basta para empezar.** Además hacen falta:
  - la AISIA de datos reales firmada, con D-3 a D-5 (hecho el 2026-12-12);
  - el CDC del catálogo 0.3.0 firmado (propuesta en `docs/goals/growth-nova-propuestas/cdc-catalogo-propuestas.md`);
  - el contrato del producto con `/new-app`;
  - el acuerdo escrito con la clínica (D-5), con lo que esta revisión le suma (DD-3);
  - la regla `deny` de `settings.json` sobre la carpeta de los workspaces (DD-5), que es su propio CDC;
  - que la carga rechace con un inquilino real toda etapa de Meta que no sea «contacto» (DD-1), con su prueba;
  - **abrir el código a un inquilino real**: hoy la skill de propuestas y la carga de los lotes del cerebro solo
    aceptan un workspace ficticio, y un inquilino real recibe «no existe». Abrirlo es un cambio con su prueba y su
    contraprueba, después de la firma, no antes.

### B.1 Partes afectadas (además de las del §1)

- **La clínica**: decide gasto con las propuestas y responde por lo que aprueba. Puede ser chica, con pocos pacientes
  nuevos por semana.
- **La persona que aprueba**: la que nombra el acuerdo; la agencia, solo si el acuerdo le da el mandato por escrito
  (pregunta 4 del PRP-025, decidida el 2026-12-06).
- **Los pacientes de la clínica**, que **no firman nada**. Su salud es un dato sensible para la LFPDPPP. Aquí no entran
  uno por uno: llegan conteos por semana y campaña. Una campaña suele ser un tratamiento (limpieza, ortodoncia,
  implantes), y en una clínica chica un conteo puede ser uno.
- **Las personas que ven los anuncios**, pacientes posibles de un servicio de salud: lo que se pausa, se renueva o se
  prueba cambia quién recibe esa información.
- **Otra clínica de la misma agencia**, que puede ser su competidora en la misma ciudad: el caso peligroso del
  aislamiento.

### B.2 Daños posibles SIN atacante

| Daño | Cómo ocurre operando «bien» |
|---|---|
| El dinero se va a contactos baratos que no llegan | el costo por contacto difiere por conjunto, pero sin el embudo la tasa de contacto a paciente es la de toda la clínica |
| Se pausa lo que funcionaba | se lee como causa una diferencia correlacional entre anuncios |
| «Aprobada» se lee como «aplicada» | la clínica aprueba y nadie ejecuta la orden en Meta |
| El seguimiento se lee como causa | la temporada dental (diciembre, regreso a clases, aguinaldo) mueve la demanda antes y después de la orden |
| El equilibrio se infla | se cuenta el valor de vida del paciente como si ya se hubiera cobrado |
| Sello de goma | cada semana llegan propuestas y la clínica aprueba sin leer |
| Un conteo chico deja ver a una persona | en una clínica chica, «1 paciente inició en la campaña de implantes esa semana y se cobraron $18,000» dice qué pagó alguien por qué tratamiento a quien conozca la agenda |
| Los pacientes acaban en Meta | para que Meta cuente citas o pacientes, la clínica le manda eventos de sus pacientes (conversiones offline) |
| Una conversión con nombre de tratamiento | la clínica crea una conversión personalizada que sugiere una condición de salud: Meta la marca y la campaña ya no se puede crear |
| Un anuncio renovado choca con la regulación sanitaria | `renovar_anuncio` pide un creativo nuevo, y la publicidad de servicios de salud está regulada en México |
| Se aprueba por quien no debe | alguien de la agencia aprueba por la clínica sin mandato escrito |

### B.2 bis Con atacante: el C3 de esta revisión

**Activos**, además de los de arriba: el registro y el embudo de la clínica, su contribución por
paciente y su meta de asistencia, las propuestas y las órdenes (que revelan su estrategia a una competidora), y el
registro de decisiones.

La columna «Demostrado» nombra la prueba de `tools/growth-nova/pruebas/` que lo demuestra hoy con sintéticos, cada una
con su contraprueba o sabotaje en rojo (PRP-025, fases 1 a 7, y el revisor fresco de la fase 8).

| Amenaza | Control | Demostrado |
|---|---|---|
| Una clínica ve las propuestas, decisiones u órdenes de otra de la misma agencia | el workspace sale del token; RLS forzada en dos niveles (agencia y workspace) en `gn_decisiones` y `gn_ordenes`, sin rol con bypass | `cerebro-skill.ts` («aislamiento: dos clínicas ficticias de la misma agencia no se ven, por A2A ni en la base») y `cerebro-cli.ts` («dos clínicas de la misma agencia no se ven las decisiones») |
| El agente decide por la clínica | el rol del agente solo lee; las decisiones y las órdenes las escribe el CLI, con el rol de carga; nadie edita ni borra una decisión, tampoco por columna | `cerebro-skill.ts` («el agente no escribe decisiones ni órdenes…», con los permisos por columna, y «el agente lee con su rol de análisis…») |
| Una aprobación que no es de la clínica, o varias de un golpe | una propuesta por comando, por su huella exacta, con el escrito que cita su id corto y no dice lo contrario (se guarda su huella); el seco dice qué dice el escrito sobre ella; en seco salvo `--aplicar --confirmada-por`. Quién escribe no se verifica técnicamente: lo cierra el acuerdo (DD-3) | `cerebro-cli.ts` («un escrito que no cita el id corto se rechaza», con el escrito contrario y el ambiguo; «no se decide dos veces, ni varias a la vez»; la huella guardada es la del escrito) |
| Se anula una orden ya aplicada y su resultado desaparece | anular es solo para una orden vigente que el export no muestra aplicada | `cerebro-vista.ts` («decidir, avanzar una semana y ver el seguimiento…») y `cerebro-lazo.ts` (el mismo caso por el CLI) |
| Una propuesta retocada entre que se lee y se aprueba | las propuestas no se guardan: aprobar re-deriva la última entrega y busca la huella; lo superado no tiene nada que aprobar | `cerebro-cli.ts` («una propuesta superada no tiene nada que decidir») y `cerebro-skill.ts` («verifica reproduce una entrega…») |
| Inyección por el nombre de un anuncio o campaña | las reglas del catálogo no leen nombres; los textos van por ids; el supervisor rechaza un nombre en texto libre | `cerebro-propuestas.ts` («los casos-trampa se rechazan, cada uno por su regla») |
| Un dato de la clínica en pantalla, en una traza o en un error | en pantalla, ids, huellas y códigos, sin los textos de las propuestas; trazas con lista cerrada de claves, sin los ids del export ni los tipos de las propuestas; el detalle de un error no sale | `cerebro-cli.ts` («en pantalla ni el canario ni una cifra») y `cerebro-skill.ts` («el canario no sale en el artefacto, el registro ni la traza» y «el camino de error no lleva el detalle») |
| La orden de un lote borrado sigue viva | borrar un lote vacía las órdenes de toda entrega que lo leyó, y se busca su contenido en los archivos de la base | `cerebro-cli.ts` («borrar un lote vacía sus órdenes…» y sus dos casos vecinos) |
| La vista del laboratorio abre una clínica real | la vista crea cada clínica con un inquilino ficticio y rechaza un workspace que no lo sea | `cerebro-vista.ts` («un workspace que no es sintético se rechaza en la vista, antes que en la skill») |
| El agente del laboratorio lee la carpeta del workspace, donde viven las órdenes | ninguno técnico todavía; DD-5: una regla `deny`, por su CDC, antes de la primera clínica | **no**: se cierra con DD-5 |

### B.3 Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad (con las mitigaciones) | ¿Reversible? |
|---|---|---|---|
| Dinero a contactos que no llegan | alta: dinero de la clínica | baja: `mover_presupuesto` no se evalúa sin umbral firmado, y con el embudo la calidad se mide por campaña | solo hacia adelante |
| Pausar lo que funcionaba | media | baja: umbral medido (dañinas 3.4 %, banda hasta 4.2 %) y bandera de correlacional | sí: se reactiva |
| Aprobada leída como aplicada | media | baja: la orden dice que es manual y el seguimiento lee del export si se aplicó | sí |
| Seguimiento leído como causa | media | media: la lectura natural es causal; el rótulo va en cada seguimiento | sí, con el lote siguiente |
| Equilibrio inflado | alta | muy baja: lo concluyente usa solo lo cobrado en el periodo | sí |
| Sello de goma | alta | media: depende de la clínica; se mitiga, no se elimina | solo hacia adelante |
| Un conteo chico deja ver a una persona | alta: es un dato de salud | baja: el laboratorio no recibe quién es; solo lo infiere quien conoce la agenda | **no**: lo visto no se des-ve |
| Pacientes en Meta por conversiones offline | alta: de terceros que no firmaron | baja con DD-1 | **no** |
| Conversión con nombre de tratamiento | baja: Meta la bloquea | baja | sí |
| Creativo contra la regulación sanitaria | media: es de la clínica | baja: el cerebro no genera creativos | sí, se retira el anuncio |
| Aprobación sin mandato | media | baja con DD-3 | la orden se anula antes de aplicarse; aplicada, solo hacia adelante |

### B.4 Mitigaciones

- **Lo que ya hace el código** (con sintéticos, en `main`):
  - las tres columnas del registro y el embudo con esquema estricto: un campo de más no carga (`cerebro-clinica.ts`);
  - sin la etapa declarada, la carga de la clínica se detiene, y el aviso de RF-103 sale solo entre etapas iguales;
  - lo concluyente («no se paga») solo con lo cobrado en el periodo, y el valor de vida aparte, como supuesto;
  - umbrales medidos contra la verdad plantada y fijados por el laboratorio con su criterio (dañinas hasta 5 % en la
    banda del 90 %), y `mover_presupuesto` sin umbral;
  - la regla de coherencia: nada manda presupuesto al anuncio que se renueva;
  - la seguridad nunca se escribe «100 %», y cada efecto que depende de un supuesto lo dice en la misma línea;
  - k = 3 para aprobar, y «seguir midiendo» como respuesta válida;
  - cada seguimiento lleva «antes y después, no causa», y «aplicada» se lee del export o dice «no se puede saber»;
  - la orden es manual y lo dice, con la bandera de RF-77 si un presupuesto sube.
- **Lo que esta revisión le suma**: las decisiones del §B.5.

### B.5 Decisiones del laboratorio

- **DD-1 · La etapa de Meta con una clínica real.** **Decidida por el laboratorio el 2026-12-13: solo «contacto»**
  (lead del formulario o conversación).
  - **Por qué**: que Meta cuente citas o pacientes pide que la clínica le mande eventos de sus pacientes: dato de salud
    de personas que no firmaron, hacia un tercero, y ese daño no lo cubre una firma (límite de C5).
  - **Lo que falta en el código**: el esquema de hoy acepta `cita` y `paciente_nuevo` porque con sintéticos no hay
    pacientes. Con un inquilino real, la carga tiene que rechazarlas. Es trabajo nuevo con su prueba, antes de abrir.
  - **Conversiones personalizadas**: la clínica no nombra una por un tratamiento. Meta la bloquea desde el 2025-09-02
    (`regla_conversiones_personalizadas_salud` en `tools/glosario-meta`). Si esa regla aplica en México, y si Meta
    limita los eventos estándar de los anunciantes de salud, no lo dice ninguna página revisada: queda **desconocido**.
- **DD-2 · Los conteos chicos.** **Decidida el 2026-12-13: aceptar, con condiciones.** El embudo lo arma la clínica en
  su sistema, y al laboratorio solo llegan totales. El paquete vuelve a la clínica, que ya conoce a sus pacientes, y el
  acuerdo (D-5) dice que no se comparte más allá de las personas que nombra. Se descartó sumar en «otras» las campañas
  chicas: el cuadre y la calidad del contacto por campaña se perdían justo donde la clínica más los necesita.
- **DD-3 · Lo que el acuerdo con la clínica suma a D-5.** **Decidida el 2026-12-13, tal como se propuso**:
  - la persona que aprueba, por su nombre y su canal, y si la agencia tiene mandato escrito para aprobar por ella;
  - la contribución por paciente nuevo y la meta de asistencia, por escrito y con su base;
  - que el embudo y el registro salen de su sistema en conteos agregados, sin un paciente;
  - que las órdenes son manuales: aprobar no aplica nada en Meta;
  - que los creativos, su texto y lo que pida la regulación sanitaria son suyos: el cerebro no los genera ni los revisa;
  - que el seguimiento compara antes y después, no causa.
- **DD-4 · La regulación sanitaria de la publicidad.** **Decidida el 2026-12-13, tal como se propuso**: el acuerdo la
  deja del lado de la clínica (DD-3), y `renovar_anuncio` sigue diciéndolo en su bandera. **No verificado aquí**: qué
  le exige esa regulación a cada anuncio. Lo revisa la clínica o su asesor.
- **DD-5 · La carpeta del workspace.** **Decidida el 2026-12-13: una regla `deny` antes de la primera clínica.** En
  `settings.json`, para que el agente del laboratorio no lea la carpeta de los workspaces, donde viven los paquetes y
  las órdenes. Es un CDC aparte, con su firma. Tendrá el mismo hueco declarado que la de la carpeta de secretos: un
  `node -e` que arma la ruta pasa.

### B.6 Decisión

**Mitigar**, solo en el alcance de arriba:
- una clínica dental como inquilino de marca blanca;
- la etapa de Meta en «contacto» (DD-1);
- conteos agregados por semana y campaña, sin un paciente (DD-2);
- el catálogo firmado, con `mover_presupuesto` sin evaluar;
- se aprueba una por una, por escrito y por la persona del acuerdo (DD-3);
- las órdenes son manuales, y el seguimiento dice «antes y después, no causa»;
- la vista del laboratorio, solo con sintéticos.

Lo que cae sobre los pacientes, que no firmaron, **no se cubre con el registro de riesgo**: se rediseña. Aquí el
rediseño es que sus datos no entran uno por uno, que no se le manda nada a Meta sobre ellos (DD-1) y que el catálogo
no segmenta personas.

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-12-13
