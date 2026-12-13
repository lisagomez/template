# AISIA — revisión de la de datos reales para el cerebro de anuncios con una clínica dental

> Fecha: 2026-12-08 (PRP-025, fase 8) · Estado: **propuesta, SIN FIRMAR**. La firma es del laboratorio; ningún agente
> la pone.
>
> Es la revisión que pide el PRP-025 para el vertical dental: la AISIA de datos reales
> (`.claude/gobernanza/AISIA-growth-nova-anuncios.md`, firmada el 2026-12-12) no nombra a los pacientes ni al sector salud en
> su §1, y no cubre el cerebro (propuestas, decisiones, órdenes y seguimiento). **Esta revisión no la reemplaza: se
> suma.** Sin la de datos reales firmada, esta no habilita nada. Al firmarse, entra como anexo de la AISIA de datos
> reales firmada (`.claude/gobernanza/AISIA-growth-nova-anuncios.md`) y este borrador se borra.
>
> Revisión:
> - al sumar una segunda clínica, o una clínica que compite con otra de la misma agencia;
> - al aceptar con una clínica real una etapa de Meta que no sea «contacto» (DD-1);
> - al abrir la vista del laboratorio con las cifras de una clínica real (hoy no: pregunta 6 del PRP-025);
> - al conectar la agenda de la clínica, mandar el mensaje del lunes en automático o recordarle algo a un paciente;
> - al fijar un umbral para `mover_presupuesto`, o al cambiar el catálogo (cada cambio es además su CDC);
> - al aplicar algo en Meta al aprobar (modos mixto y agente);
> - tras un incidente.
>
> Evidencia de lo que ya hace el código (en `main`, PR #420 a #427): `tools/growth-nova/src/cerebro/`, la skill
> `growth-nova.anuncios_propuestas` (`src/a2a/propuestas.ts`), los comandos `anuncios-propuestas` y `anuncios-decide`
> (`src/laboratorio/cerebro-cli.ts`) y sus pruebas `tools/growth-nova/pruebas/cerebro-*.ts`.

## Alcance

- **Cubre**, sumado al alcance de la AISIA de datos reales:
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
  - el CDC del catálogo 0.3.0 firmado (`cdc-catalogo-propuestas.md`, aquí al lado);
  - el contrato del producto con `/new-app`;
  - el acuerdo escrito con la clínica (D-5), con lo que esta revisión le suma (DD-3);
  - la regla `deny` de `settings.json` sobre la carpeta de los workspaces (DD-5), que es su propio CDC;
  - **abrir el código a un inquilino real**: hoy la skill de propuestas y la carga de los lotes del cerebro solo
    aceptan un workspace ficticio, y un inquilino real recibe «no existe». Abrirlo es un cambio con su prueba y su
    contraprueba, después de la firma, no antes.

## 1. Partes afectadas (además de las de la AISIA de datos reales)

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

## 2. Daños posibles SIN atacante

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

## 2 bis. Con atacante: el C3 de esta revisión

**Activos**, además de los de la AISIA de datos reales: el registro y el embudo de la clínica, su contribución por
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
| El agente del laboratorio lee la carpeta del workspace, donde viven las órdenes | ninguno técnico todavía (DD-5) | no |

## 3. Severidad × probabilidad × reversibilidad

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

## 4. Mitigaciones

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
- **Lo que esta revisión le suma**: las decisiones de §5.

## 5. Decisiones que toma el laboratorio al firmar

- **DD-1 · La etapa de Meta con una clínica real.** Recomendación: **solo «contacto»** (lead del formulario o
  conversación). Que Meta cuente citas o pacientes pide que la clínica le mande eventos de sus pacientes: dato de salud
  de personas que no firmaron, hacia un tercero, y ese daño no lo cubre una firma (límite de C5). El esquema de hoy
  acepta `cita` y `paciente_nuevo` porque con sintéticos no hay pacientes; con un inquilino real, la carga tendría que
  rechazarlas (no está construido: es trabajo nuevo con su prueba). Además, la clínica no nombra una conversión
  personalizada por un tratamiento: Meta la bloquea desde el 2025-09-02 (`regla_conversiones_personalizadas_salud` en
  `tools/glosario-meta`). Si esa regla aplica en México, y si Meta limita los eventos estándar de los anunciantes de
  salud, no lo dice ninguna página revisada: queda **desconocido**.
- **DD-2 · Los conteos chicos.** Recomendación: **aceptar, con condiciones**. El embudo lo arma la clínica en su
  sistema, y al laboratorio solo llegan totales. El paquete vuelve a la clínica, que ya conoce a sus pacientes, y el
  acuerdo (D-5) dice que no se comparte más allá de las personas que nombra. La alternativa es que la clínica sume en
  «otras» toda campaña con menos de un mínimo de pacientes por semana. A cambio, el cuadre por campaña y la calidad del
  contacto por campaña se pierden en las campañas chicas.
- **DD-3 · Lo que el acuerdo con la clínica suma a D-5**:
  - la persona que aprueba, por su nombre y su canal, y si la agencia tiene mandato escrito para aprobar por ella;
  - la contribución por paciente nuevo y la meta de asistencia, por escrito y con su base;
  - que el embudo y el registro salen de su sistema en conteos agregados, sin un paciente;
  - que las órdenes son manuales: aprobar no aplica nada en Meta;
  - que los creativos, su texto y lo que pida la regulación sanitaria son suyos: el cerebro no los genera ni los revisa;
  - que el seguimiento compara antes y después, no causa.
- **DD-4 · La regulación sanitaria de la publicidad.** Recomendación: que el acuerdo la deje del lado de la clínica
  (DD-3), y que `renovar_anuncio` siga diciéndolo en su bandera. **No verificado aquí**: qué le exige esa regulación a
  cada anuncio. Lo revisa la clínica o su asesor.
- **DD-5 · La carpeta del workspace.** Recomendación: la regla `deny` de `settings.json` que recomendó el PRP-024, para
  que el agente del laboratorio no lea la carpeta de los workspaces, donde ahora también viven las órdenes. Es un CDC
  aparte, y va antes de la primera clínica.

## 6. Decisión propuesta

**Mitigar**, solo en el alcance de arriba:
- una clínica dental como inquilino de marca blanca;
- la etapa de Meta en «contacto» (DD-1);
- conteos agregados por semana y campaña, sin un paciente;
- el catálogo firmado, con `mover_presupuesto` sin evaluar;
- se aprueba una por una, por escrito y por la persona del acuerdo;
- las órdenes son manuales, y el seguimiento dice «antes y después, no causa»;
- la vista del laboratorio, solo con sintéticos.

Lo que cae sobre los pacientes, que no firmaron, **no se cubre con el registro de riesgo**: se rediseña. Aquí el
rediseño es que sus datos no entran uno por uno, que no se le manda nada a Meta sobre ellos (DD-1) y que el catálogo
no segmenta personas.

Firmada por: ____________  Rol: ____________  Fecha: ____________
