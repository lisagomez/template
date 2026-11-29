# Dónde duele el repo, y qué producto lo resolvería — segunda corrida, con enfoque de go-to-market

> **2026-11-28** · commit analizado `dbbaf047` · alcance: el repositorio entero, con los candidatos
> pensados para la estrategia de go-to-market · rol: `/analista-producto`. **Cobertura 89/89** activos
> del inventario (eran 39 en octubre) · **86 hallazgos** con cita verificada (22 de octubre, 64 nuevos) ·
> **26 hipótesis** aparte · **10 casos de uso** · **10 candidatos** (2 vetados). Cada cita la comprobó
> `verifica-evidencia.mjs` en el commit analizado. El mapa de nichos sale de `gtm-nichos.json`, cuyas 340
> citas pasaron la misma comprobación. El dato para la máquina está en `analisis.json`.

## Lo que el laboratorio tiene que decidir

**La advertencia de octubre sigue en pie.** Lo único **medido** en este repo es lo que le duele a la
fábrica. Lo que le duele a un cliente está **declarado** en los contratos, sin cifra y sin cliente. Hoy
hay más productos y más canales construidos, pero ni un cliente con quien medirse (D-01, D-02, D-22). La
importancia para el cliente sigue en `null`.

1. **¿Qué nicho se prueba primero?** Recomendado: el **despacho contable con el buzón de CFDI (P-01)**,
   porque es el único producto construido de punta a punta con un usuario declarado. En paralelo, publicar
   **una landing por nicho (P-10)** para medir cuál de los demás responde. Sin código nuevo en ninguno de los dos.
2. **¿Qué despacho entra al piloto del buzón?** La pregunta es de octubre. El buzón se construyó entero
   el 2026-10-07 y desde entonces está varado justo en ese paso (D-23). Recomendado: uno conocido, con su
   consentimiento firmado y un mes cerrado.
3. **¿Sigue la corrida 1 de las landings?** Está parada desde el 2026-11-05 (D-42). Recomendado: sí, en
   cuanto estén el aviso de privacidad revisado por un abogado y el dominio (D-41).
4. **¿Cuánto le importa a cada nicho su dolor?** Recomendado: cinco entrevistas de media hora por nicho,
   analizadas con el asesor de ventas (P-03). Es la única forma de que la siguiente corrida tenga voz del cliente.

## Lo que dice la evidencia, en cinco líneas

- **Ningún producto tiene cliente real externo, ni costo del dolor medido, ni precio.** Todo corre con
  casos ficticios o sintéticos (D-02). El costo del dolor está «pendiente, no medido» en 25 activos (D-01).
  Ninguna vertical ni herramienta tiene precio (D-30, D-33, D-56), y hay [C-16] contratos pendientes.
- **Los pilotos están construidos y varados en el paso humano**: el buzón sin despacho (D-23), el estudio
  pymes sin consultora (D-34), las landings sin respuesta (D-42) y Soporte SAP sin consultora ni experto
  (D-57, D-62).
- **El canal para medir demanda existe, pero no está publicado.** A las landings de Turno 25 no les falta
  código. Les faltan el aviso de privacidad, el dominio, el servidor y la firma de las rutas (D-41).
- **Los productos nuevos nacen sin contrato** (D-03): SGI, Estratega 360, WhatsApp, centro de mando,
  clínica, Recepción, Ágora, Oráculo y Estudio de dashboards. Y lo que se le enseñaría a un cliente va
  atrasado o exagera (D-31, D-39, D-61).
- **La fábrica sigue siendo cara y su confianza tiene huecos**: una sesión de [C-15] USD, [C-04] tokens
  fijos por sesión, [C-05] de MCP y [C-07] gates apagados (D-07, D-08, D-09, D-10).

## Mapa de nichos declarados (la entrada del paso 2)

Lo que el repo dice de cada nicho, sin añadir nada. Cada celda sale de una ficha de `gtm-nichos.json` con
su cita. **«Declarado» no es «validado»**: este mapa dice qué investigar fuera del repo, no dónde está el
mercado.

| Nicho que declara el repo | Producto | Cliente real | Contrato | Costo del dolor | Precio | Competencia que nombra | Canal declarado |
|---|---|---|---|---|---|---|---|
| Despacho contable con varias pymes mexicanas | Extractor y buzón de CFDI | ninguno | firmado como hipótesis | no medido (lo mide el piloto) | pendiente | ninguna (solo la captura a mano) | el laboratorio elige y acompaña; instalación en su VPS |
| Consultora AMS de SAP, nivel 2 | Soporte SAP | ninguno (solo uso del laboratorio) | firmado como hipótesis | no medido | tres niveles sin cifra | ninguna | vitrina protegida y deck para consultoras |
| Dueño de pyme mexicana sin equipo de marketing | Estudio pymes | ninguno | firmado como hipótesis | sin cifra hasta el piloto | no fijado; banda entre Canva Pro y un community manager | Canva Pro, Metricool, community manager, agencia | consultora de go-to-market como referidora (sin nombre) |
| Admin de pyme de 10 a 200 personas y el consultor ISO que acompaña a varias | Sistema integrado ISO | solo sintéticos | pendiente | no medido; el disparador es la caducidad de los certificados | supuesto: por empresa y asiento de consultor | generadores de documentos genéricos | el consultor, con su marca |
| Despacho, consultor o incubadora que opera con su marca | Estratega 360 | ficticios | pendiente | no declarado | tres niveles con precio null | ninguna | marca blanca |
| Dueño de pyme que factura con CFDI 4.0 | Crecimiento demostrado | sintéticos | firmado como hipótesis | no medido | no declarado | ninguna | copiloto del ERP; A2A apagado |
| Quien dirige una empresa y pide vistas a un analista | Estudio de dashboards | ficticia | no existe | supuesto (días de analista) | no declarado | Hex, Lightdash, ThoughtSpot, Omni | interno |
| Vendedor B2B en campo | Asesor de ventas por voz | piloto interno | firmado como hipótesis | supuesto (media hora por acta) | no declarado | «inteligencia de reuniones» en la nube | no declarado |
| Restaurantes y tiendas locales de Veracruz | Vendedor por WhatsApp | ficticias | pendiente | pendiente | null; suscripción propuesta | Kapso, Twilio | BSP propio y A2A para agencias |
| Turno 25 (y agencias o pymes, como supuesto) | Landing pages | la casa | firmado como hipótesis | no medido | no cobra (uso propio) | ClickFunnels, qubika.com, Elementor | marca blanca y A2A |
| Dueño de pyme que graba en su negocio | Reel | ninguno | firmado como hipótesis | no medido | cobro pendiente | ninguna | no declarado |
| Cadena de CEDIS y sucursales que controla caducidades | Etiquetas GS1 | ficticio | firmado como hipótesis | no medido | no aplica (operación interna) | SAP EWM (como el problema) | se decide con la primera cadena |
| Clínica dental mexicana | Portal del paciente | sintéticas | pendiente | supuesto | no declarado | Doctoralia, Zocdoc | pendiente |
| Negocio de servicios con citas (barbería, taller, consultorio) | Recepción | ficticio | pendiente, sin C3 ni AISIA | no medido | no declarado | ninguna | por decidir |
| Empresa mexicana que planea y ejecuta | Ágora | ficticia | no existe | no declarado | no declarado | monday.com, Linear, Ramp | no declarado |

**Lo que el mapa deja ver para el go-to-market:**

- **Tres nichos tienen ya usuario, contrato y canal declarados**: el despacho contable, la consultora AMS
  de SAP y el dueño de pyme por la consultora de go-to-market. Son los que el paso 2 puede investigar con
  una pregunta concreta.
- **Cuatro canales son de marca blanca o de referidor** (consultor ISO, despacho del Estratega, consultora
  de go-to-market, agencia de landings). El nicho que compra no es el que usa el producto. La investigación
  tiene que mirar a los dos.
- **Solo cinco productos nombran competencia**, y casi siempre como referencia de diseño, no con precios.
  La excepción es la investigación de cobro del estudio pymes.

## Los candidatos

| # | Candidato | Puntuación | Solidez | Casos | Siguiente paso |
|---|---|---:|---|---|---|
| 1 | **P-01** · Buzón de CFDI recibidos para el despacho contable (ya construido: falta el despacho) — [one-pager](propuestas/P-01-buzon-cfdi.md) | 36 | registrada | CU-02, CU-07 | `/new-app` |
| 2 | **P-10** · Landings de nicho de Turno 25 como canal para medir la demanda de cada nicho — [one-pager](propuestas/P-10-landings-canal.md) | 27 | medida | CU-08, CU-07 | `/prp` |
| 3 | **P-03** · Piloto medido con entrevistas: un nicho, cinco conversaciones y el costo del dolor antes y después — [one-pager](propuestas/P-03-piloto-medido.md) | 27 | medida | CU-01, CU-07 | `/spec-generator` |
| 4 | **P-09** · Mesa de soporte SAP para la consultora AMS — [one-pager](propuestas/P-09-soporte-sap.md) | 27 | medida | CU-07, CU-09, CU-10 | `/new-app` |
| 5 | **P-14** · Ficha de venta al día: contrato, precio, README y estado que se le pueden enseñar a un cliente | 27 | medida | CU-09, CU-06 | `/prp` |
| 6 | **P-11** · Estudio de marketing para pymes con la consultora de go-to-market como referidora | 18 | medida | CU-07, CU-09 | `/new-app` |
| 7 | **P-13** · Paquete de marca blanca para despachos: Estratega 360, Oráculo, crecimiento y dashboards en la plataforma | 12 | medida | CU-09, CU-08, CU-01 | `/new-app` |
| 8 | **P-12** · Sistema integrado ISO en marca blanca para el consultor | 8 | medida | CU-09, CU-08 | `/new-app` |

`puntuación = frecuencia × severidad × solidez × reuso ÷ esfuerzo`, cada factor de 1 a 3 con su porqué en
`analisis.json`. La solidez la calcula el verificador como el grado más alto entre los dolores de los
casos de cada candidato. Por eso casi todos salen «medida»: CU-01, CU-08 y CU-09 contienen un hallazgo
medido (por ejemplo, los contratos pendientes que cuenta `verify:gobernanza`). Que la solidez sea medida
**no quiere decir que el dolor del cliente lo esté**. P-01 sale «registrada» porque sus casos solo tienen
dolores declarados y registrados, y aun así queda arriba: es el único al que no le falta código. Los
empates en 27 se ordenan por cuánto acerca cada uno a un cliente real. Los siguientes pasos **se
recomiendan, no se ejecutan**.

**Vetados (C4, no se ponderan):**

- **P-07 · Descarga masiva automática de CFDI del SAT con las credenciales del cliente.** Sigue igual que
  en octubre: exige custodiar la e.firma o la CIEC de terceros, y el vault dedicado no existe. Se
  rediseña (la carga del cliente, P-01) o no se hace.
- **P-15 · Abrir el portal de la clínica a pacientes reales con los canales de hoy.** Un deep link
  reenviado le entrega a otra persona los avisos de un paciente, y la mitigación está pendiente (D-65).
  Los canales reales nunca hablaron con Google ni con Telegram, y el de WhatsApp quedó fuera de `main`
  sin firmar (D-64). El daño cae sobre pacientes, que no firman: primero se rediseña el vínculo.

**No se volvieron a puntuar** los candidatos internos de octubre, porque esta corrida mira el go-to-market:
P-02 (observatorio del costo), P-04 (nodo de integración), P-05 (dictado en cualquier escritorio), P-06
(respaldo verificado) y P-08 (gobernanza empaquetada). Sus dolores siguen abiertos (D-07, D-08, D-15,
D-19). P-08 sigue sin un comprador con nombre y bajó a hipótesis (HP-27).

## Qué cambió desde el 2026-10-02

- **Se cerró**, del todo o en parte:
  - **D-03**, para el extractor y las etiquetas (contratos firmados como hipótesis el 2026-10-13, commit
    `56482d0e`), para el reel (2026-10-13 y 2026-11-21) y para el estudio pymes y crecimiento (#204, #264).
  - **D-14**, en el reel: el riesgo 5 se construyó y la pantalla de consentimientos existe (#202, #213).
    Persiste como patrón: el gate de las specs comprueba la forma, no que lo marcado como hecho esté construido.
- **Persisten los otros veinte**, algunos con cambios:
  - Empeoraron: los gates apagados pasaron de 8 a [C-07] (D-07), las features sin README de 9 a [C-06]
    (D-18) y las reglas que paga opencode llegan a [C-08] tokens (D-17).
  - Mejoraron sin cerrarse: los errores por herramienta bajaron (D-11) y quedan dos CLIs impresos (D-13).
  - D-12 cambió de forma: el padrón dice rojo y los digests versionados ya coinciden (HP-28).
  - No se cerraron D-01, D-02 ni D-22, que son los que importan para vender.
- **Nacieron 64**, casi todos de los 50 activos nuevos. Los que pesan para el go-to-market son:
  - los pilotos varados (D-23, D-34, D-42, D-57, D-62);
  - lo que falta para publicar (D-41, D-45, D-47, D-48, D-49, D-51, D-54);
  - la oferta sin precio ni contrato (D-30, D-33, D-50, D-56, D-72);
  - los datos de terceros de las verticales (D-59, D-60, D-65, D-71, D-75).
- **Las hipótesis HP-01 y HP-02 de octubre no se volvieron a mirar** (la tabla de skills y el registro de
  incidentes vacío): no tocan el go-to-market.
- **Lo que se recomendó en octubre**, P-03 con P-01 como producto del piloto, se construyó a medias:
  el producto sí, el piloto no.

## Casos de uso por categoría

| Caso | Categoría | Quién | Qué se lo impide | Cuánto le cuesta | Dolores |
|---|---|---|---|---|---|
| CU-01 | Validación de mercado | El laboratorio, que decide a qué nicho dedicarle el mes | Sin cliente, sin costo del dolor, sin costo de servir y sin voz del cliente | no medido | 5 |
| CU-02 | Documentos fiscales y contables | El despacho contable | Los CFDI entran a mano; el extractor solo está medido con sintéticos | no medido | 5 |
| CU-03 | Costo y fricción de operar la fábrica | El laboratorio operando agentes | Sesiones caras, contexto cerca del tope, precios del routing vencidos | sesión de [C-15] USD; [C-04] y [C-05] tokens | 7 |
| CU-04 | Confianza en lo construido | El laboratorio que firma o da algo por probado | Gates apagados y pruebas con datos sintéticos | [C-07] gates inactivos | 21 |
| CU-05 | Operación y respaldo | El cliente cuyos datos se guardan, y quien opera | Sin GATE 3, migraciones a mano, visibilidad vigilada solo al desplegar | no medido | 6 |
| CU-06 | Adopción por terceros | Quien llega sin el laboratorio | Features sin README, dictado solo en WSL2 | [C-06] features sin README | 6 |
| CU-07 | Piloto con cliente | El laboratorio, con un producto ya construido | Despacho, consultora y experto sin nombrar; plan sin firma | no medido | 6 |
| CU-08 | Salida al mercado | El laboratorio que quiere publicar o abrir a un tercero | Aviso, dominio, servidor, C3/C4, IdP, Tech Provider, permisos ISO | no medido | 13 |
| CU-09 | Oferta: contrato, precio y lo que se dice | Quien le enseña un producto a un cliente | Sin contrato, sin precio y con estado declarado atrasado | [C-16] contratos pendientes | 12 |
| CU-10 | Datos de terceros | Pacientes, empleados del N3, quien reserva | Deep link reenviado, datos en EE. UU., qué sale a Google | no medido | 5 |

El detalle de cada caso (momento, qué intenta, qué se lo impide) está en `analisis.json`.

## Hallazgos, por grado de evidencia

El grado lo calcula el verificador: el máximo entre las citas válidas de cada hallazgo. «Desde» dice si el dolor ya estaba el 2026-10-02.

### Medida (19)

| Id | De quién | Hallazgo | Caso | Desde |
|---|---|---|---|---|
| D-01 | laboratorio | Ningún producto tiene medido el costo del dolor que promete resolver: sigue igual que en octubre y ahora alcanza a 25 activos | CU-01 | oct |
| D-02 | laboratorio | Ningún producto tiene un cliente real externo: todo corre con casos ficticios o sintéticos, y el único uso real es el de la casa | CU-01 | oct |
| D-03 | laboratorio | Los productos nuevos nacen sin contrato: SGI, Estratega 360, WhatsApp, centro de mando, clínica, Recepción, Ágora, Oráculo y Estudio de dashboards | CU-09 | oct |
| D-04 | laboratorio | La app sigue sin dejar uso registrado: ninguna trayectoria de la aplicación después del 24/09 | CU-01 | oct |
| D-07 | laboratorio | Los gates de integración siguen apagados por falta de un nodo con Docker o Tesseract, y pasaron de 8 a 12 | CU-04 | oct |
| D-08 | laboratorio | Operar la fábrica sigue siendo caro: una sesión de octubre costó 343 USD, y desde el 30/10 no se captura nada | CU-03 | oct |
| D-09 | laboratorio | El contexto que se paga en cada sesión sigue al 94 %: el tope subió y la cifra con él | CU-03 | oct |
| D-10 | laboratorio | Los MCP cuestan 20363 tokens por sesión, la medición tiene tres meses y sigue sin umbral | CU-03 | oct |
| D-11 | laboratorio | Bash sigue siendo la herramienta que más falla, aunque la tasa de errores por herramienta bajó a menos de la mitad | CU-03 | oct |
| D-12 | operador | El padrón dice que Hermes está en rojo por el digest, pero el compose y el ancla versionados ya coinciden: el rojo no se puede comprobar | CU-04 | oct |
| D-13 | laboratorio | De los CLIs impresos quedan 2, los dos con grado parcial, y el de pagos sigue fallando su dogfood | CU-04 | oct |
| D-17 | laboratorio | opencode paga todas las reglas en cada sesión, y su suma ya va al 92 % | CU-03 | oct |
| D-18 | usuario | Las features sin README pasaron de 9 a 22: quien llega a una demo no sabe qué resuelve cada una | CU-06 | oct |
| D-20 | tercero | El vendedor de WhatsApp sigue probado solo contra su simulador de Meta, con C3 y C4 en borrador y sin ser Tech Provider | CU-08 | oct |
| D-40 | laboratorio | Crecimiento demostrado: el gate de Lean está inactivo y nada compara el enunciado de Lean con el del kernel | CU-04 | nuevo |
| D-55 | laboratorio | El índice dice que la AISIA, el C3 y el aviso de la clínica están sin firmar, pero se firmaron para laboratorio el 2026-10-16 | CU-09 | nuevo |
| D-56 | laboratorio | Ninguna vertical tiene precio ni modelo de cobro: todas esperan el plan comercial | CU-09 | nuevo |
| D-72 | laboratorio | Recepción nació como el «producto nuevo» con que se demostró la capa, y no declara ni su dolor ni su costo | CU-09 | nuevo |
| D-82 | laboratorio | Los precios del routing están vencidos (97 días con 90 de vigencia) y el nivel de voz no tiene índices de calidad | CU-03 | nuevo |

### Registrada (14)

| Id | De quién | Hallazgo | Caso | Desde |
|---|---|---|---|---|
| D-06 | operador | El OCR en CPU sigue a ~110 s por página; la GPU AMD ya se midió, pero con 6 escaneos y no concluyente, y el contrato aún dice «GPU: no medido» | CU-02 | oct |
| D-16 | tercero | El aislamiento entre clientes de la app base sigue viviendo en el código hasta el segundo tenant | CU-05 | oct |
| D-19 | usuario | El dictado solo corre en WSL2 sobre Windows: macOS queda fuera por decisión y Linux de escritorio, solo si alguien lo pide | CU-06 | oct |
| D-23 | laboratorio | El piloto del buzón se construyó entero con corpus sintético el 2026-10-07 y está varado en el checkpoint humano: sin despacho, acuerdo, consentimiento ni AISIA | CU-07 | nuevo |
| D-39 | laboratorio | El estado declarado va atrasado: el índice da la spec 017 por borrador, el README de crecimiento da su contrato por pendiente y el del Oráculo dice que no vio datos reales | CU-09 | nuevo |
| D-47 | laboratorio | Plano promete video con voz e IA externa, pero ningún adaptador externo se probó contra el servicio real y la licencia comercial de la voz local no está confirmada | CU-08 | nuevo |
| D-48 | laboratorio | Plano firmó controles «antes de un cliente real» que siguen sin construirse: credenciales de agente que vencen, topes por hora, bitácora en la base, decodificar fotos aparte y render en espacio propio | CU-08 | nuevo |
| D-49 | laboratorio | La plataforma no sabe qué producto lleva primero ni en qué modo; sus superficies siguen en loopback, con IdP sintético, y las fases 13 a 15 esperan firma | CU-08 | nuevo |
| D-51 | usuario | El admin del cliente, quien aprueba cada release, no tiene pantalla: aprueba por CLI, y una aprobación tras reiniciar el A2A queda huérfana (riesgo aceptado hasta el primer partner o cliente) | CU-08 | nuevo |
| D-58 | usuario | La base real de Soporte SAP tiene una sola regla firmada; el resto del triage corre sobre la matriz sintética | CU-04 | nuevo |
| D-68 | usuario | Ágora no se ha medido con personas ni con un modelo real: los topes son de ejemplo, y la fatiga de aprobación y la conducta de los agentes son supuestos | CU-04 | nuevo |
| D-74 | usuario | El caso de uso que declara el centro de mando (operar el negocio en el mostrador) es justo donde falla: con voces de fondo no cierra el turno, y nada se midió en una sala real | CU-04 | nuevo |
| D-81 | laboratorio | El banco de motores deja pasar a quien falsee Host y x-forwarded-for, y no tiene límite de peticiones: sirve solo en el laboratorio | CU-04 | nuevo |
| D-83 | laboratorio | El monorepo se vio público el 26/11, no consta quién lo cambió, y la visibilidad solo se comprueba al desplegar | CU-05 | nuevo |

### Declarada (53)

| Id | De quién | Hallazgo | Caso | Desde |
|---|---|---|---|---|
| D-05 | usuario | La calidad del extractor sigue medida con corpus sintético: umbrales y KPI esperan el corpus real | CU-02 | oct |
| D-14 | tercero | El gate de las specs comprueba la forma, no que lo marcado como hecho esté construido | CU-04 | oct |
| D-15 | tercero | Ningún producto puede prometer un tiempo de recuperación: GATE 3 sigue abierto en el servidor y en cada producto | CU-05 | oct |
| D-21 | operador | Los CFDI recibidos siguen entrando a mano al ERP: su buzón 5B.2 no tiene código, el piloto hizo uno propio en la app, y leer el XML no autentica | CU-02 | oct |
| D-22 | laboratorio | El analista sigue sin poder medir cuánto le importa un dolor al cliente: no hay voz del cliente | CU-01 | oct |
| D-24 | laboratorio | La medición del piloto tiene abiertas las dudas que la validan: si el manual corre en doble no mide el buzón, y no hay mínimo de pymes ni máquina decidida | CU-07 | nuevo |
| D-25 | laboratorio | El ERP se ofrece en marca blanca con el anexo del contrato por completar y sin el contador que audite sus reglas fiscales | CU-09 | nuevo |
| D-26 | tercero | Las reglas fiscales del conocimiento (deducibilidad, registro contable) no están verificadas contra la fuente oficial | CU-02 | nuevo |
| D-27 | laboratorio | El parser en lenguaje natural del motor de reglas no está medido con un modelo real, y el conocimiento no se ha publicado | CU-02 | nuevo |
| D-28 | tercero | Las etiquetas no se han probado en físico, sus umbrales de caducidad son de ejemplo y todo lo medido es ficticio | CU-04 | nuevo |
| D-29 | tercero | Antes de la primera pyme, el SGI espera permisos que no son código: el cotejo del catálogo por un auditor líder, la licencia del texto ISO, el aviso de privacidad revisado y sacar datos reales al modelo | CU-08 | nuevo |
| D-30 | laboratorio | Ningún producto tiene precio ni plan comercial: los manifiestos lo dejan en null hasta el ERP-7 | CU-09 | nuevo |
| D-31 | laboratorio | El concepto de producto dice que el extractor tiene clientes que lo compran solo; su contrato dice que el primer cliente está pendiente | CU-09 | nuevo |
| D-32 | laboratorio | El puente A2A, el canal declarado para que otros agentes usen el extractor, no se ofrece a partners y le faltan credenciales y cuota por partner | CU-08 | nuevo |
| D-33 | laboratorio | Ningún activo del grupo tiene precio: la única investigación de precio con fuentes externas no lo fija y dice que hoy no se puede cobrar | CU-09 | nuevo |
| D-34 | laboratorio | El piloto del estudio pymes no ha empezado: el plan sigue sin firma, la consultora GTM sin nombre ni compromiso firmado y la app sin desplegar | CU-07 | nuevo |
| D-35 | laboratorio | El costo de servir no está medido: el LLM es simulado o está apagado en cuatro productos, y dos tarifas de Meta sin verificar mueven ~57 veces el costo del vendedor | CU-01 | nuevo |
| D-36 | tercero | Estratega 360: el plan de vida de cada parte vive en el estado de la página y las reglas de cumplimiento siguen «por sembrar» | CU-04 | nuevo |
| D-37 | tercero | El Oráculo solo tiene uso real del propio laboratorio: entregarlo a otra empresa con sus datos no tiene AISIA, y el único correo real no dio triage | CU-08 | nuevo |
| D-38 | usuario | El agente del Estudio de dashboards no llega al 90 % por tipo: crear y filtrar quedan por debajo en el set a ciegas | CU-04 | nuevo |
| D-41 | laboratorio | Las landings de Turno 25 no pueden salir a internet: faltan el aviso vigente (abogado y razón social), servidor, dominio, liga de agenda y la firma de las rutas públicas | CU-08 | nuevo |
| D-42 | laboratorio | Ningún KPI de usuario de las landings está medido: la conversión es desconocida, los 10 minutos del editor no se midieron y la parada de la corrida 1 espera respuesta desde el 2026-11-05 | CU-07 | nuevo |
| D-43 | tercero | El Supervisor de landings caza palabras, no promesas: una página aprobada puede llevarle al visitante una promesa falsa | CU-04 | nuevo |
| D-44 | laboratorio | Las siembras con navegador real del Supervisor no corren en ningún gate, y el chequeo de desborde pasó 53 siembras sin dar rojo nunca | CU-04 | nuevo |
| D-45 | laboratorio | El trío no tiene C3, C4 ni CDC firmados y su A2A solo escucha en 127.0.0.1: el canal «otro agente pide una landing por A2A» no se puede abrir | CU-08 | nuevo |
| D-46 | laboratorio | La fábrica duplica piezas del trío: dos tríos (Hermes y este), la tercera copia del token HMAC y tres pares ejecutor-supervisor sin migrar | CU-03 | nuevo |
| D-50 | laboratorio | Los productos que lleva la plataforma (Oráculo y Estudio de dashboards) no tienen contrato, y sin costo medido por tenant el plan no se publica | CU-09 | nuevo |
| D-52 | laboratorio | El estudio documental no ha entregado ningún documental, el guion no converge solo y no tiene contrato, ICP de pago ni precio | CU-09 | nuevo |
| D-53 | tercero | Un guion de documental aprobado por el crítico todavía trae errores reales sobre empresas y personas que no firmaron nada | CU-04 | nuevo |
| D-54 | operador | El reel no puede ir a producción: el render está bloqueado (fase 16) y el registro abierto con la subida de 200 MB deja llenar el disco del servidor | CU-08 | nuevo |
| D-57 | operador | Soporte SAP: el único uso real es el del propio laboratorio, que lee a mano cada dump de SAP que le llega | CU-07 | nuevo |
| D-59 | tercero | Para salir del laboratorio, Soporte SAP necesita cumplir diez condiciones, y varias protegen a empleados del N3 que no firmaron nada | CU-10 | nuevo |
| D-60 | tercero | En el modo gestionado, los datos de los empleados del N3 viven en Estados Unidos: Supabase no tiene región en México | CU-10 | nuevo |
| D-61 | usuario | El README comercial de Soporte SAP da D6 por abierta, cuando el contrato la decidió el 2026-10-10 | CU-09 | nuevo |
| D-62 | laboratorio | La mesa del experto ya está alojada, pero el experto SAP real no ha entrado: el laboratorio hace de experto | CU-07 | nuevo |
| D-63 | tercero | El asistente de la clínica se midió con un corpus escrito por el laboratorio y con voz sintética, y ningún dentista ni abogado lo revisó | CU-04 | nuevo |
| D-64 | tercero | El portal deja fuera a quien no tiene correo ni Telegram, y el canal de WhatsApp quedó construido fuera de main y sin firmar | CU-06 | nuevo |
| D-65 | tercero | Ningún canal real de la clínica habló con Google ni con Telegram, y un deep link reenviado le entrega a otra persona los avisos de un paciente | CU-10 | nuevo |
| D-66 | laboratorio | Ninguna vertical tiene base de producción: los esquemas están validados en efímero y sin aplicar, y Ágora no puede dar de alta una organización | CU-05 | nuevo |
| D-67 | usuario | El asistente de Ágora contesta «no lo sé» a una de cada cuatro peticiones | CU-04 | nuevo |
| D-69 | laboratorio | Desde noviembre, el laboratorio de Ágora muestra en 0 el gasto del mes | CU-04 | nuevo |
| D-70 | usuario | El calendario nunca corrió contra Google: todas las agendas de las verticales son el simulador | CU-04 | nuevo |
| D-71 | tercero | El índice dice que el calendario lo usan WhatsApp y la voz, pero lo consumen la clínica, Recepción y Ágora, y en Recepción nadie ha decidido qué datos de quien reserva salen | CU-10 | nuevo |
| D-73 | usuario | El mostrador de Recepción pide unos 2,5 GB de pesos de voz, y nadie lo ha medido en la máquina de un negocio | CU-06 | nuevo |
| D-75 | tercero | El HUD de business-os, destino declarado del centro de mando, subía las notas de voz a un bucket público y su ESC aborta todas las sesiones; la propuesta de arreglo no se aplicó aquí | CU-10 | nuevo |
| D-76 | usuario | La diarización que sostiene el «mapa de quién decide» del asesor no iguala a Deepgram o AssemblyAI y se midió con voces en inglés y reuniones sintéticas | CU-04 | nuevo |
| D-77 | tercero | Si el registro de cuentas está abierto no se ve desde el código, y la cuenta entra sin confirmar el correo | CU-05 | nuevo |
| D-78 | operador | Las migraciones de la app se aplican a mano sin historial, y el PRP de parametrización todavía dice «BD no aplicada» | CU-05 | nuevo |
| D-79 | usuario | El dashboard de la app base, en beta como pieza de producto, es una página vacía | CU-06 | nuevo |
| D-80 | laboratorio | Turno 25, la marca con la que se saldría al mercado, no tiene logo, su v1.1 espera decisión y su canal propio (las landings) no está publicado | CU-08 | nuevo |
| D-84 | laboratorio | Los siete CLIs de Soporte SAP son «no medido»: por contrato no se usan en producción | CU-04 | nuevo |
| D-85 | laboratorio | Ninguna herramienta tiene un scope real: todas se llaman @tu-scope/ y no hay ninguna publicada | CU-08 | nuevo |
| D-86 | usuario | La capa común no deja confirmar lo irreversible sin ratón, y la heredan todos los productos que se componen en ella | CU-06 | nuevo |

## Hipótesis (sin cita que las sostenga: no son hallazgos)

Las de compra («X pagaría por Y») son la lista de trabajo del paso 2, la investigación de mercado: cada una dice qué la confirmaría.

| Id | Hipótesis | Qué la confirmaría |
|---|---|---|
| HP-03 | Una pyme pagaría por el estudio de marketing (persiste) | el piloto con 1 o 2 pymes (plan sin firma, consultora sin identificar, app sin desplegar), las cuatro preguntas Van Westendorp del anexo D hechas por el laboratorio, y las cuentas (fase 9 del PRP-006) antes de cualquier cobro |
| HP-04 | Un despacho contable pagaría por el buzón de CFDI recibidos | elegir el despacho (TAR-21), cinco entrevistas con las preguntas del caso CU-02 y el mes previo de captura manual medido (TAR-22) |
| HP-05 | El dominio de deducibilidad del grafo daría al buzón un valor que el despacho no tiene hoy («¿es deducible?» junto a cada CFDI) | verificar esas reglas contra el DOF (G1-10) y ver en el piloto si la pregunta aparece en el trabajo real del despacho |
| HP-06 | El consultor ISO con marca blanca es el canal del SGI: uno trae a varias pymes | un consultor real que lo use con al menos una pyme, y la entrevista /new-app del contrato del SGI |
| HP-07 | Once productos del índice no tienen manifiesto, entre ellos el ERP, las etiquetas, el extractor y el SGI | capturar `npm run verifica:productos` en docs/analisis/2026-11-28/mediciones/ (medidores.mjs no lo incluye) para citarlo como medición |
| HP-08 | Con GPU, el OCR del extractor deja de ser el cuello de botella del despacho | el corpus real de al menos 100 páginas y medir la máquina del despacho (duda 5 de la spec 015); para CFDI con XML el OCR ni se usa |
| HP-09 | Un despacho, consultor o incubadora pagaría por operar el Estratega 360 con su marca | las primeras cinco entrevistas (ERP-7) que fijan el precio, el contrato /new-app y un despacho real con una mesa real |
| HP-10 | Una agencia pagaría por leer el ROAS de sus pymes por A2A | una agencia que lo pida, la pasarela expuesta con C3 + C4 firmados, y el ROAS medido contra Meta real y no contra el simulador |
| HP-11 | Los sectores regulados comprarían el asesor de ventas porque nada sale de la máquina | la entrevista /new-app antes de la Etapa 2 (terceros) y un vendedor externo de un sector regulado que lo use |
| HP-12 | Un despacho contable compraría el Oráculo en un plan de marca blanca multi-inquilino | una AISIA para datos de otra empresa, la decisión C4 del modo nube, un precio y una primera empresa o despacho que lo reciba |
| HP-13 | La consultora GTM del piloto sería el primer canal de venta, como referidora con comisión recurrente | la consultora identificada con el anexo C firmado, y más de una consultora que lo pida antes de reventa o marca blanca |
| HP-14 | El dueño de una pyme decide mejor con una respuesta demostrada que con un tablero | una pyme real que declare su ontología y sus supuestos, y la proporción de decisiones apoyadas en respuestas demostradas medida en ella |
| HP-15 | Una agencia o pyme pagaría por el generador y editor de landings en marca blanca | una agencia real dando de alta un cliente (corpus, marca, funnel) y el contrato revisado con precio, canal y su AISIA, como pide el propio §3 |
| HP-16 | Las landings de Turno 25 son el canal de adquisición de otros productos del repo (despachos contables → extractor, CEDIS → etiquetas, pymes por WhatsApp → vendedor) | publicar al menos una landing por nicho y medir diagnósticos agendados por nicho (corrida 2), lo que exige antes cerrar G2b-03 |
| HP-17 | El estudio documental es vendible a terceros y no solo un canal propio de contenido | una decisión del laboratorio sobre si es producto (contrato con /new-app, ICP y precio) y un primer documental entregable |
| HP-18 | Hay clientes B2B que pagarían por el modo «en su red» de la plataforma por residencia en México | un primer cliente con datos sensibles que elija ese modo (fase 15 del PRP-020) y su costo medido por tenant |
| HP-19 | Una consultora AMS de SAP pagaría por Soporte SAP | una consultora real que vea la vitrina y entregue su corpus con consentimiento (D9), la cifra de D5 y las horas de consultor ahorradas medidas en su operación |
| HP-20 | Una clínica dental mexicana elegiría este portal frente a Doctoralia o Zocdoc | el /new-app con una clínica real (precio y canal) y la comparación de su costo actual frente a esas alternativas |
| HP-21 | Ágora tiene un comprador | un segmento concreto, un manifiesto en productos/ con quienPaga y un contrato con /new-app; hoy no hay ni fila pendiente en el índice (G3-02) |
| HP-22 | La vitrina protegida en Vercel es el canal de venta de Soporte SAP | un registro de a quién se invitó a la vitrina y qué respondió: el repo no tiene ninguno |
| HP-23 | Un negocio de servicios con citas pagaría por un asistente de mostrador sin IA y con voz local | una entrevista /new-app con un negocio real y la medición de la máquina de su mostrador |
| HP-24 | Un vendedor B2B de un sector regulado pagaría por un acta de reunión que no saca el audio de su máquina | la entrevista /new-app con vendedores reales (precio y canal) y el piloto de dos semanas con voz propia que mida minutos ahorrados por reunión |
| HP-25 | El centro de mando por voz tiene mercado propio en el mostrador de una pyme, y no solo como HUD de business-os | la decisión del laboratorio sobre producto propio o referencia, y una prueba con voz real en un mostrador real con clientes hablando de fondo |
| HP-26 | Un tercero instala el dictado en su máquina en menos de 20 minutos | una instalación hecha por alguien ajeno al laboratorio en un Windows con WSL2 que no sea esta máquina, cronometrada con las acciones humanas contadas |
| HP-27 | La gobernanza empaquetada (P-08) se vendería a un comprador enterprise | Un comprador con nombre (empresa o persona) que haya pedido la capa o una auditoría, una entrevista con él y una decisión del laboratorio de sacarla del monorepo privado. Hoy ninguna fuente nombra comprador, y verifica:privado trata lo defendible como algo que no sale |
| HP-28 | El rojo de Hermes que afirma el padrón ya no existe (A0), o es otro (A3, el tag re-publicado) | Correr `npm run vigila:hermes` con red y guardar su informe (no se versiona). Lo corre el laboratorio, porque escribe en la raíz del repo y esta corrida no escribe ahí |

## Las hipótesis con que llegó el pedido

| Id | Hipótesis | Veredicto | Por qué |
|---|---|---|---|
| H1 | Desde octubre, los activos nuevos cambian el ranking de candidatos | **parcial** | Lo cambian: entran cinco candidatos (P-09 a P-14) y el buzón sube al primer lugar porque ya está construido (D-23). Pero lo mueven el reuso y el esfuerzo, no la evidencia: ningún candidato externo tiene un dolor de cliente medido, ningún producto tiene precio (D-56) y los nuevos nacen sin contrato (D-03). El canal nuevo, las landings, no está publicado (D-41). |
| H2 | Sigue sin existir evidencia medida de dolor de cliente externo | **confirmada** | Ningún producto tiene cliente real (D-02) ni costo del dolor medido (D-01), y el repo sigue sin voz del cliente (D-22). Los hallazgos medidos que hablan de usuarios miden el estado del repo (README que faltan, contratos pendientes), no lo que el cliente dice. |

## Cobertura del inventario

**89/89** activos mirados: 88 con dolores y uno sin dolor, con la cita de que se miró
(`TPL-ejemplo-herramienta`, el andamio que se copia). Ninguno quedó sin mirar. La lectura se repartió en
seis grupos (documentos y fiscal; growth y ventas; landings, video y plataforma; verticales; voz y app
base; fábrica e infraestructura). Cada uno entregó sus citas verificadas con `grep -F`, y después todas
pasaron por el verificador del repo.

## Método y límites

- **Una foto del commit `dbbaf047`** (`origin/main` del 2026-11-28), leída en un worktree propio para no
  mover el árbol de otras sesiones. El `main` local iba cuatro commits atrás. Los archivos sin commitear
  del árbol principal (el goal Growth NOVA, trayectorias de noviembre) **no entran**: no están en la foto.
- **Las cifras salen de los medidores** (`scripts/analista-producto/medidores.mjs`, once en verde) y de
  artefactos versionados con su comando. Ninguna sale de la cabeza del analista.
- **El grado lo calcula el verificador.** D-83 (el repo se vio público el 26/11) se declara registrada
  aunque una de sus citas es una medición, porque esa medición solo dice dónde corre el gate. Por eso el
  verificador cuenta una medida más que la tabla.
- **El verificador comprueba que la cita esté en la fuente, no que signifique lo que el hallazgo concluye.**
  Eso es juicio. Los títulos de los hallazgos que se fundieron entre grupos (D-01, D-02, D-03, D-07, D-15,
  D-18) se reescribieron para cubrir a todos sus activos.
- **El mapa de nichos copia lo que el repo declara.** No investiga el mercado, no estima tamaños y no
  compara precios de competidores. Ese es el paso 2.
- **Las hipótesis no interrumpen**: son resultado. Las de compra («X pagaría por Y») son la lista de trabajo
  del paso 2.

### Cifras y el comando que las produjo

| Cifra | Valor | Qué es | Comando |
|---|---|---|---|
| [C-04] | 11797 | tokens que se pagan en cada sesión (94 % de 12500) | `npm run mide:contexto` |
| [C-05] | 20363 | tokens de 5 servidores MCP por sesión, con 4 sin medir | `npm run mide:contexto` |
| [C-06] | 22 | features sin README | `npm run revisa:readmes` |
| [C-07] | 12 | gates declarados inactivos | `npm run gates` |
| [C-08] | 5967 | tokens de reglas que opencode paga en cada sesión | `npm run mide:contexto` |
| [C-09] | 94% | de su presupuesto ocupa la memoria del proyecto | `npm run mide:contexto` |
| [C-11] | 179/179 | comprobaciones del verificador de gobernanza | `npm run verify:gobernanza` |
| [C-12] | 1558 | commits en la historia analizada | `git rev-list --count HEAD` |
| [C-13] | 477 | merges (PR) en la historia analizada | `git rev-list --count --merges HEAD` |
| [C-14] | 373 | unidades del repo con asiento en el inventario | `npm run verifica:inventario` |
| [C-15] | 343.3822 | USD de la sesión de fábrica más cara de octubre | `npm run trayectorias:captura` |
| [C-16] | 6 | contratos de producto pendientes declarados | `npm run verify:gobernanza` |
