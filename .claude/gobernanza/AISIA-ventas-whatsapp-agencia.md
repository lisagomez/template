# AISIA — el vendedor con IA en WhatsApp en modo agencia: una agencia opera los bots de sus clientes

> Fecha: 2026-12-28 · Estado: **firmada** por lisagomez al fusionar el PR que la trae · Revisión: antes del primer
> cliente real; al encender el modelo real (y con él, el flujo de datos hacia su proveedor); al decidir el canal del
> aviso fuera del chat (RF-109); al abrir el A2A a un partner; al afinar un modelo con casos comunes; al sumar un giro;
> o tras un incidente.
>
> Plantilla: `.claude/gobernanza/plantillas/aisia.md`. Rehace para la agencia la de
> `tools/ventas-whatsapp/piloto/C4-AISIA-BORRADOR.md` (2026-09-30), que era del modelo de una pyme, y desarrolla la
> sección C4 de la spec 036: sus cuatro partes las marcó el laboratorio en la entrevista del 2026-12-26. Su C3 es el
> «Modelo de amenazas del modo agencia» del plan de la spec, firmado en el mismo PR. Firmar al fusionar vale para C3 y
> C4 desde el CDC del 2026-12-28 (GOBERNANZA §2).

## Alcance

El modo agencia construido contra el simulador en las fases 0 a 8 del plan aprobado, del #483 al PR de la fase 8. Una
agencia da de alta a cada cliente con su portafolio, su número y su tarjeta. Opera su bot, lo revisa, lo corrige y, si
el cliente se va, lo saca con una constancia. Todo lo medido es sintético: ninguna conversación real, ningún número
real, y el modelo de lenguaje simulado.

## 1. Partes afectadas

- **Quien escribe al negocio.** No es usuario del producto ni firmó nada. Le contesta un bot en nombre del negocio, su
  texto se guarda 30 días y su ficha hasta 6 meses. Puede escribirles a dos clientes de la misma agencia.
- **Quien se queda esperando** después de un traspaso: el bot calla y la conversación pasa al cliente.
- **El cliente de la agencia**, la pyme. El bot habla con su voz, lo que envía se cobra en su tarjeta, y una
  restricción de Meta le apaga su canal de ventas.
- **El cliente que deja la agencia**: necesita llevarse su número, su cuenta y su historial.
- **Terceros mencionados** en los mensajes: a quién va un pedido, un familiar.
- **Las personas de la agencia**: leen conversaciones de terceros, corrigen y aprueban, y cada acceso queda a su nombre.
- **La agencia**, que es el laboratorio: es encargada de los datos de cada cliente y responde ante él por lo que dijo
  el bot.

## 2. Daños posibles SIN atacante

| Daño | Cómo ocurre operando «bien» |
|---|---|
| **Respuesta equivocada en nombre del negocio** | El catálogo o el horario del cliente están viejos, o una corrección bien intencionada cambia una respuesta que estaba bien. |
| **Un ajuste que empeora el bot** | Lo aprueba quien lo escribió (RF-146) y pasa los casos, porque los casos no cubrían lo que rompió. |
| **El texto sale a un proveedor de IA** | Con el modelo real, lo que la persona escribe de sí misma (su nombre, su dirección) llega al proveedor. Hoy no ocurre: el modelo real está apagado. |
| **Guardar más de lo dicho** | El almacén borra el texto a los 30 días, pero un respaldo más largo lo conserva. |
| **La ficha recuerda de más o mezcla negocios** | Se guarda algo sensible, o la misma persona queda enlazada entre dos clientes. |
| **Texto real que sirve a otro cliente o a un modelo** | Un caso común o un caso del cliente lleva frases reales de una conversación. |
| **Un caso que todavía identifica a alguien** | El redactor no encuentra un apodo o una calle sin número, y la persona confirma sin mirar. |
| **Un traspaso que nadie ve a tiempo** | El aviso fuera del chat no llega o el cliente no lo mira, y quien escribió queda peor que sin bot. |
| **Opacidad** | Quien escribe no sabe que le contesta un bot. |
| **Gasto o restricción del canal del cliente** | Meta cobra en su tarjeta lo que envía el bot, o la gente lo percibe como spam y baja la calidad del número. |
| **Exposición ante la persona de la agencia** | Una persona asignada lee todo su cliente aunque no lo necesite, y nadie revisa todavía el registro de accesos. |
| **Salida mal entregada o sin prueba** | El archivo llega a quien no firmó el contrato, o se borra todo y no queda cómo probar qué se borró. |
| **Pausa que deja sin respuesta** | Meta deja de entregar por falta de pago y el bot calla. |

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad (con lo construido) | ¿Reversible? |
|---|---|---|---|
| Respuesta equivocada | Media | Media | Sí: vuelta atrás al instante, y el cliente honra o corrige |
| Ajuste que empeora | Media | Media-baja | Sí: vuelta atrás al instante |
| Texto al proveedor de IA | **Alta** | Nula hoy; cierta con el modelo real | **No**: el dato ya salió |
| Respaldo que guarda lo borrado | Alta | Alta sin política de respaldos (TAR-46) | Sí, al vencer el respaldo |
| Ficha de más o mezclada | Media-alta | Baja | Sí: olvido a pedido |
| Texto real a otro cliente o a un modelo | **Alta** | Baja: solo casos sintéticos, con filtro | **No**, dentro de un modelo |
| Caso que identifica | Media-alta | Baja-media | Sí: se borra el caso |
| Traspaso sin ver | Media | Media, hasta decidir el canal (RF-109) | Sí, pero la atención ya llegó tarde |
| Opacidad | Baja-media | Baja: lo dice el primer mensaje | Sí |
| Gasto o restricción del canal | Alta para el cliente | Baja-media | Parcial y lento |
| Exposición ante la persona | Media | Media | **No**: lo leído ya se leyó |
| Salida mal entregada | **Alta** | Baja | **No**, una vez entregada |
| Pausa sin respuesta | Media | Baja | Sí |

## 4. Mitigaciones

Construidas y probadas contra el simulador. Cada RF tiene su prueba, y `pruebas/agencia-cobertura.ts` lo vigila.
- **Lo que se contesta.**
  - El precio sale solo del catálogo, y la salida se bloquea si una herramienta no lo respalda (RF-27, RF-29).
  - Revisión y corrección, cliente por cliente (RF-115, RF-116).
  - Ningún cambio se enciende sin pasar todos los casos del cliente y los comunes (RF-119), ni sin la aprobación que
    pide su tipo (RF-120, RF-144 a RF-155). Los datos del negocio los confirma el cliente (RF-148 a RF-152).
  - Vuelta atrás al instante (RF-121). Un tema se frena al instante, también dicho con otras palabras (RF-156).
- **La espera.**
  - Sin horario declarado no hay bot (RF-157). Fuera de horario, el bot dice cuándo le contestan (RF-110).
  - El traspaso va al cliente y nunca a la agencia (RF-108). Lleva un aviso fuera del chat (RF-109), un segundo aviso
    a los 15 minutos (RF-111) y otro antes de que cierre la ventana (RF-82).
- **Los datos de quien escribe.**
  - El texto dura 30 días (RF-129); después quedan solo cifras (RF-130).
  - La ficha es mínima, sin datos sensibles ni de pago, y se borra a los 6 meses sin escribir (RF-131 a RF-133).
  - Olvido a pedido, confirmado al cliente (RF-134, RF-135).
  - Una ficha por negocio, sin enlazarlas, con un seudónimo distinto en cada cliente (RF-136, RF-137).
  - El teléfono no va al proveedor de IA (RF-138). Sin el compromiso de no entrenar registrado, ningún bot se enciende
    con el modelo real (RF-103).
- **Los casos.**
  - Un caso de una conversación sale desidentificado y con confirmación humana, uno por uno (RF-122, RF-123), y se
    queda en su cliente (RF-124).
  - El caso común es sintético y lo escribe una persona. Se filtra contra 8 palabras seguidas de lo guardado (RF-125,
    RF-126).
  - Afinar un modelo, solo con casos comunes (RF-127). Los casos corren sin enviar nada (RF-128).
- **Transparencia.** El primer mensaje dice que contesta un asistente automático (RF-139). Sin un aviso de privacidad
  del cliente que nombre al asistente con IA, la revisión de la agencia y la ficha, el bot no se enciende (RF-102).
- **El canal del cliente.**
  - Del negocio, solo utilidad atada a un pedido o una cita (RF-141). La frontera del número frena las ráfagas.
  - Aviso al 80 % del cupo; si Meta deja de entregar, pausa sin reintentos y aviso para que conteste desde su
    teléfono (RF-105 a RF-107).
  - Cada mes, el informe de lo enviado y lo que cobrará Meta, con lo no verificado marcado y los ajustes encendidos
    (RF-140, RF-147).
- **Las personas de la agencia.** Ven solo a los clientes que tienen asignados, y lo demás responde «no existe»
  (RF-112, RF-113). Cada apertura queda a su nombre en la cadena del cliente (RF-114).
- **La salida.** El número, la cuenta y el portafolio son del cliente (RF-97, RF-95). Recibe un archivo con sus
  fichas y sus cifras, con su huella. El borrado deja una constancia firmada, sin datos personales (RF-142, RF-143), y
  la baja le avisa al cliente.
- **El alta.** Sin el contrato de encargado firmado no hay bot (RF-101). Los giros regulados quedan fuera (RF-99).

**La vía del afectado.** Quien escribe puede pedir una persona, que es un traspaso, o pedir que lo olviden (RF-134).
El cliente recibe cada mes lo que envió el bot y los ajustes encendidos, y puede pedir su salida.

## Lo que ninguna firma autoriza

Estos daños recaen sobre gente que no firmó nada, la que escribe a cada negocio (límite de C5). No hay vía de registro
de riesgo: se rediseñó o no se hace.
- **Usar el texto real de las conversaciones entre clientes o para afinar un modelo.** Tampoco lo cubre la firma del
  cliente, que no puede consentir por sus propios clientes. Un modelo no puede olvidar a quien pide que lo borren. El
  rediseño ya está: casos sintéticos escritos por una persona (RF-125 a RF-127).
- **Encender el modelo real sin el compromiso de no entrenar, o mandándole el teléfono** (RF-103, RF-138).
- **Cortar la atención como política**: un traspaso nunca va a la agencia ni se queda sin aviso.

## 5. Decisión

**Mitigar, contra el simulador.** Con esta firma el laboratorio aprueba la evaluación y sus mitigaciones. **No
autoriza conectar el número de ningún cliente real.** Antes hace falta cada condición de abajo, con su evidencia, y
el gate humano del primer número:
1. La verificación del negocio aprobada por Meta y la revisión de la app con sus dos permisos.
2. La bóveda de los tokens, con la llave de los seudónimos dentro (P-02, TAR-29).
3. El CDC del routing con `ventas-v2` y la corrida real del arnés (TAR-28). Antes de encender el modelo real, esta
   AISIA se revisa por el flujo de datos: proveedor, región y compromiso de no entrenar.
4. Los respaldos con 30 días o menos, o sin el texto (TAR-46).
5. Quién revisa el registro de accesos y cada cuánto (TAR-47).
6. El contrato de encargado y el aviso de privacidad del cliente, revisados contra la ley de datos personales.
7. El canal del aviso fuera del chat (RF-109) y los 15 minutos de RF-111, decididos.
8. Los límites de la frontera del número, calibrados (TAR-32).

Firmada por: **lisagomez** (el laboratorio), al fusionar el PR  Rol: responsable del proyecto  Fecha: la de la fusión
