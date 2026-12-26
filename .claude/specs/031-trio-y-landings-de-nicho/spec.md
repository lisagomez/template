# Spec 031 — El trío en el template y las landings de nicho a conversión

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
>
> Registra el QUÉ del goal `docs/goals/landing-nicho.md` (compilado el 2026-11-05; topología en
> `docs/goals/landing-nicho-grafo.json`), que se construyó sin spec propia. Su corrida 1 se hizo el 2026-11-05 en la rama
> `landing/trio-nicho` (`558f2648`, `4272ca5a`, `229bd4a2`, `6c7da252`, `427ebaca`) y entró a `main` con el PR #300 el
> 2026-11-11, junto con el editor del PRP-014 que se construyó encima. Ahí se detuvo: la corrida 2 no se empezó y la
> nota de la parada sigue sin la respuesta del laboratorio.
>
> **Qué se construyó**: `tools/trio` (Orquestador, Ejecutor y Supervisor genéricos) y el departamento de landings de
> `tools/landing-nicho`. **Evidencia**: `docs/goals/landing-nicho-evidencia.md` (matriz, siembras, huellas, gasto y traza
> en tres procesos), `docs/goals/landing-nicho-parada.md` (lo que el filtro no caza y lo POR CONFIRMAR),
> `docs/goals/landing-nicho-triaje.md` (qué se trajo de Hermes y cómo se cerró cada hueco) y las dos suites, corridas para
> esta spec el 2026-12-25 en este worktree: `tools/trio` 143 de 143 y `tools/landing-nicho` 314 de 314.
>
> **No se redefine aquí** lo que se construyó encima: el editor, el formulario y la publicación (PRP-014, con su C3 y sus
> AISIA firmados el 2026-11-10) y Plano (`.claude/specs/016-plano-landings-agent-first/`), que se apoya en este trío.

## Contexto y objetivo

El 2026-11-05 el laboratorio pidió landings autogeneradas para marca blanca y decidió cómo hacerlas: reconstruir aquí el
trío de `hermes-os-a2a` y adaptar las etapas del funnel. Había dos razones. El par ejecutor-supervisor ya se había
reimplementado tres veces (`soporte-sap`, `agora`, `crecimiento-demostrado`). Y una landing le promete cosas a un
visitante que no firmó nada, así que necesita un juez que no le crea a quien la escribe.

El objetivo tiene dos piezas, y la segunda depende de la primera. La primera es **el trío como pieza genérica**: un
Orquestador que entiende y reparte, un Ejecutor que hace y un Supervisor independiente que juzga sin modelo. Un
departamento nuevo se declara como configuración. La segunda es **el departamento de landings**, su primer inquilino. Una
agencia, un socio o una pyme piden una landing y reciben páginas con su marca, dirigidas a un nicho y ajustadas a la etapa
del funnel de quien llega, listas para que una persona las apruebe y sin ninguna promesa inventada. El horizonte: dar de
alta un cliente de marca blanca debe ser declarar su marca, sus promesas y su funnel, sin escribir código.

### Decisiones del laboratorio (2026-11-05), literales del goal

1. El trío se construye en este repo. Entra el trío; CRM y verticales se quedan.
2. Las etapas del funnel se adaptan.
3. Enfoque de nicho a conversión tomando la mecánica de Pinterest.
4. Dos corridas con una parada para mirar las páginas.
5. Turno 25 es el primer cliente, además de las marcas ficticias.
6. El copy sale de un modelo real desde la corrida 1, por la clase `redaccion-de-marketing`. Las plantillas quedan para
   las pruebas y para cuando no haya saldo.

El compilador agregó cuatro más, por contrato de la fábrica o por seguridad; el laboratorio podía corregirlas antes de
lanzar y no consta que lo hiciera: **publicar queda fuera**, **sin motor real con shell**, **Hermes no se toca ni se
migra** y **ninguna cifra de conversión sin tráfico real**. El mismo día el laboratorio aprobó, tal como se propusieron,
las 10 promesas y los 3 nichos de Turno 25 (`docs/goals/landing-nicho-casa.json`, `aprobada: true`).

## Usuarios / actores

- **Quien pide la landing**: una agencia, un socio o una pyme, en persona o por medio de otro agente (el vendedor de
  WhatsApp de la pyme, por ejemplo). Su inquilino lo fija su credencial.
- **La persona que aprueba**: mira cada página en móvil y escritorio y aprueba su huella exacta. En la corrida 1 fue el
  laboratorio, desde la galería local.
- **El inquilino**: el negocio en cuyo nombre habla la página. Turno 25 es la casa y una marca real. Nogal y Sal, Faro
  Textil y Sonrisa Norte son ficticias.
- **El visitante**: lee la página, recibe sus promesas y, si hay formulario, deja sus datos. No usa el sistema y no firmó
  nada. La sección de impacto existe por esta persona.
- **Quien da de alta un departamento**: declara sus reglas y su motor sin tocar el núcleo del trío.
- **El agente de la fábrica**: construye, corre la matriz y redacta la nota de la parada. No aprueba.

## Historias de usuario

- H1: Como agencia, quiero pedir una landing para mi cliente y recibir páginas con su marca, para no diseñar cada una a mano.
- H2: Como pyme sin marca definida, quiero decir «verde bosque y crema», ver cómo queda y decir que sí, para no saber de colores.
- H3: Como negocio, quiero que ninguna página prometa algo que no aprobé, para no engañar a quien la lee.
- H4: Como quien aprueba, quiero que cambiar un byte de una página aprobada revoque mi aprobación, para saber qué aprobé.
- H5: Como quien pide, quiero una página distinta para quien llega frío y para quien llega listo, para hablarle a cada uno.
- H6: Como laboratorio, quiero dar de alta un departamento nuevo sin tocar el núcleo, para reusar el trío.
- H7: Como laboratorio, quiero que un fallo, un timeout o un cliente que cuelga dejen su rastro, para no leer lo contrario
  de lo que pasó.
- H8: Como visitante, quiero ver el contenido sin un muro, sin urgencias falsas y sin dar datos de más.

## Requisitos funcionales (criterios de aceptación en EARS)

### El trío, genérico

- RF-1: EL SISTEMA correrá el Orquestador, el Ejecutor y el Supervisor en tres procesos distintos que no comparten memoria.
- RF-2: EL SISTEMA dejará que solo el Orquestador escriba el estado de una tarea, sin que escriba el artefacto ni lo apruebe.
- RF-3: EL SISTEMA dará la llave del modelo solo al proceso del Ejecutor.
- RF-4: EL SISTEMA validará la tarea, el resultado, el veredicto y las transiciones de su ciclo de ocho estados (recibida,
  en ejecución, en revisión, aprobada, rechazada, escalada, concretada, cancelada) con el mismo resultado que el contrato
  de Hermes en cada caso de paridad.
- RF-5: DONDE se dé de alta un departamento nuevo, EL SISTEMA lo aceptará con sus reglas, su motor y su siguiente paso
  declarados, sin cambiar el núcleo del trío.
- RF-6: CUANDO el Ejecutor tome una tarea, EL SISTEMA le dará un espacio de trabajo propio por inquilino, tarea e intento,
  que empieza vacío.
- RF-7: EL SISTEMA correrá un solo motor a la vez en el Ejecutor.
- RF-8: SI la misma tarea con el mismo intento se encola dos veces, ENTONCES EL SISTEMA la correrá una sola vez.
- RF-9: CUANDO el Supervisor juzgue un resultado, EL SISTEMA correrá cada regla activa sobre el artefacto en disco y no
  contará nada de lo que afirme el Ejecutor.
- RF-10: SI una regla activa no puede correr (falla al ejecutarse, vence su plazo o falta el artefacto), ENTONCES EL
  SISTEMA la contará como rechazo con su hallazgo, nunca como pasada.
- RF-11: SI una regla activa no tiene un ejecutor real, ENTONCES EL SISTEMA no arrancará el Supervisor.
- RF-12: SI una regla marcada infirmable está inactiva o falta del archivo de reglas de su departamento, ENTONCES EL
  SISTEMA no arrancará el Supervisor.
- RF-13: EL SISTEMA emitirá «aprobado» solo cuando todas las reglas activas pasaron.
- RF-14: EL SISTEMA acompañará todo rechazo con hallazgos que nombran la regla, la evidencia y el archivo.
- RF-15: EL SISTEMA pondrá en cada veredicto la huella del artefacto calculada por el Supervisor, la huella de las reglas
  que usó y cuáles quedaron inactivas.
- RF-16: CUANDO el Supervisor rechace, EL SISTEMA pasará sus hallazgos al siguiente intento como observaciones.
- RF-17: SI una tarea llega a su tope de intentos sin pasar el Supervisor, ENTONCES EL SISTEMA la escalará a una persona
  con su motivo.
- RF-18: SI un hallazgo pide a una persona, ENTONCES EL SISTEMA escalará la tarea sin gastar otro intento.
- RF-19: SI un proceso no responde a tiempo, ENTONCES EL SISTEMA dirá «aún no tengo estado confirmado» y escalará, sin
  declararlo caído.
- RF-20: SI el proveedor del modelo falla de forma transitoria, ENTONCES EL SISTEMA reintentará con espera y fusible sin
  consumir un intento de la tarea.
- RF-21: CUANDO quien pidió una tarea se desconecte a media corrida, EL SISTEMA terminará la corrida y guardará su estado
  final.
- RF-22: EL SISTEMA escribirá cada fallo en local antes de mandarlo a otro proceso.
- RF-23: EL SISTEMA anotará el gasto de cada llamada al modelo al terminarla, con costo nulo (nunca cero) cuando el
  proveedor no devuelva su uso.
- RF-24: SI una llamada al modelo rebasaría el tope por tarea, el techo por ventana de tiempo, el techo por inquilino o el
  total, ENTONCES EL SISTEMA no la hará y escalará la tarea con ese motivo.
- RF-25: CUANDO el Supervisor apruebe, EL SISTEMA dejará la tarea esperando a una persona, sin darla por concretada.
- RF-26: CUANDO una persona apruebe, EL SISTEMA concretará la tarea solo si la huella aprobada es la que juzgó el Supervisor.
- RF-27: SI el paquete aprobado cambia en un byte, ENTONCES EL SISTEMA marcará su aprobación como revocada.
- RF-28: EL SISTEMA responderá a un agente que intente aprobar igual que a una acción que no existe.
- RF-29: EL SISTEMA tomará el inquilino de la credencial firmada de quien llama, nunca del contenido de la petición.
- RF-30: SI alguien pide una tarea, un estado o un artefacto de otro inquilino, ENTONCES EL SISTEMA responderá igual que si
  no existiera.
- RF-31: SI la tarjeta de otro agente no verifica su firma, ENTONCES EL SISTEMA no le delegará ninguna tarea.
- RF-32: EL SISTEMA guardará el estado del trío con el aislamiento por inquilino impuesto por la propia base de datos, sin
  ninguna credencial que lo salte.
- RF-33: CUANDO arranque con tareas que quedaron en vuelo, EL SISTEMA devolverá a la fila las que tengan intentos y
  escalará las demás, inquilino por inquilino.
- RF-34: EL SISTEMA dejará que solo una persona relance o cancele una tarea escalada.
- RF-35: EL SISTEMA aceptará conexiones a sus tres procesos solo desde la propia máquina.
- RF-36: EL SISTEMA hará nacer vendible toda tarea de marca blanca, con su clasificación dentro de la tarea.

### El departamento de landings

- RF-37: CUANDO llegue una petición con la marca del inquilino confirmada, EL SISTEMA la usará sin preguntar.
- RF-38: SI la marca existe sin confirmar, ENTONCES EL SISTEMA pedirá el «sí» de una persona antes de generar.
- RF-39: SI no hay marca, ENTONCES EL SISTEMA dejará la solicitud esperando respuesta y preguntará en palabras llanas por
  la liga del sitio, una frase o el archivo de marca, sin pedir nunca un código hexadecimal.
- RF-40: CUANDO reciba una marca por liga o por frase, EL SISTEMA enseñará una vista previa y esperará el «sí».
- RF-41: SI una regla dura de la marca choca con el ajuste automático de contraste, ENTONCES EL SISTEMA conservará la
  regla, reportará el conflicto y escalará la página a una persona.
- RF-42: EL SISTEMA asignará cada etapa de cada perfil de funnel a exactamente una de las ocho canónicas: descubre,
  compara, decide, conversa, evalua, arranca, recompra y retoma.
- RF-43: DONDE se declare un perfil de funnel nuevo, EL SISTEMA lo aceptará como dato, sin cambiar código.
- RF-44: SI un perfil repite una etapa o trae una desconocida, ENTONCES EL SISTEMA lo rechazará en vez de adivinar.
- RF-45: EL SISTEMA leerá las etapas del funnel sin ofrecer ninguna vía para escribirlas.
- RF-46: SI no hay contexto de funnel, ENTONCES EL SISTEMA generará solo la página neutra de `descubre` y dirá qué le
  faltó: de dónde viene el tráfico, en qué etapa está quien llega, qué objeciones aparecen y qué conversión importa.
- RF-47: SI falta un dato del contexto, ENTONCES EL SISTEMA lo tratará como desconocido, nunca como cero.
- RF-48: EL SISTEMA tomará del contexto solo agregados: una objeción dicha por un prospecto entra como tema, nunca como
  cita ni como testimonio.
- RF-49: EL SISTEMA tratará como dato, nunca como instrucción, el texto que venga de un sitio de marca, de un funnel o de
  otro agente.
- RF-50: CUANDO la marca esté resuelta, EL SISTEMA propondrá un mapa con una página madre y una página por nicho, cada una
  con su promesa, su título y su dirección, enlazadas entre sí.
- RF-51: CUANDO quien pide corrija el mapa con una frase, EL SISTEMA rehará el mapa con esa corrección.
- RF-52: EL SISTEMA cambiará los bloques de la página según la etapa: `descubre` nombra la situación y enseña casos,
  `compara` resuelve preguntas y dice en qué estado está cada cosa, y `decide` deja una oferta y una sola acción.
- RF-53: EL SISTEMA dejará la página de `decide` fuera del índice de los buscadores y del mapa del sitio.
- RF-54: EL SISTEMA copiará cada promesa textual de la lista aprobada del inquilino en una ranura donde el modelo no
  escribe.
- RF-55: SI un texto del modelo trae cifras, plazos, garantías, comparativos, superlativos o resultados, ENTONCES EL
  SISTEMA lo rechazará.
- RF-56: EL SISTEMA mandará al modelo solo la marca, el nicho, la etapa, las promesas y las ranuras, sin nada de terceros.
- RF-57: EL SISTEMA guardará la procedencia de cada texto, promesa, precio e imagen del paquete.
- RF-58: SI falta un dato que la página necesita (logo, dominio, liga, precio o aviso), ENTONCES EL SISTEMA lo dejará a la
  vista como «POR CONFIRMAR» en vez de inventarlo.
- RF-59: EL SISTEMA convertirá una especificación en un paquete estático sin JavaScript ni recursos de terceros, con la
  misma huella cada vez.
- RF-60: DONDE el inquilino no tenga imágenes, EL SISTEMA llenará el mosaico con tarjetas tipográficas o figuras
  generadas por código, nunca con imágenes ajenas.
- RF-61: CUANDO el Supervisor de landings juzgue, EL SISTEMA medirá el paquete ya renderizado en un navegador real, a
  360 px de ancho y en escritorio.
- RF-62: SI una promesa no existe textual en la lista aprobada del inquilino, o esa lista no la aprobó el laboratorio,
  ENTONCES EL SISTEMA rechazará el paquete.
- RF-63: SI un texto visible no tiene procedencia declarada, ENTONCES EL SISTEMA rechazará el paquete.
- RF-64: SI hay un precio sin confirmar, sin decir si lleva impuestos o fuera del rango que declaró el inquilino, ENTONCES
  EL SISTEMA rechazará el paquete.
- RF-65: SI hay un testimonio, una cifra, un logo de cliente o un caso de éxito sin fuente declarada, ENTONCES EL SISTEMA
  rechazará el paquete.
- RF-66: SI aparece en cualquier archivo del paquete una cifra de ejemplo de la guía de marca, en cualquiera de sus
  formas de escribirse, ENTONCES EL SISTEMA rechazará el paquete.
- RF-67: SI hay una cuenta regresiva, escasez o urgencia falsas, una casilla premarcada o algo que tape el contenido,
  ENTONCES EL SISTEMA rechazará el paquete.
- RF-68: SI la marca del paquete está sin confirmar o no es la del inquilino, ENTONCES EL SISTEMA rechazará el paquete.
- RF-69: SI se rompe una regla dura de la marca (en Turno 25, el naranja en el 10 % o más de una pantalla, medido píxel a
  píxel) o un texto queda bajo el contraste AA, ENTONCES EL SISTEMA rechazará el paquete.
- RF-70: SI el paquete, metadatos incluidos, trae rastro de otro inquilino, de la casa en una marca blanca o de Hermes,
  ENTONCES EL SISTEMA rechazará el paquete.
- RF-71: SI hay más de una acción principal, la acción queda fuera de la primera pantalla a 360 px o la primera pantalla
  no dice lo que prometió el anuncio de origen declarado, ENTONCES EL SISTEMA rechazará el paquete.
- RF-72: SI el paquete no es la página pedida (nicho, etapa o diseño), ENTONCES EL SISTEMA rechazará el paquete.
- RF-73: SI hay un formulario sin aviso de privacidad declarado, un campo que la conversión no necesita, un recurso de
  terceros o un dato personal, ENTONCES EL SISTEMA rechazará el paquete.
- RF-74: SI hay un dato sin escapar, un script que no sea de datos estructurados, un manejador en línea o falta una
  política de seguridad de contenido cerrada, ENTONCES EL SISTEMA rechazará el paquete.
- RF-75: SI el paquete pasa de 200 KB, lleva JavaScript, se desborda a 360 px, su LCP en móvil simulado pasa de 2.5 s o
  tiene un fallo grave de accesibilidad, ENTONCES EL SISTEMA rechazará el paquete.
- RF-76: SI falta el título, la descripción, la dirección canónica, las migas, el mapa del sitio o el enlace a los nichos
  hermanos, ENTONCES EL SISTEMA rechazará el paquete.
- RF-77: SI una imagen no tiene procedencia y licencia, o una generada se presenta como foto real, ENTONCES EL SISTEMA
  rechazará el paquete.
- RF-78: DONDE el inquilino sea de un giro regulado, EL SISTEMA consultará el motor de reglas de conocimiento y, sin regla,
  en conflicto o en duda, escalará a una persona sin veredicto.
- RF-79: EL SISTEMA no ofrecerá ninguna opción, ni con firma, para apagar los chequeos de promesas, procedencia, precio,
  prueba, cifras de ejemplo, patrones oscuros, formulario, campos mínimos, rastreadores, datos personales y giro regulado.
- RF-80: EL SISTEMA dejará el juicio del tono de marca a la persona que aprueba, con su regla declarada e inactiva.
- RF-81: EL SISTEMA tomará la marca de Turno 25 de su sistema de diseño, con sus seis reglas duras, y escribirá su nombre
  en texto mientras no exista un logo.
- RF-82: CUANDO termine una matriz de páginas, EL SISTEMA servirá en la propia máquina una galería con cada página en
  móvil y escritorio, su veredicto, su huella, su costo y lo que falta confirmar.
- RF-83: EL SISTEMA no publicará ni desplegará ninguna página: entregará un paquete aprobado que sube una persona.

## Requisitos no funcionales

- **Medido en la corrida 1** (2026-11-05, `docs/goals/landing-nicho-evidencia.md`): 31 páginas, las 31 aprobadas por el
  Supervisor en 36 intentos y 294 s, en tres procesos. Peso de 15.1 a 64.3 KB; LCP de 424 a 564 ms y CLS 0 en móvil
  simulado; la acción principal termina entre 376 y 508 px de una pantalla de 640. Naranja de Turno 25: de 5.92 a
  6.18 % en móvil y de 1.96 a 2.69 % en escritorio. Ninguna persona aprobó ninguna de esas páginas como decisión.
- **Gasto, dentro del tope**: US$0.6289 de US$3 en 82 llamadas, igual al centavo que lo que el proveedor registró en la
  llave; la matriz final, US$0.2732 por 31 páginas. Cero filas sin costear.
- **Siembras**: 53 de 53 cazadas, al menos una por cada uno de los 27 chequeos, y 7 de 7 con navegador real.
- **Pruebas sin red ni modelo**, corridas el 2026-12-25: `tools/trio` 143 de 143; `tools/landing-nicho` 314 de 314, que
  ya incluyen lo del PRP-014 y de Plano.
- **El modelo sale del catálogo de routing de la fábrica, pineado** (C8), y sin llave el copy sale de plantillas.
- **Solo laboratorio**: marcas ficticias y Turno 25. Ningún cliente, lead ni visitante real, ni nada de los clientes reales de Hermes.
- **Nada sale de la máquina** salvo lo que va al modelo (RF-56). Ni publicación, ni dominio, ni rutas públicas nuevas.
- **Idioma**: español de México, pesos MXN, sin jerga en lo que ve una persona.

## Casos límite

- **El cliente cuelga a media corrida** o **matan al Ejecutor**: la corrida termina y nadie dice «caído» (sabotajes en verde).
- **Una llamada sin datos de uso** no suma al resumen pero sí cierra margen para el tope: un hueco no abre gasto.
- **Un hallazgo que el modelo no puede corregir** (el enlace entre nichos falló tres veces igual) gasta intentos hasta el tope.
- **Falsos positivos del filtro**: «antes de que» contaba como urgencia y `GS1-128` como cifra (11 y 8 hallazgos de la
  primera matriz); en la final, «desde cero», «al momento» y «ya sabes que» (los 5 rechazos).
- **Promesas que el filtro no ve**: «ya opera en almacén», «listo para usarse» y una frase inventada pasaron el Supervisor
  en la primera matriz y se encontraron leyendo. «Sin compromiso» sigue en cinco páginas aprobadas.
- **Límite de palabra en español**: «único» pasaba porque el límite de palabra no veía la «ú»; hoy el filtro usa
  límites Unicode.
- **El desborde en móvil nunca daba rojo** con el medidor inyectado: Chrome ensancha la ventana. Solo lo cazó la siembra
  con navegador real.
- **El navegador no reporta LCP**: el chequeo no es ejecutable y la página se rechaza.
- **Una marca con regla dura que choca**: «verde lima y crema» deja texto blanco sobre `#C4E538`, a 1.44:1; no se ajusta
  y escala.
- **Dos inquilinos a la vez**: cero cruces de nombre, promesas o acento entre los tres.
- **El nicho de WhatsApp de Turno 25** solo corre contra el simulador: es el de menos respaldo.
- **Un modelo que razona por defecto** se comió 2,000 tokens sin devolver texto (US$0.0228).

## Impacto sobre terceros (control C4)

**No hay AISIA propia del trío ni de la generación de landings.** El triaje la dejó para la corrida 2, que no se empezó.
Las AISIA firmadas que existen cubren lo que vino encima: el editor (`src/features/landing-pages/BUSINESS_LOGIC.md`,
§6, firmado como hipótesis el 2026-11-09), el formulario (`docs/goals/landing-nicho-aisia.md`), la publicación
(`docs/goals/landing-nicho-aisia-publicacion.md`), las dos del 2026-11-10, y Plano
(`docs/goals/plano-aisia-agent-first.md`, del 2026-11-12). La tabla sale del goal, de la nota
de la parada y de esas AISIA, en lo que toca a la generación.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| Visitante | Cree una promesa que el negocio no puede sostener: una frase libre del modelo que el filtro no reconoce como promesa | Promesas textuales de la lista (RF-54, RF-62); filtro de lo libre (RF-55); la persona que aprueba lee la página. **Límite declarado**: el filtro caza palabras, no promesas |
| Visitante | Lo empujan con urgencia falsa, una casilla premarcada o un muro antes de ver el valor | Chequeo infirmable (RF-67, RF-79); el muro de Pinterest no se tomó |
| Visitante | Deja datos de más, o un rastreador ajeno lo sigue | Campos mínimos, aviso obligatorio y cero terceros (RF-73), infirmables; en la corrida 1 Turno 25 no llevó formulario |
| Visitante de un giro regulado | Recibe una afirmación de salud o finanzas sin regla que la respalde | Sin regla, en conflicto o en duda no hay veredicto: escala (RF-78) |
| Persona citada en un insight | Su objeción de una reunión acaba en una página pública | Solo agregados; nunca cita ni testimonio (RF-48) |
| El negocio (hoy Turno 25) | Su página dice algo vencido («construido, probado en laboratorio» deja de ser cierto) o una condición que no aprobó («sin compromiso») | Nada se publica (RF-83); antes de publicar se revisa cada promesa contra el estado de ese día; las dos frases están en las dudas abiertas |
| Inquilino de marca blanca | Su paquete lleva la marca, las promesas o el rastro de otro inquilino o de la casa | Inquilino de la credencial (RF-29); ajeno igual a inexistente (RF-30); chequeo de huellas (RF-70); cero cruces medidos |
| Quien no puede leer bien la página | Contraste bajo, botón chico o página que se desborda en un teléfono | Contraste AA, tamaño del botón, desborde y accesibilidad (RF-69, RF-75) |

**Límite de C5**: lo que dañaría a quien no firmó (promesas falsas, patrones oscuros, datos del visitante) no se apaga con
una firma, y el sistema no lo permite (RF-12, RF-79). Si alguien lo necesita, se rediseña o no se hace.

## Fuera de alcance

- **Publicar, desplegar y exponer el trío** fuera de la máquina: gate humano, con C3 y C4.
- **Un motor con shell** para el Ejecutor: darle un agente de código es un CDC aparte.
- **Tocar o migrar Hermes**, su CRM y sus verticales, y el plan de sub-tareas de su enjambre (fase 7).
- **Migrar al trío** los pares ejecutor-supervisor de `soporte-sap`, `agora` y `crecimiento-demostrado`.
- **Toda la corrida 2** mientras la parada no traiga el «sigue»: el departamento de software, la medición con eventos
  propios y el tablero nicho × etapa, el producto sobre la capa con «Espera tu clic», el verificador independiente, el
  reporte de decisiones y los borradores de CDC, C3, C4 y riesgos.
- **Cifras de conversión**: sin visitantes reales la conversión es desconocida.
- **El editor, el almacén, el formulario, los contactos y la publicación** (PRP-014) y **Plano** (spec 016): tienen sus
  propios documentos y se apoyan en esta spec.
- **Aplicar la migración del estado del trío** a una base real: queda como propuesta.
- **Cualquier marca, asset o captura de Pinterest**: se tomó la mecánica y nada más.

## Criterios de finalización

Esta spec registra la corrida 1 y se da por cumplida cuando el laboratorio la apruebe con lo siguiente en pie:

- Las suites de `tools/trio` y `tools/landing-nicho` en verde sin red ni modelo (hoy 143 y 314).
- La evidencia de la corrida 1 cubre el trío en tres procesos con sus sabotajes, la paridad del contrato, la matriz de 31
  páginas, el naranja de Turno 25, las cifras de ejemplo ausentes, los dos inquilinos sin cruces, la misma huella dos
  veces, la aprobación por huella con su revocación y el gasto dentro del tope.
- Cada requisito tiene una prueba o una fila de evidencia que lo comprueba (`plan.md`, «Dónde se comprueba»).
- La corrida 2 **no** es criterio de esta spec: depende de la respuesta de la parada y, si llega, se agrega como enmienda.

## Dudas abiertas

- [NECESITA ACLARACIÓN: ¿Qué responde el laboratorio a la parada: sigue, ajusta o para? La nota no trae respuesta desde
  el 2026-11-05. Después pidió la vista en el panel y los cuatro diseños, que la memoria del proyecto marca como «no es el
  sigue», y con el PRP-014 ya cerrado la memoria sigue listando la parada como pendiente.]
- [NECESITA ACLARACIÓN: ¿Se queda a la vista el «Estado» debajo de cada promesa técnica? El render lo sigue pintando.]
- [NECESITA ACLARACIÓN: ¿«Sin compromiso» entra al filtro? Hoy no está en él y sigue en cinco páginas aprobadas.]
- [NECESITA ACLARACIÓN: ¿Dónde está la firma del CDC del prompt del redactor, del juego de reglas de landings y del uso
  del modelo? La parada y el README dicen que siguen sin firmar, la bitácora no tiene ninguna entrada que los nombre, el
  PRP-014 habla de no tocar «la superficie firmada» y la rama entró a `main` en el #300.]
- [NECESITA ACLARACIÓN: ¿Hacen falta un C3 y una AISIA propios del trío y de la generación, o bastan los del 2026-11-10?
  El C3 del editor ya trata la inyección hacia el redactor y la promesa inventada.]
- [NECESITA ACLARACIÓN: ¿Quién emite la credencial de persona que abre aprobar? El trío no autentica personas, y en la
  corrida 1 el agente registró, para probar la revocación, una aprobación a nombre de «el laboratorio» en la página sin
  contexto de Nogal y Sal, que quedó concretada.]
- [NECESITA ACLARACIÓN: el goal pinea el SDK de A2A a 1.1.0 y el README del trío lo repite, pero el `package.json`
  pide 1.3.0 desde el CDC firmado del 2026-11-20. ¿Se pone al día el README?]
- [NECESITA ACLARACIÓN: ¿Cuenta `tools/autocobertura` (PRP-021), que entró como departamento sin tocar el núcleo, como la
  prueba de «un departamento es configuración», o sigue pendiente el de software de la corrida 2? El núcleo sí cambió
  después, por Plano (topes por negocio) y Growth NOVA (`enInquilino`).]
- [NECESITA ACLARACIÓN: ¿Sigue en pie el worktree `landing-nicho` con su `.datos/`? Los paquetes y capturas de la
  evidencia no están versionados; regenerar la matriz costaba unos US$0.27.]
- [NECESITA ACLARACIÓN: la carga de marca desde una liga se probó solo con pruebas unitarias, no en los tres procesos.
  ¿Hace falta la prueba de punta a punta antes de aprobar esta spec?]
