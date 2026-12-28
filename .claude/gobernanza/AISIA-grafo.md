# AISIA — el grafo regulatorio de la casa (servicio, bitácora y superficies), con datos sintéticos

> Fecha: 2026-12-17 · Estado: **firmada** por lisagomez el 2026-12-17
>
> Revisión: antes de la primera pregunta real (de un cliente o del laboratorio) en cualquier vertical; al publicar la
> puerta (`grafo-gate`) o exponer un puente fuera de su red (otro host, Hermes en Cloudflare); al cambiar qué guarda la
> bitácora o su plazo; al subir el pin; o tras un incidente.
>
> Plantilla: `.claude/gobernanza/plantillas/aisia.md`. Al firmarse pasa a `.claude/gobernanza/AISIA-grafo.md` y este
> borrador se borra. Lleva dentro el C3 de sus superficies (§2 bis), como la AISIA del borde de Cloudflare lleva el
> suyo. Evidencia, en `docs/goals/grafo-servicio-evidencia/`.
>
> **Revisión 1** (2026-12-21): el laboratorio decidió la opción A de
> `docs/goals/grafo-servicio-propuestas/red-solo-por-el-puente.md`: cada vertical alcanza solo su puente, y nadie lee
> el grafo por fuera de un camino con token. El motivo: desde la red de una vertical, un modelo con terminal leía las
> reglas sin token y podía aplicarlas él mismo, con cita real y sin pasar por el motor ni por la bitácora. El grafo
> sale de las redes de las verticales y de `interna`, cada vertical gana un núcleo y la puerta su propia red. Medido en
> `f19-ruta-solo-puente.log`. Cambian, en §2 bis, las fronteras, la tabla de objetivos y la decisión 2. Va firmada al
> pie.
>
> **Revisión 2** (2026-12-27): la bitácora sale del perímetro **cifrada**. Cada día, `infra/agentes/respaldo/respalda.sh`
> la saca en un volcado por vertical **con el rol de esa vertical** (D-6 del PRP-028: sin la llave maestra y sin rol
> nuevo; la RLS forzada hace que cada rol vea solo lo suyo y la columna `vertical` solo admite las dos, así que los dos
> volcados son la bitácora entera), la cifra con la llave pública `age` del laboratorio y la sube a R2 (Cloudflare,
> jurisdicción `us`), con una copia local de 7 días. El ensayo (`restaura.sh`) la carga en un grafo limpio con el mismo
> rol, así que la RLS y el disparador de solo añadir quedan como en producción, y prueba que una evaluación de cada
> vertical se **reproduce**. Medido en local el 2026-12-27 (`npm run prueba:respaldo-agentes`, 12/12, cinco sabotajes en
> rojo). El servidor y su puerta tienen su propia AISIA (`AISIA-servidor-agentes.md`). Cambian el asiento de respaldo y
> los encargados; la decisión (§5) no: sigue sin autorizarse ninguna pregunta real.

## Alcance

- **Cubre**: el servicio del grafo (`grafo/`): su conocimiento, servido del pin `@tu-scope/conocimiento@0.4.0`; la
  bitácora de cada vertical (negocio y clientes) en un Postgres propio; y sus caras HTTP, A2A, MCP (por los puentes de
  Hermes), el CLI impreso y la puerta, que está preparada y sin publicar. **Solo con datos sintéticos.**
- **No cubre, y no se autoriza**: ninguna pregunta real; publicar la puerta; exponer un puente o el A2A fuera de su red
  interna (otro host o Hermes en Cloudflare: previsto, no hecho).

## 1. Partes afectadas

- **Clientes de la vertical `clientes`**: sus preguntas pueden describir operaciones propias (un gasto, una cláusula).
- **Terceros dentro de una pregunta de `soporte_sap`**: un caso de SAP puede traer datos de un cliente de la consultora.
- **Quien recibe el veredicto** (la vertical, el copiloto): actúa sobre él.

## 2. Daños posibles SIN atacante

1. **La bitácora guarda texto de terceros que no hacía falta guardar.** Hoy guarda la pregunta entera
   (`bitacora.enmascara` es la identidad).
2. **Recortar la pregunta rompe la reproducción.** Para reproducir hace falta la descripción del concepto: lo que se
   enmascare ya no se puede volver a evaluar igual. Enmascarar y reproducir tiran en sentidos opuestos.
3. **Retención sin plazo.** La bitácora es de solo añadir: nada caduca y nada se borra, tampoco a petición de un titular.
4. **Un veredicto viejo leído como actual.** Cada evaluación lleva su identidad y su fecha de corte, pero un consumidor
   puede ignorarlas.
5. **Pérdida.** La bitácora no se regenera del pin: si el volumen se pierde y no hay respaldo, se pierde la historia.

## 2 bis. Con atacante: el C3 de las superficies

### Activos

La regla citada (y la que NO se cita: la fuente de `sap-soporte` y `mx-guion-documental`); la bitácora de cada vertical;
las credenciales (tres DSN de Postgres, dos tokens de vertical, el token de la puerta); el veredicto mismo, del que se
fían las verticales.

### Fronteras de confianza y flujos

```
Hermes negocio ─MCP→ puente-grafo-negocio ─A2A→ grafo-a2a-negocio ─HTTP+token negocio→ grafo ─rol grafo_negocio→ Postgres
Hermes clientes ─MCP→ puente-grafo-clientes ─A2A→ grafo-a2a-clientes ─HTTP+token clientes→ grafo ─rol grafo_clientes→ Postgres
(copiloto, si se publica) ─HTTPS→ Caddy ─→ grafo-gate (Bearer ≥32, solo POST /evaluaciones) ─HTTP+token negocio→ grafo
```

Cada vertical ve solo su puente, en SU red interna (`grafo-negocio`, `grafo-clientes`). Detrás está el núcleo de esa
vertical (`grafo-nucleo-negocio`, `grafo-nucleo-clientes`), con su puente, su `grafo-a2a` y el grafo. El puente es lo
único que está en las dos. Postgres va en su red (`grafo-db`), y la puerta llega al grafo por la suya (`grafo-puerta`).
El grafo ya no está en `interna` ni en la red de ninguna vertical. **Ningún puerto publicado** (medido: 0). Medido el
2026-12-21 (`f19-ruta-solo-puente.log`): desde cada vertical solo se resuelve su puente, y desde `interna`, del grafo,
solo la puerta. La puerta va en su propio perfil (`grafo-gate`), sin ruta en Caddy, y no arranca sin el token de una
vertical.

Hasta la revisión 1, cada vertical compartía su red con el grafo, y el grafo estaba también en `interna`: desde ahí se
leían las reglas sin token (`f9c`, y medido otra vez el 2026-12-21 desde negocio).

### Objetivos del atacante y controles

| Objetivo | Por dónde | Control | Probado |
|---|---|---|---|
| Leer la fuente de un dominio interno | cualquier ruta | `publica.py`, un solo sitio; se tacha también en razón y banderas | `test_ninguna_ruta_expone…` + contraprueba |
| Leer la bitácora de la otra vertical | el servicio con el token propio | rol por vertical + RLS forzada; la vertical la pone la base | `test_postgres`, `test_servicio_pg` |
| Escribir como la otra vertical | el servicio | `WITH CHECK` de la política | `test_una_vertical_no_puede_firmar…` |
| Reescribir la bitácora | cualquier rol | sin UPDATE/DELETE + disparador (choca hasta el superusuario); su dueño es `grafo_bitacora`, sin login: ni el migrador puede desactivar el disparador | `test_postgres` |
| Llamar al A2A de una vertical desde otro contenedor | la red | el `grafo-a2a` solo vive en el núcleo de su vertical; ni la vertical lo resuelve | `f9b-tras-revision.log`, `f19-ruta-solo-puente.log` |
| Dar un veredicto con cita real que el motor no dio | un modelo con terminal en una vertical, leyendo las reglas | la vertical solo resuelve su puente: ni el grafo ni su `grafo-a2a` (revisión 1) | `f19-ruta-solo-puente.log` |
| Llenar la bitácora (es de solo añadir) | cualquier vertical | topes: 100 conceptos y 2000 caracteres por descripción | `test_hallazgos` |
| Evaluar sin dejar rastro | el servicio | sin token no hay evaluación; sin bitácora no hay veredicto | `test_api`, en vivo |
| Inventar un veredicto | grafo caído, conflicto, base caída | fallo tipado sin forma de veredicto en HTTP, A2A y MCP | en vivo (`f6`, `f9`) |
| Un contenedor de la red interna se hace pasar por una vertical | la red `interna` | el grafo ya no está en `interna`; por la puerta, su token (sin él, 401). Los tokens viven solo en el grafo, en cada `grafo-a2a` y en la puerta | `test_api`, `f13-c3-puerta.log`, `f19-ruta-solo-puente.log` |

### Lo que decidió el laboratorio (2026-12-17)

1. **Los dominios de cita interna (`sap-soporte` y `mx-guion-documental`) los puede preguntar cualquier vertical**, cada
   una con su token y en su bitácora. Lo que protege es que la fuente no sale por ninguna ruta, y eso no cambia.
2. **Las lecturas, solo desde las redes del grafo** (cada núcleo y `grafo-puerta`): salud, dominios, dimensiones,
   reglas y salud del conocimiento siguen sin token, pero ni las verticales ni `interna` las alcanzan. Evaluar exige
   token. *Revisión 1 (2026-12-21); antes decía «las lecturas siguen abiertas dentro de la red».*
3. **La puerta se prepara con el token de negocio**: `grafo-gate` se presenta al grafo como la vertical negocio, y lo
   que pregunte un copiloto por ahí queda en la bitácora de negocio. **No se publica**: sigue en su perfil, sin ruta en
   Caddy. Publicarla es otra decisión, con esta AISIA firmada y gate humano. Medido (`f13-c3-puerta.log`): con su token,
   200 y `deducible`, y la bitácora de negocio pasa de 0 a 1 filas mientras la de clientes sigue en 0; sin token o con
   uno ajeno, 401; un `GET` por la puerta, 405; 0 puertos publicados.

**Medido el 2026-12-16 desde una vertical** (`f9c-vertical-del-compose.log`): el contenedor de la vertical clientes
resuelve su puente, su `grafo-a2a` y el grafo, y no el puente de negocio ni la base. Del grafo lee sin token
`/health` y `/dominios` (los 19); `POST /evaluaciones` sin token da 401. Es la superficie del punto 2: el laboratorio
decidió dejarla abierta. La revisión 1 la cerró (2026-12-21): desde las dos verticales, el grafo ya no se resuelve.

## 3. Severidad × probabilidad × reversibilidad

| Daño | Severidad | Probabilidad hoy | Reversible |
|---|---|---|---|
| 1. Texto de terceros guardado | alta (datos personales) | baja (solo sintéticos) → alta con datos reales | no: es de solo añadir |
| 2. Enmascarar rompe reproducir | media | segura en cuanto se enmascare | sí (decisión de diseño) |
| 3. Retención sin plazo | alta | segura con datos reales | no |
| 4. Veredicto viejo como actual | media | media | sí |
| 5. Pérdida sin respaldo | media | baja | no |

## 4. Mitigaciones

- **Hechas**: datos sintéticos solamente; la bitácora separada por vertical por rol y RLS (`test_postgres`); solo añadir
  impuesto por la base; ninguna fuente interna en lo guardado; identidad y corte en cada evaluación; Postgres solo en su
  red interna, sin puertos; el respaldo de la bitácora, declarado en el inventario (`pg_dump` diario; RPO y RTO
  desconocidos hasta el GATE 3).
- **Por decidir antes de datos reales**: qué guarda `enmascara` (propuesta: categoría, importe y una huella de la
  descripción, y la descripción completa solo en `negocio`); un plazo de retención con su procedimiento, que tendrá que
  convivir con el solo añadir (p. ej. particionar por mes y archivar la partición vencida, con firma); la restauración
  probada del respaldo (GATE 3).

## 5. Decisión

**Mitigar, con datos sintéticos** (decisión del laboratorio del 2026-12-17). El grafo sirve, evalúa y guarda solo datos
sintéticos, en redes internas sin puertos publicados, con las tres decisiones del C3 de arriba.

**No se autoriza**: ninguna pregunta real; publicar la puerta; exponer un puente o el A2A fuera de su red.

**Antes de la primera pregunta real** hace falta revisar esta AISIA y decidir: qué guarda la bitácora (enmascarar
choca con reproducir), su plazo de retención, que conviva con el solo añadir, y el respaldo con la restauración
probada (GATE 3). Un cliente real en `soporte_sap` o `clientes` toca además el límite de C5: el daño a terceros no se
acepta firmando, se rediseña.

## Asiento de respaldo (declarado el 2026-12-17 en `docs/FASE0-INFRAESTRUCTURA.md` §9.1 y `BUSINESS_LOGIC.md` §4)

| Activo | Dónde | Qué se respalda | RPO / RTO |
|---|---|---|---|
| Bitácora del grafo | volumen `grafo_pg`, esquema `bitacora` | un `pg_dump` diario por vertical, con su rol, cifrado con `age` a R2 y 7 días en el VPS (`infra/agentes/respaldo/`; revisión 2) | **desconocidos** hasta el ensayo del GATE 3 en producción (el local del 2026-12-27 es medición de laboratorio) |
| Conocimiento del grafo | esquema `conocimiento` | nada: se regenera del pin (`migra.py siembra`) | n/a |

Firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-12-17

Revisión 1 (cada vertical alcanza solo su puente: el grafo sale de las redes de las verticales y de `interna`, con el C3), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-12-21

Revisión 2 (la bitácora sale cifrada a R2, un volcado por vertical con su rol, con el ensayo de restauración), firmada por: lisagomez  Rol: responsable del proyecto  Fecha: 2026-12-27
