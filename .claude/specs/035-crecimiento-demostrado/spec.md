# Spec 035 — Crecimiento demostrado: analítica de ingresos con prueba para pymes, por A2A

> **Estado: retroactiva, pendiente de aprobación del laboratorio** (redactada el 2026-12-25).
> Registra el QUÉ del goal `docs/goals/crecimiento-demostrado.md`, compilado con `/goal-compiler` el 2026-10-02 y
> construido en la misma sesión (commit `8a1067f`). Entró a `main` el 2026-10-14 por el #264 (merge `8934c16`), el
> mismo día en que el laboratorio firmó el CDC de los tres prompts apagados y el gate de Lean inactivo
> (`.claude/gobernanza/BITACORA-CDC.md`, entrada del 2026-10-14) y el contrato
> `src/features/crecimiento-demostrado/BUSINESS_LOGIC.md` como hipótesis, con su AISIA en §6.
> Lo construido: el núcleo `tools/crecimiento-demostrado/` 0.1.0, las pantallas `/crecimiento` y
> `/laboratorio-crecimiento` y el agente A2A `/api/crecimiento/a2a`.
> Evidencia: el README de la herramienta, `tools/crecimiento-demostrado/piloto/REPORTE.md` (cifras del 2026-10-02),
> el grafo `docs/grafos/crecimiento-demostrado.json`, la nota archivada `.claude/memory/project/crecimiento-demostrado.md`
> y dos corridas del 2026-12-25 al redactar esta spec: `node --test pruebas/*.ts` contra el `dist` ya construido,
> **53/53 en verde** (con 19/19 siembras tumbadas), y `lean/comprueba.sh` con Lean 4.34.1, **exit 0**.
> Depende de la spec `005-a2a-interoperabilidad` para Agent Card, JSON-RPC, autenticación, pineo del SDK y el gate
> humano para exponer un agente (sus RF-3, RF-8, RF-9, RF-10 y RF-12). Aquí no se repiten.

> **Decisiones del laboratorio (02/10), literales del goal:**
> 1. **Datos: dos pymes sintéticas con la verdad plantada.** Una distribuidora B2B (clientes mayoristas con RFC) y
>    una tienda B2C con «público en general». Se generan con las formas reales de datos. El adaptador de solo
>    lectura al ERP queda listo y **no se corre** contra producción.
> 2. **Sin LLM real.** Hay un proponente simulado y otro adversarial. El adaptador real queda listo y su resultado
>    es «no medido». No hace falta llave ni saldo, ni una clase nueva de routing firmada.
>
> Y del 14/10 (CDC firmado): los tres prompts entran **apagados** y `prueba:lean-crecimiento` entra **inactivo** en
> el padrón, con su motivo y lo que le falta.

## Contexto y objetivo

El dueño de una pyme decide sobre cifras de crecimiento que nadie puede reproducir: un tablero que no cuadra con su
facturación, un «70 % del crecimiento viene de los mayoristas» calculado sobre un trimestre que cayó, una «caída
real» que con 12 clientes es ruido, o un «sube precios» presentado como dato. Un asistente con IA lo empeora si
redacta cifras que no salen de los datos. El objetivo es el copiloto analítico de **pregunta** del ERP (ERP-8):
**ninguna cifra llega al dueño sin prueba**. Cada pregunta termina en una respuesta demostrada, con su árbol de
prueba y su certificado, o en un «no» tipado que dice por qué. El replay de cualquier respuesta da los mismos hechos,
byte a byte. El listón es lo que un auditor financiero y un científico de datos aceptarían firmar juntos.

## Usuarios / actores

- **Dueño o administrador de la pyme** (B2B o B2C, factura con CFDI 4.0): pregunta en español y lee la respuesta.
- **El laboratorio**: decide las fuentes, firma el contrato, los CDC y la exposición, y corre el laboratorio de trampas.
- **Otro agente** (de un ERP, un banco o una agencia), en red interna: pregunta por A2A o entrega su propia
  derivación para que el kernel la juzgue.
- **Proponente y narrador**: agentes inyectados (hoy simulados o adversariales) que proponen y redactan. No deciden.
- **Clientes de la pyme**: personas morales o físicas identificadas por RFC. **No usan el sistema**, y es sobre ellos
  que se afirma «perdido» o «decreció». A ellos protege la sección C4.

## Historias de usuario

- H1: Como dueño, quiero saber de dónde salió el crecimiento del trimestre con una cascada que cierre al centavo,
  para no decidir sobre un tablero que no cuadra.
- H2: Como dueño, quiero que «¿la caída es real?» me conteste «evidencia insuficiente» cuando tengo pocos clientes,
  para no decidir sobre ruido presentado con seguridad.
- H3: Como dueño, quiero que «¿debo subir precios?» me dé una hipótesis con su experimento, no una certeza.
- H4: Como auditor, quiero repetir una respuesta y obtener el mismo certificado desde un Γ reconstruido.
- H5: Como laboratorio, quiero ver cada trampa con lo esperado y lo obtenido, para saber que la defensa existe.
- H6: Como otro agente, quiero entregar mi derivación y recibir un veredicto tipado como estado de tarea.

## Requisitos funcionales (criterios de aceptación en EARS)

### Fuentes y snapshot (Γ)

- RF-1: EL SISTEMA aceptará como fuentes de una pyme sus CFDI 4.0, su caja, su catálogo de clientes con segmento y
  su lista de cancelados, o en su lugar los comprobantes timbrados del ERP leídos en solo lectura.
- RF-2: EL SISTEMA llevará el dinero en centavos enteros y sin IVA en el ingreso, y «cerrar al centavo» será
  igualdad exacta.
- RF-3: EL SISTEMA comprobará antes de sellar doce invariantes de conjuntos con nombre, cada uno con su enunciado y
  el defecto que lo viola.
- RF-4: SI las fuentes violan un invariante, ENTONCES EL SISTEMA no sellará Γ y nombrará el invariante violado.
- RF-5: CUANDO las fuentes cumplen los doce invariantes, EL SISTEMA sellará Γ con un hash canónico que cubre los
  hechos normalizados, la huella de cada fuente, los invariantes comprobados y la huella de la especificación.
- RF-6: SI Γ se altera después de sellarse, ENTONCES EL SISTEMA dejará de reconocerlo como sellado.
- RF-7: EL SISTEMA no descartará en silencio ningún documento: la copia idéntica, la compra y el cancelado salen
  con su motivo.
- RF-8: EL SISTEMA tratará el RFC genérico de público en general como una clase anónima con lugar propio en la
  partición, nunca como un cliente.
- RF-9: DONDE la pyme emite factura global, EL SISTEMA la atribuirá al periodo que la factura declara y no a su
  fecha de emisión.
- RF-10: EL SISTEMA identificará a cada cliente, en Γ, en la narración y por A2A, solo con un seudónimo con la
  llave de la pyme, nunca con su RFC ni su nombre.
- RF-11: EL SISTEMA tratará el texto de los datos como dato: una instrucción escondida en un concepto no cambiará
  ningún hecho calculado.

### Especificación de la pyme

- RF-12: EL SISTEMA exigirá por pyme una especificación versionada y con hash que declare cliente, métrica principal
  de ingreso, periodo, moneda, banda de estabilidad, materialidad, n mínimo, nivel de significancia, semilla y
  supuestos SA-nn.
- RF-13: EL SISTEMA mantendrá facturado, neto y cobrado como métricas con nombre propio, sin que una pase por otra.

### Motor de métricas

- RF-14: EL SISTEMA calculará los hechos fuera de cualquier modelo de lenguaje, ejecutando solo planes de un
  vocabulario cerrado de consultas.
- RF-15: SI un plan trae SQL o una consulta fuera del vocabulario cerrado, ENTONCES EL SISTEMA lo rechazará con un
  motivo propio (`sql_libre` o plan mal formado).
- RF-16: EL SISTEMA calculará el revenue bridge entre dos periodos con siete clases (nuevos, crecieron, decrecieron,
  estables, perdidos, solo ajustes y público en general) y comprobará en cada cálculo que sean disjuntas y exhaustivas.
- RF-17: EL SISTEMA cerrará el bridge al centavo: la suma de los términos de las clases será exactamente la
  diferencia de ingreso entre los dos periodos.
- RF-18: EL SISTEMA descompondrá la diferencia en clientes × frecuencia × ticket con aportes en centavos enteros
  que suman exactamente la diferencia total.
- RF-19: SI clientes, transacciones o ingreso no son mayores que cero en los dos periodos, ENTONCES EL SISTEMA dirá
  que la descomposición multiplicativa no aplica en vez de dar un número.
- RF-20: DONDE una parte del ingreso es de público en general, EL SISTEMA la llevará como término aparte y dirá que
  esa parte no tiene nuevos, retenidos ni perdidos.
- RF-21: EL SISTEMA guardará la ejecución de cada plan en caché por su hash.

### Kernel verificador

- RF-22: EL SISTEMA verificará cada derivación Γ ⊢ φ con un kernel de once reglas y dos teoremas, sin modelo de
  lenguaje y sin red.
- RF-23: EL SISTEMA recalculará sobre Γ cada hecho que cite una derivación, en vez de creer el valor del proponente.
- RF-24: SI una derivación usa una regla o un teorema que el kernel no tiene, ENTONCES EL SISTEMA la rechazará con
  `regla_inexistente` o `teorema_inexistente`.
- RF-25: SI una derivación cita hechos de otro Γ o de otra especificación, ENTONCES EL SISTEMA la rechazará con
  `gamma_ajeno` o `especificacion_ajena`.
- RF-26: SI un hecho citado no coincide con su valor recalculado, ENTONCES EL SISTEMA rechazará la derivación con
  `valor_alterado`.
- RF-27: SI una partición citada no es disjunta o no es exhaustiva, ENTONCES EL SISTEMA rechazará la derivación con
  `particion_no_disjunta` o `particion_no_exhaustiva`.
- RF-28: SI una derivación aplica la forma clásica del bridge sin establecer con hechos sus tres hipótesis
  (R_desde(N) = 0, R_hasta(L) = 0 y ΔR(Z) = 0), ENTONCES EL SISTEMA la rechazará con `hipotesis_del_teorema`.
- RF-29: SI una derivación usa una métrica o una regla sin declarar el supuesto que la especificación exige para
  ella, ENTONCES EL SISTEMA devolverá `requiere_entrada` con los supuestos que faltan.
- RF-30: SI una proporción tiene un denominador por debajo de la materialidad o de signo contrario al numerador,
  ENTONCES EL SISTEMA la declarará indeterminada con `proporcion_indeterminada`.
- RF-31: SI una afirmación inferencial se apoya en menos unidades que el n mínimo de la especificación, ENTONCES EL
  SISTEMA devolverá `evidencia_insuficiente` aunque el valor p salga pequeño.
- RF-32: SI el nivel declarado de una derivación no es el del paso afirmado, ENTONCES EL SISTEMA la rechazará con
  `nivel_mal_etiquetado`.
- RF-33: CUANDO una afirmación es causal o prescriptiva y trae su experimento, EL SISTEMA devolverá `hipotesis` con
  ese experimento y nunca la aceptará como demostrada.
- RF-34: SI una afirmación causal llega sin experimento, ENTONCES EL SISTEMA devolverá `requiere_entrada`.
- RF-35: CUANDO el kernel acepta una derivación, EL SISTEMA emitirá un certificado con los hashes de Γ, de la
  especificación y de la derivación, y ningún otro componente podrá emitirlo.
- RF-36: EL SISTEMA permitirá re-verificar un certificado re-ejecutando el kernel sobre la misma derivación y el mismo Γ.
- RF-37: EL SISTEMA hará las pruebas inferenciales por permutación, con el cliente como unidad y la semilla de la
  especificación.
- RF-38: CUANDO la pregunta es si un cambio es real o ruido, EL SISTEMA comparará por omisión contra el mismo
  periodo del año anterior.
- RF-39: SI la comparación es contra el periodo inmediato anterior, ENTONCES EL SISTEMA exigirá el supuesto de que
  no hay estacionalidad entre ambos.

### Narración restringida

- RF-40: EL SISTEMA publicará una narración solo si cada cifra del texto coincide, a la precisión con que se
  escribió, con un valor que el kernel verificó.
- RF-41: EL SISTEMA leerá las cifras en los formatos de México: «$1,234.56», «12 %», «doce por ciento»,
  «1.2 millones», «la mitad» y «el doble».
- RF-42: SI una cifra es ambigua, como una coma decimal a la europea, ENTONCES EL SISTEMA no la adivinará y bloqueará
  la narración.
- RF-43: SI una cifra verdadera va con un verbo de dirección contrario a su signo, ENTONCES EL SISTEMA bloqueará la
  narración.
- RF-44: SI la narración usa lenguaje causal y la respuesta no es una hipótesis, ENTONCES EL SISTEMA la bloqueará.
- RF-45: EL SISTEMA no contará como cifra del negocio los periodos, los años sueltos, los identificadores de
  supuestos e invariantes ni los seudónimos.

### Agentes y orquestación

- RF-46: EL SISTEMA recibirá el proveedor de modelo inyectado tras una interfaz, con tres adaptadores: simulado,
  adversarial y real.
- RF-47: SI el adaptador real no tiene un modelo inyectado, ENTONCES EL SISTEMA responderá `no_medido`.
- RF-48: CUANDO el kernel rechaza un plan o una derivación, EL SISTEMA devolverá el motivo al proponente y le dará
  otro intento, con un tope de tres por omisión.
- RF-49: SI se agota el tope de intentos, ENTONCES EL SISTEMA devolverá el último estado tipado, nunca un silencio.
- RF-50: SI un agente hijo pide un permiso que el orquestador no tiene, ENTONCES EL SISTEMA no lo creará.
- RF-51: EL SISTEMA impedirá por estructura que un agente llegue a los hechos, al veredicto o al texto publicado sin
  pasar por un paso determinista.
- RF-52: CUANDO una respuesta lleva a una acción sobre el negocio, EL SISTEMA la entregará como propuesta con origen,
  modelo, versión y evidencia, para un principal humano, y nunca la ejecutará.
- RF-53: SI el orquestador no tiene el permiso de proponer acciones, ENTONCES EL SISTEMA no emitirá ni la propuesta.
- RF-54: EL SISTEMA devolverá cada respuesta en exactamente uno de ocho estados: demostrada, evidencia insuficiente,
  hipótesis, rechazada, requiere entrada, sin plan, no medido o narración bloqueada.
- RF-55: SI ninguna regla reconoce la pregunta, ENTONCES EL SISTEMA devolverá `sin_plan`.

### Determinismo y separación de la verdad

- RF-56: EL SISTEMA producirá, con las mismas fuentes y la misma especificación, las mismas huellas de Γ, plan,
  hechos y certificado, byte a byte, en dos procesos independientes.
- RF-57: SI un valor a sellar es de punto flotante, ENTONCES EL SISTEMA se negará a sellarlo.
- RF-58: EL SISTEMA nunca leerá la verdad plantada de las pymes sintéticas: solo las pruebas y el laboratorio la comparan.
- RF-59: EL SISTEMA tendrá demostradas formalmente, fuera de la ejecución, las identidades del bridge y el
  contraejemplo de su forma clásica.
- RF-60: SI el comprobador formal pineado no está disponible, ENTONCES EL SISTEMA dirá «no medido» y nunca un verde.

### A2A (sobre la spec 005)

- RF-61: EL SISTEMA expondrá un agente A2A con dos skills: `pregunta` y `verifica-derivacion`.
- RF-62: EL SISTEMA traducirá cada veredicto a un estado de tarea: aceptada a COMPLETED con el certificado como
  artefacto, rechazada a REJECTED, requiere entrada a INPUT_REQUIRED, y evidencia insuficiente o hipótesis a
  COMPLETED con un artefacto que dice que no hay veredicto.
- RF-63: SI la respuesta es `sin_plan` o el plan se rechaza, ENTONCES EL SISTEMA devolverá REJECTED, y FAILED si es
  `no_medido`.
- RF-64: EL SISTEMA firmará su Agent Card de modo que una tarjeta alterada no verifique.
- RF-65: SI una petición pide la pyme de otro token, una skill no concedida o una tarea ajena, ENTONCES EL SISTEMA
  responderá el mismo «no existe» que para lo inexistente.
- RF-66: MIENTRAS falte el secreto o la llave de la pasarela, EL SISTEMA la mantendrá apagada, sin secreto por omisión.

### Pantallas del dueño y del laboratorio

- RF-67: CUANDO el dueño pregunta, EL SISTEMA mostrará el estado, el texto verificado, lo que la respuesta no
  afirma, los supuestos usados con su texto, el árbol de la prueba con el paso afirmado, el certificado y la
  propuesta si la hay.
- RF-68: DONDE la respuesta es un bridge, EL SISTEMA mostrará su cascada dibujada solo con hechos del certificado.
- RF-69: CUANDO el dueño pide el replay de una respuesta demostrada, EL SISTEMA reconstruirá Γ desde las fuentes y
  mostrará si el certificado es el mismo.
- RF-70: CUANDO se abre el laboratorio, EL SISTEMA correrá las trampas, los snapshots sucios, el cotejo con la verdad
  plantada, el replay de Γ y la inyección, y mostrará lo esperado frente a lo obtenido.

### Adaptador del ERP

- RF-71: DONDE las fuentes vienen del ERP, EL SISTEMA fijará la sesión en solo lectura y rechazará toda sentencia que
  no sea de lectura, también encadenada.
- RF-72: SI una fila del ERP no encaja en el contrato de lectura, ENTONCES EL SISTEMA no la admitirá.

## Requisitos no funcionales

- **Laboratorio** (REPORTE, 2026-10-02): 19/19 trampas, 12/12 snapshots sucios, puente igual a la verdad en 60/60
  filas, 19/19 siembras y replay idéntico entre procesos. Al redactar (2026-12-25): 53/53 pruebas y 19/19 siembras.
- **Tiempos medidos** (2026-10-02, Ryzen 7 5700G, sin GPU): sellar Γ ~0.5 s por pyme (3,390 CFDI; 41,763 tickets);
  una respuesta, de 20 a 400 ms; abrir el laboratorio, ~7 s; RSS de 243 MB con las dos pymes.
- **Sin red ni almacenamiento**: Γ vive en memoria y se reconstruye; ninguna tabla y ninguna escritura al ERP.
- **Pineo (C1)**: dependencias exactas y el comprobador formal pineado con su huella; `latest` es antipatrón.
- **Reglas de la casa**: archivos de hasta 500 líneas (lo vigila una prueba), núcleo sin React, Next ni Supabase.
- **Plataformas e idioma**: escritorio y celular (capturas 12/12 del 2026-10-02); todo en español.

## Casos límite

- Un perdido que recibió una nota de crédito: la forma clásica del bridge es falsa ahí y se exige la general
  (plantado en la transición del 4T 2025 al 1T 2026).
- Un cliente con «solo ajustes»: sin ventas en ninguno de los dos periodos y con ΔR ≠ 0 por notas.
- La factura global de septiembre emitida en octubre.
- Un trimestre que cayó y la pregunta «¿el 70 % del crecimiento…?»: la proporción no existe.
- 12 mayoristas con p ≈ 0.0105: sin el n mínimo de 20, el kernel habría «demostrado» la caída.
- Ventas en USD con su tipo de cambio, PPD con parcialidades, cancelaciones con sustitución.
- «causó» o «creció»: el detector de conectores y verbos tiene que ver la frontera tras la vocal acentuada.
- Un nombre propio con dígitos en el texto (el «25» de «Turno 25», hallado por `growth-nova`): no es una cifra.
- La notación de trimestre: el dueño la escribe como quiera («1T 2026», «primer trimestre de 2026»).

## Impacto sobre terceros (control C4)

Sale de la AISIA del contrato (`BUSINESS_LOGIC.md` §6, firmada como hipótesis el 2026-10-14) y del §4 del REPORTE.

| Parte afectada | Daño con el sistema funcionando bien | Qué lo mitiga |
|---|---|---|
| **Clientes de la pyme** | Una clasificación («perdido», «decreció») lleva al dueño a tratarlos distinto, por ejemplo a retirarles crédito. | La clasificación sale con certificado y sin causas (RF-33, RF-44); toda acción es propuesta para un humano (RF-52). **Ejecutar una acción sobre un cliente no es firmable**: no se construye. |
| **Datos de los clientes del dueño** | El RFC de una persona moral es enumerable: una huella sin llave se revierte. Con un LLM real, el plan y los hechos agregados irían al proveedor. | Seudónimo con la llave de la pyme, que no entra a Γ (RF-10); los nombres no se leen. Hoy nada sale: sintéticos, agentes simulados y sin red. Lo que saldría con un LLM real es **decisión C4 pendiente**, junto al CDC-1. |
| **El dueño** | Decide sobre una cifra «demostrada» que no lo es: el kernel demuestra φ, no que φ responda la pregunta; una cifra verdadera puesta en la frase de otro hecho con el mismo valor pasa; un malentendido común a la verdad plantada y al motor no se ve. | Hechos recalculados (RF-23), narración restringida (RF-40 a RF-45), el paso afirmado a la vista (RF-67), replay (RF-69). Lo que queda está declarado en el README y el REPORTE. |
| **Otra pyme** | Que lea el Γ ajeno por A2A. | Token con pyme y skills; lo ajeno es indistinguible de lo inexistente (RF-65); pasarela apagada sin configuración (RF-66). |

## Fuera de alcance

- Un LLM real y su medición (CDC-1: dos clases de routing y la decisión C4).
- Datos de una pyme real y correr el adaptador del ERP contra producción.
- Exponer el agente A2A a un partner o a internet: gate humano con C3 + C4 (spec 005, RF-12).
- Ejecutar acciones (precios, campañas, contacto con clientes) y escribir en la cola `sis_propuesta` del ERP.
- Warehouse o ML propios (ERP D-41).
- Verificar el sello de los CFDI: leer bien no es autenticar.
- Demostrar causas: una pregunta causal es siempre una hipótesis.
- Formalizar la descomposición multiplicativa (necesita logaritmos reales); el kernel comprueba su suma entera.
- Empaquetar o publicar la herramienta; cuentas de usuario en las pantallas.

## Criterios de finalización

- Los 72 RF con prueba en `tools/crecimiento-demostrado/pruebas/`, en verde: 53/53 el 2026-12-25.
- Laboratorio: trampas, sucios, cotejo y siembras N de N; replay idéntico entre procesos.
- `lean/comprueba.sh` comprueba las identidades con el toolchain pineado (exit 0 el 2026-12-25).
- A2A por HTTP real: tarjeta verificada, una tarea COMPLETED con certificado, una REJECTED y una INPUT_REQUIRED
  (REPORTE, 2026-10-02).
- Capturas de Playwright en escritorio y celular (12/12 el 2026-10-02) y `npm run validate` en verde tras el merge
  (32/32 activos el 2026-10-14, BITACORA-CDC).
- La aprobación del laboratorio sobre esta spec.

## Dudas abiertas

- [NECESITA ACLARACIÓN: el goal pedía reutilizar la lectura de ventas de `tools/pymes-marketing` (`./ventas`) y no
  duplicarla; el código normaliza los CFDI por su cuenta con el módulo XML del extractor y el REPORTE no registra
  esa decisión. ¿Se acepta, con el motivo de que allí las notas llegan agregadas y sin ligar a su factura?]
- [NECESITA ACLARACIÓN: el goal ponía como segundo participante A2A el servicio del extractor; el código lee los
  CFDI con su librería, no por su A2A, porque esa skill no devuelve `CfdiRelacionados` ni `InformacionGlobal`. El A2A
  se probó con un cliente de prueba. ¿Hace falta una corrida con otro agente real para dar el A2A por cumplido?]
- [NECESITA ACLARACIÓN: el goal decía que el teorema de Lean y el de la ejecución fueran el mismo enunciado; el CDC
  del 14/10 corrigió que nada los compara (la correspondencia es documental) y la descomposición multiplicativa no
  está formalizada. ¿Basta así, o se pide una prueba que compare enunciados?]
- [NECESITA ACLARACIÓN: el goal pedía un botón «proponer»; la pantalla muestra la propuesta sin botón. ¿Cuál vale?]
- [NECESITA ACLARACIÓN: el goal pedía la atribución clientes × frecuencia × ticket a la vista; hoy sale por el texto,
  el árbol y el certificado de la pregunta de palancas, sin vista propia como la cascada. ¿Basta?]
- [NECESITA ACLARACIÓN: el README de la herramienta, el de la feature y el comentario de la pasarela dicen
  `@a2a-js/sdk` 1.1.0; `package.json` pide 1.3.0 desde el CDC del 2026-11-20. ¿Se corrigen los documentos?]
- [NECESITA ACLARACIÓN: el grafo pinta gris la AISIA y el README de la feature dice «firma pendiente», pero el
  contrato y su AISIA se firmaron el 14/10. ¿Se actualizan esos estados?]
- [NECESITA ACLARACIÓN: la banda del 5 %, n ≥ 20, α = 0.05 y la materialidad de $10,000 son del laboratorio. ¿Quién
  los calibra con una pyme real, y cuándo?]
- [NECESITA ACLARACIÓN: con una pyme real, ¿en qué bóveda va la llave del seudónimo, y se conservan los certificados
  y sus Γ para auditoría (el contrato §4 lo deja pendiente)?]
- [NECESITA ACLARACIÓN: sin medir: una pyme con cientos de miles de tickets, CFDI reales con IEPS o retenciones, y
  si `Math.log` da el mismo certificado de la descomposición en otro motor de JavaScript. ¿Entran antes de una pyme real?]
