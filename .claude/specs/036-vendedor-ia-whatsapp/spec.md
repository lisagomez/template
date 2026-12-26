# Spec 036 — Vendedor con IA en WhatsApp para pymes (fases 0 a 3, en el laboratorio)

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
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

## Usuarios / actores

- **Cliente final de la pyme**: escribe al negocio y le contesta el agente. No es usuario del producto y no firmó
  nada; sus datos, sus pedidos y su dinero son de un tercero.
- **Dueño de la pyme**: atiende en su bandeja lo que el agente le pasa y lee su tablero. El agente habla con su voz.
- **Quien opera la plataforma** (el laboratorio): da de alta pymes, administra el pool de números y factura el mes.
- **Agencia o partner por A2A**: lee solo lo que su token permite (el reporte agregado de ROAS).
- **Contrapartes simuladas**: Meta (Cloud API, Conversions API, Embedded Signup, Administrador de anuncios) y el
  procesador de pagos. En el laboratorio ninguna es real.
- **Agente de la fábrica**: construye, prueba y prepara el paquete del piloto; no firma nada.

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
- RF-15: CUANDO el negocio conteste un anuncio Click-to-WhatsApp antes de 24 h, EL SISTEMA abrirá la ventana de 72 h
  en la que todos los mensajes son gratis.
- RF-16: SI el anuncio se contesta después de 24 h, ENTONCES EL SISTEMA no abrirá la ventana gratuita.
- RF-17: EL SISTEMA costeará cada mensaje con las reglas de precios del 1/oct/2026, con el cupo mensual de respuestas
  de servicio gratis por número marcado como no verificado.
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
- RF-81: EL SISTEMA dirá por conversación cuánto queda de las ventanas de 24 h y de 72 h y cuánto costaría el
  siguiente mensaje.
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
- RF-90: CUANDO una pyme complete el Embedded Signup, EL SISTEMA canjeará el código en sus 30 s de servidor a servidor.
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

## Requisitos no funcionales

- **Medido en el laboratorio** (`piloto/REPORTE.md` y README de la herramienta, WSL2, sin modelo real ni red de Meta):
  acuse del webhook en proceso por debajo de 1 s en una ráfaga de 300; por HTTP, p95 6,2 ms; procesamiento propio por
  mensaje p95 2,3 ms y máximo 48 ms. Memoria: no medido. Primera respuesta con Meta y modelo reales: no medido.
- **Optimización** (A/B del mismo día con cola larga, 2026-09-30): −86,4 % de tokens y −85,8 % de llamadas al modelo,
  con la misma resolución (93,3 %) y conversión (64,7 %), ambas simuladas.
- **Ninguna cifra finge ser real**: cada métrica lleva su naturaleza (medida, simulada, no medido) y la tarifa de México
  y el cupo de servicio gratis van como no verificados.
- **Límites ficticios** hasta el piloto: 20 mensajes en 10 min por contacto, 40 contactos nuevos y 400 mensajes por
  hora por número, ajustables por pyme.
- **Sin dependencias en el núcleo**; el SDK de A2A, pineado y opcional (spec 005). Todo pineado: `latest` se rechaza.
- **Idioma**: mensajes al cliente y documentación en español de México.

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

## Impacto sobre terceros (control C4)

Sale del goal y de la AISIA **en borrador, sin firmar** (`tools/ventas-whatsapp/piloto/C4-AISIA-BORRADOR.md`). No hay
AISIA firmada de este sistema en `.claude/gobernanza/`. El daño sobre el cliente final no se autoriza con una firma
(límite de C5): si falta la mitigación de cobro o de datos, se rediseña.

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

## Fuera de alcance

- Conectar un número real, una WABA real, un anuncio, un cobro o un evento real: exige C3 y C4 firmados y gate humano.
- Medir el agente con un LLM real (decisión 2 del laboratorio): el adaptador queda listo y dice «no medido».
- Las fases 4 y 5 (plataforma multi-pyme con panel autoservicio, multipaís, dominio fiscal, Marketing Messages, alta
  disponibilidad). N-01 y N-02 se construyeron contra el simulador, no contra Meta.
- Marketing masivo y plantillas de marketing: solo mensajes de servicio y de utilidad.
- Aplicar el esquema a una base real; usar Supabase o `service_role` en las superficies.
- Decidir P-01 a P-10 (BSP, custodia de tokens, procesador, proveedor de LLM, tarifa oficial, cupo, retención, pyme
  piloto, proveedor de números, paso a Solution Partner): quedan detrás de interfaces.
- Giros regulados (salud, finanzas, alcohol por chat) y TypeSafe (D-01, descartado).
- La puerta de salida de OpenWA: no está en `main`.

## Criterios de finalización

- Las pruebas de `tools/ventas-whatsapp/pruebas/` en verde (98 el 2026-12-25), incluidas las que pide el goal: firma
  inválida, ráfagas, ventanas y costeo, adversarial 200, los traspasos, el eco del dueño, pedido → pago → estado con el
  pago duplicado, un Flow dinámico cifrado, `Purchase` una sola vez, la etiqueta orgánica, aislamiento y Agent Card.
- La tabla de compuertas del laboratorio con su naturaleza en cada cifra y 13 casos con su estado declarado (9 «pasa»,
  4 «no medido»: modelo real, latencia real, conversión real, ROAS real).
- El paquete del piloto en `tools/ventas-whatsapp/piloto/`: C3 y C4 en borrador, propuesta de CDC del routing, esquema
  validado en efímero, decisiones abiertas con recomendación y checklist de 13 pasos para el primer número.
- La aprobación del laboratorio de esta spec retroactiva, que es lo único que falta para darla por cerrada.

## Dudas abiertas

- [NECESITA ACLARACIÓN: ¿el laboratorio firma el C3 y la AISIA tal como están en `piloto/`, o los revisa antes con lo
  que añadió la puerta de OpenWA (OW-10: los mensajes salen al integrador)?]
- [NECESITA ACLARACIÓN: la guarda de RF-5 lee una variable que se declara a mano, no la firma, y solo se dispara si el
  host termina en facebook.com: un BSP ajeno con otro dominio pasaría sin ella. ¿Se endurece antes del piloto?]
- [NECESITA ACLARACIÓN: el goal pide los tokens «detrás de un almacén inyectado y cifrado»; lo construido es inyectado
  pero sin cifrar (bóveda en memoria; la app los lee del entorno). ¿El cifrado entra con P-02 o es requisito de aquí?]
- [NECESITA ACLARACIÓN: el goal pide el presupuesto «con la contabilidad de la casa»; el núcleo lleva su propia cuenta
  con la misma regla (costo nulo, nunca cero) y no usa el módulo de la casa. ¿Basta para el piloto?]
- [NECESITA ACLARACIÓN: el goal da por hecho el cupo de 1,000 respuestas de servicio gratis; el código lo marca no
  verificado (P-06). ¿Se confirma en la primera factura, como propone el reporte?]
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
