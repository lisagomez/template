# AISIA — el análisis de anuncios de Growth NOVA con los datos reales de un cliente

> Fecha: 2026-12-04, con D-1, D-2, D-6 y D-7 decididas el 2026-12-05 · Estado: **propuesta, SIN FIRMAR**. La firma es del laboratorio;
> ningún agente la pone.
>
> Es la revisión que pide la AISIA firmada de Growth NOVA (`.claude/gobernanza/AISIA-growth-nova.md`, «antes de
> cualquier cliente real»), **acotada al análisis de anuncios**: no abre la entrevista, el Estratega 360 ni el A2A a
> datos reales. Al firmarse pasa a `.claude/gobernanza/AISIA-growth-nova-anuncios.md` y este borrador se borra.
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
  de gobernanza ya marca como pendiente («antes de cualquier cliente real»), que el cliente acepte por escrito el uso
  de sus datos (D-5), y las skills A2A del análisis de anuncios construidas y probadas (D-7).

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

La columna «Demostrado» de las skills del análisis la propone la fase 7 del PRP-024 (2026-12-06), **sin firmar**: cada
celda nombra la prueba que la demuestra, en `tools/growth-nova/pruebas/`, con su contraprueba o sabotaje en rojo.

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
- **D-3 · Cuánto se guardan los datos del cliente.** Recomendación: 30 días después de entregar el análisis, y luego
  borrado con constancia.
  - **Cómo está construido (PRP-024)**: el plazo se fija lote por lote al cargarlo (`--plazo-dias`, sin valor por
    omisión) y **cuenta desde la carga, no desde la entrega**. Para «30 días después de entregar» hay que cargar con
    el margen hasta la entrega, o prorrogar al entregar. Si se firma desde la entrega, el CLI tiene que cambiar.
  - **Prórroga**: solo antes de vencer, con la petición escrita del cliente (se guarda su huella, no su texto) y una
    constancia (`anuncios-prorroga`). Acortar es borrar antes, con su constancia.
  - **Propuesta para firmar**: un plazo por omisión y un máximo. El cliente pide por escrito más tiempo hasta el
    máximo, y eso no reabre la AISIA; pasar del máximo sí.
- **D-4 · Margen de contribución.** Lo da el cliente por escrito, con la base en que lo calcula (con o sin IVA y
  envío), porque decide el veredicto.
- **D-5 · Acuerdo con el cliente.** Antes de recibir un archivo, el cliente acepta por escrito qué se hace con sus
  datos, dónde viven, quién los ve, en qué modelo y con qué tipo de cuenta suya consulta las cifras agregadas, y cuándo
  se borran. Si su registro de ventas tiene datos personales, la extracción a tres columnas la hace él.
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

## 6. Decisión propuesta

**Mitigar**, solo en el alcance de arriba: un cliente como inquilino de marca blanca, sus datos en la máquina del
laboratorio, el análisis corrido por el agente A2A en `127.0.0.1`, sin token de Meta, el
registro de ventas reducido a tres columnas, solo agregados hacia afuera, hacia el modelo que el cliente elija, con su
cuenta y sin herramientas, y modo manual. La respuesta de un modelo no reemplaza las cifras ni el veredicto de Growth NOVA.

Lo que cae sobre quien no firmó (los compradores del cliente) **no se cubre con el registro de riesgo**: se rediseña,
y aquí el rediseño es que sus datos no entran.

Firmada por: ____________  Rol: ____________  Fecha: ____________
