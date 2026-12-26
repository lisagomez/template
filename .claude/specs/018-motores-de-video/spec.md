# Spec 018 — Prueba comparativa de motores de video para el generador de tomas

> **Origen**: conversación del 2026-11-18 sobre el producto de medios (videos propios de la empresa,
> monetizados en YouTube y producidos con agentes A2A). Entrevista con `/spec-generator` el mismo día:
> seis respuestas del laboratorio, citadas donde deciden algo.
>
> Esta spec cierra el **QUÉ** de la prueba. La GPU exacta, el modelo de referencia exacto, cómo se
> ejecutan los motores y cómo se hacen los fotogramas clave van en el plan.
>
> **Estado: en construcción (2026-12-25). La corrida se detuvo incompleta el 2026-11-29 por RF-35 y falta el tramo
> D.** La construye el goal `docs/goals/motores-de-video.md` (cuatro tramos) con el PRP-019
> (`.claude/PRPs/PRP-019-prueba-de-motores-de-video.md`), que el laboratorio aprobó con el plan en el gate 1 el
> 2026-11-26 (`tareas.md`, TAR-7). El código, `tools/banco-video` 0.1.0 y `tools/trio` 0.2.0, vive en la rama
> `prod_video_a2a` (último commit `ecae8f28`, del 2026-11-30) y **no está en `main`**: `main` tiene el trío en 0.1.0 y
> no tiene el banco. A `main` solo entraron los documentos, con el #375 (2026-11-28) y el #395 (2026-12-02). La
> evidencia está en `tareas.md` (TAR-8 a TAR-15), en `mapa-corrida.md` y en los datos locales de la corrida
> (`~/.banco-video/corrida/`).
>
> **Lo que se midió**, en la corrida del 2026-11-28 23:39Z al 2026-11-29 01:02Z, con una H100 PCIe en Secure a
> 2.89 USD/h. Solo se completó la escena e01-h, con sus tres tomas válidas:
> - Wan 2.2: 2338 s de generación, 46.0 min de pared, 66.9 GB y 1.9450 USD a tarifa;
> - LTX-2.5: 23 s, 7.6 min con su primera carga, 45.0 GB y 0.1824 USD;
> - Seedance, la referencia: 39 s y 0.10296 USD, del registro de AI Gateway.
>
> Al cerrar e01-h, el corte temprano proyectó 25.37 USD y 8.1 h de pod para las 10 horizontales. La prueba quedó
> **incompleta y sin recomendación** (RF-35). El gasto para el tope fue de **4.9643 de 25 USD**: son 31 asientos de
> `gasto.jsonl`, ninguno sin costo, sumados de nuevo el 2026-12-25.
>
> **Lo que falta**: la comprobación de limpieza a las 24 h (TAR-14), la calificación a ciegas (las tres filas de
> `paquete-ciego/plantilla.csv` siguen vacías el 2026-12-25), todo el tramo D y llevar el código a `main`. El
> 2026-11-29 el laboratorio escribió: «los videos están bien, pero no creo que sea la estrategia para hacer videos para
> youtube, sería muy costoso». La cita está en la nota `project/banco-de-video.md` de la rama `prod_video_a2a`. Qué se
> hace con la 018 sigue en «Dudas abiertas».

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

  > **En la corrida (2026-11-28 y 2026-11-29)**, RF-8 no se cumple en la resolución. Se declara «no igual
  > resolución», sin recortar ni escalar, según la D-1 del plan, que el laboratorio amplió el 2026-11-28 a la
  > referencia. Wan dio 1280x720; LTX-2.5, 1280x704, porque su pipeline rechazó 720 («not divisible by 64»); y Seedance
  > a «720p», 1248x704. RF-7 se cumplió con un solo pod: los dos abiertos corrieron en la misma H100 PCIe. Era la
  > primera alternativa firmada, porque la H100 NVL del plan no tenía existencias en Secure (C-GPU, `mapa-corrida.md`).
  > RF-9 no hizo falta: Seedance admitió el fotograma. Para RF-10, los 38 archivos de pesos dieron la huella que publica
  > Hugging Face (TAR-11).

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

  > **Un corte más, validado por el laboratorio el 2026-11-28** (C-Corte, `mapa-corrida.md`). Al cerrar la primera
  > escena, la corrida proyecta con lo medido si las 10 horizontales caben en el tope y en la vida del pod (8 h,
  > C-Vida, del C3 del PRP-019). Si no caben, cierra la toma siguiente como «tope» y entrega lo medido como incompleto
  > (RF-35). El mapa lo llama «una regla nueva, que protege lo mismo que RF-22». Así se detuvo la corrida el
  > 2026-11-29 (TAR-13). La regla sellada no se tocó.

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

> **Al 2026-12-25**, de estos criterios:
> - el primero se cumple en su segunda forma: la prueba se detuvo por el tope con lo medido de e01-h;
> - la GPU está apagada, y el 2026-11-29 a las 01:02Z el inventario dio 0 pods y 0 volúmenes. Falta la comprobación
>   de las 24 h (TAR-14);
> - el gasto para el tope está registrado (4.9643 USD), pero no se ha conciliado con la facturación de RunPod, que
>   llegaba atrasada (tramo D);
> - la evaluación a ciegas no está hecha y el informe de RF-36, con su marca de incompleto, no existe.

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

> **Las cinco de arriba se resolvieron en el plan y en la corrida** (2026-11-21 a 2026-11-29):
> - la referencia es `bytedance/seedance-1-pro-fast` en Workers AI, que admite el fotograma (`plan.md`; sonda de
>   TAR-13);
> - la GPU fue la H100 PCIe en Secure (C-GPU). La región del pod no consta (abajo);
> - los fotogramas los hizo `@cf/leonardo/lucid-origin` y contaron para el tope (TAR-8 y TAR-9);
> - las tres llaves estaban el 2026-11-28 (TAR-7);
> - los 25 USD no alcanzan con Wan en la H100 PCIe: lo midió la primera escena (arriba).

- [NECESITA ACLARACIÓN: ¿la 018 se cierra como incompleta, se vuelve a firmar el tope (unos 32 USD) o se abarata
  Wan? Son las tres salidas que lista la nota `project/banco-de-video.md` de la rama `prod_video_a2a` (2026-11-30). Al
  2026-12-25 no consta ninguna decisión del laboratorio.]
- [NECESITA ACLARACIÓN: ¿corrió la comprobación de limpieza a las 24 h, y se repitió `concilia --gasto` cuando la
  facturación de RunPod se puso al día? `tareas.md` acaba el 2026-11-29 y ningún archivo de `~/.banco-video/corrida/`
  cambió después.]
- [NECESITA ACLARACIÓN: la región del pod de la corrida no consta en `tareas.md` ni en los datos locales
  (`estado/pod.json` y el log de la corrida), y el plan pedía registrarla.]
- [NECESITA ACLARACIÓN: ¿el código de `prod_video_a2a` entra a `main`, y cuándo? La nota de la rama pedía antes del
  PR un merge de `main` y un `validate` completo.]
- [NECESITA ACLARACIÓN: ¿se borró el token de Hugging Face, como recomienda TAR-7?]
