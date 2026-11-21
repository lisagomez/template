# Cambios del conocimiento

Semver del paquete, según la Fase 0 de PRP-005:
- **parche**: una cita o un texto que no cambia ningún veredicto;
- **menor**: una regla nueva o cerrada;
- **mayor**: un cambio de significado o de vocabulario.

Mientras la versión sea `0.x`, lo mayor sube la menor. Cada versión lista las reglas añadidas,
cerradas y cambiadas, y quién firmó lo que cambia un veredicto.

## 0.4.0 — 2026-11-21

Nace el dominio `mx-guion-documental`, con cuatro reglas de estilo para las frases de un guion documental. No sale de una
ley: es lo que el estudio documental (goal `documental-a2a`) midió que su crítico bloquea, sembrado aquí para que ese
veredicto lo dé el motor y no un modelo. Lo lee `scripts/documental/estilo.ts`, que fija esta versión.

**Firmada por el laboratorio el 2026-11-21** (lisagomez, responsable del proyecto).

- **Nueva** la dimensión `estilo-guion` (`bloquea`: «la frase afirma más de lo que dicen sus hechos»).
- **Nuevas** las categorías `SUPERLATIVO`, `DRAMATIZACION`, `GENERALIZACION` y `CAUSA_O_INTENCION`, con las keywords y
  exclusiones de la propuesta del 2026-11-20, sin cambios.
- **Nuevas** `GUION-SUPERLATIVO`, `GUION-DRAMATIZACION`, `GUION-GENERALIZACION` y `GUION-CAUSA_O_INTENCION`, todas
  `bloquea` en el régimen `GENERAL` de MX. Efecto: una frase de guion que agrega una de esas palabras sin que la diga un
  hecho citado pasa de «sin regla» a «bloquea», y se arregla antes de pagarle al crítico. Ningún otro dominio cambia: la
  dimensión es nueva.
- Qué **no** hace: no aprueba un guion. Eso sigue siendo del crítico y del Supervisor, otro modelo; las reglas solo frenan
  antes lo que el crítico ya bloqueaba.

### Medición documentada del estudio documental (fuente de las reglas `GUION-*`)

- **Qué se midió.** Los bloqueantes del crítico (`critica-de-guion`) en las corridas del estudio: de 129 entre el
  2026-11-18 y el 2026-11-20, 56 citan un fragmento con una de estas palabras.
- **Cobertura y falsas alarmas** (E8 de `scripts/documental/emula-guion.ts`). Al 2026-11-20: atrapan el 29 % de los 129
  bloqueantes y marcan el 11 % de 391 frases reales. Al 2026-11-21, con la corrida 77404c5f: el 27 % de 142 y el 5 % de
  308 frases.
- **Cómo se evalúa.** A cada frase se le tapan las palabras clave que también dice alguno de sus hechos citados, y el motor
  juzga lo que queda: una palabra que dice el hecho no es un añadido.
- **Sus límites.** Lo que no lleva una de estas palabras (una fecha que pasa de un dato a otro, una cautela que se cae al
  parafrasear) no lo ve. Lo sigue viendo el crítico.

## 0.3.0 — 2026-11-17

Nace el dominio `sap-soporte` (D-SS-3) con su primera regla, la F3 de la propuesta de sapstack. Sale de la experiencia
documentada del laboratorio sobre la primera incidencia real que atendió el Oráculo, generalizada por el laboratorio:
sin nombres Z, sociedades, usuarios ni otro dato del cliente.

**Firmada por el laboratorio el 2026-11-17** (lisagomez, responsable del proyecto), con la regla, su fuente y la paridad re-medida delante.

- **Nueva** `SAP-DUMP-MESSAGE-TYPE-UNKNOWN`, en la categoría nueva `SAP_DUMP_MESSAGE_TYPE_UNKNOWN` (keyword
  `message_type_unknown`), para S/4HANA y ECC, con veredicto `escalar_al_experto`: el caso es conocido, pero la causa de
  fondo varía y la solución la decide el experto. Efecto: un dump MESSAGE_TYPE_UNKNOWN pasa de «sin regla» a «al
  experto», con este diagnóstico y sus pasos como razón. Ningún otro dominio cambia: la paridad con el motor de Hermes
  se re-midió en sus 782 casos.
- **Nueva** la dimensión `soporte_sap` (`solucion_conocida | escalar_al_experto`), la misma que usa la matriz de
  Soporte SAP.
- Qué **no** hace todavía: el triage de los correos DUMP del Oráculo sigue consultando la matriz sintética del
  laboratorio. Que lea este dominio es la F4 (revisión de la AISIA, porque cambia lo que se le responde a un cliente).

### Experiencia documentada del experto (fuente de `SAP-DUMP-MESSAGE-TYPE-UNKNOWN`)

- **Síntoma.** Dump MESSAGE_TYPE_UNKNOWN, «Message type " " is unknown», en `MESSAGE ID sy-msgid TYPE sy-msgty NUMBER
  sy-msgno ... INTO` con SY-MSGTY vacío, al iniciar una aplicación Web Dynpro ABAP (WDDOINIT de la vista). Antes, un RFC
  síncrono (`CALL FUNCTION ... DESTINATION`) terminó en la excepción clásica COMMUNICATION_FAILURE o SYSTEM_FAILURE, con
  el error CPI-C 236 «SAP gateway connection failed. Is SAP gateway started?». En el trace del gateway (dev_rd), las
  conexiones se quedan en CONNECT_TO_REM_GW_PENDING con «connect (110: Connection timed out)».
- **Causa, dos fallas en cadena.** (a) Infraestructura: el servidor de aplicación del origen no abre la conexión TCP con
  el gateway del destino (puerto 33NN). Es un timeout y no un «connection refused»: el destino nunca contesta, lo que
  apunta a firewall o ACL, ruta, o IP o DNS desactualizados más que a un gateway apagado. Era sistemático: pasaba cada vez
  que se abría la aplicación. (b) Desarrollo: el código propio detecta la falla del RFC, pero se la pasa a una clase
  propia de mensajes que hace `MESSAGE ... TYPE sy-msgty` suponiendo SY-MSG* llenos; una falla de comunicación por
  excepción clásica no los llena, y un error controlado termina en dump.
- **Solución.** Los pasos están en la regla: SM59, `niping` y `nslookup`, SMGW y abrir el puerto, del lado de Basis y
  redes; la adición `MESSAGE` en las excepciones del RFC, la guarda de SY-MSGTY vacío y el message manager en Web Dynpro,
  del lado de desarrollo.
- **Referencias.** SAP Help, `CALL FUNCTION DESTINATION`, para la adición MESSAGE de COMMUNICATION_FAILURE y
  SYSTEM_FAILURE (https://help.sap.com/doc/abapdocu_731_index_htm/7.31/en-US/abapcall_function_destination-.htm).
  SAP Help, instrucción `MESSAGE`: MESSAGE_TYPE_UNKNOWN no se puede atrapar y los tipos válidos son A, E, I, S, W y X; la
  página oficial no abrió y el laboratorio lo confirmó en una copia de la documentación. SAP Note 500235 (diagnóstico de
  red con NIPING): el número se confirmó con fuentes secundarias y la nota pide usuario S, así que va **por verificar** y
  no es la fuente de la regla (D-SS-2). No se encontró una SAP Note específica para este caso.

## 0.2.0 — 2026-09-27

Dos correcciones que cambian respuestas, **firmadas por el laboratorio el 2026-09-27** con el diff
y su efecto medido delante. En los 782 casos del corpus **ningún estado cambia**: 12 respuestas
cambian de razón o de fuente, 10 de intereses y 2 de confidencialidad.

- **Restaurada** `MX-LFPDPPP-21-CONFIDENCIALIDAD` (LFPDPPP 2010, Art. 21). Se recuperó del historial
  importado, donde vivía hasta que Hermes la borró con `_bajas` el 2026-07-30, y se **cerró** con
  `vigente_hasta` 2025-03-20, el día anterior a la entrada en vigor de la ley nueva.
  `MX-LFPDPPP2025-20-CONFIDENCIALIDAD` declara `reemplaza`. Efecto: un hecho de confidencialidad
  de 2010 a 2025 encuentra la ley que regía, en vez de «sin regla aplicable».
  - *Nota*: su `fuente_url` es la del PDF vigente de Diputados, que hoy sirve la ley nueva. No se
    inventó otra URL.
- **INTERESES**, variante A: `MX-LISR-28-XXVII` (capitalización delgada) queda como regla rectora
  `dudoso`, y `MX-LISR-27-VII` pasa a `veredicto_base: null` y aporta sus requisitos. Es la
  convención que Hermes ya usaba en otras categorías. Efecto: sigue en `dudoso`, con la razón de
  28-XXVII en vez de «contradicción entre reglas vigentes», y sin la bandera «requiere revisión».
  - Es una **corrección de modelado**: la ley no cambió, el conocimiento la expresaba mal. Por eso
    va como versión del paquete y no como cambio de vigencia (nota en RF-14 de la spec 004).
    Qué respondía la 0.1.0 lo conservan git y la versión fijada por cada proyecto.
- Descartada: la variante B, 27-VII rectora `deducible`. Medido: la respuesta pasaba a «deducible»
  sin ninguna bandera de capitalización delgada.

## 0.1.0 — 2026-09-27

Migración única desde `lisagomez/hermes-os-a2a@97d9f9e`. Es el corte que Hermes tiene congelado
desde su PR #317, con la misma huella del seed.

- **Importado con su historial**, filtrado con git-filter-repo 2.47.0: `reglas.json` (y su
  predecesor `reglas_mx.json`), la plantilla de investigación y el dictamen de la frontera
  financiera, 16 commits de historia de las reglas. Archivos byte a byte idénticos al origen, y
  `audita:secretos` limpio sobre toda la historia.
- **Repartido en 17 dominios** (un archivo por dominio) y 4 archivos de reglas generales por ámbito,
  con 98 reglas y 61 categorías. Cada dominio cita (todas sus fuentes son leyes publicadas) y
  lleva su fecha de corte y su parte de la procedencia. La procedencia partida vuelve a unirse
  en el texto original sin perder un carácter.
- **Sin cambiar ningún veredicto**: el motor de Hermes, corrido sobre este paquete, da 576 de 782
  respuestas idénticas y 206 iguales salvo el orden de sus listas, con 0 diferencias de contenido.
- **Pendiente, a propósito**: el conflicto de `INTERESES` sigue como en Hermes. La regla de 2010
  que Hermes borró (`MX-LFPDPPP-21-CONFIDENCIALIDAD`) no está, porque el `_bajas` de Hermes la
  borraba y el contrato no admite bajas. Las dos correcciones cambian veredictos y van con firma.
