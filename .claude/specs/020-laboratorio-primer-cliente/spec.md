# Spec 020 — El laboratorio como primer cliente real: gestión empresarial agéntica en su red

> **Estado: aprobada por el laboratorio el 2026-11-30** (redactada el mismo día con `/spec-generator`), con diez dudas
> abiertas. El plan y las tareas se escriben después de aprobarla y tienen su propia aprobación.
>
> **Origen**: la fase 15 del PRP-020 («primer cliente real»), que la spec 019 deja fuera de su alcance porque trae
> datos reales. Las decisiones salen de la entrevista con el laboratorio del 2026-11-29 y 2026-11-30:
>
> - **Cliente**: el propio laboratorio. **Modo**: en su red.
> - **Alcance**: el paquete de evidencia fiscal que la estrategia del 2026-11-29 pone como primer nicho (extractor
>   documental, buzón de CFDI, Oráculo y grafo de conocimiento en su versión 2027) **más** la capa de crecimiento
>   (Estudio de dashboards, Estratega 360 y Growth NOVA), todo con los datos reales del laboratorio. Es el ensayo
>   general antes del primer despacho.
> - **Datos**: CFDI emitidos y recibidos; documentos y correos; nómina y expedientes; las cifras del negocio; y el
>   backoffice: bancos y tesorería, cobranza y pagos, compras, inventario y pedidos, y contabilidad.
> - **Correos**: cada persona conecta sus propias cuentas de Gmail, solo para lectura y solo con las etiquetas que
>   elige (2026-11-30). Usar el Gmail del laboratorio fue una prueba; lo que se ensaya es la capacidad de producto.
> - **Parte agéntica**: un modelo local que se mide antes de habilitarse. Mientras no pase, todo funciona sin agente.
> - **Daño sin atacante**: el laboratorio reconoció a las cuatro partes (empleados, proveedores y clientes, socios y
>   partners, y personas en correos y documentos).
> - **Lo que el ensayo demuestra**: instalación y costo de servir, horas del cierre mensual, restauración probada y
>   una actualización que no cambia cifras.
>
> **Se apoya** en la spec 019 (la plataforma y su modo en su red), la 015 (el buzón de CFDI), la 010 (el extractor en
> la infraestructura del cliente), la 017 (Estratega 360) y la 004 (el grafo). No las redefine: cierra el QUÉ de su
> primer uso con datos reales. El informe de estrategia del 2026-11-29 vive en la carpeta del laboratorio, fuera del
> repo.

## Contexto y objetivo

Turno 25 tiene productos que funcionan en el laboratorio, pero ninguno tiene un cliente real. Por eso le faltan las
cifras con las que se le ofrece algo a un despacho: cuánto cuesta instalarlo y servirlo, cuántas horas le quita al
cierre del mes, si un respaldo se puede restaurar y si una actualización le cambia a alguien sus cifras. Además, hoy
no se puede prometer a la vez que la gestión es «agéntica» y que es «local»: los agentes usan un modelo en la nube y
ningún modelo local se ha medido.

El laboratorio será su propio primer cliente: correrá el paquete completo con sus datos reales, en su red, por la
plataforma. El objetivo es que el laboratorio opere su propia gestión así, que **nada salga de su red**, que ningún
dato de un tercero quede expuesto a quien no lo necesita, y que el ensayo deje medidas las cuatro cifras con las que
se ofrece el paquete al primer despacho.

## Usuarios / actores

- **El laboratorio como cliente**, un equipo de 2 a 5 personas, con estos roles:
  - **Admin de organización**: da de alta a las personas y **aprueba cada release** sobre su informe.
  - **Admin de datos**: carga las fuentes y responde por su procedencia.
  - **Administración y contabilidad**: revisa la cola de CFDI y confirma lo que se contabiliza o se deduce.
  - **Dirección**: consulta cifras, tableros y estrategia.
  - **Aprobador**: autoriza lo irreversible (enviar, cobrar, publicar, firmar con un partner).
  - **Responsable de personal**: el único rol que ve la nómina y los expedientes con nombre.
- **El laboratorio como proveedor**: construye y firma los releases, y firma la AISIA, los CDC y las reglas.
- **Un contador externo**: revisa las reglas fiscales del grafo antes de que den veredictos sobre 2027. No opera el
  sistema.
- **El agente de sync** del tenant del laboratorio: verifica, prueba, espera la aprobación, aplica, vigila y revierte.
- **El agente con modelo local**, solo después de pasar su medición.
- **Terceros cuyos datos entran sin ser usuarios**: empleados, proveedores y clientes, socios y partners, y las
  personas que aparecen en correos, contratos y estados de cuenta.

## Historias de usuario

- H1: Como laboratorio quiero instalar el paquete completo en una máquina de mi red y saber cuánto tardé y cuánto me
  cuesta operarlo, para ponerle precio al despacho.
- H2: Como administración quiero revisar cada mes los CFDI recibidos con la bandera 69-B y su fuente, y la
  deducibilidad citada con la ley vigente a la fecha, para cerrar el mes sin deducir facturas de un EFOS.
- H3: Como dirección quiero ver ventas, compras, caja y cobranza desde los CFDI, los bancos y la contabilidad reales,
  con la procedencia de cada cifra.
- H4: Como dirección quiero que el Estratega 360 y Growth NOVA trabajen con las cifras reales de Turno 25, para
  decidir términos con partners y dónde crecer sin supuestos escondidos.
- H5: Como admin quiero que una actualización llegue probada contra mis cifras y con mi aprobación, y que no me cambie
  una cifra de referencia.
- H6: Como laboratorio quiero borrar la máquina, restaurarla del respaldo y saber cuánto perdí y cuánto tardé.
- H7: Como persona empleada quiero que mi salario y mis datos solo los vea quien los necesita para su trabajo.
- H8: Como laboratorio quiero un agente que corra dentro de mi red, y solo cuando haya demostrado que hace bien las
  tareas del laboratorio.
- H9: Como persona del equipo quiero conectar mis cuentas de Gmail y elegir qué etiquetas se leen, para que mis correos
  de trabajo entren sin que nadie más vea los demás.

## Requisitos funcionales (criterios de aceptación en EARS)

### Alcance, instalación y costo de servir

- RF-1: EL SISTEMA entregará al laboratorio, en un solo release firmado de la plataforma, el extractor documental, el buzón de CFDI, el Oráculo, el grafo de conocimiento en su versión 2027, el Estudio de dashboards, el Estratega 360 y Growth NOVA.
- RF-2: CUANDO el laboratorio instale el release en una máquina nueva de su red, EL SISTEMA registrará la duración de cada paso y la total, de la máquina vacía al primer cierre de mes posible.
- RF-3: SI un paso de la instalación falla, ENTONCES EL SISTEMA se detendrá en ese paso, dirá cuál fue y no dejará una instalación a medias que parezca completa.
- RF-4: MIENTRAS el tenant del laboratorio opere, EL SISTEMA registrará cada mes las horas de máquina, el almacenamiento, la memoria máxima y las horas de personas dedicadas a operarlo.
- RF-5: CUANDO cierre un mes de operación, EL SISTEMA calculará el costo de servir de ese mes a partir de lo registrado y dirá qué partidas faltan.

### Perímetro: en su red

- RF-6: EL SISTEMA no enviará fuera de la red del laboratorio ningún documento, cifra ni texto de sus datos.
- RF-7: EL SISTEMA solo permitirá tres salidas de la red: bajar releases firmados, subir el reporte del sync (estados, huellas y conteos, nunca cifras ni datos de personas) y leer las cuentas de Gmail que cada persona conecte.
- RF-8: SI un componente intenta una conexión distinta de esas tres salidas, ENTONCES EL SISTEMA la bloqueará y la registrará con el nombre del componente.
- RF-9: EL SISTEMA identificará a cada persona del equipo con una cuenta propia, sin cuentas compartidas.
- RF-10: SI alguien intenta entrar con la identidad sintética del laboratorio de pruebas, ENTONCES EL SISTEMA la rechazará.

### Datos reales que entran

- RF-11: EL SISTEMA aceptará como fuentes solo los CFDI, los documentos y correos etiquetados, la nómina y los expedientes del personal, los estados de cuenta, las cuentas por cobrar y por pagar, las compras, el inventario y los pedidos, y la contabilidad del laboratorio.
- RF-12: SI no hay una AISIA firmada que cubra un tipo de dato, ENTONCES EL SISTEMA rechazará su carga y dirá qué AISIA falta.
- RF-13: CUANDO el laboratorio cargue sus CFDI emitidos y recibidos, EL SISTEMA los leerá del XML y no de su representación impresa.
- RF-14: SI una carga trae documentos cuyo titular no es el laboratorio, ENTONCES EL SISTEMA la rechazará y dirá por qué.
- RF-15: CUANDO se cargue una fuente, EL SISTEMA guardará su origen, su huella y la fecha de carga.
- RF-16: EL SISTEMA mostrará junto a cada cifra derivada las fuentes de las que sale.
- RF-17: SI falta una fuente, ENTONCES EL SISTEMA dirá que está ausente y no la tratará como cero.

### Evidencia fiscal

- RF-18: CUANDO cierre un mes, EL SISTEMA presentará la cola de CFDI recibidos del mes con el estado de revisión de cada uno.
- RF-19: EL SISTEMA mostrará en cada CFDI de la cola la bandera 69-B con la fuente y la fecha del listado que la produjo.
- RF-20: EL SISTEMA avisará en cada CFDI con pago en parcialidades qué complementos de pago faltan.
- RF-21: EL SISTEMA nunca presentará la bandera 69-B como veredicto sobre el CFDI ni sobre el proveedor.
- RF-22: EL SISTEMA avisará en cada CFDI que su sello no se verificó.
- RF-23: CUANDO se pregunte si un gasto es deducible, EL SISTEMA responderá con el veredicto del motor de reglas y la regla citada vigente a la fecha del hecho.
- RF-24: SI no hay regla vigente a la fecha del hecho, o la regla está pendiente de la autoridad o es una propuesta, ENTONCES EL SISTEMA no dará veredicto y lo dirá con una forma que no se confunda con una respuesta.
- RF-25: MIENTRAS las reglas fiscales de 2027 del grafo instalado no tengan la revisión de un contador y la firma del laboratorio, EL SISTEMA no dará veredictos sobre hechos de 2027 y lo dirá.
- RF-26: EL SISTEMA no contabilizará ni marcará como deducible ningún CFDI sin la confirmación de una persona con el rol de administración y contabilidad.

### Backoffice y cifras

- RF-27: EL SISTEMA conciliará los CFDI contra los movimientos bancarios y contra la contabilidad del laboratorio.
- RF-28: SI la conciliación encuentra una diferencia, ENTONCES EL SISTEMA la mostrará con sus dos lados y sus dos fuentes.
- RF-29: SI dos fuentes dan cifras distintas para el mismo concepto, ENTONCES EL SISTEMA mostrará las dos y no elegirá una en silencio.
- RF-30: EL SISTEMA mostrará la cobranza y los pagos por vencer con su fecha de vencimiento y su fuente.
- RF-31: CUANDO dirección pida una cifra en el Estudio, EL SISTEMA la calculará desde una métrica gobernada y mostrará su definición, sus filtros y sus fuentes.

### Estrategia y crecimiento

- RF-32: DONDE el caso sea el del propio laboratorio, EL SISTEMA dejará que el Estratega 360 corra con las cifras reales de Turno 25 marcadas como caso real.
- RF-33: CUANDO el Estratega 360 o Growth NOVA usen una cifra, EL SISTEMA la tomará de las fuentes del laboratorio con su procedencia o la marcará como supuesto con su origen.
- RF-34: EL SISTEMA no presentará como recomendación cerrada unos términos con socios o partners, ni una meta de crecimiento, que se apoyen en un supuesto sin marcarlo.
- RF-35: CUANDO Growth NOVA retome la entrevista de descubrimiento de Turno 25, EL SISTEMA llenará los campos que ya tienen fuente en los datos cargados y preguntará solo los que falten.
- RF-36: EL SISTEMA no ejecutará ningún paso irreversible (enviar, cobrar, publicar o firmar con un partner) sin la aprobación de una persona con el rol de aprobador.

### Agente con modelo local

- RF-37: MIENTRAS ningún modelo local haya pasado su medición, EL SISTEMA funcionará sin agente: extracción, reglas, cifras y propuestas deterministas.
- RF-38: CUANDO se proponga un modelo local como agente, EL SISTEMA lo medirá dentro de la red del laboratorio contra tareas del propio laboratorio, con umbrales escritos antes de medir.
- RF-39: SI el modelo no alcanza un umbral, ENTONCES EL SISTEMA no lo habilitará y registrará qué umbral falló.
- RF-40: EL SISTEMA no dejará que el modelo dé veredictos ni cifras: el veredicto lo da el motor de reglas y las cifras salen de las métricas.
- RF-41: CUANDO el agente proponga una escritura, EL SISTEMA la dejará pendiente hasta que una persona la apruebe.

### Datos de personas

- RF-42: EL SISTEMA mostrará la nómina y los expedientes con nombre solo al rol de responsable de personal, y a los demás roles solo totales que no identifiquen a nadie.
- RF-43: EL SISTEMA no cruzará recibos de nómina, registros de jornada ni correos para perfilar a una persona.
- RF-44: CUANDO alguien consulte los datos de una persona, EL SISTEMA registrará en la bitácora quién, cuándo y qué consultó.
- RF-45: EL SISTEMA conservará cada tipo de dato solo el plazo que fije la AISIA del laboratorio para ese tipo.
- RF-46: CUANDO venza el plazo de un dato, EL SISTEMA lo borrará y dirá qué copias lo conservan todavía y hasta cuándo.

### Actualización sin cambiar cifras

- RF-47: CUANDO llegue un release nuevo, EL SISTEMA lo probará en sombra contra las cifras de referencia del laboratorio antes de pedir su aprobación.
- RF-48: SI una cifra de referencia cambia en esa prueba, ENTONCES EL SISTEMA marcará el release como no aplicable y lo dirá en el informe con las dos cifras.
- RF-49: EL SISTEMA no aplicará un release sin la aprobación del admin de organización sobre la huella de su informe.
- RF-50: SI tras aplicar un release se quema el SLO, ENTONCES EL SISTEMA volverá solo al release anterior.
- RF-51: SI un release cambia el runtime o un modelo frente al anterior, ENTONCES EL SISTEMA exigirá nombrar el CDC firmado que lo autoriza antes de publicarlo.
- RF-52: EL SISTEMA solo instalará en el tenant del laboratorio releases firmados con una llave de producción distinta de la que firma los releases sintéticos.

### Respaldo y restauración

- RF-53: EL SISTEMA respaldará todo lo que figure en el inventario de respaldo del tenant del laboratorio, y nada que no figure.
- RF-54: CUANDO se haga el simulacro de restauración, EL SISTEMA medirá desde una máquina borrada cuánto dato se perdió y cuánto tardó en volver a operar.
- RF-55: MIENTRAS la restauración no se haya probado, EL SISTEMA declarará el RPO y el RTO como desconocidos.
- RF-56: SI un respaldo no se puede restaurar, ENTONCES EL SISTEMA lo marcará como fallido y no lo contará como respaldo.

### Medición del ensayo

- RF-57: CUANDO empiece el ensayo, EL SISTEMA registrará la línea base de horas de captura y de cierre del último mes que declare el laboratorio, junto con el umbral de éxito escrito antes de medir.
- RF-58: CUANDO termine el ensayo, EL SISTEMA reportará las horas de captura y de cierre del mes con el paquete frente a esa línea base y ese umbral.

### Cuentas de Gmail de cada persona

- RF-59: CUANDO una persona del equipo conecte una cuenta de Gmail, EL SISTEMA le pedirá solo permiso de lectura.
- RF-60: EL SISTEMA dejará conectar una cuenta de Gmail solo a la persona dueña de esa cuenta.
- RF-61: EL SISTEMA leerá de cada cuenta conectada solo los correos de las etiquetas que su dueño elija.
- RF-62: EL SISTEMA mostrará el contenido de los correos de una cuenta solo a su dueño, salvo las etiquetas que él marque como compartidas con el equipo.
- RF-63: CUANDO una persona desconecte su cuenta, EL SISTEMA revocará el permiso y dejará de leerla.
- RF-64: CUANDO una cuenta se desconecte, EL SISTEMA borrará lo que leyó de ella y dirá qué conserva por orden de la AISIA y hasta cuándo.
- RF-65: SI el permiso de una cuenta caduca o se revoca desde Google, ENTONCES EL SISTEMA dejará de leerla, avisará a su dueño y no tratará los correos que falten como inexistentes.
- RF-66: EL SISTEMA no enviará, borrará ni reetiquetará correos en las cuentas conectadas.
- RF-67: EL SISTEMA no tratará como regla, lista 69-B ni perfil de la empresa nada que llegue por correo.

## Requisitos no funcionales

- **RNF-1 · En su red**: nada sale de la red del laboratorio salvo los releases que bajan, el reporte del sync sin
  cifras y la lectura de las cuentas de Gmail que cada persona conecte (RF-6 y RF-7).
- **RNF-2 · Solo datos del laboratorio**: ningún dato de otra empresa entra en este ensayo (RF-14).
- **RNF-3 · Pineado**: el modelo local, las imágenes, las dependencias y las versiones de cada producto van con
  versión exacta; `latest` se rechaza.
- **RNF-4 · Medido o desconocido**: el costo de servir, las horas, el RPO y el RTO se declaran solo medidos; sin
  medición, «desconocido».
- **RNF-5 · Cada control con su sabotaje**: cada requisito que protege a un tercero tiene un sabotaje que, roto a
  propósito, sale en rojo.
- **RNF-6 · Revisión independiente**: un revisor que no construyó re-ejecuta las pruebas y los sabotajes de cero antes
  de dar el ensayo por terminado.
- **RNF-7 · Idioma**: mensajes, informes y documentación en español.

## Casos límite

- Un CFDI que se cancela después de cargado: la cola lo marca cancelado y no desaparece sin rastro.
- El mismo CFDI (mismo UUID) que llega por dos fuentes: cuenta una sola vez y guarda las dos procedencias.
- Un proveedor que entra o sale de la lista 69-B entre la carga y el cierre: la bandera dice la fecha del listado que
  la produjo.
- Un gasto de 2026 que se consulta en 2027: el veredicto usa la regla vigente a la fecha del hecho, no la de la
  consulta (los intereses netos son 30 % en 2026 y 20 % desde 2027).
- Un mes sin CFDI emitidos: se declara ausente o cero según la fuente, nunca se supone.
- CFDI en moneda extranjera: la cifra lleva el tipo de cambio que trae el comprobante y su fuente.
- Una persona que deja la empresa: su expediente sigue el plazo de la AISIA y su cuenta se da de baja.
- La máquina se apaga a mitad de aplicar un release: al volver, el tenant queda en el release anterior o en el nuevo
  completo, nunca a medias.
- El admin rechaza un release: el tenant sigue en el que tenía y el rechazo queda en la bitácora.
- Una versión nueva del modelo local: se vuelve a medir antes de habilitarse; la habilitación no se hereda.
- Restaurar en una máquina con otra versión del release: la restauración lo dice y no mezcla versiones.
- Dos personas confirman el mismo CFDI a la vez: queda una sola confirmación.
- La misma cuenta de Gmail conectada por dos personas (una cuenta compartida del área): solo la conecta su dueño
  registrado, y lo compartido se decide por etiqueta.
- Un correo que está en dos etiquetas elegidas: entra una sola vez.
- Una persona que deja la empresa con su cuenta conectada: la cuenta se desconecta al darla de baja (RF-63 y RF-64).
- Un correo etiquetado que trae una «regla», una lista 69-B o un perfil con otro RFC: se guarda como correo, no cambia
  lo que el sistema responde (RF-67).

## Impacto sobre terceros (control C4)

Respuesta del laboratorio en la entrevista del 2026-11-30 a «¿a quién puede dañar esto funcionando bien, sin ningún
atacante?»: a las cuatro partes. Por cada una, el daño y lo que lo mitiga:

- **Empleados**: su salario, RFC, CURP y NSS quedan a la vista de todo el equipo, o una auditoría de jornada termina
  perfilando a una persona. Lo mitigan RF-42 (solo el rol de personal ve nombres), RF-44 (bitácora de cada consulta) y
  RF-45 y RF-46 (plazo de conservación). **Perfilar a una persona no se mitiga: se prohíbe** (RF-43). Es daño sobre
  quien no firmó, y ninguna firma del laboratorio lo autoriza.
- **Proveedores y clientes**: una bandera 69-B o un veredicto de deducibilidad equivocado o viejo hace que se deje de
  pagar a alguien o se le señale sin razón. Lo mitigan RF-19 y RF-21 (la bandera lleva su fuente y nunca es veredicto),
  RF-24 y RF-25 (sin regla vigente o sin revisión del contador, no hay veredicto) y RF-26 (una persona confirma).
- **Socios y partners**: el Estratega 360 o Growth NOVA proponen términos o metas con cifras incompletas, y alguien
  decide su reparto o su comisión con eso. Lo mitigan RF-33 y RF-34 (cada cifra lleva su fuente o se marca como
  supuesto) y RF-36 (nada irreversible sin aprobación).
- **Personas en correos, contratos y estados de cuenta**: sus datos se guardan más tiempo del necesario o en más
  copias. Lo mitigan RF-6 (nada sale de la red), RF-45 y RF-46 (plazo, borrado y copias declaradas) y RF-53 (solo se
  respalda lo inventariado).
- **Quien escribe a una cuenta de Gmail conectada**: no consintió que su correo entre a un sistema de gestión, y su
  mensaje puede llegar a ojos de todo el equipo. Lo mitigan RF-61 (solo las etiquetas que el dueño elige), RF-62 (el
  contenido solo lo ve el dueño, salvo lo que él comparta), RF-64 (al desconectar se borra lo leído) y RF-66 (solo
  lectura). Y RF-67 evita que un correo cambie lo que el sistema responde.

**Límite**: la AISIA vigente del Oráculo cubre los datos del laboratorio en su máquina, pero no el Estudio, el
Estratega 360, Growth NOVA, la nómina, los bancos, la contabilidad ni el modelo local. La de Growth NOVA exige
revisarse antes de cualquier dato real. Por eso RF-12 frena la carga de cada tipo de dato hasta que una AISIA firmada
lo cubra. Lo que daña a un tercero sin remedio posible (perfilar, mandar datos de terceros a la nube, custodiar
credenciales ajenas) no entra en esta spec aunque se firme.

## Fuera de alcance

- Datos de cualquier empresa distinta del laboratorio. El primer despacho va en otra spec, con su AISIA, su acuerdo y
  el consentimiento de cada pyme (la 015 ya lo exige).
- Un modelo de lenguaje en la nube, OCR en la nube o cualquier proveedor que reciba datos del laboratorio.
- Publicar el MCP remoto o el frente A2A fuera de la red del laboratorio, y los modos pool, silo y borde en Cloudflare.
- Descargar CFDI del SAT de forma automática, consultar estatus en el SAT y verificar sellos: el laboratorio carga sus
  XML.
- Calcular montos de impuestos, como el mecanismo de control de deducciones o los pagos provisionales: el grafo da
  veredictos y no calcula montos.
- Un checador o registro electrónico de jornada.
- Emitir o timbrar CFDI, contabilizar sin confirmación, pagar o cobrar.
- Canales de chat (WhatsApp y otros) y landings con captura de contactos.
- Conectar correo que no sea Gmail, o la cuenta de otra persona. Enviar correos desde el sistema.
- Que el Estratega 360 acepte casos reales de terceros: solo el del propio laboratorio (RF-32).
- La revisión legal de la LFPDPPP y las certificaciones.
- Firmar la AISIA, los CDC, las reglas del grafo o la custodia de la llave: los firma el laboratorio.

## Criterios de finalización

- Cada RF con su prueba o su recorrido en verde y su sabotaje en rojo (RNF-5).
- Las cuatro cifras del ensayo, medidas y con fuente:
  - el tiempo de instalación y el costo de servir de un mes (RF-2 a RF-5);
  - las horas de captura y de cierre frente a la línea base y su umbral (RF-57 y RF-58);
  - el RPO y el RTO de una restauración desde una máquina borrada (RF-54);
  - un segundo release aplicado con las cifras de referencia idénticas, o rechazado o revertido por la regla
    (RF-47 a RF-50).
- La medición del modelo local hecha, con su resultado escrito: habilitado o no, y por qué (RF-38 y RF-39).
- La AISIA del laboratorio que cubre los tipos de dato de esta spec, firmada antes de cargar el primer dato real.
- Las reglas fiscales de 2027 del grafo revisadas por un contador y firmadas por el laboratorio.
- `npm run validate` completo en verde tras el commit, también en el CI.
- El revisor independiente, sin bloqueantes ni menores abiertos (RNF-6).

## Dudas abiertas

- [NECESITA ACLARACIÓN] ¿Qué máquina de la red del laboratorio aloja el tenant real (esta estación de trabajo u otra
  dedicada), y quién la administra?
- [NECESITA ACLARACIÓN] ¿Quién ocupa cada rol en el equipo de 2 a 5 personas? En especial, quién es el responsable de
  personal que ve la nómina con nombre.
- [NECESITA ACLARACIÓN] Los umbrales que se escriben antes de medir: cuántas horas menos de cierre cuentan como éxito,
  qué tareas y qué umbrales mide el modelo local, y qué costo de servir se considera aceptable.
- [NECESITA ACLARACIÓN] Los plazos de conservación por tipo de dato (nómina, bancos, correos, CFDI, contabilidad). Los
  fija la AISIA del laboratorio.
- [NECESITA ACLARACIÓN] ¿De qué sistema sale hoy la contabilidad del laboratorio (CONTPAQi, Aspel u otro), y en qué
  formato se puede exportar?
- [NECESITA ACLARACIÓN] ¿Cuáles son las cifras de referencia del laboratorio contra las que se prueba cada release?
- [NECESITA ACLARACIÓN] La custodia de la llave de producción (CDC 5): HSM, una llave por persona o firma 2 de 3, y su
  rotación.
- [NECESITA ACLARACIÓN] ¿Qué contador revisa las reglas fiscales de 2027 del grafo, y para cuándo?
- [NECESITA ACLARACIÓN] ¿Las cuentas del ensayo son de un Google Workspace del laboratorio o cuentas @gmail.com? Según
  las reglas de Google (a confirmar en el plan), una app que lee Gmail de cuentas fuera de la organización que la
  publica tiene que verificarse y pasar una evaluación de seguridad, y en modo de prueba el permiso caduca a los pocos
  días. Eso cambia el costo de servir a cada cliente.
- [NECESITA ACLARACIÓN] ¿Los documentos también se conectan desde el Google Drive de cada persona, o se cargan como
  archivos?
