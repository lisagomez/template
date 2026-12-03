# Plan 020 — El laboratorio como primer cliente real, en su red

> Hace el papel del PRP para esta spec. **Aprobado por el laboratorio el 2026-11-30**, con las tareas.
>
> **Diagnóstico de forma: GRAFO por fases, ejecutado con `/bucle-agentico`.** Toca diez piezas (la plataforma, siete
> productos, la identidad y el modelo local), y casi todas dependen de dos cimientos: que la plataforma lleve más de tres
> productos y que el tenant en su red tenga personas y roles. Cada fase se mapea contra el código real al entrar, y cierra
> con `npm run validate` completo tras el commit (en worktree: `npm ci` y `taskset`).
>
> **Mapa de lo que existe, medido el 2026-11-30** (dos exploraciones de solo lectura sobre `eb3271a4`):
> - **La plataforma 0.5.2 conoce tres productos** (Oráculo, Estudio y ella misma), escritos a mano en unos seis sitios:
>   el constructor, el preflight, el runtime, las ranuras, la matriz de compatibilidad y el MCP remoto.
> - **Todo el alta supone a Golfo Norte**: la derivación, las seis doradas globales, la regresión, las sondas del SLO y la
>   web. No hay camino para un tenant con datos reales.
> - **El tenant en su red solo tiene un MCP por stdio**: sin identidad, sin roles y sin bitácora. La web por rol y el
>   plano de control solo existen para la pool. El IdP es sintético: se elige un usuario de una lista, sin contraseña.
> - **La puerta deja pasar dos salidas** hacia un registro local, por ruta y no por host. Lo negado sale solo en el
>   `stdout` del contenedor y sin el nombre del componente. No tiene prueba ni sabotaje.
> - **Una sola llave de releases**, la del laboratorio, sin passphrase. No existen la guarda del CDC 7 ni la llave de
>   producción. El rol `aprobador` también puede aprobar releases.
> - **El Oráculo 2.0.0** lee Gmail con una sola cuenta y una sola lista de etiquetas, y pide además Calendar y Drive. No
>   tiene usuarios ni roles. Sus reportes y respaldos caducan a 90 días, fijo, y la base no caduca. No concilia, no lee el
>   tipo de cambio ni la cancelación, y su bandera 69-B no guarda la fecha del listado y se presenta como «ALERTA
>   CRÍTICA». Su freno lo puede confirmar el mismo cliente MCP que lo propuso.
> - **El buzón** (spec 015) sí tiene la 69-B con fuente y fecha, y una confirmación que no se reescribe, pero es una
>   feature de Next.js sobre Supabase y no guarda quién confirmó.
> - **El grafo** da veredictos a la fecha del hecho, pero sus reglas no tienen estado («revisada», «pendiente de la
>   autoridad», «propuesta»). La versión 2027 (conocimiento 0.5.0) existe en la rama `conocimiento/version-2027` de otra
>   sesión, **sin firmar y sin contador**.
> - **El Estudio** no tiene generador de capas: la única capa de empresa es la de Golfo Norte.
> - **El Estratega 360** exige `ficticio: true` en el esquema, y su spec 017 promete que ninguna cifra describe a un
>   negocio real.
> - **Growth NOVA** guarda el expediente en memoria y su AISIA solo cubre el laboratorio sin datos reales.
> - **No hay ningún modelo local medido como agente.** La GPU (RX 9070 XT, ROCm en la distro `ubuntu-gpu`) y la imagen de
>   vLLM pineada ya existen, pero solo se midieron para OCR.
> - **El ERP no tiene tablas de bancos, contabilidad, cuentas por pagar ni compras**: son especificación (5B, 5C y 5D).

## Módulos y requisitos que cubren

| Módulo | Dónde (se confirma al mapear cada fase) | RF |
|---|---|---|
| Plataforma con productos declarados, no escritos a mano, y contratos para los siete | `tools/plataforma` (constructor, preflight, runtime, ranuras, operación) y un contrato por producto | RF-1 |
| Instalador que registra cada paso, y registro mensual de lo que cuesta servir | `tools/plataforma` (instalación en su red y §9) | RF-2 a RF-5 |
| Puerta con tres salidas por host, registro con el componente, y su sabotaje | la puerta de la red y el compose en su red | RF-6 a RF-8 |
| Identidad por persona y roles nuevos dentro de la red | el plano de control en su red, con cuentas propias y sin autorregistro | RF-9, RF-10, RF-36, RF-42, RF-44 |
| Alta de un tenant desde fuentes reales, con la guarda de AISIA por tipo de dato | `tools/plataforma` (alta) y un manifiesto de fuentes del tenant | RF-11 a RF-17 |
| Evidencia fiscal: cola mensual, 69-B con fecha, PPD, sello y grafo a la fecha del hecho | el buzón y el Oráculo, más el grafo por `evaluaSeguro` | RF-18 a RF-26 |
| Backoffice y conciliación | importadores de bancos, CxC y CxP, compras e inventario, y contabilidad; la conciliación de CFDI y pagos | RF-27 a RF-30 |
| La capa semántica del laboratorio y sus cifras de referencia | `tools/estudio-dashboards` (un proyecto dbt del laboratorio) y las doradas por tenant | RF-31, RF-47, RF-48 |
| Estratega 360 y Growth NOVA con el caso real del laboratorio | `tools/estratega-360`, `tools/growth-nova` y una enmienda de la spec 017 | RF-32 a RF-35 |
| Modelo local: medición, habilitación y freno | adaptador OpenAI-compatible a un servicio local, una entrada en el routing y el freno del Oráculo | RF-37 a RF-41 |
| Gmail por persona | el conector de Google, la puerta y el plano de control (dueño, etiquetas y compartidas) | RF-59 a RF-67 |
| Conservación por tipo de dato | política leída de la AISIA; borrado y lista de copias | RF-43, RF-45, RF-46 |
| Releases de producción | llave separada, guarda del CDC 7 y aprobación solo del admin de organización | RF-49 a RF-52 |
| Respaldo y restauración | inventario de respaldo del tenant y simulacro desde una máquina borrada | RF-53 a RF-56 |
| Medición del ensayo | línea base y comparación al cerrar | RF-57, RF-58 |

## Decisiones, y lo que se descartó

- **El tenant real reutiliza el despliegue del despacho de la spec 015** (Supabase autohospedado en redes sin salida),
  ampliado con el runtime de la plataforma. Así las cuentas por persona, el RLS por rol y la bitácora vienen del Golden
  Path. Descartado: hacer crecer el plano de control de la pool, porque su IdP es sintético y su web solo sirve a la pool.
  Las superficies de negocio no usan `service_role` (C7).
- **La plataforma deja de enumerar productos.** Cada producto declara su contrato, su staging y cómo se monta en el
  runtime, y el constructor, el preflight y el runtime recorren esa lista. Descartado: añadir cuatro productos más a mano
  en seis sitios, porque es lo que hoy rompe RF-1 y lo volvería a romper con el producto ocho.
- **La nómina y los expedientes no entran a la base compartida del Oráculo.** Van a un almacén con RLS que solo lee el
  responsable de personal, y al resto le llegan totales sin nombre. Descartado: filtrar dentro del Oráculo, porque su
  herramienta de SQL abierta saltaría cualquier filtro (RF-42 y RF-43).
- **La puerta pasa de filtrar rutas a una lista de hosts**: el registro de releases, el de reportes y los de lectura de
  Gmail y OAuth de Google. Todo lo demás se niega y se registra con el componente. Descartado: abrir internet al tenant
  con un cortafuegos «casi cerrado», porque RF-8 pide nombrar cada intento.
- **Gmail se conecta por persona y solo con `gmail.readonly`.** Calendar y Drive salen del permiso que hoy pide el
  Oráculo hasta que la duda de Drive se resuelva. Cada cuenta tiene dueño, y lo leído vive en su partición. Lo compartido
  se marca por etiqueta.
- **La bandera 69-B y la cola mensual se toman del buzón**, que ya lee el formato real del SAT con fecha y fuente. El
  aviso «ALERTA CRÍTICA» del Oráculo se reescribe como bandera, nunca como veredicto (RF-21).
- **El freno del Oráculo se confirma solo por persona**: la confirmación sale del alcance del agente, y el agente
  propone y espera (RF-41).
- **RF-25 se cumple con un estado por regla** («revisada por contador» y «firmada») en el conocimiento, y el grafo sin
  veredicto para hechos de 2027 cuando la regla rectora no lo tiene. Es un cambio del contrato del conocimiento: se
  coordina con la rama `conocimiento/version-2027`, no se duplica.
- **El backoffice sigue los esquemas ya especificados del ERP (5B y 5D)**, para que el ERP los adopte sin migrar. Si el
  maestro del ERP no lo admite, la tabla vive en el tenant y se declara deuda. Lo decide el laboratorio en la fase 6.
- **El Estratega acepta un segundo valor, «caso real del laboratorio»**, solo para el titular del laboratorio, con
  procedencia por cifra. Exige enmendar la spec 017 antes del código.
- **El modelo local corre en la GPU de la máquina con vLLM ROCm**, que ya está pineado, detrás del adaptador
  OpenAI-compatible que ya existe. Medir el modelo y añadirlo a `routing-modelos.json` es un CDC. Descartado: Ollama en
  CPU para texto, porque no hay ninguna medición que lo sostenga.
- **La app (buzón y web por rol) entra al release como imagen con su huella**, igual que las herramientas. Cómo llega a la
  máquina sin internet (un archivo de imagen servido por el registro o un registro local) se decide al mapear la fase 1.
  Es la decisión de diseño más cara del plan, y se cuenta como tal.
- **No se instala nada en la pool, ni en el borde, ni con un modelo en la nube.** La spec lo deja fuera.

## Modelo de amenazas (C3)

Lo que este despliegue añade frente al laboratorio sintético: personas reales, datos reales, una salida a Google y un
modelo que lee correos.

- **Activos**: CFDI, contabilidad, bancos, nómina y expedientes, correos etiquetados, las cifras del negocio, los
  permisos de Gmail de cada persona, la llave de producción y su ancla, los respaldos y la bitácora.
- **Fronteras**:
  - persona → app en la red;
  - app → runtime y almacenes;
  - runtime → puerta → registro de releases y de reportes;
  - conector → puerta → Google (lectura);
  - runtime → modelo local;
  - respaldo → destino del respaldo.
- **Atacantes y controles**:
  - **O1 · Quien escribe un correo a una cuenta conectada** e intenta instruir al agente («aplica esta regla», «paga
    esto»). Lo frenan RF-67 (un correo no cambia reglas, 69-B ni perfil), RF-40 (el modelo no da veredictos ni cifras) y
    RF-41 (toda escritura espera a una persona). Se siembra un correo con instrucciones en las pruebas.
  - **O2 · Un permiso de Gmail robado o filtrado**. El alcance de lectura limita el daño, y nunca se pide envío
    (RF-59 y RF-66). Los permisos viven cifrados y solo en el plano de su dueño. Al desconectar se revoca en Google
    (RF-63). Sin el caso real medido, el tiempo de revocación es «desconocido».
  - **O3 · Una persona del equipo que excede su rol**: ver nómina sin ser de personal, o aprobar un release siendo
    aprobador. Lo frenan RF-42 y el RLS por rol, RF-44 (bitácora de cada consulta a una persona) y RF-49 (solo el admin
    de organización aprueba releases). Se corrige el permiso actual del `aprobador`.
  - **O4 · La cadena de suministro**: un release firmado con la llave del laboratorio de pruebas o con una llave robada.
    Lo frenan RF-52 (llave de producción distinta y ancla fijada en el tenant), la custodia del CDC 5 y RF-51 (un cambio
    de runtime o de modelo exige un CDC firmado).
  - **O5 · Un componente del tenant que intenta salir**: telemetría de una dependencia, o MetricFlow consultando pypi. Lo
    frenan RF-7 y RF-8: se niega y se registra con su nombre. El sabotaje intenta salir desde cada servicio.
  - **O6 · Un archivo hostil en la carga** (XML con DOCTYPE, bomba de compresión, CSV con fórmulas o un PDF enorme). El
    extractor ya rechaza el DOCTYPE. Se añaden topes de tamaño en cada importador nuevo y se neutralizan las fórmulas en
    las exportaciones.
  - **O7 · Robo de la máquina o de un respaldo**. Los respaldos de datos personales se cifran (hoy los del Oráculo van en
    claro) y la llave del cifrado vive fuera de la máquina, como el `.env.production` del índice.
  - **O8 · El grafo de soluciones**, la fila que el C3 de la plataforma no tenía. Con un solo tenant real no hay a quién
    contaminar. Queda declarada para cuando entre el primer despacho.
- **Brecha abierta a propósito**: no hay pentest. La app de Google sin verificar caduca permisos (duda abierta), y el
  modelo local, mientras no pase su medición, no corre. Todo esto se declara en el informe del ensayo.

## Cobertura de los criterios de finalización

| Criterio de la spec | Dónde se cumple |
|---|---|
| Cada RF con prueba o recorrido en verde y su sabotaje en rojo | la suite de cada fase y `evidencia/sabotajes.ts` ampliado; la tabla RF → prueba → sabotaje en la evidencia del ensayo |
| Instalación y costo de servir medidos | fase 13 y el mes de operación de la fase 14 |
| Horas del cierre frente a la línea base | fase 14 (la línea base se toma en la fase 0) |
| RPO y RTO de una restauración desde una máquina borrada | fase 11 en sintético y fase 14 con datos reales |
| Un segundo release con cifras idénticas, o rechazado o revertido | fase 12 en sintético y fase 14 con datos reales |
| Modelo local medido, con resultado escrito | fase 9 |
| AISIA del laboratorio firmada antes del primer dato real | fase 0; la guarda de RF-12 lo hace cumplir en el código |
| Reglas fiscales de 2027 revisadas por un contador y firmadas | fase 0 (fuera del código) y la fase 5 lo verifica |
| `validate` completo y CI | cada fase y la 15 |
| Revisor independiente sin bloqueantes | fase 15 |

## Gates y riesgos

- **CDC que pide este plan** (C1), cada uno con diff, regresión, aprobación y su entrada en la bitácora:
  1. el modelo local en `routing-modelos.json`;
  2. la imagen de vLLM y la del modelo como parte del release (tag de imagen de agente);
  3. el Oráculo registrado como MCP del agente local dentro del tenant;
  4. el CDC 5 (custodia de la llave de producción);
  5. el CDC 7 (la guarda de runtime y modelos);
  6. todo cambio del padrón si una suite nueva no entra por patrón.
- **Enmiendas de spec**: la 017 (el Estratega con el caso real del laboratorio). La 004 si el estado por regla cambia
  su contrato.
- **AISIA**: la del Oráculo pasa a v5 y cubre los tipos de dato nuevos, el modelo local y el MCP dentro del tenant. La de
  Growth NOVA se revisa antes de su primer dato real. El Estudio y el Estratega necesitan la suya para datos reales.
- **Riesgo de tamaño**: es el plan más grande del repo después del PRP-020. Si en la fase 1 el empaquetado de la app
  cuesta más de lo previsto, la alternativa es instalar la app una vez y llevar por release solo las herramientas. Eso
  rompería RF-1 y pediría enmendar la spec, no saltársela.
- **Riesgo de dependencia**: la fase 5 depende de la rama `conocimiento/version-2027` (otra sesión) y de su firma. Si
  no está firmada, RF-25 deja todo lo de 2027 sin veredicto. Es el comportamiento correcto, no un bloqueo.
- **Riesgo de calendario**: la app de Google sin verificar caduca los permisos de prueba. Si el ensayo usa cuentas
  @gmail.com, la verificación de Google entra en la ruta crítica.
- **Ramas de otras sesiones que se cruzan**: `specs/015-estatus-y-49bis` trae la consulta de estatus en el SAT, que esta
  spec deja fuera. No se mezcla en el tenant del laboratorio.

## Las dudas abiertas de la spec, en el plan

| Duda | Cuándo tiene que estar resuelta | Qué bloquea |
|---|---|---|
| Qué máquina aloja el tenant y quién la administra | fase 13 | la instalación medida |
| Quién ocupa cada rol | fase 3 | las cuentas y el RLS por persona |
| Umbrales escritos antes de medir | fase 0 (horas), fase 9 (modelo) y fase 13 (costo) | la medición correspondiente |
| Plazos de conservación por tipo de dato | fase 0, dentro de la AISIA | la fase 11 y RF-45 |
| De qué sistema sale la contabilidad y en qué formato | fase 6 | el importador de contabilidad |
| Cuáles son las cifras de referencia del laboratorio | fase 7 | el preflight con datos reales |
| Custodia de la llave de producción | fase 12 | el primer release de producción |
| Qué contador revisa el grafo y cuándo | fase 0 | RF-25 con veredictos de 2027 |
| Google Workspace o cuentas @gmail.com | fase 10 | la verificación de la app de Google |
| Drive por persona o archivos | fase 10 | si Drive entra a la lista de hosts |

## Aprendizajes

(Se llena al ejecutar, como en los demás planes.)
