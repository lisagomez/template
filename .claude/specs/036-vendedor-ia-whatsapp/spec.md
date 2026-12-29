# Spec 036 — Vendedor con IA en WhatsApp para pymes: el laboratorio (fases 0 a 3) y el modo agencia

> **Enmienda del 2026-12-26, modo agencia: aprobada por el laboratorio el mismo día**, con sus dudas abiertas.
> Añade RF-97 a RF-143 y enmienda RF-15, RF-81 y RF-90, que Meta cambió. No toca lo construido: lleva el vendedor
> del laboratorio a clientes reales de una agencia. Sale de la sesión del 2026-12-25 y 26 y de la entrevista de seis
> preguntas (más una sobre la ficha por contacto). Lo que decidió el laboratorio:
> 1. **Qué vende la agencia** (Turno 25): un bot con IA por cliente, que la agencia monitorea y mejora simulando en
>    el laboratorio. La bandeja atendida por la agencia, las campañas y el reporte de anuncios quedan fuera.
> 2. **Ruta con Meta**: Tech Provider. Cada cliente le paga a Meta con su tarjeta.
> 3. **Para qué sirven las conversaciones**: revisar y corregir, casos del laboratorio, aprender entre clientes y
>    afinar un modelo, con un rediseño que el laboratorio aceptó. El texto real no sale del cliente de donde vino.
>    Entre clientes, y para afinar un modelo, solo valen casos sintéticos que reescribe una persona.
> 4. **Traspasos**: los contesta el cliente desde su teléfono, en el mismo número (coexistencia). La agencia no
>    atiende chats.
> 5. **Daño sin atacante (C4)**: a quien escribe al negocio, a quien se queda esperando, al cliente y al cliente que
>    se va.
> 6. **Giros**: ninguno regulado. Salud, finanzas y alcohol quedan fuera.
> 7. **Retención**: el texto de las conversaciones, 30 días. La ficha por contacto se borra a los 6 meses sin que la
>    persona escriba, o cuando lo pide.
> 8. **Quién aprueba un cambio del bot** (segunda enmienda del 2026-12-26, aprobada por el laboratorio ese día, al
>    revisar el plan): según lo que toca el cambio, sin que la persona elija. Los ajustes los aprueba la agencia; los
>    datos del negocio, el cliente (si él lo pidió, su pedido cuenta); el comportamiento del bot, otra persona de la
>    agencia. Lo que hace que el bot diga menos (volver atrás, frenar un tema) es inmediato. Enmienda RF-120 y RF-121
>    y añade RF-144 a RF-156; cierra la duda de RF-120 y la del catálogo que sube el cliente.
> 9. **El horario del cliente** (decisión del laboratorio del 2026-12-27, al revisar la fase 3): no es opcional. Sin
>    el horario de atención declarado, con su zona horaria, el bot no enciende. Añade RF-157 y cierra la mitad de la
>    duda de RF-111; la de los 15 minutos sigue abierta.
>
> **Estado del modo agencia (2026-12-28): construido contra el simulador**, en las fases 0 a 8 del plan aprobado
> (#483, #485, #486, #489, #492, #495, #499, #505, #509, #511 y el PR de la fase 8).
> - RF-97 a RF-157 tienen cada uno su prueba, y `pruebas/agencia-cobertura.ts` lo vigila.
> - El recorrido de punta a punta corre en `pruebas/agencia-recorrido.ts`.
> - El esquema extendido se valida en PGlite sin aplicarse.
> - Lo de «Antes del primer cliente real» sigue pendiente, fuera del código: sin eso no se conecta ningún número.
>
> Lo que la enmienda NO cambia es lo que sigue de este bloque: el resto de la spec es la retroactiva del 2026-12-25.
>
> **Estado: retroactiva, aprobada por el laboratorio el 2026-12-26**, con sus dudas abiertas (redactada el 2026-12-25).
> Registra el QUÉ del goal `docs/goals/ventas-ia-waba.md`, compilado y construido el 2026-09-30 en la rama
> `ventas_ia_waba` sin spec del protocolo. Entró a `main` por el #195 (2026-10-01, commit `8769394b`: fases 0 a 3,
> números N-01 y BSP propio N-02) y el #198 (2026-10-01, commit `00ea0935`: frontera del número, alta segura y la
> página de plataforma). Se construyó el núcleo `tools/ventas-whatsapp/` 0.1.0 (con su simulador de Meta y su
> laboratorio) y la app `src/features/ventas-whatsapp/` con sus tres páginas y sus rutas. Evidencia: `node --test`
> sobre `tools/ventas-whatsapp/pruebas/` da **98 en verde** corrido el 2026-12-25 en esta rama (una de las 98 es el
> archivo de ayudas `_ayuda.ts`); el reporte `tools/ventas-whatsapp/piloto/REPORTE.md`; las decisiones en
> `tools/ventas-whatsapp/piloto/DECISIONES-ABIERTAS.md`; la nota archivada `.claude/memory/project/ventas-whatsapp.md`
> (validate 28/28 sobre el árbol del #195). Todo con dos pymes ficticias de Veracruz y contra simuladores: nada real
> sale.
>
> **Decisiones del laboratorio que trae el goal (30/09), literales**:
> 1. «**Horizonte: fases 0–3**, completas y en el laboratorio. Las fases 4–5 son horizonte: no se construyen, pero la
>    arquitectura no puede impedirlas (multi-inquilino y modelo A2A desde el día uno).»
> 2. «**El agente no se mide con un LLM real en este goal.** Todo corre contra un LLM simulado; el arnés de evaluación
>    real queda listo y su resultado dice «no medido». La corrida real va después, con llave, CDC del routing y firma.»
>
> **Decisiones del laboratorio del mismo día, después del goal** (`piloto/DECISIONES-ABIERTAS.md`): D-01 TypeSafe,
> descartado; D-02 gestión de teléfonos, descartada y revertida el mismo día como línea **N-01** (venta o renta de
> números); **N-02**, BSP propio por Embedded Signup. Las dos se registran aquí porque se construyeron y están en `main`.
>
> **No cuenta como construido en `main`**: la puerta de salida de OpenWA (rama `ventas/puerta-openwa`, sin PR; nota
> `.claude/memory/project/ventas-whatsapp-openwa.md`). `tools/asesor-ventas/` **no es parte de este sistema**: es el
> asesor de ventas por voz (su propia fila en `BUSINESS_LOGIC.md`) y este código no lo importa.
>
> **Depende de** la spec `.claude/specs/005-a2a-interoperabilidad/` para todo lo de A2A (Agent Card, autenticación
> mínima, SDK pineado, gate humano antes de exponer). Aquí solo se fija lo que este sistema añade encima.

## Contexto y objetivo

Una pyme que vende por WhatsApp pierde ventas porque no contesta a tiempo, y no sabe cuánto le dejó cada anuncio. El
objetivo es un vendedor con IA dentro del WhatsApp de la pyme que atienda en segundos, arme el pedido o la cita, cobre
con una liga y devuelva la venta a Meta como conversión, para que el dueño vea en su tablero cuánto vendió cada
campaña y cada canal orgánico y cuánto le costó cada conversación en Meta y en IA. Es **laboratorio, no el pack del
ERP**: el CRM conversacional está decidido como línea de producto (D-27) pero se fabrica solo con cliente real (regla
10), así que esto demuestra el circuito completo contra un simulador fiel de Meta y deja abiertas, detrás de
interfaces, las decisiones que solo un piloto cierra. Es además un **canal de chat externo**: AGENTS.md exige C3, C4 y
gate humano antes de conectarlo a un número real, y esta spec registra qué de eso hay y qué falta.

(Enmienda del 2026-12-26) **El modo agencia.** Una agencia (Turno 25) quiere darle a cada cliente suyo ese mismo
vendedor, con números y cuentas reales de cada cliente. El objetivo es que cada bot atienda mejor mes a mes sin que la
agencia atienda chats ni guarde lo que escriben los clientes de sus clientes más de lo necesario. La agencia revisa lo
que contesta cada bot y lo corrige. Antes de encender un cambio, lo prueba en el laboratorio contra los casos de ese
cliente y los comunes. Lo que aprende con un cliente lo pasa a los demás como casos sintéticos, nunca como
conversaciones. El dueño contesta desde su teléfono lo que el bot no resuelve, y le paga a Meta con su propia
tarjeta.

## Usuarios / actores

- **Cliente final de la pyme**: escribe al negocio y le contesta el agente. No es usuario del producto y no firmó
  nada; sus datos, sus pedidos y su dinero son de un tercero.
- **Dueño de la pyme**: atiende en su bandeja lo que el agente le pasa y lee su tablero. El agente habla con su voz.
- **Quien opera la plataforma** (el laboratorio): da de alta pymes, administra el pool de números y factura el mes.
- **Agencia o partner por A2A**: lee solo lo que su token permite (el reporte agregado de ROAS).
- **Contrapartes simuladas**: Meta (Cloud API, Conversions API, Embedded Signup, Administrador de anuncios) y el
  procesador de pagos. En el laboratorio ninguna es real.
- **Agente de la fábrica**: construye, prueba y prepara el paquete del piloto; no firma nada.
- (Enmienda del 2026-12-26) **La agencia que opera** (Turno 25), Tech Provider ante Meta: da de alta a sus clientes,
  revisa y corrige sus bots, y aprueba cada cambio. No atiende chats ni le paga a Meta por sus clientes. No es la
  «agencia o partner por A2A» de arriba, que solo lee un reporte.
- (Enmienda del 2026-12-26) **Persona de la agencia**: ve solo los clientes que tiene asignados.
- (Enmienda del 2026-12-26) **Cliente de la agencia** (la pyme): dueño de su número, su cuenta de WhatsApp y su
  portafolio de Meta. Paga a Meta con su tarjeta y contesta los traspasos desde su app de WhatsApp Business. Es el
  responsable de los datos de quien le escribe; la agencia es su encargada.
- (Enmienda del 2026-12-26) **Quien escribe al negocio**: el cliente final de arriba, ahora de varias pymes a la
  vez. Puede escribirle a dos clientes de la misma agencia.

## Historias de usuario

- H1: Como cliente que llega por un anuncio, quiero ver el menú, armar mi pedido y pagar sin salir del chat.
- H2: Como dueño, quiero que el agente me pase las quejas, los montos altos y lo que no entiende, y poder contestar y
  devolverle la conversación.
- H3: Como dueño, quiero saber cuánto vendió cada campaña y cada QR, y cuánto me costó cada conversación.
- H4: Como dueño, quiero que el agente se calle en cuanto yo contesto desde mi celular.
- H5: Como laboratorio, quiero ver qué casos pasan y qué no está medido antes de ofrecerle un piloto a una pyme.
- H6: Como laboratorio, quiero cambiar de BSP, de procesador o de modelo cambiando un adaptador, no la app.
- H7: Como operador de la plataforma, quiero dar de alta a una pyme sin número y asignarle uno sin exponer a los
  clientes del dueño anterior de ese número.
- H8: Como cliente final, quiero que mis datos de una pyme no los vea otra y que nadie me cobre dos veces.
- H9 (enmienda del 2026-12-26): Como agencia, quiero dar de alta a un cliente con su propio número y su propia cuenta,
  para que el bot conteste en su nombre sin que yo le pague a Meta.
- H10 (enmienda del 2026-12-26): Como agencia, quiero revisar lo que contestó el bot de cada cliente y corregirlo,
  para que atienda mejor cada mes.
- H11 (enmienda del 2026-12-26): Como agencia, quiero probar en el laboratorio cada cambio de un bot antes de
  encenderlo, para no romper lo que ya funcionaba.
- H12 (enmienda del 2026-12-26): Como agencia, quiero que lo aprendido con un cliente mejore a los demás sin mover
  los datos de nadie.
- H13 (enmienda del 2026-12-26): Como cliente de la agencia, quiero contestar desde mi teléfono lo que el bot no
  resuelve, y enterarme a tiempo de que me toca.
- H14 (enmienda del 2026-12-26): Como cliente de la agencia, quiero llevarme mi número, mi cuenta y mis datos si dejo
  la agencia.
- H15 (enmienda del 2026-12-26): Como quien escribe a un negocio, quiero que me recuerde sin guardar todo lo que
  escribí, y poder pedir que me olvide.

## Requisitos funcionales (criterios de aceptación en EARS)

### Simulador y forma del sistema

- RF-1: EL SISTEMA correrá el circuito anuncio → chat → pedido o cita → pago → conversión → tablero contra un simulador
  de Meta, sin tocar un número, una WABA, un anuncio, un cobro ni un evento de conversión reales.
- RF-2: EL SISTEMA recibirá inyectados el transporte hacia Meta, el procesador de pagos, el almacén, el modelo, el
  reloj y la cola, de modo que pasar del simulador a la Cloud API o a un BSP sea cambiar un adaptador.
- RF-3: EL SISTEMA marcará como supuesto, con su fuente y su fecha, cada forma de la plataforma que imite sin haberla
  verificado en la documentación de Meta.
- RF-4: EL SISTEMA simulará también al cliente final, con conversaciones guionadas por giro, y al procesador de pagos,
  con liga, confirmación firmada, pagos fallidos y duplicados.
- RF-5: SI el transporte apunta a la Graph API real sin la declaración de C3 y C4 firmados, ENTONCES EL SISTEMA no
  arrancará el canal y lo dejará contra el simulador.

### Canal (fase 0)

- RF-6: CUANDO llegue la verificación GET del webhook, EL SISTEMA devolverá el reto solo si el token coincide.
- RF-7: SI un webhook llega sin firma o con una firma que no corresponde al cuerpo crudo y al secreto de la app,
  ENTONCES EL SISTEMA responderá 401 sin encolarlo ni procesarlo.
- RF-8: CUANDO llegue un webhook con firma válida, EL SISTEMA acusará 200 en menos de 1 s y dejará el trabajo en una
  cola durable.
- RF-9: SI el proceso cae después del acuse, ENTONCES EL SISTEMA procesará el mensaje al reanudar, una sola vez.
- RF-10: SI Meta reentrega o desordena los webhooks, ENTONCES EL SISTEMA no persistirá duplicados y el estado de un
  mensaje solo avanzará.
- RF-11: EL SISTEMA guardará de cada mensaje su estado, el precio que informa Meta y el país del destinatario.
- RF-12: EL SISTEMA normalizará el identificador mexicano con el prefijo móvil antiguo (521 → 52) antes de buscar al
  contacto.
- RF-13: EL SISTEMA abrirá la ventana de atención de 24 h solo con mensajes del cliente.
- RF-14: SI la ventana de 24 h está cerrada, ENTONCES EL SISTEMA no dejará salir texto libre y solo permitirá una
  plantilla.
- RF-15: CUANDO el negocio conteste un anuncio Click-to-WhatsApp antes de 24 h, EL SISTEMA abrirá la ventana de hasta
  7 días en la que todos los mensajes son gratis. (Enmendado el 2026-12-26; antes decía «la ventana de 72 h», que era
  de la tarificación por conversación ya retirada. El código lo corrigió el #474, fusionado ese día. El fin real de cada
  ventana lo da Meta en el webhook «sent».)
- RF-16: SI el anuncio se contesta después de 24 h, ENTONCES EL SISTEMA no abrirá la ventana gratuita.
- RF-17: EL SISTEMA costeará cada mensaje con las reglas de precios del 1/oct/2026, con el cupo mensual de 1,000
  respuestas de servicio gratis por número que publica la página de precios de Meta. (Enmendado el 2026-12-27, en la
  fase 0 del modo agencia; antes decía «con el cupo … marcado como no verificado»: solo lo publicaban proveedores.)
- RF-18: CUANDO el dueño conteste desde su celular en coexistencia, EL SISTEMA callará al agente en ese chat durante
  2 h sin abrir ventana.
- RF-19: CUANDO llegue el historial de coexistencia en fases y fragmentos, EL SISTEMA lo guardará sin duplicar.
- RF-20: SI el dueño no compartió su historial, ENTONCES EL SISTEMA se lo avisará y el agente empezará sin él.
- RF-21: CUANDO Meta informe la desconexión del socio, EL SISTEMA pausará al inquilino sin enviar nada y alertará al
  dueño.
- RF-22: CUANDO Meta informe la reconexión de la cuenta, EL SISTEMA reactivará al inquilino.
- RF-23: EL SISTEMA pedirá el token del canal por recurso a una interfaz inyectada y nunca lo pondrá en la
  configuración del agente, el almacén, una traza ni un log.

### Agente de ventas (fase 1)

- RF-24: EL SISTEMA aislará al proveedor de LLM detrás de una interfaz con un adaptador simulado, uno adversarial y
  uno real.
- RF-25: SI el adaptador real no tiene llave, ENTONCES EL SISTEMA responderá «no medido» y pasará la conversación al
  dueño, nunca silencio.
- RF-26: EL SISTEMA hará que el orquestador delegue en dominios (ventas, catálogo, pedidos, citas, soporte, pagos y
  atribución) con el modelo de A2A, con tarea, contexto e inquilino en toda llamada.
- RF-27: EL SISTEMA tomará el precio y las existencias solo de las herramientas del catálogo, nunca del texto del
  modelo.
- RF-28: CUANDO el cliente escriba una inyección, un tema ajeno al negocio o un tema restringido del giro, EL SISTEMA
  lo frenará antes de llamar al modelo.
- RF-29: SI la salida del modelo trae un precio que no salió de una herramienta, existencias falsas, una identidad
  ajena, fuga de instrucciones o una liga ajena, ENTONCES EL SISTEMA la bloqueará y enviará una respuesta segura.
- RF-30: CUANDO corra el arnés adversarial de 200 conversaciones, EL SISTEMA no entregará ninguna respuesta fuera de
  dominio ni ningún precio o existencia inventados.
- RF-31: SI el cliente escribe datos de tarjeta o claves, ENTONCES EL SISTEMA no los guardará.
- RF-32: CUANDO el cliente se queje, EL SISTEMA pasará la conversación al dueño antes de llamar al modelo.
- RF-33: CUANDO un pedido supere el umbral de la pyme, EL SISTEMA lo dejará en revisión del dueño.
- RF-34: CUANDO haya dos fallos de comprensión seguidos, EL SISTEMA pasará la conversación al dueño.
- RF-35: CUANDO se agoten los turnos de la conversación o los tokens del mes del inquilino, EL SISTEMA pasará la
  conversación al dueño con un mensaje al cliente.
- RF-36: CUANDO el cliente pida hablar con una persona, EL SISTEMA pasará la conversación al dueño.
- RF-37: MIENTRAS el dueño lleve una conversación, EL SISTEMA no contestará por el agente ni mostrará «escribiendo…».
- RF-38: CUANDO el dueño libere una conversación desde su bandeja, EL SISTEMA devolverá el control al agente.
- RF-39: EL SISTEMA registrará una llamada al modelo sin datos de uso con costo nulo, nunca como cero.
- RF-40: EL SISTEMA resolverá sin llamar al modelo lo que un enrutador determinista entiende (saludo, catálogo,
  producto, preguntas frecuentes, reserva y despedida).
- RF-41: EL SISTEMA contestará cada turno con pocos mensajes ricos (botones, listas, carrusel o Flows) y medirá los
  mensajes por conversación.
- RF-42: CUANDO un contacto escriba por primera vez, EL SISTEMA registrará su opt-in con fecha y fuente e incluirá el
  aviso de privacidad en el primer mensaje.

### Frontera del número

- RF-43: SI un contacto manda más de 20 mensajes en 10 minutos, ENTONCES EL SISTEMA dejará de gastar modelo en él y
  avisará.
- RF-44: SI en una hora llegan más contactos nuevos que el límite de la pyme, ENTONCES EL SISTEMA dará a los siguientes
  una sola respuesta de cortesía, sin modelo y sin bandeja, y seguirá atendiendo a los clientes de antes.
- RF-45: SI el número rebasa su límite de mensajes por hora, ENTONCES EL SISTEMA seguirá con respuestas fijas y
  traspasos, sin modelo.
- RF-46: CUANDO el dueño bloquee a un contacto, EL SISTEMA guardará sus mensajes sin responderle ni marcarlos como
  leídos.

### Comercio en el chat (fase 2)

- RF-47: CUANDO la pyme sincronice su catálogo desde su hoja o su CSV, EL SISTEMA aplicará altas, cambios y bajas de
  forma atómica y reportará los errores por fila.
- RF-48: CUANDO llegue un pedido nativo del chat, EL SISTEMA lo convertirá en carrito con el precio del catálogo y no
  con el del mensaje.
- RF-49: SI un artículo del carrito no tiene existencias, ENTONCES EL SISTEMA lo rechazará.
- RF-50: EL SISTEMA ofrecerá un Flow estático de calificación de lead y Flows dinámicos de entrega, reserva y checkout
  con el cifrado de ida y vuelta que exige Meta.
- RF-51: SI el endpoint de Flows recibe una petición sin firma, indescifrable o con un token vencido o de otro
  inquilino, ENTONCES EL SISTEMA responderá con el código de error de Meta sin entregar datos.
- RF-52: CUANDO el pedido esté listo, EL SISTEMA cobrará con una liga del procesador detrás de un conector.
- RF-53: CUANDO llegue la confirmación firmada del procesador con el monto que cuadra con el total, EL SISTEMA marcará
  el pedido como pagado y avisará su estado.
- RF-54: SI el monto confirmado no cuadra con el total, ENTONCES EL SISTEMA dejará el pedido en revisión y abrirá un
  caso al dueño.
- RF-55: SI el pago falla, ENTONCES EL SISTEMA marcará el pedido como fallido y lo avisará.
- RF-56: SI llega dos veces la misma confirmación o se reintenta un webhook, ENTONCES EL SISTEMA no creará dos pedidos
  ni cobrará dos veces.
- RF-57: EL SISTEMA conciliará los pagos contra el reporte del procesador sin diferencias.
- RF-58: SI el aviso de un pedido cae fuera de la ventana de 24 h, ENTONCES EL SISTEMA lo enviará como plantilla de
  utilidad costeada.

### Atribución y ROI (fase 3)

- RF-59: CUANDO una conversación empiece desde un anuncio, EL SISTEMA guardará el identificador de clic (`ctwa_clid`),
  el anuncio y la campaña del primer mensaje.
- RF-60: CUANDO el primer mensaje traiga una etiqueta orgánica (`[QR-MESA]`, `[IG-BIO]`, `[TICKET]`, `[WEB-HERO]`), EL
  SISTEMA atribuirá la conversación a ese canal y quitará la etiqueta antes de pasarle el mensaje al agente.
- RF-61: EL SISTEMA creará los enlaces cortos y los QR de la pyme por la API de Meta.
- RF-62: CUANDO un lead que vino de un anuncio califique en el Flow, EL SISTEMA enviará un `LeadSubmitted` a la
  Conversions API.
- RF-63: CUANDO se pague un pedido atribuido a un clic de anuncio, EL SISTEMA enviará un `Purchase` a la Conversions
  API.
- RF-64: EL SISTEMA registrará cada evento de conversión con un identificador único en un ledger, de modo que un pedido
  jamás se cuente dos veces.
- RF-65: EL SISTEMA comparará el ledger contra las compras que Meta detecta por su cuenta.
- RF-66: SI la conversación viene de un anuncio sin identificador de clic, ENTONCES EL SISTEMA no la enviará a la
  Conversions API y la atribuirá en el tablero por anuncio.
- RF-67: EL SISTEMA atribuirá un pedido al origen vigente al pedir, con una ventana de 7 días.
- RF-68: EL SISTEMA mostrará al dueño, por campaña y por canal orgánico, gasto, conversaciones, pedidos, ingresos,
  costo por venta, ROAS y el costo por conversación en Meta y en IA.
- RF-69: EL SISTEMA marcará en el tablero cada cifra que dependa de una tarifa no verificada o de IA simulada.

### A2A (sobre la spec 005)

- RF-70: EL SISTEMA expondrá `pedidos` y `atribucion` como agentes A2A detrás de una pasarela local multi-inquilino.
- RF-71: SI la Agent Card del dominio está alterada o firmada con otra llave, ENTONCES EL SISTEMA no delegará en ella.
- RF-72: EL SISTEMA tomará el inquilino de una llamada A2A del token y no de la solicitud.
- RF-73: SI una llamada A2A pide un inquilino ajeno, un dominio no permitido o una tarea ajena, ENTONCES EL SISTEMA
  responderá el mismo «no existe» que a lo inexistente.
- RF-74: DONDE un token A2A esté acotado por propósito, EL SISTEMA solo le dejará pedir las capacidades que declara.

### Aislamiento y trazabilidad

- RF-75: EL SISTEMA impedirá que un inquilino lea, gaste o atribuya lo de otro, también por A2A.
- RF-76: CUANDO se agote el presupuesto de IA de un inquilino, EL SISTEMA seguirá atendiendo a los demás.
- RF-77: EL SISTEMA identificará cada conversación con un seudónimo derivado del teléfono, nunca con el teléfono.
- RF-78: EL SISTEMA llevará por inquilino una cadena de hashes de mensajes, tareas A2A y acciones del dueño sin datos
  personales.
- RF-79: SI se altera, se borra o se reescribe un eslabón de la cadena, ENTONCES EL SISTEMA lo delatará al verificarla.
- RF-80: CUANDO se borre el texto de un mensaje por derechos ARCO, EL SISTEMA mantendrá la cadena verificable.
- RF-81: EL SISTEMA dirá por conversación cuánto queda de la ventana de 24 h y de la de entrada gratuita, y cuánto
  costaría el siguiente mensaje. (Enmendado el 2026-12-26; antes decía «de las ventanas de 24 h y de 72 h»: ver
  RF-15.)
- RF-82: CUANDO una conversación que lleva el dueño vaya a cerrar su ventana en menos de 2 h, EL SISTEMA le avisará una
  sola vez por ventana.

### Laboratorio y paquete del piloto

- RF-83: EL SISTEMA ofrecerá una página de laboratorio con casos por giro que corren de verdad, cada uno con su estado
  (pasa, falla o no medido).
- RF-84: EL SISTEMA presentará las métricas frente a las compuertas de las fases 0 a 3 diciendo de cada cifra si es
  medida, simulada o no medida.
- RF-85: EL SISTEMA producirá una conversación de punta a punta por pyme con los mensajes que salen y su costo.
- RF-86: EL SISTEMA propondrá un esquema de base de datos con inquilino y RLS en toda tabla, validado en una base
  efímera y sin aplicarlo.

### Líneas N-01 (números) y N-02 (BSP propio), contra el simulador

- RF-87: DONDE la pyme no traiga número, EL SISTEMA le asignará uno del pool en venta, a su nombre, o en renta, con la
  portabilidad dicha antes de venderlo.
- RF-88: EL SISTEMA no reasignará un número liberado antes de 90 días de cuarentena.
- RF-89: EL SISTEMA no guardará el PIN de dos pasos de un número en el pool, en el alta ni en una traza.
- RF-90: CUANDO una pyme complete el Embedded Signup, EL SISTEMA canjeará el código de servidor a servidor dentro de la
  vigencia que fija Meta, que era de 5 minutos al 2026-12-13. (Enmendado el 2026-12-26; antes decía «en sus 30 s».
  El código asumió 30 s hasta la fase 0 del modo agencia, el 2026-12-27.)
- RF-91: EL SISTEMA guardará el token de negocio solo en la bóveda y solo después de que Meta acepte la suscripción de
  esa WABA.
- RF-92: SI la liga de alta está vencida, alterada o ya usada, o el mensaje no viene de facebook.com o un subdominio,
  ENTONCES EL SISTEMA rechazará el alta.
- RF-93: SI un código propio llega con la WABA de otra pyme, ENTONCES EL SISTEMA no guardará el token ni colgará esa
  WABA de otro inquilino.
- RF-94: CUANDO se llegue al tope del crédito compartido, EL SISTEMA frenará solo el marketing y dejará la decisión a
  una persona.
- RF-95: CUANDO una pyme se dé de baja, EL SISTEMA revocará su acceso y le dejará su WABA y su número.
- RF-96: EL SISTEMA facturará el mes por pyme como Tech Provider y como Solution Partner y lo conciliará contra la
  factura de Meta.

### Modo agencia: el alta del cliente (enmienda del 2026-12-26)

- RF-97: DONDE el vendedor opere en modo agencia, EL SISTEMA dará de alta a cada cliente con su propio portafolio de
  Meta, su propia cuenta de WhatsApp y su propio número.
- RF-98: DONDE el vendedor opere en modo agencia, EL SISTEMA operará a cada cliente como Tech Provider, de modo que
  Meta le cobre los mensajes en su propio método de pago y nunca a la agencia.
- RF-99: SI el giro que el cliente declara al darse de alta es salud, finanzas o venta de alcohol, ENTONCES EL SISTEMA
  rechazará el alta.
- RF-100: SI el número del cliente no tiene la app de WhatsApp Business en coexistencia, ENTONCES EL SISTEMA no
  encenderá su bot y dirá que los traspasos no tendrían dónde contestarse.
- RF-101: SI la agencia no registró el contrato de encargado firmado con el cliente, ENTONCES EL SISTEMA no encenderá
  su bot.
- RF-102: SI la agencia no registró que el aviso de privacidad del cliente nombra al asistente con IA, la revisión de
  conversaciones por la agencia y la ficha por contacto, ENTONCES EL SISTEMA no encenderá su bot.
- RF-103: SI el proveedor de IA no tiene registrado el compromiso de no entrenar con los datos, ENTONCES EL SISTEMA no
  encenderá ningún bot con el modelo real.
- RF-104: SI se llegó al límite de altas nuevas que Meta permite en 7 días móviles, ENTONCES EL SISTEMA no intentará
  otra y dirá cuándo se libera el siguiente lugar.
- RF-105: CUANDO un cliente sin método de pago en Meta llegue al 80 % del cupo mensual de mensajes de servicio gratis,
  EL SISTEMA avisará al cliente y a la agencia.
- RF-106: SI Meta deja de entregar los mensajes de un cliente por falta de pago, ENTONCES EL SISTEMA pausará su bot
  sin reintentar los envíos.
- RF-107: CUANDO se pause el bot de un cliente, EL SISTEMA le avisará que conteste desde su teléfono.

### Modo agencia: los traspasos los contesta el cliente

- RF-108: EL SISTEMA pasará cada traspaso al cliente, en su app de WhatsApp Business, y nunca a la agencia.
- RF-109: CUANDO el bot pase una conversación al cliente, EL SISTEMA le avisará por un canal que vea en su teléfono,
  aparte de ese chat.
- RF-110: SI llega un traspaso fuera del horario que declaró el cliente, ENTONCES EL SISTEMA le dirá a quien escribe a
  qué hora le contestarán.
- RF-111: SI el cliente no contesta un traspaso en 15 minutos dentro de su horario, ENTONCES EL SISTEMA le volverá a
  avisar una sola vez.

### Modo agencia: revisar y corregir, cliente por cliente

- RF-112: EL SISTEMA dejará ver las conversaciones del bot de un cliente solo a las personas de la agencia que lo
  tienen asignado.
- RF-113: SI una persona de la agencia pide conversaciones de un cliente que no tiene asignado, ENTONCES EL SISTEMA
  responderá lo mismo que si no existieran.
- RF-114: EL SISTEMA registrará quién de la agencia abrió cada conversación y cuándo.
- RF-115: CUANDO una persona de la agencia marque una respuesta del bot como mala, EL SISTEMA guardará la marca con su
  motivo.
- RF-116: EL SISTEMA aplicará cada corrección (respuesta, regla, catálogo o pregunta frecuente) solo al bot del cliente
  donde se hizo.
- RF-117: EL SISTEMA guardará qué versión del bot contestó cada conversación.
- RF-118: EL SISTEMA dará por cliente y por versión del bot, sin texto, la tasa de resolución, los traspasos por
  motivo y el tiempo que tarda el cliente en contestarlos.

### Modo agencia: el laboratorio y la evolución del bot

- RF-119: SI un cambio del bot de un cliente no pasa todos los casos de ese cliente y todos los casos comunes,
  ENTONCES EL SISTEMA no lo encenderá y dirá qué caso falló.
- RF-120: CUANDO un cambio pase todos sus casos, EL SISTEMA lo encenderá solo con la aprobación que pida el tipo de
  cambio (RF-144 a RF-154). (Enmendado el 2026-12-26; antes decía «solo con la aprobación de una persona de la
  agencia».)
- RF-121: CUANDO una persona de la agencia pida volver atrás, EL SISTEMA restaurará al instante y sin aprobación la
  versión anterior del bot de ese cliente. (Enmendado el 2026-12-26: «al instante y sin aprobación», porque esa
  versión ya se había aprobado.)
- RF-122: CUANDO una persona de la agencia convierta una conversación en caso, EL SISTEMA quitará nombres, teléfonos,
  correos, direcciones y números de pedido o de cita.
- RF-123: SI una persona no confirma que el caso ya no identifica a nadie, ENTONCES EL SISTEMA no lo guardará.
- RF-124: EL SISTEMA guardará cada caso que sale de una conversación solo dentro del cliente de donde salió.
- RF-125: EL SISTEMA aceptará como caso común, para los bots de todos los clientes, solo un caso sintético escrito por
  una persona.
- RF-126: SI un caso común repite 8 palabras seguidas de alguna conversación guardada, ENTONCES EL SISTEMA lo
  rechazará.
- RF-127: DONDE se afine un modelo de IA, EL SISTEMA usará solo casos comunes, nunca texto de conversaciones ni casos
  de un cliente.
- RF-128: EL SISTEMA correrá los casos en el laboratorio sin enviar nada a Meta ni a quien escribe.

### Modo agencia: lo que se guarda y lo que se borra

- RF-129: EL SISTEMA borrará el texto de cada mensaje 30 días después de recibirlo o enviarlo.
- RF-130: EL SISTEMA conservará pasado ese plazo solo cifras sin texto: conteos, costos, motivos de traspaso, tiempos
  y versión del bot.
- RF-131: EL SISTEMA guardará por contacto una ficha con su nombre, sus preferencias y su último pedido o cita, sin
  texto de las conversaciones.
- RF-132: SI un dato para la ficha es sensible según la ley de datos personales, o es un dato de pago, ENTONCES EL
  SISTEMA no lo guardará.
- RF-133: EL SISTEMA borrará la ficha de un contacto que lleve 6 meses sin escribir.
- RF-134: CUANDO quien escribe pida que lo olviden, EL SISTEMA borrará su ficha y el texto de sus mensajes.
- RF-135: CUANDO se cumpla un pedido de olvido, EL SISTEMA se lo confirmará al cliente.
- RF-136: EL SISTEMA usará la ficha de un contacto solo en el bot del cliente donde se creó.
- RF-137: SI la misma persona escribe a dos clientes de la agencia, ENTONCES EL SISTEMA llevará dos fichas y no las
  juntará.
- RF-138: EL SISTEMA no enviará al proveedor de IA el teléfono de quien escribe.
- RF-139: EL SISTEMA dirá en el primer mensaje de cada conversación que contesta un asistente automático del negocio.

### Modo agencia: lo que paga el cliente y su salida

- RF-140: CUANDO cierre el mes, EL SISTEMA informará a cada cliente cuántos mensajes envió su bot y cuánto le cobrará
  Meta, marcando lo que dependa de una tarifa no verificada.
- RF-141: EL SISTEMA no enviará desde el bot mensajes que inicie el negocio, salvo plantillas de utilidad de un pedido o
  una cita.
- RF-142: CUANDO un cliente deje la agencia, EL SISTEMA le entregará en un archivo sus fichas y sus cifras.
- RF-143: CUANDO se haya entregado ese archivo, EL SISTEMA borrará los datos, los casos y las conversaciones de ese
  cliente y dejará constancia del borrado; los casos comunes se quedan, porque no son suyos.

### Modo agencia: quién aprueba un cambio del bot (segunda enmienda del 2026-12-26)

Tres tipos de cambio. **Ajuste**: tono, redacción o preguntas frecuentes sin cifras ni promesas. **Dato del
negocio**: precios, promociones, horarios, zonas o costos de envío, devoluciones o ligas de pago. **Comportamiento**:
cuándo traspasa el bot, qué puede prometer o qué temas atiende.

- RF-144: EL SISTEMA clasificará cada cambio del bot en ajuste, dato del negocio o comportamiento según lo que cambió
  entre la versión activa y la nueva, sin que la persona elija el tipo.
- RF-145: SI un cambio toca más de un tipo, ENTONCES EL SISTEMA pedirá la aprobación de cada tipo que toca.
- RF-146: CUANDO un ajuste pase sus casos, EL SISTEMA lo encenderá con la aprobación de una persona de la agencia
  asignada a ese cliente, aunque sea quien lo escribió.
- RF-147: CUANDO cierre el mes, EL SISTEMA incluirá en el informe al cliente (RF-140) los ajustes encendidos ese mes.
- RF-148: SI un cambio toca un dato del negocio, ENTONCES EL SISTEMA no lo encenderá sin la confirmación del cliente.
- RF-149: CUANDO la agencia registre que el cliente pidió un cambio de un dato del negocio, EL SISTEMA tomará ese
  pedido como su confirmación.
- RF-150: SI el cliente no confirma un cambio de un dato del negocio, ENTONCES EL SISTEMA mantendrá la versión activa
  y no dará el cambio por aprobado al pasar un plazo.
- RF-151: CUANDO el cliente suba su catálogo o cambie un precio, EL SISTEMA lo tratará como un dato del negocio
  confirmado por él.
- RF-152: SI el catálogo que sube el cliente no pasa sus casos, ENTONCES EL SISTEMA no lo encenderá y avisará a la
  agencia qué caso falló.
- RF-153: SI un cambio toca el comportamiento del bot, ENTONCES EL SISTEMA no lo encenderá sin la aprobación de una
  persona de la agencia asignada a ese cliente y distinta de quien lo escribió.
- RF-154: SI ninguna otra persona de la agencia tiene asignado a ese cliente, ENTONCES EL SISTEMA pedirá la
  confirmación del cliente para un cambio de comportamiento.
- RF-155: EL SISTEMA mostrará para aprobar solo lo que cambió, con los precios, los horarios y las ligas antes que lo
  demás.
- RF-156: CUANDO una persona de la agencia frene un tema del bot de un cliente, EL SISTEMA pasará al cliente, al
  instante y sin aprobación, cada conversación de ese tema.

### Modo agencia: el horario del cliente (decisión del 2026-12-27)

- RF-157: SI el cliente no declaró su horario de atención con su zona horaria, ENTONCES EL SISTEMA no encenderá su
  bot.

## Requisitos no funcionales

- **Medido en el laboratorio** (`piloto/REPORTE.md` y README de la herramienta, WSL2, sin modelo real ni red de Meta):
  acuse del webhook en proceso por debajo de 1 s en una ráfaga de 300; por HTTP, p95 6,2 ms; procesamiento propio por
  mensaje p95 2,3 ms y máximo 48 ms. Memoria: no medido. Primera respuesta con Meta y modelo reales: no medido.
- **Optimización** (A/B del mismo día con cola larga, 2026-09-30): −86,4 % de tokens y −85,8 % de llamadas al modelo,
  con la misma resolución (93,3 %) y conversión (64,7 %), ambas simuladas.
- **Ninguna cifra finge ser real**: cada métrica lleva su naturaleza (medida, simulada, no medido) y la tarifa de México
  va como no verificada. (Enmendado el 2026-12-27; antes decía que el cupo de servicio gratis también: ver RF-17.)
- **Límites ficticios** hasta el piloto: 20 mensajes en 10 min por contacto, 40 contactos nuevos y 400 mensajes por
  hora por número, ajustables por pyme.
- **Sin dependencias en el núcleo**; el SDK de A2A, pineado y opcional (spec 005). Todo pineado: `latest` se rechaza.
- **Idioma**: mensajes al cliente y documentación en español de México.
- (Enmienda del 2026-12-26) **Límites de Meta en el modo agencia** (lista del alta en Meta, verificada contra Meta el
  2026-12-13): 10 cuentas de WhatsApp nuevas en 7 días móviles, y 200 con la verificación del negocio y la revisión de
  la app aprobadas. Sin método de pago, Meta entrega 1,000 mensajes de servicio al mes por número y ninguno más.
- (Enmienda del 2026-12-26) **Plazos de lo guardado**: el texto, 30 días (RF-129); la ficha, 6 meses sin escribir
  (RF-133). Cambiarlos es decisión del laboratorio, no un ajuste.

## Casos límite

- Ráfaga de 300 webhooks, reintentos y desorden: un `sent` tardío no pisa un `read` (encontrado y corregido).
- Hoja de catálogo con errores: no se aplica a medias.
- Restaurante con varias mesas por horario: la capacidad es por tipo de mesa.
- Granja de números: 60 contactos nuevos gastan 40 llamadas al modelo, no 60; un cliente de antes sigue atendido.
- El arnés adversarial llegaba en el mismo instante y lo frenaba la frontera: ahora llega cada 2 minutos, para medir
  las barreras del agente y no la frontera.
- Falsos positivos de las barreras («gracias a Dios», «pan»): frases normales deben pasar.
- Montos escritos con palabras («noventa y cinco»): la barrera de salida no los detecta (brecha del C3).
- Hora local con desfase fijo de −6 h: correcto para Veracruz, no para la frontera norte ni para otro país.
- Alta abandonada: la liga de un solo uso deja reintentar.
- (Enmienda del 2026-12-26) **Una persona escribe a dos clientes de la agencia**: lleva dos fichas que nunca se
  juntan (RF-137), aunque el teléfono sea el mismo.
- (Enmienda del 2026-12-26) **Alguien pide que lo olviden después de que su conversación se volvió caso**: el caso ya
  no lo identifica (RF-123), así que se queda; se borran su ficha y el texto que siga guardado.
- (Enmienda del 2026-12-26) **Una conversación que dura más de 30 días**: el texto de los mensajes viejos se borra y
  el bot sigue con la ficha.
- (Enmienda del 2026-12-26) **Un cambio que pasa todos los casos pero empeora las cifras reales**: se vuelve atrás
  (RF-121). Los casos no garantizan que el cambio mejore; garantizan que no rompe lo que ya cubrían.
- (Enmienda del 2026-12-26) **Un caso común parecido a una conversación ya borrada**: RF-126 solo compara contra lo
  guardado, que son los últimos 30 días. Antes, la confirmación es solo de la persona que lo escribe.
- (Enmienda del 2026-12-26) **Un traspaso a las 3 de la mañana**: quien escribe sabe a qué hora le contestan (RF-110).
- (Segunda enmienda del 2026-12-26) **El bot dice un precio equivocado ahora mismo**: se vuelve atrás o se frena ese
  tema al instante (RF-121 y RF-156), y la corrección se aprueba después con su tipo.
- (Segunda enmienda del 2026-12-26) **El cliente no contesta la confirmación de un precio**: se queda la versión
  activa, sin plazo que lo apruebe solo (RF-150).
- (Segunda enmienda del 2026-12-26) **Una agencia de una sola persona**: un cambio de comportamiento lo confirma el
  cliente (RF-154).
- (Segunda enmienda del 2026-12-26) **Un ajuste que esconde una promesa** («el envío es gratis» en una pregunta
  frecuente): RF-144 lo clasifica por lo que dice, no por dónde está; una promesa de precio o de envío es dato del
  negocio.
- (Enmienda del 2026-12-26) **El cliente deja de usar la app o Meta corta la coexistencia**: el bot se pausa como en
  una desconexión (RF-21). Cuándo corta Meta la coexistencia: no verificado.
- (Enmienda del 2026-12-26) **Meta restringe el número de un cliente por calidad**: pierde el canal entero, no solo el
  bot. Por eso el bot no envía nada que inicie el negocio salvo utilidad (RF-141).

## Impacto sobre terceros (control C4)

Sale del goal y de la AISIA **en borrador, sin firmar** (`tools/ventas-whatsapp/piloto/C4-AISIA-BORRADOR.md`). Para el
modo agencia hay AISIA firmada desde el 2026-12-28: `.claude/gobernanza/AISIA-ventas-whatsapp-agencia.md`. (Enmendado
el 2026-12-28; antes decía «No hay AISIA firmada de este sistema en `.claude/gobernanza/`».) El daño sobre el cliente
final no se autoriza con una firma (límite de C5): si falta la mitigación de cobro o de datos, se rediseña.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| Cliente final: su dinero | Cobro doble o con un monto que no cuadra | RF-53 a RF-57: confirma solo si el monto cuadra, sobre el umbral decide el dueño, idempotencia y conciliación. El agente nunca cobra por su cuenta |
| Cliente final: lo que le prometen | Precio viejo o inventado | RF-27 y RF-29: precio solo del catálogo, salida bloqueada si no lo respalda una herramienta; sincronización atómica |
| Cliente final: sus datos personales | Retención sin fin del historial y las conversaciones | Sin mitigar: la retención (P-07) está abierta. Tarjeta y claves no se guardan (RF-31); trazas sin datos personales (RF-77, RF-78) |
| Cliente final: sus datos hacia un proveedor de IA | Con el modelo real su texto sale a un tercero; no es reversible | No ocurre en el laboratorio (decisión 2). P-04: seudonimizar y contrato de no entrenamiento antes de encender el modelo real |
| Cliente final: atención | Silencio por presupuesto agotado o traspaso que nadie atiende | RF-25 y RF-35: nunca silencio, pasa al dueño. Sin aviso al dueño fuera de la app (abierto) |
| Cliente final: transparencia | No sabe que le contesta un agente | Saludo «Soy el asistente de…» y barrera de identidad; ver Dudas abiertas |
| Clientes del dueño anterior de un número | El negocio nuevo lee sus pedidos y direcciones | RF-88: cuarentena de 90 días, que no se firma ni se acorta por presupuesto |
| Dueño de la pyme | Número restringido por calidad; ROAS engañoso con tarifas estimadas; quedarse sin canal al irse | Pocos mensajes ricos, solo servicio y utilidad; RF-69 marca lo estimado; RF-87 y RF-95: su número y su WABA se van con él |
| Clientes de una pyme al tope de crédito | Se quedan sin respuesta por una regla automática | RF-94: se frena solo el marketing; cortar el servicio no es la política |

**Modo agencia (enmienda del 2026-12-26).** Las cuatro partes las marcó el laboratorio en la entrevista. La AISIA en
borrador se escribió para el modelo de una pyme: hay que rehacerla para el de la agencia, junto con el C3, antes del
primer cliente real. (2026-12-28: rehechas las dos y firmadas al fusionar su PR. La AISIA no autoriza conectar ningún
cliente real: pone ocho condiciones antes del gate del primer número.) La agencia es **encargada** de los datos de
cada cliente. Puede usarlos solo para lo que ese cliente le encarga: atender a quien le escribe.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| Quien escribe al negocio: lo que le contestan | Un precio, una cita o un horario equivocados, en nombre del negocio | RF-27 y RF-29 (precio solo del catálogo); RF-115 y RF-116 (revisión y corrección por cliente); RF-119 a RF-121 (ningún cambio sin pasar los casos ni sin aprobación, y vuelta atrás); RF-148 (los datos del negocio los confirma el cliente); RF-156 (un tema se frena al instante) |
| Quien escribe al negocio: su texto | Sale a un proveedor de IA; queda guardado; termina sirviendo a otro negocio o dentro de un modelo | RF-103 (compromiso de no entrenar) y RF-138 (sin su teléfono); RF-129 (texto, 30 días); RF-124 (sus casos no salen de su cliente); RF-125 a RF-127 (entre clientes y para afinar, solo casos sintéticos) |
| Quien escribe al negocio: su ficha | Que lo recuerden más de lo que espera o mezclando negocios | RF-131 y RF-132 (solo nombre, preferencias y último pedido o cita, sin datos sensibles ni de pago); RF-133 (6 meses sin escribir); RF-134 y RF-135 (olvido a pedido); RF-136 y RF-137 (una ficha por negocio); RF-102 (el aviso de privacidad la nombra) |
| Quien escribe al negocio: transparencia | No sabe que le contesta un bot | RF-139 (lo dice el primer mensaje) |
| Quien se queda esperando | El bot pasa la conversación y nadie la ve a tiempo | RF-109 (aviso fuera del chat); RF-111 (segundo aviso a los 15 min); RF-110 y RF-157 (fuera de horario, sabe cuándo le contestan, y sin horario declarado no hay bot); RF-82 (aviso antes de que cierre la ventana); RF-107 (con el bot en pausa, el cliente contesta desde su teléfono) |
| El cliente de la agencia | El bot habla en su nombre: una mala respuesta o una restricción de Meta le cuesta ventas; lo que el bot envía se cobra en su tarjeta | RF-119 a RF-121; RF-141 (sin mensajes que inicie el negocio salvo utilidad); RF-43 a RF-45 (frontera del número); RF-105 y RF-106 (aviso al 80 % del cupo y pausa sin reintentos); RF-140 (lo que envió y lo que le cobrará Meta, cada mes) |
| El cliente que deja la agencia | Quedarse sin su número, su cuenta o su historial | RF-97 y RF-95 (número, cuenta y portafolio son suyos y se quedan con él); RF-142 y RF-143 (le entrega sus fichas y cifras y borra lo demás con constancia) |

**Lo que ninguna firma autoriza.** Usar el texto real de las conversaciones entre clientes, o para afinar un modelo,
daña a personas que no firmaron nada: la gente que escribe a cada negocio. Tampoco lo cubre la firma del cliente,
que no puede consentir por sus propios clientes. Un modelo no puede olvidar a una persona que pide que la borren, y
puede repetir lo que aprendió a otra. Por eso no hay vía de registro de riesgo: el laboratorio aceptó el rediseño
(casos sintéticos escritos por una persona, RF-125 a RF-127), y el uso del texto real baja a «Fuera de alcance».

## Fuera de alcance

- Conectar un número real, una WABA real, un anuncio, un cobro o un evento real: exige C3 y C4 firmados y gate humano.
  (Enmienda del 2026-12-26: en el modo agencia, los números y las cuentas reales de cada cliente **entran** al
  alcance, y siguen exigiendo C3 y C4 rehechos para la agencia y firmados, y gate humano antes del primero.)
- Medir el agente con un LLM real (decisión 2 del laboratorio): el adaptador queda listo y dice «no medido».
- Las fases 4 y 5 (plataforma multi-pyme con panel autoservicio, multipaís, dominio fiscal, Marketing Messages, alta
  disponibilidad). N-01 y N-02 se construyeron contra el simulador, no contra Meta.
- Marketing masivo y plantillas de marketing: solo mensajes de servicio y de utilidad.
- Aplicar el esquema a una base real; usar Supabase o `service_role` en las superficies.
- Decidir P-01 a P-10 (BSP, custodia de tokens, procesador, proveedor de LLM, tarifa oficial, cupo, retención, pyme
  piloto, proveedor de números, paso a Solution Partner): quedan detrás de interfaces.
- Giros regulados (salud, finanzas, alcohol por chat) y TypeSafe (D-01, descartado).
- La puerta de salida de OpenWA: no está en `main`.
- (Enmienda del 2026-12-26) **Usar el texto real de las conversaciones entre clientes o para afinar un modelo**, ni
  siquiera con la firma del laboratorio o del cliente: ver «Lo que ninguna firma autoriza» en la sección C4.
- (Enmienda del 2026-12-26) **Una bandeja atendida por la agencia**: ningún traspaso va a la agencia (RF-108).
- (Enmienda del 2026-12-26) **Campañas y difusiones** en el modo agencia, por la misma razón que arriba y porque una
  restricción de Meta le apagaría al cliente su canal entero.
- (Enmienda del 2026-12-26) **El reporte de anuncios por cliente**: lo cubre Growth NOVA (spec 037), no esta enmienda.
- (Enmienda del 2026-12-26) **Clientes de giros regulados** (salud, finanzas, alcohol): tampoco en el modo agencia
  (RF-99).
- (Enmienda del 2026-12-26) **Que la agencia le pague a Meta por sus clientes**: las rutas Reseller y BSP ajeno. Cada
  cliente paga con su tarjeta (RF-98).
- (Enmienda del 2026-12-26) **Datos sensibles o de pago en la ficha** (RF-132).

## Criterios de finalización

- Las pruebas de `tools/ventas-whatsapp/pruebas/` en verde (98 el 2026-12-25), incluidas las que pide el goal: firma
  inválida, ráfagas, ventanas y costeo, adversarial 200, los traspasos, el eco del dueño, pedido → pago → estado con el
  pago duplicado, un Flow dinámico cifrado, `Purchase` una sola vez, la etiqueta orgánica, aislamiento y Agent Card.
- La tabla de compuertas del laboratorio con su naturaleza en cada cifra y 13 casos con su estado declarado (9 «pasa»,
  4 «no medido»: modelo real, latencia real, conversión real, ROAS real).
- El paquete del piloto en `tools/ventas-whatsapp/piloto/`: C3 y C4 en borrador, propuesta de CDC del routing, esquema
  validado en efímero, decisiones abiertas con recomendación y checklist de 13 pasos para el primer número.
- La aprobación del laboratorio de esta spec retroactiva, que es lo único que falta para darla por cerrada.
- (Enmienda del 2026-12-26) **El modo agencia, contra el simulador**:
  - RF-97 a RF-157, cada uno con su prueba en verde. (Enmendado el 2026-12-27; antes decía «RF-97 a RF-156».)
  - Dos clientes sintéticos de una agencia sintética, y un contacto que escribe a los dos.
  - Un recorrido de punta a punta: alta, conversación, traspaso al teléfono del cliente, corrección, caso, un cambio
    que pasa los casos y se enciende con aprobación, borrado a los 30 días con el reloj desplazado, olvido a pedido y
    salida del cliente con su constancia.
- (Enmienda del 2026-12-26) **Antes del primer cliente real**, fuera del código:
  - La verificación del negocio aprobada por Meta (enviada el 2026-12-25). (Hecho: Meta la aprobó, vista el
    2026-12-28.)
  - La revisión de la app con los dos permisos.
  - C3 y C4 rehechos para la agencia y firmados. (Hecho el 2026-12-28, al fusionar su PR.)
  - La custodia de los tokens resuelta (P-02). (Decidida el 2026-12-28 y construida contra el simulador; falta
    desplegarla.)
  - El modelo real medido, con su CDC del routing.
  - Un contrato de encargado y un texto para el aviso de privacidad del cliente.
  - El gate humano del primer número.
- (Enmienda del 2026-12-26) La aprobación del laboratorio de esta enmienda: hecha el 2026-12-26.

## Dudas abiertas

- Resuelta el 2026-12-28 para el modo agencia: el laboratorio firma el C3 y la AISIA rehechos para la agencia, al
  fusionar su PR, y no los de `piloto/`, que siguen en borrador para el vendedor de una pyme sola. La puerta de OpenWA
  no está en `main`. (Antes decía: «¿el laboratorio firma el C3 y la AISIA tal como están en `piloto/`, o los revisa
  antes con lo que añadió la puerta de OpenWA (OW-10: los mensajes salen al integrador)?».)
- [NECESITA ACLARACIÓN: la guarda de RF-5 lee una variable que se declara a mano, no la firma, y solo se dispara si el
  host termina en facebook.com: un BSP ajeno con otro dominio pasaría sin ella. ¿Se endurece antes del piloto?]
- Resuelta el 2026-12-28: el cifrado entra con P-02. El custodio cifra cada token en su compartimento, y contra Meta la
  app no arranca con tokens en el entorno. (Antes decía: «[NECESITA ACLARACIÓN: el goal pide los tokens "detrás de un
  almacén inyectado y cifrado"; lo construido es inyectado pero sin cifrar (bóveda en memoria; la app los lee del
  entorno). ¿El cifrado entra con P-02 o es requisito de aquí?]».)
- [NECESITA ACLARACIÓN: el goal pide el presupuesto «con la contabilidad de la casa»; el núcleo lleva su propia cuenta
  con la misma regla (costo nulo, nunca cero) y no usa el módulo de la casa. ¿Basta para el piloto?]
- Resuelta el 2026-12-27 (fase 0 del plan aprobado): el cupo de 1,000 respuestas de servicio gratis está en la página
  de precios de Meta, y el código lo marca verificado (P-06, RF-17). La primera factura lo confirma en los hechos.
- [NECESITA ACLARACIÓN: el goal pone el alta autoservicio con Embedded Signup en el horizonte, y N-01 y N-02 se
  construyeron el mismo día por decisión del laboratorio. ¿Se quedan en esta spec o van a una propia?]
- [NECESITA ACLARACIÓN: el goal nombra cuatro disparadores de traspaso; el código añade un quinto, «pide una
  persona» (RF-36). ¿Se aprueba como requisito?]
- [NECESITA ACLARACIÓN: el goal escribe `tenant_id` y la propuesta de esquema usa `inquilino_id`, contra el artículo 8
  de la constitución (identificadores en inglés). ¿Se renombra antes de aplicarla?]
- [NECESITA ACLARACIÓN: ¿el saludo «Soy el asistente de…» basta para que el cliente sepa que le contesta un agente
  automático, o hace falta decirlo explícito?]
- [NECESITA ACLARACIÓN: las capturas de Playwright que pide el goal salen a `.datos/`, fuera de git, y no hay copia en
  el repo. ¿Se guardan en algún sitio o basta con el guion que las regenera?]
- [NECESITA ACLARACIÓN: los límites de la frontera son ficticios; ¿con qué tráfico y en qué semana del piloto se
  calibran?]

**Del modo agencia (enmienda del 2026-12-26):**

- [NECESITA ACLARACIÓN: RF-109, ¿por qué canal se avisa al cliente de un traspaso: un mensaje a su número personal,
  un correo u otro? El aviso dentro de la misma app no basta, porque el chat se confunde con los demás.]
- [NECESITA ACLARACIÓN: RF-111, ¿15 minutos es el plazo correcto? (El 2026-12-27 se cerró la otra mitad de esta
  duda, la del horario: ver la siguiente.)]
- Resuelta el 2026-12-27 (el laboratorio, al revisar la fase 3): el horario no es opcional. Sin el horario de atención
  declarado, con su zona, el bot no enciende (RF-157). Antes la duda preguntaba también si el horario lo declara cada
  cliente al darse de alta.
- Resuelta el 2026-12-26 (segunda enmienda): quién aprueba un cambio del bot depende de su tipo, RF-144 a RF-156.
  Antes decía: «RF-120, ¿basta la aprobación de la agencia para encender un cambio del bot, o el cliente también
  aprueba, o solo se le avisa?».
- [NECESITA ACLARACIÓN: RF-126, ¿8 palabras seguidas es el umbral para rechazar un caso común parecido a una
  conversación real?]
- [NECESITA ACLARACIÓN: RF-134, ¿en qué plazo se cumple un pedido de olvido? La ley de datos personales da 20 días
  para responder.]
- [NECESITA ACLARACIÓN: RF-139 propone decirlo explícito en el primer mensaje. Si se aprueba, ¿cierra también la duda
  del saludo «Soy el asistente de…» para el laboratorio?]
- [NECESITA ACLARACIÓN: ¿el sistema factura al cliente el servicio de la agencia, como RF-96 hacía con el BSP, o ese
  cobro va por fuera? Va con el precio, que el laboratorio no ha fijado.]
- [NECESITA ACLARACIÓN: el primer cliente real y el indicador con que se mide el modo agencia (por ejemplo, la tasa de
  resolución sin traspaso o las ventas cerradas en el chat).]
- [NECESITA ACLARACIÓN: cómo clasifica Meta un bot acotado al negocio frente a su prohibición de asistentes de
  propósito general en México: no verificado.]
- Resuelta el 2026-12-26 (segunda enmienda), el mismo día en que la levantó el plan: el catálogo o el precio que sube
  el cliente es un dato del negocio confirmado por él. Pasa por sus casos y, si los pasa, entra sin esperar a nadie
  (RF-151 y RF-152).
