# Tareas 020 — El laboratorio como primer cliente real, en su red

> Orden por fases del plan. Cada tarea cierra con evidencia pegada en la sesión, no con una promesa. Las fases 1 a 13 se
> construyen y prueban con datos **sintéticos**. **Ningún dato real entra antes del checkpoint de la fase 14**, y para
> entonces la AISIA de cada tipo de dato tiene que estar firmada (RF-12 lo hace cumplir en el código).

## Fase 0 — Spec, plan, firmas y dudas (sin código)

- [x] **TAR-1 · Spec aprobada** por el laboratorio el 2026-11-30, con diez dudas abiertas.
- [x] **TAR-2 · Plan y tareas aprobados** por el laboratorio el 2026-11-30. `npm run verifica:specs`: 181/181.
- [ ] **TAR-3 · AISIA del laboratorio para este ensayo**, redactada por el agente fuera del registro y firmada por el
      laboratorio: el Oráculo v5 (tipos de dato nuevos, modelo local y MCP dentro del tenant), Growth NOVA revisada, y
      las del Estudio y el Estratega con datos reales. Incluye los plazos de conservación por tipo de dato.
- [ ] **TAR-4 · Enmienda de la spec 017**: el Estratega acepta el caso real del laboratorio, con procedencia por cifra.
      Aprobada antes de tocar su código.
- [ ] **TAR-5 · Dudas que se cierran antes de construir**: quién ocupa cada rol, qué contador revisa el grafo y para
      cuándo, Google Workspace o @gmail.com, Drive sí o no, y el umbral de horas de cierre escrito antes de medir.
- [ ] **TAR-6 · Línea base de horas**: el laboratorio declara las horas de captura y de cierre de su último mes (RF-57).

## Fase 1 — La plataforma lleva productos declarados

- [ ] **TAR-7 · Registro de productos**: el constructor, el preflight, el runtime, las ranuras y la matriz recorren una
      lista declarada en vez de tres productos escritos a mano. Prueba: un producto de juguete entra sin tocar esos
      sitios. Contraprueba: con la lista de antes, cae.
- [ ] **TAR-8 · Contratos de los cuatro productos sin contrato**: extractor, grafo, Estratega 360 y Growth NOVA. Cada uno
      sale de su fuente y entra al registro de generados.
- [ ] **TAR-9 · La app como producto del release**: decidir y construir cómo viaja la imagen de la app (buzón y web)
      hasta una máquina sin internet, con su huella verificada (RF-1).
- [ ] **TAR-10 · Release de laboratorio con los siete productos**, construido desde árbol limpio, firmado y verificado
      contra el ancla, aplicado a un tenant sintético en su red con preflight y aprobación.

## Fase 2 — Perímetro: tres salidas, y nada más

- [ ] **TAR-11 · La puerta por lista de hosts**: el registro de releases, el de reportes y los hosts de lectura de Gmail
      y OAuth de Google (RF-7).
- [ ] **TAR-12 · Registro de cada intento negado** con el nombre del componente, en un archivo que sobrevive al
      contenedor (RF-8).
- [ ] **TAR-13 · Sabotaje del perímetro**: desde cada servicio del tenant se intenta salir a un host fuera de la lista.
      Todos se niegan y quedan registrados. Contraprueba: con la lista abierta, el sabotaje sale en verde y la prueba cae.
- [ ] **TAR-14 · Prueba de RF-6**: un reporte con una cifra o un dato de persona no pasa la puerta.

## Fase 3 — Personas y roles en su red

- [ ] **TAR-15 · Plano de control en su red** con cuentas por persona y sin autorregistro (RF-9). El IdP sintético queda
      rechazado por el tenant real (RF-10).
- [ ] **TAR-16 · Roles nuevos**: «administración y contabilidad» y «responsable de personal», con sus permisos. El
      `aprobador` deja de poder aprobar releases (RF-49).
- [ ] **TAR-17 · Bitácora de consultas a personas**: quién, cuándo y qué (RF-44). Sabotaje: una consulta sin registrar
      hace caer la prueba.
- [ ] **TAR-18 · Aprobación de lo irreversible por rol** (RF-36): enviar, cobrar, publicar o firmar con un partner exigen
      al aprobador.

## Fase 4 — Datos reales: alta desde fuentes, con su guarda

- [ ] **TAR-19 · Alta de tenant desde un manifiesto de fuentes**, sin la derivación de Golfo Norte.
- [ ] **TAR-20 · Guarda de AISIA por tipo de dato** (RF-12): sin AISIA que lo cubra, la carga se rechaza y dice cuál
      falta. Contraprueba con un tipo no cubierto.
- [ ] **TAR-21 · Titular ajeno** (RF-14): un CFDI donde el laboratorio no es emisor ni receptor, o una nómina de otro
      patrón, se rechaza.
- [ ] **TAR-22 · Procedencia y ausencias** (RF-15 a RF-17): origen, huella y fecha por fuente; cada cifra con sus fuentes;
      ausente no es cero.
- [ ] **TAR-23 · Nómina en su almacén aparte** (RF-42 y RF-43): solo el responsable de personal ve nombres; los demás,
      totales. Sabotaje: un rol ajeno pide nombres y no los obtiene. Prueba de que ningún cruce perfila a una persona.

## Fase 5 — Evidencia fiscal

- [ ] **TAR-24 · Cola mensual de CFDI recibidos del laboratorio**, con estado de revisión (RF-18), sobre el buzón.
- [ ] **TAR-25 · Bandera 69-B con fuente y fecha del listado** (RF-19), y nunca como veredicto (RF-21). Se reescribe el
      aviso «ALERTA CRÍTICA» del Oráculo.
- [ ] **TAR-26 · Complementos de pago faltantes** emparejados de verdad, no un aviso para todo PPD (RF-20).
- [ ] **TAR-27 · Aviso de sello no verificado** en cada CFDI (RF-22). Lectura del tipo de cambio y de la cancelación
      (casos límite).
- [ ] **TAR-28 · Deducibilidad por el grafo** a la fecha del hecho, con regla citada (RF-23) y sin veredicto cuando no hay
      regla, está pendiente o es propuesta (RF-24).
- [ ] **TAR-29 · Estado de revisión por regla** (RF-25): sin revisión de contador y firma, nada de 2027 da veredicto. Se
      coordina con la rama `conocimiento/version-2027`.
- [ ] **TAR-30 · Confirmación por persona, con quién y cuándo** (RF-26); dos confirmaciones a la vez dejan una.

## Fase 6 — Backoffice y conciliación

- [ ] **TAR-31 · Decisión del laboratorio**: el backoffice sigue los esquemas 5B y 5D del ERP, o vive en el tenant como
      deuda declarada.
- [ ] **TAR-32 · Importadores** de estados de cuenta, CxC y CxP, compras, inventario y pedidos, y contabilidad (según el
      sistema de origen que diga el laboratorio), con topes de tamaño y fórmulas neutralizadas.
- [ ] **TAR-33 · Conciliación de CFDI contra bancos y contabilidad** (RF-27), con cada diferencia en sus dos lados
      (RF-28) y sin elegir en silencio entre dos fuentes (RF-29).
- [ ] **TAR-34 · Cobranza y pagos por vencer**, con fecha y fuente (RF-30).

## Fase 7 — La capa semántica del laboratorio

- [ ] **TAR-35 · Proyecto dbt del laboratorio** sobre CFDI, bancos y contabilidad, con métricas gobernadas (RF-31).
- [ ] **TAR-36 · Cifras de referencia por tenant**, no las seis globales de Golfo Norte. El preflight las usa (RF-47 y
      RF-48).

## Fase 8 — Estrategia y crecimiento con el caso real

- [ ] **TAR-37 · El Estratega acepta el caso real del laboratorio** (RF-32), tras la enmienda de TAR-4, con procedencia
      o supuesto por cifra (RF-33). Sin marcar, no hay recomendación cerrada (RF-34).
- [ ] **TAR-38 · Expediente de Growth NOVA persistido** y prellenado desde las fuentes cargadas (RF-35).

## Fase 9 — Modelo local

- [ ] **TAR-39 · Tareas y umbrales del laboratorio**, escritos antes de medir (RF-38).
- [ ] **TAR-40 · Servicio local en la GPU** con la imagen de vLLM ya pineada y un modelo pineado. CDC de routing y de
      imagen.
- [ ] **TAR-41 · Medición dentro de la red**: resultado escrito y habilitación solo si pasa (RF-38 y RF-39). Mientras no
      pase, todo funciona sin agente (RF-37).
- [ ] **TAR-42 · El modelo no da veredictos ni cifras** (RF-40), y toda escritura que propone espera a una persona
      (RF-41). La confirmación del freno sale del alcance del agente. Sabotaje: el agente intenta confirmarse a sí mismo.

## Fase 10 — Gmail por persona

- [ ] **TAR-43 · Conexión por persona, solo lectura** (RF-59 y RF-60). Calendar y Drive salen del permiso salvo que
      TAR-5 diga otra cosa.
- [ ] **TAR-44 · Etiquetas elegidas, dueño y compartidas** (RF-61 y RF-62). Sabotaje: otra persona pide el contenido y no
      lo obtiene.
- [ ] **TAR-45 · Desconectar, revocar y borrar** con la lista de lo que se conserva (RF-63 y RF-64). Permiso caducado
      (RF-65).
- [ ] **TAR-46 · Solo lectura y correos sin poder sobre las reglas** (RF-66 y RF-67): un correo con instrucciones,
      sembrado en la prueba, no cambia nada.

## Fase 11 — Conservación, respaldo y restauración

- [ ] **TAR-47 · Plazos por tipo de dato** leídos de la AISIA. Borrado al vencer, con lista de copias (RF-45 y RF-46).
- [ ] **TAR-48 · Inventario de respaldo del tenant** y respaldo de solo lo inventariado (RF-53). Respaldos cifrados.
- [ ] **TAR-49 · Simulacro de restauración** desde una máquina borrada, con RPO y RTO medidos en sintético (RF-54).
      Mientras no haya simulacro, «desconocidos» (RF-55). Un respaldo que no restaura queda fallido (RF-56).

## Fase 12 — Releases de producción

- [ ] **TAR-50 · CDC 5**: el laboratorio decide la custodia de la llave de producción. Llave y ancla nuevas, distintas de
      las del laboratorio de pruebas (RF-52).
- [ ] **TAR-51 · CDC 7**: el constructor exige nombrar un CDC firmado si cambia el runtime o un modelo (RF-51).
      Contraprueba con un cambio de modelo sin CDC.
- [ ] **TAR-52 · Rechazo de un release** con su entrada en la bitácora (caso límite) y vuelta atrás por SLO (RF-50)
      probada con un release que la quema.

## Fase 13 — Instalación medida y costo de servir

- [ ] **TAR-53 · Instalador que registra cada paso** y el total, y que se detiene sin dejar nada a medias (RF-2 y RF-3).
- [ ] **TAR-54 · Registro mensual** de horas de máquina, almacenamiento, memoria máxima y horas de personas, y el costo
      de servir con lo que falta (RF-4 y RF-5).
- [ ] **TAR-55 · Primera instalación en sintético** en la máquina que diga TAR-5, de vacía a primer cierre posible.

## Fase 14 — El ensayo con datos reales (checkpoint humano)

- [ ] **TAR-56 · Checkpoint**: AISIA firmada, reglas de 2027 revisadas y firmadas (o RF-25 sin veredicto), llave de
      producción custodiada. Sin las tres, no entra ningún dato real.
- [ ] **TAR-57 · Instalación en la máquina real**, medida, y carga de las fuentes reales del laboratorio.
- [ ] **TAR-58 · Un mes de operación**: cierre del mes con el paquete, costo de servir del mes.
- [ ] **TAR-59 · Segundo release** con las cifras de referencia del laboratorio: aplicado sin cambios, o rechazado o
      revertido por la regla.
- [ ] **TAR-60 · Restauración real** desde una máquina borrada, con RPO y RTO.
- [ ] **TAR-61 · Informe del ensayo**: las cuatro cifras, la medición del modelo local y lo que quedó «no medido» (RF-58).

## Fase 15 — Validación final

- [ ] **TAR-62 · `npm run validate` completo** tras el último commit, también en el CI.
- [ ] **TAR-63 · Revisor independiente** que re-ejecuta pruebas y sabotajes de cero, sin bloqueantes ni menores abiertos.
- [ ] **TAR-64 · Memoria y estado al día**: la nota de la plataforma, el PRP-020 (fase 15) y el índice de productos.
