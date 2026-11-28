# Spec 018 — Prueba comparativa de motores de video para el generador de tomas

> **Origen**: conversación del 2026-11-18 sobre el producto de medios (videos propios de la empresa,
> monetizados en YouTube y producidos con agentes A2A). Entrevista con `/spec-generator` el mismo día:
> seis respuestas del laboratorio, citadas donde deciden algo.
>
> Esta spec cierra el **QUÉ** de la prueba. La GPU exacta, el modelo de referencia exacto, cómo se
> ejecutan los motores y cómo se hacen los fotogramas clave van en el plan.

## Contexto y objetivo

El producto de medios necesita un **generador de tomas**: el agente que convierte cada escena de un
guion en un clip de video. Hay dos candidatos de pesos abiertos cuya licencia permite el uso comercial a
una empresa nueva: **Wan 2.2** (Apache 2.0) y **LTX-2.5** (licencia comunitaria, gratis por debajo de
10 millones de USD de ingresos al año). Correrían en una GPU rentada en **RunPod Secure Cloud**. Como vara
profesional, se usa **un modelo cerrado del catálogo de Workers AI**: Cloudflare ya es proveedor del
laboratorio.

Hoy no hay nada medido: no se sabe cuántos minutos de GPU cuesta un clip, cuánto sale un minuto de video
terminado ni cuánto les falta a los abiertos frente a uno cerrado. La constitución lo dice: sin medición,
«desconocido». Esta prueba hace la medición en igualdad de condiciones, con un tope de **25 USD**, y
decide con una **regla escrita antes de ver los resultados**.

## Usuarios / actores

- **El laboratorio**: aprueba las escenas, es **el único evaluador** a ciegas (decisión del 2026-11-18) y
  decide si se adopta un motor.
- **El agente que corre la prueba**: prepara, ejecuta y mide. No evalúa ni decide.
- **RunPod Secure Cloud** y **Cloudflare Workers AI** (y el proveedor detrás del modelo de referencia, si
  Workers AI lo pasa a un tercero): reciben solo las escenas aprobadas y sus fotogramas clave.
- **Terceros**: ninguno. Se razona en «Impacto sobre terceros».

## Historias de usuario

- H1: Como laboratorio quiero calificar los clips sin saber qué motor hizo cada uno, para que la marca no
  decida por mí.
- H2: Como laboratorio quiero el costo y el tiempo de GPU por minuto terminado de cada motor, medidos en la
  misma GPU, para decidir después si rentar o comprar.
- H3: Como laboratorio quiero que la prueba se detenga antes de pasar de 25 USD, para no gastar de más.
- H4: Como laboratorio quiero que la recomendación salga de una regla fijada antes de ver los clips, para no
  acomodarla al resultado.
- H5: Como laboratorio quiero que cada clip quede registrado con lo necesario para repetirlo, para comparar
  más adelante con otra versión de un motor.

## Requisitos funcionales (criterios de aceptación en EARS)

### Escenas

- RF-1: EL SISTEMA usará un conjunto fijo de 10 escenas sintéticas, cada una con su descripción, su duración
  objetivo de 5 segundos y su fotograma clave.
- RF-2: EL SISTEMA declarará, por cada escena, que no contiene personas reales, marcas, lugares
  identificables ni voces de terceros.
- RF-3: EL SISTEMA no enviará ninguna escena a un motor hasta que el laboratorio apruebe por escrito la lista
  completa de escenas.
- RF-4: EL SISTEMA generará las 10 escenas en formato horizontal 16:9 a 1280×720.
- RF-5: EL SISTEMA generará también en formato vertical 9:16, a 720×1280, 3 de esas escenas, elegidas en la
  lista aprobada antes de correr nada.

### Igualdad de condiciones

- RF-6: EL SISTEMA solo incluirá motores cuya licencia permita el uso comercial a una empresa con menos de 10
  millones de USD de ingresos al año, y registrará esa licencia en el informe.
- RF-7: EL SISTEMA correrá los dos motores abiertos en el mismo tipo de GPU de RunPod Secure Cloud.
- RF-8: EL SISTEMA dará a los tres motores las mismas escenas, los mismos fotogramas clave, la misma duración
  objetivo y la misma resolución de salida.
- RF-9: DONDE el modelo de referencia no admita fotograma clave, EL SISTEMA generará su clip desde la
  descripción y lo marcará en el informe como «sin fotograma clave».
- RF-10: EL SISTEMA registrará la versión exacta de cada motor, la del programa que lo ejecuta y la huella
  SHA-256 de cada archivo de pesos.
- RF-11: EL SISTEMA registrará, por cada clip, la escena, el motor, la semilla y los parámetros con que se
  generó.
- RF-12: EL SISTEMA generará las escenas en orden, con los tres motores por escena antes de pasar a la
  siguiente.

### Medición

- RF-13: EL SISTEMA registrará, por cada clip de un motor abierto, los segundos de GPU, el costo en USD y la
  memoria de GPU máxima usada.
- RF-14: EL SISTEMA registrará, por cada clip de la referencia, el tiempo de espera y el costo que cobra el
  proveedor.
- RF-15: SI el proveedor no informa el costo de un clip, ENTONCES EL SISTEMA lo registrará como desconocido,
  nunca como cero.
- RF-16: SI un clip falla (error, sin salida, o una duración que se aparta más del 10 % de la pedida),
  ENTONCES EL SISTEMA lo registrará como fallido con su costo.
- RF-17: CUANDO un clip falle, EL SISTEMA lo reintentará una sola vez, con una semilla nueva registrada.
- RF-18: EL SISTEMA calculará, por motor, el costo y el tiempo de GPU por minuto de video terminado,
  dividiendo el total gastado (fallidos incluidos) entre el total de minutos de clips válidos.
- RF-19: EL SISTEMA informará, por motor, la proporción de clips fallidos sobre los intentados.

### Tope de gasto

- RF-20: EL SISTEMA actualizará el gasto acumulado de la prueba (GPU, almacenamiento y referencia) después de
  cada clip.
- RF-21: CUANDO el gasto acumulado llegue a 20 USD (80 % del tope), EL SISTEMA avisará al laboratorio.
- RF-22: SI el siguiente clip haría pasar el gasto de 25 USD, según el costo medido del clip anterior del
  mismo motor, ENTONCES EL SISTEMA se detendrá antes de generarlo.
- RF-23: MIENTRAS una GPU rentada esté encendida sin un clip en curso, EL SISTEMA la apagará a los 10 minutos.
- RF-24: CUANDO la prueba termine o se detenga, EL SISTEMA apagará la GPU y borrará de RunPod los pesos y los
  clips.

### Evaluación a ciegas

- RF-25: EL SISTEMA retirará el audio de todos los clips antes de presentarlos al evaluador.
- RF-26: EL SISTEMA presentará cada clip con un código aleatorio que no revela su motor.
- RF-27: EL SISTEMA presentará en orden aleatorio los clips de una misma escena.
- RF-28: EL SISTEMA guardará la correspondencia entre códigos y motores fuera de lo que ve el evaluador.
- RF-29: EL SISTEMA pedirá por cada clip una calificación de 1 a 5 en fidelidad a la escena, coherencia del
  movimiento, ausencia de deformaciones y calidad de imagen.
- RF-30: EL SISTEMA pedirá por cada clip un sí o un no a «lo publicaría tal cual».
- RF-31: SI falta una calificación, ENTONCES EL SISTEMA no revelará la correspondencia entre códigos y motores.
- RF-32: CUANDO la evaluación esté completa, EL SISTEMA revelará la correspondencia y calculará la
  calificación de cada motor como el promedio de los cuatro criterios numéricos sobre todos sus clips.

### Recomendación

- RF-33: EL SISTEMA recomendará adoptar el motor abierto mejor calificado si su calificación queda a 1 punto o
  menos de la de la referencia y su costo por minuto terminado es menor (regla del laboratorio, 2026-11-18).
- RF-34: SI ningún motor abierto cumple la regla, ENTONCES EL SISTEMA recomendará no adoptar ninguno e
  informará la distancia de cada uno a la referencia.
- RF-35: SI la prueba se detuvo por el tope antes de completar las 10 escenas horizontales, ENTONCES EL
  SISTEMA no emitirá recomendación y entregará las cifras medidas, marcadas como incompletas.
- RF-36: EL SISTEMA entregará un informe con, por motor, la calificación, la distancia a la referencia, el
  costo y el tiempo por minuto terminado, la proporción de fallidos, la memoria máxima y la licencia.
- RF-37: EL SISTEMA no adoptará, instalará ni configurará ningún motor en el generador de tomas.

### Perímetro

- RF-38: EL SISTEMA enviará a RunPod y al proveedor de referencia solo las escenas aprobadas y sus
  fotogramas clave.
- RF-39: SI la GPU elegida solo está disponible en Community Cloud, ENTONCES EL SISTEMA no la usará e
  informará al laboratorio.
- RF-40: EL SISTEMA no publicará ningún clip en ninguna red social ni plataforma.

## Requisitos no funcionales

- **Secretos**: las llaves de RunPod y de Cloudflare nunca se muestran en pantalla ni quedan en un registro;
  su presencia se confirma enmascarada (presente o ausente, y el largo).
- **Repetible**: con el registro de RF-10 y RF-11, otra persona puede volver a generar cualquier clip en las
  mismas condiciones. No se promete el mismo archivo byte a byte, porque una GPU no lo garantiza.
- **Honesto sobre su alcance**: el informe dice que la evaluación es de una sola persona (decisión del
  2026-11-18) y no la presenta como consenso.
- **Idioma**: el informe y la plantilla de evaluación, en español.

## Casos límite

- **Un motor no cabe en la GPU elegida**: se reporta como «no cabe» con la memoria medida. No se cambia de GPU
  a mitad de la prueba, porque rompería la igualdad de condiciones de RF-7.
- **La referencia rechaza una escena por su moderación**: se registra como fallida, con el motivo que dé el
  proveedor, y cuenta para RF-16 y RF-17.
- **Un clip lleva una marca de agua que delata a su motor**: se presenta sin alterarlo, y el informe dice que
  esa escena no fue ciega.
- **Se cae la GPU o la conexión a mitad de un clip**: la prueba sigue desde el último clip completo, y el costo
  del intento perdido cuenta en RF-18 y RF-20.
- **Los motores entregan distinta cantidad de cuadros por segundo**: se presentan como salieron, sin
  convertirlos, y el informe registra los cuadros por segundo de cada uno.
- **El tope llega a media escena**: la escena queda incompleta y no entra en la calificación (RF-12 hace que
  lo medido hasta ahí sea comparable).
- **El precio de RunPod cambia durante la prueba**: el costo sale de lo que de verdad se cobró, no de la
  tarifa al empezar.

## Impacto sobre terceros (control C4)

**Con la prueba funcionando bien, no daña a nadie fuera del laboratorio.** El laboratorio lo decidió el
2026-11-18: la meta final del producto es publicar en redes sociales, pero **no se usarán personas, marcas,
lugares ni voces de terceros**. Las escenas son sintéticas (RF-2) y requieren aprobación antes de salir
(RF-3). Además, esta prueba no publica nada (RF-40).

**Lo que sale del perímetro**: las escenas aprobadas y sus fotogramas clave, hacia RunPod Secure Cloud y
hacia Cloudflare, más el proveedor detrás del modelo de referencia si Workers AI lo pasa a un tercero. Todo
es material sintético y propio del laboratorio. La regla del repo «pesos abiertos no es alojado por ti» se
cumple al declararlo aquí y al usar solo Secure Cloud (RF-39).

**Lo que esta spec no cubre y alguien tendrá que cubrir**: la publicación en redes sociales. Cuando llegue,
irá con su propia spec y con la AISIA del producto de medios. Ahí entran el aviso de contenido sintético de
YouTube y sus reglas de originalidad.

## Fuera de alcance

- Publicar o subir cualquier clip a YouTube u otra plataforma.
- Personas reales, marcas, lugares identificables, voces de terceros y clonación de voz.
- Evaluar el audio, la voz, la música o los subtítulos: los motores se comparan solo en imagen (RF-25).
- Escalar la resolución, interpolar cuadros, editar o ensamblar el video final.
- Adoptar el motor ganador o integrarlo al generador de tomas: cambiar el motor del agente es un CDC, con su
  propio plan.
- Comprar una GPU o decidir entre rentar y comprar: el informe da las cifras para esa decisión.
- Otros motores, como HunyuanVideo o ArtCraft: pueden ir en otra corrida con esta misma spec.
- Más de un evaluador.
- Ajustar los motores con entrenamiento propio (LoRA).

## Criterios de finalización

- Las 13 tomas por motor (10 horizontales y 3 verticales) están generadas, o la prueba se detuvo por el tope
  con lo medido hasta ahí.
- La evaluación a ciegas está completa y la correspondencia se reveló después.
- El informe de RF-36 está entregado con la recomendación de RF-33 o RF-34, o con la marca de incompleto de
  RF-35.
- La GPU está apagada, los pesos y los clips están borrados de RunPod, y el gasto final está registrado. Si
  pasó de 25 USD, el informe dice por cuánto y por qué.
- `npm run verifica:specs` está en verde.

## Dudas abiertas

- [NECESITA ACLARACIÓN] ¿Qué modelo exacto del catálogo de Workers AI es la referencia y si admite fotograma
  clave? Se decide en el plan, viendo el catálogo y el precio por clip ese día.
- [NECESITA ACLARACIÓN] ¿Qué GPU y qué región de RunPod Secure Cloud? El plan elige la GPU con margen de
  memoria para los dos motores (LTX-2.5 pide 32 GB), y la región por disponibilidad.
- [NECESITA ACLARACIÓN] ¿Quién hace los fotogramas clave? Si salen de un modelo de imagen en la misma GPU,
  ese costo cuenta para el tope.
- [NECESITA ACLARACIÓN] ¿Existen la cuenta de RunPod del laboratorio, con saldo, y el token de Workers AI?
  Las llaves se pasan por terminal, nunca por el chat.
- [NECESITA ACLARACIÓN] ¿Alcanzan 25 USD para las 39 tomas? No está medido: la primera escena da el costo real
  por toma, y RF-22 detiene la prueba antes de pasarse.
