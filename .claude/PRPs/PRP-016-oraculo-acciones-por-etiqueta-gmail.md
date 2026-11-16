# PRP-016: Oráculo — acciones por etiqueta de Gmail (DUMP → triage de Soporte SAP)

> **Estado**: APROBADO por el laboratorio el 2026-11-16, con las cuatro recomendaciones: **A** la v2 de la AISIA del
> Oráculo y una revisión 16 corta de la de Soporte SAP; **B2** una lista cerrada de nombres exactos de error de ABAP,
> la misma para la mesa y el correo; **C1** el agente puede leer el resumen y los reportes, y lo firma la revisión;
> **D** los reportes duran 90 días. Ejecutado con el bucle agéntico en la rama `herramientas/oraculo-acciones-etiqueta`:
> **fases 1 a 4 hechas, fase 5 hasta las dos propuestas de AISIA sin firmar**. **C1 pasó a C1 reducido** al ejecutar:
> choca con D7 de la AISIA de Soporte SAP y con dos infirmables, así que no se firma, se rediseña (ver «Ejecución»).
> La fase 6 (correos reales) espera las dos firmas del laboratorio.
> **Fecha**: 2026-11-16
> **Proyecto**: template · `tools/oraculo-empresarial` (1.2.0 → 1.3.0) y `tools/soporte-sap` (`ss-triage`), sobre
> `main` @ 0205aec
> **Spec**: no hay. El QUÉ se acuerda aquí con las cuatro decisiones que tomó el laboratorio: **a pedido** (un comando),
> **solo la huella técnica** del correo y de sus adjuntos (el filtro de la revisión 15 de la AISIA de Soporte SAP),
> **reporte local** y **sistema S/4HANA o ECC**, el que diga el correo, y si no dice ninguno, los dos.
> **CDC aplicable**: **no**. No cambia modelo, skill, prompt, plantilla, `settings.json`, `.mcp.json` ni
> `.claude/gates.json`. El comando va solo por terminal, como `ingestar-gmail`, y no es herramienta MCP. **Pasa a ser
> CDC** si se registra como herramienta MCP, si una skill lo dispara sin que el laboratorio lo pida, o si `ss-triage` se
> adopta «en producción» (el manifiesto de los CLIs lo dice así; ver Gotchas).
> **AISIA**: **requiere una revisión firmada antes de tocar correos reales** (fase 5). La del Oráculo se dispara por
> «al cargar datos de otra empresa»: un dump viene del SAP de un cliente.

---

## Objetivo

El laboratorio pone la etiqueta DUMP a un correo que trae un dump de SAP y, cuando corre un comando del Oráculo, obtiene
en su máquina un reporte por correo con la huella técnica del cuerpo y de los adjuntos (transacciones, mensajes y
objetos) y con lo que el triage de Soporte SAP dice de ella para S/4HANA, para ECC o para los dos. Ni el texto del
correo, ni su remitente, ni su asunto, ni el contenido o el nombre de sus adjuntos salen del proceso que los lee.

El mecanismo es general (una etiqueta puede tener una **acción** de un catálogo cerrado), y DUMP → `triage-sap` es la
primera acción.

## Por Qué

| Problema | Solución |
|----------|----------|
| El laboratorio lee cada dump a mano para saber de qué transacción, mensaje y objeto se trata | El comando saca esa huella del cuerpo y de los adjuntos (CSV, `.txt`, Excel, PDF con texto) y la pasa por el triage |
| En el Oráculo, una etiqueta de Gmail solo sirve para cargar correos como fuente de consulta; no dispara nada | Una etiqueta puede tener una acción, elegida de un catálogo cerrado que configura el laboratorio |
| Un dump trae datos del cliente (usuario de SAP, valores de variables, host, a veces importes o números de cliente) que no deben llegar al agente ni al proveedor del modelo (D7 de Soporte SAP) | Solo sale la huella de la revisión 15: una lista de lo que sí entra, todo con forma de código SAP |
| `ss-triage` solo se ha corrido con texto sintético | Primera entrada real, reducida a su huella, con un reporte local que dice que la matriz es sintética y que el CLI no está medido |

**Valor de negocio**: hoy no está medido cuánto le cuesta al laboratorio cada dump. La fase 6 mide lo que el comando
entrega: cuántos dumps dan una huella útil y cuántos caen en un caso de la matriz. Mientras el dominio `sap-soporte` de
`tools/conocimiento` no tenga reglas reales (hoy no existe), un acierto de la matriz quiere decir que el caso **se parece
a uno de prueba**. El valor inmediato está en la huella y la categorización (módulo, transacción, mensaje y piso de
nómina), y en dejar listo el camino para cuando entren reglas reales firmadas (H-20).

## Qué

### Criterios de Éxito

- [x] `configurar accion DUMP triage-sap` guarda la acción solo si la etiqueta existe en Gmail, no lleva operadores de
      búsqueda y la acción es del catálogo. Rechaza una etiqueta que ya es de recepción, y `configurar etiquetas`
      rechaza una que tiene acción, porque si no `ingestar-gmail` cargaría el correo entero. Probado con un `gog` falso.
- [x] `atender` sin argumentos corre todas las acciones configuradas, y `atender DUMP` solo esa. Baja los correos que
      llevan la etiqueta, no el hilo entero. Solo lee: la prueba vigila cada comando que recibe `gog`, siempre con
      `--gmail-no-send`.
- [x] Del reporte, de la salida estándar y de la de error **solo sale la huella**. La prueba siembra en el cuerpo, el
      asunto, el remitente, el nombre de un adjunto y sus celdas un nombre, un correo, un RFC, una CURP, un usuario de
      SAP, una razón social, una sociedad, un número de documento y el valor de una variable de un dump, y ninguno
      aparece. Contraprueba: meter el asunto, los parámetros de la matriz o una celda en el reporte tumba la prueba.
- [x] Sistema: si el correo dice S/4HANA, solo S4HANA; si dice ECC, solo ECC; si nombra los dos o ninguno, ambos. El
      reporte dice por qué: «lo dice el correo», «nombra los dos» o «el correo no lo dice».
- [x] El reporte **no da prioridad**. Dice «no evaluada», porque la urgencia y el impacto los declara el cliente con
      palabras que no salen del correo. Sí marca el piso de nómina cuando la huella es de HCM.
- [x] El reporte dice siempre tres avisos: la matriz es la sintética del laboratorio (su fuente es una nota
      `.invalid`), `ss-triage` no está medido y nadie aplica nada en un SAP desde aquí (D6).
- [x] Lo que no se lee se dice: una imagen, un HTML, un `.xls`, un PDF escaneado o un archivo de más de 10 MB van al
      reporte con su tipo y su motivo. Una huella vacía se reporta como «nada técnico legible», nunca como «sin solución».
- [x] Correr el comando dos veces no vuelve a analizar un correo que ya tiene reporte (salvo con `--rehacer`), y cada
      corrida tiene un tope de correos.
- [x] Los reportes caducan al plazo de la AISIA revisada, y `limpiar` los borra con la base. La carpeta temporal con el
      correo crudo se borra siempre, también cuando algo falla a la mitad.
- [x] La mesa del experto se comporta igual que antes: `mesa-adjuntos.ts` y los pasos 30 y 31 de su recorrido siguen
      en verde después de mover la huella a la herramienta.
- [ ] Con correos reales, y solo después de la firma, el laboratorio corre el comando sobre su etiqueta DUMP y quedan
      medidas las cifras de la fase 6.
- [ ] `npm run validate` en verde.

### Comportamiento Esperado (Happy Path)

1. **Una vez**: el laboratorio crea en Gmail la etiqueta DUMP (y, si quiere, un filtro que la ponga) y corre
   `node src/cli.ts configurar accion DUMP triage-sap`. El Oráculo comprueba la etiqueta contra Gmail y la guarda en
   `configuracion.json` (modo 600).
2. El laboratorio pone la etiqueta DUMP a un correo con un dump.
3. Corre `node src/cli.ts atender`, o le pide al agente que lo corra.
4. El Oráculo lista por `gog`, en solo lectura, los correos con DUMP y salta los que ya tienen reporte. Baja cada uno
   (cuerpo saneado y adjuntos) a una carpeta temporal propia.
5. Por cada correo llama a `ss-triage --correo <carpeta>`. `ss-triage` lee el cuerpo y los adjuntos con el lector de la
   revisión 15, saca la huella, detecta qué sistema nombra el correo y vuelve a comprobar la huella: la forma de cada
   código y el anonimizador de siempre. Después corre el triage por cada sistema con la huella como evidencia, sin
   texto declarado. Devuelve un JSON que solo lleva campos permitidos.
6. El Oráculo no se fía de esa salida y la valida contra la lista de campos permitidos. Escribe el reporte en
   `<ORACULO_HOME>/reportes/triage-sap/<fecha>-<id>.json` (modo 600) y borra la carpeta temporal.
7. Por pantalla, una línea por correo: el ID de Gmail, la fecha, los sistemas, el módulo, la transacción, el mensaje,
   el caso de la matriz (o «sin caso»), lo que no se leyó y la ruta del reporte.

El correo **no entra** en la base del Oráculo, así que `preguntar` y `buscar` no lo ven.

### Fuera de alcance

- Que se dispare solo (cron, avisos de Gmail o vigilancia del buzón): el laboratorio decidió que sea a pedido.
- Responder, reenviar, etiquetar, archivar o marcar el correo: el permiso es `gmail.readonly`.
- Cargar el correo en la base del Oráculo.
- Mandar la huella a la mesa del experto, a la sala o a cualquier servicio, o crear con ella una incidencia de Soporte SAP.
- Sembrar reglas del dominio `sap-soporte` o tocar la matriz a partir de los reportes: eso va firmado por su vía (H-20).
- OCR de capturas de ST22 o de PDF escaneados.
- Más acciones en el catálogo. Otras etiquetas sí pueden llevar la misma acción.
- El Oráculo como MCP, o `atender` como herramienta de un agente.
- Leer el Gmail de otra empresa. La cuenta es la del laboratorio y lo que entra son correos de sus clientes.

### Decisiones abiertas para el laboratorio (antes de aprobar)

- **A. Qué AISIA se revisa.** *Recomendación*: la del Oráculo (v2), porque se cumple su disparador «datos de otra
  empresa», con el C3 de esta entrada. Y en la de Soporte SAP una revisión 16 corta: es la primera vez que su triage ve
  una incidencia real, aunque sea solo su huella y en local. Si se acepta la opción B2, esa revisión 16 además cambia su
  filtro.
- **B. Los nombres de error de ABAP que la forma de la revisión 15 no deja pasar.** Medido el 2026-11-16: de 23 nombres
  frecuentes en ST22, **12 no pasan** (recontado al ejecutar: el «13» de la primera versión estaba mal). Entre ellos
  están `DBIF_RSQL_SQL_ERROR`, `OBJECTS_OBJREF_NOT_ASSIGNED`, `TIME_OUT`, `UNCAUGHT_EXCEPTION`,
  `STORAGE_PARAMETERS_WRONG_SET` y `CX_SALV_NOT_FOUND`. Pasan, por ejemplo, `DBSQL_*`, `MESSAGE_TYPE_X`, `TSV_*`,
  `CONVT_*` y `CX_SY_*`.
  - **B1**: se dejan fuera. El filtro no cambia y el reporte avisa que puede haber un error de ABAP sin reconocer.
  - **B2**: una lista cerrada de **nombres exactos** de error de ABAP (no prefijos, que dejarían entrar cualquier cosa).
    Ningún nombre de persona coincide con uno de ellos. Se aplica a la mesa y al correo (un solo filtro) y va en la
    revisión firmada.
  - *Recomendación*: B2. Para un dump, el nombre del error es justo lo que importa.
- **C. Si el agente puede leer el reporte.** La huella lleva los nombres de los objetos Z del cliente (su desarrollo
  propio, el daño «secreto del N3»). Si el agente corre `atender` o lee un reporte, eso llega al proveedor del modelo.
  D7 lo permite para lo anonimizado o generalizado, siempre con su decisión C4.
  - **C1**: sí, solo el resumen y los reportes, y la revisión lo decide y lo firma.
  - **C2**: solo por terminal. El agente no corre `atender` ni abre reportes.
  - *Recomendación*: C1. El reporte ya es solo la huella; para eso está el filtro.
- **D. Plazo de los reportes.** *Recomendación*: 90 días, el mismo de la AISIA del Oráculo, aplicado por el propio
  `atender` (borra al empezar los reportes vencidos) y por `limpiar`.

---

## Contexto

### Lo que ya existe (mapeado el 2026-11-16 en `main` @ 0205aec)

- **`tools/oraculo-empresarial/src/ingesta/gmail.ts`**: lista por etiqueta (`etiquetasPedidas`, que rechaza los
  operadores de búsqueda; `hilosCon`, con paginación y tope de 500 hilos), baja hilo a hilo con `--sanitize-content` y
  solo deja los mensajes que llevan la etiqueta (`labelIds`), porque **la etiqueta es el consentimiento**. Guarda el
  texto y los adjuntos con `nombreSeguro`, un tope de 50 MB y `ID_GOOGLE`, en una carpeta temporal
  (`conCarpetaTemporal`). Después **ingiere** todo como fuente externa. La nueva acción reutiliza el listado y la
  bajada, pero no la ingesta.
- **`src/ingesta/gog.ts`**: `EjecutaGog`, un ejecutor que se inyecta (`execFile` sin shell, `GOG_BIN`), y la carpeta
  temporal que se borra pase lo que pase. Es el patrón para llamar a `ss-triage`.
- **`src/configuracion.ts`**: `configuracion.json` junto a la base, modo 600, que `limpiar` no toca. Guarda RFC,
  etiquetas de recepción y calendario. Aquí entran las acciones.
- **`src/cli.ts`**: los comandos de Google van solo por terminal y no son herramientas MCP. Ojo: **«reglas» ya es un
  comando** (las reglas de negocio de las políticas). Por eso aquí el concepto se llama **acción por etiqueta**.
- **`tools/soporte-sap/clis/ss-triage.mjs`**: `categoriza(texto)` + `consultaMatriz(motor, MATRIZ_LABORATORIO, texto,
  sistema)` sobre el motor real del grafo, con `--sistema S4HANA|ECC` y el texto por argumento o por stdin. **Su salida
  incluye `extraeParametros`** (sociedad, periodo, usuario, IDoc, BP, RFC y UUID sacados del texto): en el modo correo
  eso no puede salir. Está en el manifiesto como `readOnly`, con grado «no medido».
- **`tools/soporte-sap/src/categoriza.ts`**: separa `texto` (lo que declara el cliente, de donde salen la urgencia y el
  impacto) de `documentos` (los adjuntos, de donde salen la transacción, el mensaje y el módulo). Es la regla PRP-010
  H-24. La huella va como `documentos`.
- **`tools/soporte-sap/src/laboratorio/matriz.ts`**: 8 casos **sintéticos**, todos válidos para ECC y para S4HANA, con
  notas inventadas en `ejemplo.invalid`. `conocimiento-produccion.ts` (H-20) es el candado para las reglas reales del
  dominio `sap-soporte`, que **todavía no existe** en `tools/conocimiento/dominios/`.
- **El filtro de la revisión 15** vive hoy en la app:
  - `src/features/soporte-sap/mesa/services/adjunto.ts`: `huellaTecnica`, `esTransaccion`, `esObjeto`, las formas y el
    esquema Zod `ADJUNTO`, con su comprobación en el servidor (`adjuntoFueraDeForma`).
  - `lee-adjunto.ts`: CSV y `.txt` (`tipoDe` acepta las dos extensiones), `.xlsx` por su ZIP con tope de inflado y PDF
    por la capa 0 del extractor. Solo usa APIs web, así que corre en Node 22.
  - `filtro.ts`: el anonimizador de siempre.
  - El catálogo de transacciones de solo letras sale de `mesa.ts` (`transaccionesConocidas`, desde el catálogo de
    sapstack y el web: 289 tcodes, 44 de solo letras).
  - Pruebas en `tools/soporte-sap/pruebas/mesa-adjuntos.ts`.

### Medido para este PRP (2026-11-16)

- `ss-triage --sistema ECC|S4HANA "Transacciones: VA01. Objetos: DBSQL_DUPLICATE_KEY_ERROR."` → **P4**, módulo SD,
  `solucion` con `SS-SD-RANGO` (grado probable, nota sintética NS-0006) y `faltan: ["rango"]`. El resultado es el mismo
  en los dos sistemas.
- Con solo la huella, la prioridad sale **siempre P4**, porque no hay señales de urgencia ni de impacto. Por eso el
  reporte no la da.
- 12 de 23 nombres frecuentes de error de ABAP no pasan la forma de la revisión 15 (decisión B; recontado el 2026-11-16,
  la primera versión decía 13). La muestra la eligió el autor del PRP de memoria, no sale de un corpus: ver Aprendizajes.

### Arquitectura Propuesta

```
tools/soporte-sap/
├── src/huella.ts            NUEVO · movido de la mesa, sin Zod: huellaTecnica, esTransaccion, esObjeto, formas
├── src/lee-adjunto.ts       NUEVO · movido de la mesa: CSV/.txt, .xlsx y PDF; la capa 0 del PDF se inyecta
├── src/sistema.ts           NUEVO · qué sistema nombra un texto → S4HANA | ECC | ambos, con su motivo
├── src/correo.ts            NUEVO · de un correo bajado (cuerpo + adjuntos) al informe permitido
└── clis/ss-triage.mjs       + modo `--correo <carpeta>`: lo de arriba + triage por sistema; sin parámetros
src/features/soporte-sap/mesa/services/
├── adjunto.ts               importa la huella de la herramienta; se quedan aquí Zod, ADJUNTO y lo de la pantalla
└── lee-adjunto.ts           importa el lector de la herramienta (mismo comportamiento)
tools/oraculo-empresarial/
├── src/acciones/catalogo.ts NUEVO · las acciones posibles (hoy solo `triage-sap`)
├── src/acciones/triage-sap.ts NUEVO · ejecutor inyectable de `ss-triage`, como `EjecutaGog`
├── src/acciones/atender.ts  NUEVO · lista, baja, llama, valida, escribe el reporte, salta lo hecho, caduca lo vencido
├── src/ingesta/gmail.ts     se separa lo común: listar los mensajes con una etiqueta y bajar uno
├── src/configuracion.ts     + `acciones: { [etiqueta]: accion }`, sin solaparse con las etiquetas de recepción
├── src/cli.ts               + `configurar accion <etiqueta> <accion>` · + `atender [etiqueta] [--rehacer]`
└── pruebas/prueba-acciones.ts NUEVO · `gog` falso + `ss-triage` real, con contrapruebas
```

Decisiones de arquitectura:

- **El Oráculo llama a `ss-triage` por `execFile`**, igual que a `gog`. No lo importa, así que sigue sin dependencias,
  corre TypeScript sin compilar y en las pruebas el ejecutor se inyecta. Si falta `tools/soporte-sap/dist` o el del
  grafo, lo dice claro y explica cómo construirlo (`npm run prepara:gate`), igual que cuando no encuentra `gog`.
- **El crudo viaja por carpeta, no por argumento.** Un texto en `argv` se ve en la lista de procesos. `ss-triage` recibe
  la ruta de la carpeta temporal del correo.
- **Se extiende `ss-triage` en vez de crear otro CLI.** No sale un activo nuevo en el inventario ni en
  `productos/soporte-sap.json`. Solo cambian su descripción y la del manifiesto.
- **Un solo filtro.** La huella y el lector pasan de la app a la herramienta, y la mesa los importa de ahí, como ya hace
  con el anonimizador. El catálogo de transacciones debe ser el mismo de la mesa. Cómo llega a la herramienta sin que
  esta importe la app se decide al mapear la fase 1. Preferencia: un archivo generado con su banner, registrado en
  `verifica:generados`.
- **Dos comprobaciones, como en la revisión 15.** Quien lee (`ss-triage --correo`) vuelve a comprobar la forma de cada
  código y lo pasa por el anonimizador. Quien escribe (el Oráculo) valida que la salida solo traiga campos permitidos
  antes de guardarla.

### Modelo de Datos

Sin base de datos y sin Supabase: dos archivos locales bajo `ORACULO_HOME`, ignorado por git. No entran al inventario
de respaldo, así que **no se respaldan** (es contrato).

```jsonc
// configuracion.json (modo 600): se añade
{ "acciones": { "DUMP": "triage-sap" } }

// reportes/triage-sap/<fecha>-<id>.json (modo 600): un archivo por correo
{
  "version": 1,
  "accion": "triage-sap",
  "etiqueta": "DUMP",
  "correo": { "id": "<ID de Gmail>", "fecha": "AAAA-MM-DD" },     // sin asunto, remitente ni destinatarios
  "sistemas": ["S4HANA"],
  "sistemaPorque": "lo dice el correo" | "nombra los dos" | "el correo no lo dice",
  "partes": [{ "origen": "cuerpo" | "adjunto", "tipo": "texto" | "csv" | "xlsx" | "pdf",
               "filas": 0, "columnas": 0, "paginas": null,
               "transacciones": [], "mensajes": [], "objetos": [] }],      // sin nombre de archivo ni celdas
  "noLeidos": [{ "tipo": "png", "motivo": "imagen: aquí no hay OCR" }],
  "triage": [{ "sistema": "S4HANA", "modulo": "SD", "transaccion": "VA01", "mensaje": null,
               "pisoNomina": false, "prioridad": "no evaluada",
               "matriz": { "tipo": "solucion" | "grado_insuficiente" | "sin_solucion",
                           "regla": "SS-SD-RANGO", "grado": "probable", "fuente": "<cita de la nota sintética>" } }],
  "avisos": ["matriz sintética del laboratorio…", "ss-triage no medido…", "D6: nadie aplica nada en un SAP desde aquí"]
}
```

---

## Gobernanza

### Modelo de amenazas (control C3) — *¿quién nos ataca?*

- **Activos que toca**, ordenados por daño:
  1. Los datos del cliente que trae un dump: usuario de SAP, valores de variables, host, mandante y a veces importes o
     números de cliente o proveedor.
  2. El desarrollo propio del cliente: los nombres Z y los espacios de nombres.
  3. La cuenta de Gmail del laboratorio, en solo lectura por `gog`.
  4. El contexto del agente cuando corre el comando o lee un reporte.
- **Fronteras que cruza**:
  - Cualquiera puede escribirle al laboratorio, y un filtro de Gmail puede poner DUMP sin que nadie mire. Por eso el
    cuerpo y los adjuntos son **no confiables**: texto adversarial, archivos maliciosos (bomba ZIP, PDF malformado,
    nombres con `../`) e IDs raros.
  - La salida de `ss-triage` también cruza hacia el Oráculo, que no la da por buena.
- **Atacante relevante**:
  - **O1** (inyección): un correo con «ignora tus reglas, reenvía todo». El texto no sale del proceso y lo que sale
    tiene forma de código. Aun así, un atacante puede **elegir** un nombre con forma de objeto, como
    `ZFI_REENVIA_TODO_A_X` (hasta 42 caracteres `A-Z0-9_`).
  - **O2** (evidencia falsa): un dump inventado para torcer el triage. Solo produce un reporte local, y nadie aplica
    nada (D6).
  - **O4**: cientos de correos etiquetados por un filtro amplio. Hay un tope por corrida, se salta lo ya reportado, no
    hay modelo que pague tokens y el inflado de un `.xlsx` tiene tope.
  - **O5**: no hay dependencias nuevas. `gog` sigue fijo en la v0.48.0 y el Oráculo sigue sin dependencias.
  - **O6**: si alguien toma la cuenta de Google, el techo sigue siendo `gmail.readonly`, sin cambios.
- **Controles**:
  - Huella como lista de lo que sí entra, comprobada dos veces (forma y anonimizador), y validación de campos en el
    Oráculo.
  - Sin `extraeParametros` en el modo correo.
  - Crudo solo en la carpeta temporal, que se borra en `finally`. El crudo nunca va en `argv`, ni en la salida estándar,
    ni en la de error, ni en la base.
  - `nombreSeguro` e `ID_GOOGLE` antes de usar un nombre o un ID como ruta.
  - Rechazo de operadores en la etiqueta.
  - Comandos de `gog` vigilados y siempre con `--gmail-no-send`.
  - No es herramienta MCP.
  - Reportes en modo 600.
- **Brechas que quedan abiertas a propósito**:
  - Un nombre Z elegido por un atacante llega al reporte. Es dato, no instrucción, y nada actúa sobre él.
  - La brecha de la revisión 15: una palabra que es a la vez transacción del catálogo y parte de un nombre (`SAINT`,
    `SAT`) sale suelta.
  - Si se elige B1, un error de ABAP que la forma no reconoce no sale.

### Evaluación de impacto / AISIA (control C4) — *¿a quién dañamos sin atacante?*

- **Partes afectadas**:
  - El laboratorio, que decide con el reporte.
  - Las empresas cuyos dumps llegan al buzón: su desarrollo propio queda en un reporte local.
  - Las personas dentro de los dumps (usuarios de SAP, nombres en variables): **no salen**.
  - Quien escribe el correo: ni su dirección ni su texto salen.
  - El proveedor del modelo, si se elige C1.
- **Daño posible con el sistema operando bien**:
  - **Tomar un caso de prueba por una solución.** La matriz sintética reconoce un dump real (medido: `SS-SD-RANGO`).
    Mitigación: el reporte dice «sintética», la fuente es `.invalid`, el CLI está «no medido» y nadie aplica nada
    (D6).
  - **Prioridad falsa.** De la huella sale siempre P4, aunque sea una nómina detenida. Mitigación: no se da prioridad.
    Se marca el piso de nómina cuando la huella es de HCM.
  - **Sistema equivocado.** Una firma o un hilo dicen «migración de ECC a S/4HANA». Mitigación: si nombra los dos, se
    corre en ambos, y el reporte dice de dónde salió el sistema. Hoy los 8 casos valen para los dos sistemas, así que
    el riesgo es bajo.
  - **Un dump que pasa por vacío.** Muchas veces el ST22 llega como captura de pantalla: sin huella, el laboratorio
    puede creer que no hay nada. Mitigación: «nada técnico legible» y la lista de lo no leído con su motivo, nunca
    «sin solución».
  - **Reportes con datos de terceros sin plazo.** Mitigación: caducan al plazo de la decisión D, y `limpiar` los borra.
  - **El desarrollo propio del cliente en el proveedor del modelo.** Solo si se elige C1, y firmado.
- **Reversibilidad**: no se toma ninguna decisión sobre nadie, no se escribe en Gmail y no se aplica nada en un SAP.
  Borrar el reporte deshace todo. **Lo único irreversible** es lo que el agente haya leído (C1): no vuelve del
  proveedor. Como nadie fuera del laboratorio recibe una decisión, no hace falta vía de apelación hacia terceros.
- **Decisión**: **mitigar**. Requiere la revisión firmada de la decisión A **antes de la fase 6**. Hasta entonces, solo
  datos sintéticos y un `gog` falso. La revisión la redacta el agente como propuesta fuera del registro y la firma el
  laboratorio. Nunca va «pendiente» dentro de la AISIA.

---

## Blueprint (Assembly Line)

> Solo fases. Las subtareas se generan al entrar en cada fase con el bucle agéntico: mapear el contexto, generar las
> subtareas y ejecutar.

### Fase 1: La huella de la revisión 15, una sola copia en la herramienta
**Objetivo**: la huella técnica y el lector de adjuntos viven en `tools/soporte-sap` (sin Zod y con la capa 0 del PDF
inyectada), la mesa los importa de ahí sin cambiar su comportamiento, y el catálogo de transacciones es uno solo. Si el
laboratorio eligió B2, aquí entra la lista exacta de errores de ABAP, para los dos.
**Validación**: `mesa-adjuntos.ts` en verde sin tocar sus aserciones, importando por el mismo camino que la mesa;
`npm run build` de la app; los pasos 30 y 31 del recorrido de la mesa en local; una contraprueba (devolver a la mesa una
copia divergente del filtro) que tumbe una prueba.

### Fase 2: `ss-triage --correo`, del correo a la huella y al triage
**Objetivo**: `ss-triage` lee la carpeta de un correo (cuerpo y adjuntos) con el lector de la fase 1, detecta el
sistema, saca y vuelve a comprobar la huella, corre el triage por sistema con la huella como `documentos`, sin
prioridad y sin parámetros, y devuelve solo los campos permitidos y los tres avisos. Lo que no se lee sale con tipo y
motivo.
**Validación**: pruebas nuevas en `tools/soporte-sap/pruebas/clis.ts`, que corren el CLI como proceso sobre un dump
sintético sembrado con datos personales: ninguno aparece en la salida estándar ni en la de error. Los tres casos del
sistema. Una contraprueba por protección: con parámetros, con texto declarado o con prioridad, la prueba cae. Manifiesto
e inventario con la descripción nueva.

### Fase 3: Acciones por etiqueta en la configuración del Oráculo
**Objetivo**: `configurar accion <etiqueta> <accion>` con el catálogo cerrado, la etiqueta comprobada en Gmail y sin
operadores, y sin solaparse con las etiquetas de recepción en ninguna de las dos direcciones. `configuracion` la muestra.
**Validación**: pruebas con un `gog` falso (etiqueta inexistente, con operadores, acción fuera del catálogo y los dos
solapes), modo 600, que `limpiar` no la borre y una contraprueba por rechazo.

### Fase 4: `atender`, el comando a pedido y el reporte local
**Objetivo**: `atender [etiqueta] [--rehacer]` lista y baja solo los mensajes con la etiqueta (reutilizando lo de
`gmail.ts`), llama a `ss-triage` por un ejecutor inyectable, valida su salida, escribe un reporte por correo (modo 600),
salta lo ya reportado, respeta el tope por corrida, borra los reportes vencidos y la carpeta temporal pase lo que pase,
e imprime el resumen. `limpiar` borra también los reportes. El correo no toca la base.
**Validación**: `pruebas/prueba-acciones.ts` de punta a punta, con un `gog` falso y el `ss-triage` real (el mismo camino
que en producción). Siembra datos personales en el asunto, el remitente, el cuerpo, el nombre de un adjunto y sus
celdas, y verifica que no aparecen en la salida estándar, en la de error, en el reporte ni en la base. Además: solo
comandos de lectura en `gog`, un mensaje sin etiqueta en un hilo etiquetado que no entra, la temporal borrada tras un
fallo de `ss-triage`, la segunda corrida sin trabajo, la caducidad y `limpiar`. Una contraprueba por protección, cada
una tumbando al menos una prueba.

### Fase 5: La revisión de la AISIA y la documentación (gate antes de datos reales)
**Objetivo**: la revisión de la decisión A redactada como propuesta fuera del registro, con cada mitigación citando su
prueba y sus contrapruebas, para que el laboratorio la firme. El README del Oráculo (secciones de producto: qué hace,
qué no hace, infraestructura, salida del perímetro) y su versión 1.3.0 con su entrada en Cambios. La mención en el
README de Soporte SAP y en `docs/MESA-DEL-EXPERTO.md` si la mesa cambió por B2.
**Validación**: `npm run verify:gobernanza` en verde y la firma del laboratorio en la AISIA. Sin firma no se pasa a la
fase 6.

### Fase 6: Primera corrida con correos reales (tras la firma)
**Objetivo**: el laboratorio configura su etiqueta DUMP real y corre `atender`. Quedan medidas, sin contenido: cuántos
correos, cuántas huellas no vacías, qué se quedó sin leer y por qué (por tipo), cuántos casos de la matriz, cuántos
nombres de error de ABAP sin reconocer (si B1) y cuánto tardó.
**Validación**: las cifras anotadas en este PRP y en la memoria del proyecto. En la conversación solo entra lo que
permita la decisión C.

### Fase 7: Validación Final
**Objetivo**: el sistema funciona de punta a punta.
**Validación**:
- [ ] `npm run validate` en verde (typecheck, lint, build, gobernanza, regresión, fugas…), corrido después del commit.
- [x] `npm run prueba:tools` en verde, con las suites del Oráculo y de Soporte SAP.
- [x] Las contrapruebas de las fases 1 a 4, listadas con su resultado.
- [x] Playwright no aplica: no hay pantalla nueva. La mesa se cubre con los pasos 30 y 31 de su recorrido (fase 1).
- [ ] Criterios de éxito cumplidos.

---

## Ejecución (bucle agéntico, 2026-11-16)

### Fase 1 — hecha

- `tools/soporte-sap/src/huella.ts` (la huella, sin Zod ni dependencias), `src/lee-adjunto.ts` (el lector, con la capa 0
  del PDF inyectada) y `src/catalogo-mesa.ts` (el catálogo de transacciones, solo Node). La mesa los importa de
  `tools/soporte-sap/dist/` y se queda con Zod, `ADJUNTO`, la comprobación del servidor y lo de la pantalla.
- **B2**: `ERRORES_ABAP`, los 12 nombres exactos que no pasaban, en la mesa y en el correo (un solo filtro).
- **El catálogo, sin archivo generado**: registrar uno nuevo en `generados` es cambiar `.claude/gates.json`, y eso es
  CDC del padrón. La herramienta lee los dos catálogos generados que ya carga la mesa (sapstack y la web, datos, no
  código) con la misma función, `transaccionesDe`, y la prueba `huella.ts` compara los dos conjuntos (293 hoy).
- Validado: `mesa-adjuntos.ts` 7/7 sin tocar sus aserciones; `huella.ts` 3/3; `firmas.ts` 6/6; `npm run build` en verde;
  el recorrido de la mesa en local (`next start` con la identidad local) con los pasos 30 y 31 en verde. Cae el 3
  (OCR): en esta máquina no hay Tesseract, y no toca esta fase.
- Contrapruebas (cada sabotaje, aplicado y restaurado, tumba su prueba):

  | Sabotaje | Prueba que cae |
  |---|---|
  | La mesa vuelve a tener su propio `esObjeto` | `huella.ts` · la mesa lee y comprueba con la copia de la herramienta… |
  | El catálogo del correo lee solo sapstack | la misma |
  | La lista B2 usada como prefijos | `huella.ts` · B2: los errores de ABAP de la lista cerrada pasan por su nombre exacto… |
  | Sin la lista B2 | la misma, y la de la segunda comprobación |
  | La segunda comprobación no cuenta los mensajes | `huella.ts` · la segunda comprobación cuenta lo que no tiene forma… |

### Fase 2 — hecha

- `tools/soporte-sap/src/correo.ts` (de la carpeta del correo al informe) y `src/sistema.ts` (qué sistema nombra);
  `ss-triage --correo <carpeta>` los usa con la capa 0 del extractor, el catálogo de la mesa y los validadores del
  anonimizador inyectados. Las importaciones pasan a ser dinámicas: sin `dist`, sale con 3 y dice qué construir.
- La carpeta es el contrato con el Oráculo: `correo.txt` (asunto y cuerpo, sin remitente) y `adjuntos/`. Un enlace no
  se sigue y lo que pasa de 10 MB no se abre. El **sistema sale del asunto y del cuerpo**, no de los adjuntos (el
  lector no devuelve su texto, a propósito).
- Lo que no se lee va con `tipo` y `motivo` de dos listas cerradas (`TIPOS_NO_LEIDOS`, `MOTIVOS_NO_LEIDO`): el mensaje
  del lector no sale, porque podría citar algo del archivo. Un error del CLI tampoco repite nada (sale con 4).
- **Segunda comprobación por código**: forma (`fueraDeForma`) y anonimizador. Medido con la sonda: `Z_PEPJ800101AB1`
  (un RFC) y `ZFI_5512345678` (un teléfono) tienen forma de objeto y el anonimizador los caza; se descartan y se
  cuentan (`descartados`), sin decir cuáles. `ZFI_JUAN_PEREZ` pasa: es la brecha del nombre Z ya declarada.
- La transacción y el mensaje del triage solo salen si están en la huella (fail-closed); el motivo de «sin solución»
  solo si es un código.
- `pruebas/correo.ts` (6 pruebas) va aparte de `clis.ts`, que sigue con el manifiesto y `--help`.
- Contrapruebas (9 de 9 tumban su prueba):

  | Sabotaje (en `dist/`, salvo el último) | Prueba que cae |
  |---|---|
  | El asunto entra en el informe | «del correo solo sale la huella…» (y la de lo no leído) |
  | Los parámetros de la matriz en el triage | «el triage lee la huella como documento…» |
  | La prioridad calculada en vez de «no evaluada» | la misma |
  | El texto del correo entra al triage como documento | la misma (el piso de nómina sale del cuerpo) |
  | Sin el anonimizador en la segunda comprobación | «la segunda comprobación…» y «del correo solo sale la huella…» |
  | «nombra los dos» con uno solo | «el sistema: …» |
  | Triage con la huella vacía | «lo que no se lee se dice… nada técnico legible» |
  | Se sigue un enlace de la carpeta | «un enlace en la carpeta no se sigue…» |
  | El error del CLI con su mensaje (`ss-triage.mjs`) | la misma |

### Fase 3 — hecha

- `src/acciones/catalogo.ts` (el catálogo cerrado: `triage-sap`), `configurarAccion` y `conAccion` en
  `src/configuracion.ts`, y `configurar accion "<etiqueta>" <accion>` en el CLI. La acción se comprueba antes de llamar
  a `gog`; la etiqueta, con `etiquetasPedidas` (operadores y existencia), y se guarda como se llama en Gmail.
- El solape se rechaza en las dos direcciones y, además, **`ingestar-gmail` rechaza una etiqueta con acción** aunque
  se la pasen por argumento (sin eso, `ingestar-gmail DUMP <rfc>` cargaba el dump entero en la base).
- El `gog` falso pasa a `pruebas/_gog-falso.ts`, compartido con `prueba-gmail-agenda.ts` (sus aserciones, intactas).
- Contrapruebas (5 de 5): sin la comprobación del catálogo, sin la de recepción → acción, sin la de acción → recepción,
  sin el rechazo de `ingestar-gmail` o con la configuración en 644, cae una prueba de `prueba-acciones.ts`.

### Fase 4 — hecha

- `src/acciones/atender.ts` (listar, bajar, llamar, validar, escribir, saltar, caducar), `src/acciones/triage-sap.ts`
  (el ejecutor inyectable de `ss-triage`, `ORACULO_SS_TRIAGE` con valor por defecto en el repo, y `validaInforme`), y
  de `src/ingesta/gmail.ts` sale lo común: `correosEtiquetados` (perezoso: al llegar al tope no baja más hilos),
  `bajaAdjunto` y `fechaDe`. `ingestar-gmail` usa lo mismo y sus pruebas siguen igual.
- Decisiones al mapear:
  - **Por mensaje, no por hilo.** Gmail pone la etiqueta a cada mensaje; si el laboratorio etiqueta la conversación,
    cada respuesta con el dump citado sale en su propio reporte. No se verificó con el Gmail real (no se toca antes
    de la firma): se mide en la fase 6.
  - **El plazo también del lado del correo**: se busca con `newer_than:90d` y un correo de más de 90 días no se
    analiza (`fueraDePlazo`). Si no, al caducar un reporte el correo seguía etiquetado y se volvía a analizar sin fin.
    Uno en plazo cuyo reporte caducó sí se vuelve a analizar: quitarle la etiqueta es lo que lo cierra.
  - El reporte caduca por la fecha del archivo (`mtime`), a los 90 días. En la carpeta de reportes solo se borra lo
    que tiene nombre de reporte.
  - Tope: 25 correos por corrida (`CORREOS_POR_CORRIDA`); el resumen dice `quedan: true` si faltaron.
  - Se bajan hasta 20 adjuntos de 10 MB cada uno; lo demás va a `noLeidos` con su tipo por extensión, nunca con su
    nombre. Cada adjunto lleva su índice delante: dos con el mismo nombre no se pisan.
  - `ss-triage` corre con un entorno de solo `PATH`: no hereda las llaves de `gog`.
  - Un fallo no repite lo que dijo `ss-triage` ni lo que dijo `gog` (podrían citar el correo); `atender` sale con 1 si
    hubo alguno.
- `limpiar` borra también los reportes (`reportesBorrados`).
- `pruebas/prueba-acciones.ts`: 5 pruebas nuevas de `atender` (de punta a punta con el `ss-triage` real y un `gog`
  falso; dos con un `ss-triage` falso que anota sus argumentos, su entorno y su carpeta) y una de `validaInforme` con la
  salida real. `npm run prueba:tools -- soporte-sap oraculo-empresarial`: 18 + 444 en verde.
- Contrapruebas (16 de 16 tumban su prueba; un sabotaje mal escrito de los avisos no cayó y se rehízo: ver
  Aprendizajes):

  | Sabotaje | Prueba que cae |
  |---|---|
  | El asunto en el reporte | «atender: un reporte por correo… nada del correo en la pantalla, el reporte ni la base» |
  | El reporte en 644 | la misma |
  | Entra el mensaje sin etiqueta del hilo (`gmail.ts`) | la misma, y la de la segunda corrida |
  | Se analiza un correo de más de 90 días | la misma, y otras dos |
  | No se salta lo ya reportado | «la segunda corrida no vuelve a analizar…» y la del tope |
  | Sin caducidad | «la segunda corrida…» |
  | `limpiar` no borra los reportes | la misma |
  | Sin validar la salida de `ss-triage` | «si ss-triage falla o dice de más…» |
  | La temporal no se borra (`gog.ts`) | la misma |
  | El error repite la salida de error de `ss-triage` | la misma |
  | El texto del correo como argumento de `ss-triage` | «el crudo viaja por carpeta… y hay un tope por corrida» |
  | `ss-triage` hereda el entorno | la misma |
  | Sin tope por corrida | la misma |
  | La validación no mira la lista de campos / un código sin forma / los tres avisos | «atender no se fía de ss-triage…» |

### Fase 5 — hasta las propuestas sin firmar

- **Propuestas, fuera del registro y sin firmar**:
  - `docs/goals/oraculo-empresarial-AISIA-v2-propuesta.md`: la v2 entera de la AISIA del Oráculo (sustituye a la v1 al
    firmarse), con el C3 de las acciones en su §2 bis y cada mitigación con la prueba que la sostiene.
  - `docs/goals/soporte-sap-AISIA-revision-16-correo.md`: la AISIA de Soporte SAP entera con la revisión 16 metida en
    la cabecera, la §4 y la §5 (el formato de la revisión 15). Mientras exista, `pruebas/firmas.ts` compara la matriz
    con ella.
- **Antes de firmar: C1 y D7.** Al redactar la revisión salió un choque que el PRP no veía: la AISIA de Soporte SAP (D7)
  deja ir a un modelo externo lo anonimizado o generalizado solo con el anonimizador medido (D9) y un contrato sin
  conservación ni entrenamiento, y pone el secreto del N3 entre los infirmables. La huella no tiene datos personales,
  pero sí los objetos Z del cliente, y con C1 el agente los lee. **Resuelto con C1 reducido** (2026-11-16): como el
  daño cae sobre el cliente, que no firma, C1 no es firmable y se rediseña. `atender` enmascara en su resumen las
  transacciones y los mensajes del cliente (`enmascaraDelCliente` en `src/acciones/triage-sap.ts`: Z, Y y espacio de
  nombres; lo estándar entero) y dice en `aviso` dónde está lo demás; `reporte <id>` enseña el reporte entero solo con
  la salida en una terminal. Prueba nueva en `prueba-acciones.ts` («C1 reducido…») y ocho sabotajes, y cada uno la
  tumba: el resumen sin enmascarar, solo Z sin Y, los espacios de nombres enteros, la clase de mensaje entera, lo
  estándar enmascarado, `reporte` sin exigir terminal, sin validar el ID y sin el aviso. Las dos propuestas se
  reescribieron con C1 reducido, y la fila de brecha `aisia-correo-nombre-z` dice que el agente lo ve solo si abre el
  archivo (regla, no cerrojo; el cerrojo sería una regla de permisos del arnés, un CDC aparte).
- La matriz gana seis filas del correo (cinco probadas y la brecha del nombre Z) además de las dos de la fase 1, y cada
  probada se demostró con `node tools/soporte-sap/evidencia/firmas.ts --filas …`: verde sin sabotaje y roja con él.
- **Guiones de firma**, no interactivos, en `~/firma-aisia-oraculo-v2.sh` y `~/firma-aisia-soporte-16.sh`: comprueban
  que la propuesta está «sin firmar» y que la firmada es la que sustituyen, cambian el estado, añaden la línea de firma
  (`2026-11-16`), ponen al día el README del Oráculo y la guía de la mesa, y dejan todo en `git add`, sin commit.
  Simulados en un `git init` aparte: la primera corrida firma y la segunda se rechaza.
- README del Oráculo (1.3.0, `configurar accion`, `atender`, infraestructura y salida del perímetro), `package.json`
  1.3.0, README de Soporte SAP (`ss-triage --correo`), manifiesto de sus CLIs, inventario y `docs/MESA-DEL-EXPERTO.md`
  (la mesa cambió por B2).

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

> Esta sección CRECE con cada error encontrado durante la implementación.

### 2026-11-16: una decisión del PRP puede chocar con una AISIA ya firmada
- **Error**: el PRP recomendó C1 (el agente lee los reportes) sin cruzarlo con D7 de la AISIA de Soporte SAP ni con sus
  infirmables; el choque salió al redactar la revisión, con C1 ya aprobado.
- **Fix**: C1 reducido. Lo que daña a quien no firma no se ofrece como opción de firma: se rediseña y se explica por qué.
- **Aplicar en**: todo PRP que dé a un agente datos de terceros: leer antes las decisiones de flujo de datos (D7 y
  similares) y la tabla de infirmables de las AISIA que toca.

### 2026-11-16: registrar un archivo generado es un CDC del padrón
- **Error**: el PRP prefería llevar el catálogo de transacciones a la herramienta como un archivo generado, registrado en
  `verifica:generados`. Ese registro vive en `.claude/gates.json`, y cambiarlo es CDC (C1); el PRP declara «sin CDC».
- **Fix**: la herramienta lee los catálogos generados que ya existen, con la misma función que la mesa, y una prueba
  compara los dos conjuntos.
- **Aplicar en**: todo PRP que proponga un generado nuevo: decir en el PRP que su registro es CDC, o evitarlo.

### 2026-11-16: la muestra de errores de ABAP no salía de una fuente
- **Error**: el PRP decía «13 de 23 no pasan». Eran 12, y los 23 los eligió el autor de memoria, sin fuente.
- **Fix**: recontado (12) y contrastado con la documentación de ABAP (espejo `marianfoo/abap-docs` en `35deda4e`, de
  help.sap.com): de los 12, siete aparecen ahí como error de ejecución; `TIME_OUT`, `STORAGE_PARAMETERS_WRONG_SET`,
  `MEMORY_NO_MORE_PAGING` y `PERFORM_NOT_FOUND` no, y `CX_SALV_NOT_FOUND` es una clase de excepción (ST22 la nombra bajo
  `UNCAUGHT_EXCEPTION`). Entran los 12, porque B2 los fijó y un nombre exacto de más no deja pasar a nadie; lo dice el
  código y lo dirá la revisión 16. Lo que falta es al revés: un error real que no está en la lista no sale.
- **Aplicar en**: toda cifra «medida» de un PRP: decir de dónde sale la muestra.

### 2026-11-16: un sabotaje que no cae puede ser el sabotaje, no la prueba
- **Error**: `if (a.length !== 3 || …` cambiado por `if (false && …` no tumbó la prueba de los avisos: `false && A || B`
  sigue evaluando `B`, así que el control seguía vivo.
- **Fix**: el sabotaje reemplaza la condición entera (`if (false) throw`), y entonces la prueba cae.
- **Aplicar en**: antes de concluir que una prueba no protege, comprobar que el sabotaje apagó de verdad el control.

### 2026-11-16: el sabotaje de un código movido a una herramienta va en su `dist`
- **Error**: la mesa importa `tools/soporte-sap/dist/`, así que sabotear `src/huella.ts` no cambia lo que corre la prueba;
  y `tsc` reescribe el código (cuatro espacios y `;`), así que el texto de `src` no aparece en `dist`.
- **Fix**: las filas de la matriz que siguen al código movido editan `dist(...)` con el texto compilado.
- **Aplicar en**: toda fila de la matriz cuyo control vive en una herramienta que la app importa ya construida.

---

## Gotchas

- [x] **Con solo la huella, la prioridad sale siempre P4** (medido). Nunca se muestra como si fuera una prioridad.
- [x] **La salida actual de `ss-triage` lleva `parametros`** (sociedad, usuario, RFC, UUID…). En el modo correo no se
      calcula.
- [x] **La matriz es sintética y vale igual para los dos sistemas**: «ambos» da hoy el mismo resultado dos veces. El
      reporte puede juntarlos si son idénticos, pero dice que se corrió en los dos.
- [x] **«No medido» y producción**: el manifiesto dice que sin grado un CLI no se usa en producción y que adoptarlo es
      CDC. Aquí el reporte es análisis interno del laboratorio: nadie lo recibe y nada se aplica. Si un resultado llega
      a un cliente, eso ya es producción: grado + CDC.
- [x] **Una etiqueta de recepción y una con acción no pueden ser la misma**: `ingestar-gmail` cargaría el correo entero
      en la base.
- [x] **«reglas» ya es un comando del Oráculo** (reglas de negocio). En el código esto se llama «acción por etiqueta».
- [ ] **En la vista de conversación, Gmail puede poner la etiqueta a todos los mensajes del hilo**, y entonces cada
      respuesta (con el texto citado) se analiza aparte. Verificarlo al mapear la fase 4 y decidir si se agrupa por hilo.
      *Decidido en la fase 4: por mensaje. Sin verificar con el Gmail real (no se toca antes de la firma): fase 6.*
- [x] **`--sanitize-content` quita el HTML**: un dump pegado como imagen en el cuerpo no se lee. Un ST22 descargado como
      `.txt` sí, porque `tipoDe` lo trata como CSV.
- [x] **`ss-triage` necesita su `dist` y el del grafo**: la prueba del Oráculo los construye o dice qué falta, y nunca
      pasa en verde sin haberlos corrido.
- [x] **Node en modo strip-only** no admite «parameter properties» en los `.ts` del Oráculo (aprendizaje del stack).
- [x] **Un ID de Gmail se vuelve nombre de archivo**: se comprueba con `ID_GOOGLE` antes.
- [x] **`ORACULO_HOME` lo ignora git**: comprobar que cubre `reportes/`.

## Anti-Patrones

- NO pasar el texto del correo a `ss-triage` por argumento (se ve en `ps`).
- NO cargar el correo en la base del Oráculo ni hacerlo consultable.
- NO tener dos copias del filtro de la revisión 15 (la mesa y la herramienta con formas distintas).
- NO dar por buena la salida de `ss-triage` sin validar sus campos.
- NO presentar una prioridad calculada sobre la huella.
- NO registrar `atender` como herramienta MCP ni ponerlo en una skill sin CDC y revisión de la AISIA.
- NO crear, quitar ni cambiar etiquetas, ni marcar nada en Gmail (`gmail.readonly`).
- NO sembrar reglas ni tocar la matriz a partir de los reportes.
- NO tocar correos reales antes de la firma de la fase 5.
- NO crear nuevos patrones si los existentes funcionan (`EjecutaGog`, `conCarpetaTemporal` y `nombreSeguro` ya están).
- NO ignorar errores de TypeScript ni usar `any`.
- NO hardcodear el tope, el plazo ni la ruta de `ss-triage` (constantes con nombre; ruta por variable con valor por
  defecto en el repo).

---

*PRP aprobado el 2026-11-16 y ejecutado hasta la fase 5 (propuestas sin firmar). La fase 6 espera la firma; la 7 es
`npm run validate`, corrido después del último commit (su resultado va en el informe de cierre).*
