# PRP-020: Plataforma de producción de Turno 25 (`tools/plataforma`)

> **Estado**: APROBADO por el laboratorio el 2026-11-24 **para las fases 8 a 11**. Es un PRP **retroactivo en sus fases
> 1 a 7**, que construyó el goal `docs/goals/plataforma-t25.md` (en `main` por el #350 y el #352), y **prospectivo de la
> 8 en adelante**. Las fases 12 a 15 siguen **bloqueadas por una firma del laboratorio** y no cuentan como hechas, igual
> que un gate inactivo: la aprobación de este PRP no las desbloquea.
> **Fecha**: 2026-11-24
> **Proyecto**: template · la 0.4.4 y este PRP entraron a `main` el 2026-11-24 por el #355, con el #358 dentro
> **Spec**: `.claude/specs/019-plataforma-t25/spec.md`, con su `plan.md` y su `tareas.md`, **aprobadas por el laboratorio
> el 2026-11-23** con el número 018. El 2026-11-24 el laboratorio decidió que el 018 se lo queda `018-motores-de-video`,
> que `main` cita desde el 19/11 (#328), y que esta pasa a **019** (fase 8). **Todavía no está en `main`**:
> `verifica:specs` no admite saltos y la 019 no entra antes que la 018, que vive solo en la rama local `prod_video_a2a`.
> Hasta entonces se lee en la rama `specs/019-plataforma`. Ningún gate comprueba que esta ruta exista (ver Gotchas).
> La spec cierra el QUÉ (56 RF en EARS, 9 RNF, el impacto sobre terceros y el fuera de alcance). Este PRP no los
> reescribe: los enlaza y cierra el CÓMO.
> **CDC aplicable**: **no** en las fases 8 a 11: tocan el código de la herramienta y un release del laboratorio, sin
> modelo, skill, prompt ni plantilla. **Sí** en las fases 12 a 15, cada una con su CDC (C1) propio: la entrada del
> decision tree de `AGENTS.md`, el CDC 6 (publicar el MCP remoto y el A2A), el CDC 4 (Cloudflare) y los CDC 5 y 7 (la
> llave real y la guarda de runtime y modelos). Ninguno se aplica sin su firma.
> **Fase 17 (2026-12-04)**: el índice de aplicaciones por tenant, los ajustes del tenant y el análisis de anuncios de
> Growth NOVA, de la enmienda de la spec 019 (RF-60 a RF-105), **aprobada por el laboratorio el 2026-12-04**. La fase
> sigue **bloqueada**: la aprobación de la enmienda cierra el QUÉ, no los PR de Growth NOVA, el CDC del prompt de la
> conversación ni la AISIA de la voz. Las cinco dudas las **decidió el laboratorio el 2026-12-14** (RF-33 enmendado y
> RF-133 a RF-144). Como las fases 12 a 15, no es criterio de cierre de este PRP.

---

## Objetivo

Que `tools/plataforma` quede como el camino documentado y probado por el que un producto de Turno 25 (hoy el Estudio
y el Oráculo) llega a un cliente B2B y se actualiza sin cambiarle sus cifras. El CÓMO de lo ya construido queda
registrado; lo pendiente que puede hacer el agente (fases 8 a 11) queda cerrado. Lo que espera una firma queda como
fase bloqueada, con su condición escrita y sin decidirse.

## Por Qué

| Problema | Solución |
|----------|----------|
| La spec 019 registró el QUÉ de forma retroactiva y su `plan.md` dice que «no planea trabajo nuevo»; lo pendiente (TAR-20 a TAR-25, la nota N21, el subpath `./superficies`) no tenía plan | Este PRP: las fases por delante, con su validación y su bloqueo |
| Lo que espera al laboratorio estaba repartido entre la memoria, el reporte, las propuestas y la spec | Una fase bloqueada por cada firma, con la condición exacta que la desbloquea |
| Las decisiones de diseño del goal (firma SSH, ranuras, doradas contra conteo directo, MCP y trazador propios) vivían en el reporte, no en un PRP | La sección Contexto las enlaza como el CÓMO vigente |

**Valor de negocio**: no medido. No hay cliente real (la primera duda abierta de la spec es qué producto sale primero
y en qué modo). Lo que se puede afirmar con evidencia es el valor que la spec declara: ninguna actualización llega a un
tenant sin su preflight en sombra y la aprobación de su admin, y el rollback por SLO cazó en el laboratorio el defecto
que el preflight no ve (release 1.3.0, `docs/goals/plataforma-t25-reporte.md`).

## Qué

El QUÉ es el de la spec 019: sus 59 RF (RF-57 a RF-59 desde la enmienda del 2026-11-28), sus 9 RNF, sus casos límite, su impacto sobre terceros y su fuera de alcance.
La enmienda del 2026-12-04, **aprobada por el laboratorio ese día**, añade RF-60 a RF-105: el QUÉ de la fase 17.
Sus criterios de finalización ya se cumplieron en el goal (sabotajes 43/43 en rojo, el revisor fresco «sin bloqueantes
y sin menores abiertos» en la sexta pasada, `validate` en verde). Este PRP añade los criterios de lo que queda.

### Criterios de Éxito

- [x] Cada RF con su prueba o su recorrido en verde y su sabotaje en rojo (`tools/plataforma/evidencia/sabotajes.md`,
  43/43 al cierre del goal).
- [x] Revisor fresco sin bloqueantes ni menores abiertos (`tools/plataforma/evidencia/veredicto-revisor.md`).
- [x] Riesgos 14, 15 y 19 del reporte (N19, N20, N22) resueltos en 0.4.4, con su prueba y su contraprueba
  (`tools/plataforma/CAMBIOS.md`). En `main` por el #355 el 2026-11-24.
- [ ] La spec en `main` con un número que no choque con `018-motores-de-video` (019, decidido por el laboratorio el
  2026-11-24), y `verifica:specs` en verde (fase 8).
- [x] N21 (riesgo 16) y el subpath `./superficies` cerrados, cada uno con una prueba que cae al quitar su arreglo (fase 9,
  0.4.5).
- [x] Riesgo 4 (tareas A2A en memoria) cerrado con código o aceptado con firma en `REGISTRO-RIESGO.md` (fase 10):
  aceptado y firmado el 2026-11-25.
- [x] Un release del laboratorio posterior al 1.8.0 con el Oráculo de contrato corregido, aplicado en los tenants
  sintéticos tras su preflight y la aprobación de su admin (fase 11; TAR-25, riesgo 17): el 2.0.0, el 2026-11-25.
- [ ] `npm run validate` completo en verde tras cada commit con código, también en el CI (`gh pr checks`).

Las fases 12 a 15 y la 17 no son criterio de cierre de este PRP: el PRP se cierra con la 11 y ellas quedan abiertas
con su bloqueo escrito.

### Comportamiento Esperado (Happy Path)

El de la spec (H1 a H9). En CÓMO, el ciclo de una actualización:

1. El laboratorio describe las herramientas de un producto en un esquema zod; de él salen el `tools/list` del MCP, el
   `--help` del CLI y las skills de la Agent Card. La prueba de contrato da rojo si una superficie que corre diverge.
2. El constructor arma `release.json` (versiones exactas, migraciones, paquete semántico, runtime, SLO, modelos
   pineados, SBOM y procedencia) desde un árbol limpio, lo firma con SSH y lo publica en un canal del registro.
3. El agente de sync del tenant lo trae por una conexión saliente y lo verifica (SSHSIG contra su ancla, huella por
   artefacto, nunca hacia atrás).
4. Prepara una ranura nueva sin tocar la que está en uso y corre en sombra el preflight: migraciones sobre copia,
   construcción de la capa, modelo semántico, diff con los tableros, doradas contra un conteo directo propio, contrato
   y sondas de conducta. Escribe el informe.
5. El admin del tenant aprueba sobre la huella de ese informe. Aplicar es un `rename` atómico del puntero de ranura.
6. El sync vigila el SLO con tráfico. Si se quema, vuelve el puntero a la ranura que nunca se tocó y lo reporta. Al
   laboratorio solo salen estados, huellas, conteos y nombres de pasos.

---

## Contexto

### Referencias

- **Spec 019** (rama `specs/019-plataforma` hasta que entre a `main`): `spec.md` (el QUÉ), `plan.md` (cada módulo con los RF que cubre y su
  prueba), `tareas.md` (TAR-1 a TAR-25).
- **Goal**: `docs/goals/plataforma-t25.md`; plan por fases derivado del grafo en `docs/goals/plataforma-t25-plan.md`
  (grafo en `plataforma-t25-grafo.json`: 21 nodos, 36 aristas, 14 lazos).
- **Reporte**: `docs/goals/plataforma-t25-reporte.md`. La tabla «Cómo podría estar mal o incompleto» es la fuente del
  estado de cada riesgo, y aquí no se copia.
- **Propuestas sin firmar**: `docs/goals/plataforma-t25-propuestas/` (`INDICE.md`, `cdc-propuestas.md`,
  `c3-modelo-amenazas.md`, `aisia-plataforma-agentes.md`, `decision-tree.md`,
  `regla-candidata-reconstruye-indice-1.md`).
- **Herramienta**: `tools/plataforma/README.md` (qué hace, infraestructura medida), `CAMBIOS.md` (0.1.0 a 0.4.4),
  `evidencia/` (recorridos F1, F2, F3, §8, §9, trazas, sabotajes, veredicto).
- **Memoria**: `.claude/memory/project/plataforma-t25.md` (lo que decidió el laboratorio el 2026-11-22).

### Contrato de negocio

Ninguno aplica hoy. `TPL-plataforma` es de clase `INFRA` y está en `blueprint` (`inventario/activos.json`), y una
herramienta no lleva contrato propio (`BUSINESS_LOGIC.md`, cabecera). Los dos productos que lleva, `TPL-oraculo-empresarial`
y `TPL-estudio-dashboards`, son de clase `PRODUCTO` en `blueprint` y no tienen fila en el §1 del índice. Su contrato y
su AISIA de proyecto se escriben con `/new-app` antes del primer cliente real (fase 15).

### Arquitectura (existente, no propuesta)

Todo vive en `tools/plataforma` (0.4.4). La tabla módulo → RF → prueba está en el `plan.md` de la spec y no se repite.
La forma:

```
tools/plataforma/
├── src/            núcleo sin React, Next, Supabase ni Cloudflare (prueba L9: pruebas/nucleo.ts)
│   ├── contrato/  contratos/   esquema zod → MCP, CLI, Agent Card; contrato generado del Oráculo
│   ├── control/                tenants, celdas, RBAC, credenciales, break-glass (sobre migraciones/)
│   ├── release/                manifiesto, firma y verificación SSHSIG contra el ancla
│   ├── sync/  semantica/       agente de sync, preflight en sombra, informe, SLO, rollback, reportero
│   ├── runtime/                runtime por ranura, MCP stdio, operaciones de mantenimiento (lista cerrada)
│   ├── superficies/            IdP sintético, MCP remoto OAuth 2.1, web BFF por rol, frente A2A   (subpath ./superficies)
│   ├── obs/                    trazador OTLP propio, colector, errores t25-<área>-<n>
│   ├── grafo/                  grafo de soluciones y runbooks, cadena SHA-256
│   ├── operacion/              celdas, mover tenant, restaurar, error budget, baja, costo, matriz
│   ├── borde/                  adaptador del borde emulado (subpath ./borde)
│   └── laboratorio/            CLIs del laboratorio (tenants, releases, sync, F2, F3, borde, operación)
├── migraciones/    001 a 004 (plano de control en Postgres; PGlite en el laboratorio)
├── borde/          worker de Miniflare (wrangler 4.143.1 pineado, telemetría apagada)
├── laboratorio/    doradas por conteo directo, compose de F1 con redes internas y una sola salida
├── pruebas/        contrato, control, release, sync, superficies, núcleo
└── evidencia/      recorridos, sabotajes.ts → sabotajes.md, veredicto del revisor
```

**Decisiones de CÓMO vigentes** (el porqué de cada una está en «Decisiones» del reporte):

- Tokens ES256 con `node:crypto`; releases firmados con SSH (`ssh-keygen` firma y Node verifica SSHSIG, así el tenant no
  necesita binarios). Sigstore keyless quedó fuera porque publica en un log público.
- Releases autocontenidos y `tar.gz` determinista; ranuras con puntero atómico.
- Doradas contra un conteo directo propio (`laboratorio/directo-doradas.py`), no contra el `directo.py` del Estudio.
- MCP remoto propio (RFC 9728 y 8707, sin sesión) y trazador OTel propio que exporta OTLP estándar.
- La web es un BFF de laboratorio dentro de la herramienta. La de producción iría en `src/` (golden path) y hablaría con
  el mismo MCP remoto: **no está construida**.
- A2A con `@a2a-js/sdk` 1.3.0 y aprobaciones en `tools/sala-a2a`. El dueño de cada tarea se exige en el almacén.
- El estado de celda se firma bajo `t25-canal` para no editar el ancla.

### Modelo de Datos (existente)

- **Plano de control** (`migraciones/001` a `004`): esquemas `t25` y `t25_priv`; tablas `celdas`, `tenants`,
  `permisos_rol`, `usuarios`, `credenciales`, `bitacora` (encadenada), `estado_release`, `tableros`, `presupuestos` y
  `grafo`. RLS habilitada **y forzada** en toda tabla con tenant. Las superficies entran con el rol `t25_superficie` y
  el sync con `t25_sync`, los dos `nobypassrls`, y el tenant sale del token (`t25_priv.tenant()`). Ninguna superficie
  usa al dueño de la base (C7).
- **Datos de producto**: una base por tenant (SQLite y DuckDB en su ranura). No hay RLS ahí: el aislamiento es la base
  (riesgo 2 del reporte, declarado; fuga 0 medida por SQL, MCP, A2A, web y D1).
- **Respaldo**: solo el del laboratorio, con RPO/RTO del laboratorio (`evidencia/operacion-9.md`). No hay inventario de
  respaldo de producción porque no hay datos reales. Con el primer cliente, el inventario va en el contrato de su
  producto (fase 15).
- **Lo que podría añadir este PRP**: solo la fase 10, si el laboratorio elige persistir las tareas A2A. Sería una
  migración `005` de tipo expand, con RLS forzada como el resto.

---

## Gobernanza

### Control de cambios (C1): qué es CDC y en qué estado está

| Cambio | ¿CDC? | Estado al 2026-11-24 |
|---|---|---|
| El Oráculo 1.6.0 lee su contrato generado | sí | **firmado** el 2026-11-22 (`BITACORA-CDC.md`) |
| El contrato generado entra al registro `generados` | sí | **firmado** el 2026-11-22 (`BITACORA-CDC.md`) |
| La plataforma en el `validate` | no | cerrado sin entrada: `prueba:tools` la corre por patrón |
| Fases 8 a 11 de este PRP | no | código de la herramienta y un release del laboratorio. Si el release cambia runtime o modelos frente al 1.8.0, se dice en el informe y se aplica la decisión del CDC 7 (abajo) |
| Entrada del decision tree de `AGENTS.md` | sí | borrador `decision-tree.md`, **sin firma** (fase 12) |
| CDC 6: publicar MCP remoto y A2A; registrarlos en un `.mcp.json` | sí | **sin firma** (fase 13) |
| CDC 4: Cloudflare como borde elástico | no, con sintéticos; sí, para un cliente | **decidido con sintéticos** el 2026-11-28: AISIA del borde firmada, con su C3 (fase 14) |
| CDC 5: llave real de releases | sí | **aplazado** al primer cliente real (fase 15) |
| CDC 7: guarda de runtime y modelos en el constructor | sí | **aplazado** al primer cliente real. Mientras tanto, preflight, SLO, rollback y aprobación del admin (fase 15) |
| Fase 17: índice, ajustes y análisis de anuncios en la plataforma | no, para el código de la herramienta; **sí** para el prompt de la conversación y su clase de routing (C1 y C8) | enmienda de la spec **aprobada** el 2026-12-04; el CDC del prompt, **sin firma** (fase 17) |

### Modelo de amenazas (control C3) — *¿quién nos ataca?*

El modelo de cada superficie está en el borrador `c3-modelo-amenazas.md`, **sin firma**, salvo el del borde, que va
firmado dentro de su AISIA (`.claude/gobernanza/AISIA-borde-cloudflare.md`, §2 bis, 2026-11-28). Ahí, «demostrado» quiere decir
que hay un sabotaje en rojo o una prueba viva. Este PRP no lo reescribe. Lo resume y añade lo que tocan sus fases.

- **Activos que toca**: datos del tenant (cifras y documentos, hoy sintéticos), credenciales (tokens del IdP, secretos
  de agente, la llave de releases y la de la Agent Card), la cadena de releases, la bitácora y el grafo, y el
  presupuesto de LLM.
- **Fronteras que cruza**: persona → web · agente del cliente → MCP remoto · agente partner → A2A · tenant en su red →
  puerta → registro · plataforma → runtime (HTTP interno con secreto por arranque) · runtime → OpenRouter (solo
  `agente_tablero`) · borde emulado.
- **Atacante relevante**:
  - **O1**: un agente partner pide por A2A algo destructivo o fuera de su permiso (RF-39, demostrado).
  - **O2**: el grafo de soluciones. **El borrador C3 no tiene fila para él.** La verificación de una solución la corre
    el frente A2A contra el runtime del tenant (`src/superficies/a2a-solucion.ts`). Con tenants reales, un runtime que
    responda en falso sumaría a la tasa de éxito que ven los demás (RF-45, RF-46). No modelado ni medido.
  - **O3**: la fatiga del admin que aprueba cada release. Mitiga que el informe marque `✗ DISTINTA` con la precisión que
    la hace visible (RF-20). No se ha medido cuántos informes lee de verdad un admin.
  - **O4**: abuso de volumen o de presupuesto (cuotas 429 y corte fail-closed, demostrados).
  - **O5**: la cadena de suministro. Release firmado, huella por artefacto y ancla fijada (demostrado). El SBOM se
    genera pero **sin escaneo de vulnerabilidades** (riesgo 7), y la procedencia llega a SLSA L1 a lo sumo.
  - **O6**: el compromiso del runtime o del colector (secreto interno y bind a `127.0.0.1`, implementado).
- **Controles de las fases 8 a 11**:
  - Fase 9: no abre fronteras. `./superficies` solo hace importable lo que ya existe.
  - Fase 10: si se persiste, el dueño de cada tarea se sigue exigiendo **en el almacén**, que es donde el revisor entró
    con `task_id`. La tabla nueva lleva RLS forzada y el sabotaje del dueño de tarea se corre contra ella.
  - Fase 11: construir desde árbol limpio (RF-14), firmar y verificar contra el ancla. La llave es la del laboratorio.
- **Controles de la fase 17**: activos nuevos, que son el índice y los ajustes de cada tenant, el registro
  de su infraestructura (metadatos, nunca valores), su presupuesto y, si se enciende, su audio. Atacantes nuevos:
  - **O7**: inyección por los datos que lee la conversación, como el nombre de una campaña o de un anuncio con
    instrucciones. Mitiga que la conversación no tiene herramientas que cambien nada (RF-92) y responde solo texto.
    No medido.
  - **O8**: reconocimiento con el registro de infraestructura, que dice qué servicios y variables usa el cliente.
    Quién lo ve es una duda abierta de la enmienda.
  - **O9**: un admin comprometido pasa una aplicación a modo agente. Mitigan RF-65 (aprobación) y RF-77 (lo que mueve
    dinero espera en cualquier modo); queda en la bitácora.
  - **O10**: una llave pegada en un campo de los ajustes. Mitigan RF-80 y RF-81, con un sabotaje que intenta
    guardarla.
- **Brecha abierta a propósito**: el IdP es sintético (no autentica a nadie), no hay pentest, la llave vive en el disco
  del laboratorio, el borde no se probó contra Cloudflare real y la fila O2 del grafo falta. Todo en `127.0.0.1` con
  tenants sintéticos hasta que firmen la fase 13 o la 14.

### Evaluación de impacto / AISIA (control C4) — *¿a quién dañamos sin atacante?*

El impacto sobre terceros de la plataforma lo cierra la spec 019 («Impacto sobre terceros», confirmado por el
laboratorio al aprobarla el 2026-11-23). Las AISIA de los agentes y del modo Cloudflare están en borrador, **sin firma**.

- **Partes afectadas**: los clientes y sus usuarios finales, que deciden con las cifras. Las personas cuyos datos
  estarían en un tenant real. Los usuarios a los que el corte de presupuesto les niega el servicio. Los tenants de una
  celda congelada.
- **Daño posible con el sistema operando bien**: una actualización correcta en el laboratorio cambia una cifra fuera de
  las doradas. Las doradas cubren pocas cifras (6 en el laboratorio) y el resto solo aparece en el diff semántico; así
  lo dice cada informe (riesgo 5). Otro daño: el corte al 100 % deja sin servicio a quien no gastó el presupuesto.
- **Fases 8 a 11**: datos sintéticos de Golfo Norte (ficticia) y nada sale de `127.0.0.1`. No añaden partes afectadas.
  Si la fase 10 persiste tareas, el almacén guarda artefactos que pueden llevar cifras del tenant. Con datos reales,
  entran en el inventario de respaldo y en la AISIA del producto.
- **Fase 17**: siete partes afectadas, en la sección «Impacto sobre terceros» de la spec, enmienda del 2026-12-04,
  confirmadas por el laboratorio al aprobarla. Tres caen sobre quien no firmó: las llaves del cliente, la voz de quien habla y los datos de sus
  compradores en el registro de ventas. Ninguna se cubre con el registro de riesgo: los ajustes nunca guardan una
  llave, el audio queda en la máquina sin AISIA firmada y el registro de ventas solo acepta fecha, total y pedidos.
- **Reversibilidad**: un release se revierte solo por SLO o volviendo al puntero anterior, sin tocar la ranura vieja. La
  vía de apelación es el admin del tenant, que aprueba o no cada release sobre su informe. Un tenant de celda congelada
  sigue recibiendo arreglos.
- **Decisión**: la de la spec. Con datos reales sin la AISIA del producto firmada, **no se hace**: es daño sobre quien
  no firmó y no se cubre con el registro de riesgo (límite de C5). El umbral y el corte del presupuesto con clientes
  reales los decide la app por plan. La AISIA del borde en Cloudflare, **firmada el 2026-11-28 solo con sintéticos**
  (`.claude/gobernanza/AISIA-borde-cloudflare.md`); la de los agentes, **pendiente del laboratorio**.

---

## Blueprint (Assembly Line)

> Solo FASES. Las subtareas se generan al entrar a cada una (mapear contexto → generar subtareas → ejecutar). Cada fase
> con código cierra con `npm run validate` completo tras el commit (en worktree: `npm ci` y `taskset`), no con gates
> escogidos a mano.

### Fases 1 a 7: construidas por el goal (registro, no se rehacen)

| Fase | Objetivo | Validación (evidencia) | Tareas de la spec |
|---|---|---|---|
| 1. Cimientos | Tenants sintéticos fijados por sha256, contrato único y plano de control con RLS forzada | `pruebas/contrato.ts`, `pruebas/control.ts` | TAR-3 a TAR-5 |
| 2. Releases, semántica, borde y A2A | Release firmado con canales y LTS, paquete semántico con doradas, borde emulado, frente A2A con sala | `pruebas/release.ts`, `evidencia/borde-8-6.md`, `f3-a2a-grafo.txt` | TAR-6 a TAR-9 |
| 3. Sync | Preflight en sombra, aprobación sobre la huella, SLO y rollback | `pruebas/sync.ts`, `evidencia/f1-recorrido.txt` | TAR-10 |
| 4. Recorridos | F1 en su red (salida bloqueada); F2 pool y silo (SSO, web por rol, MCP remoto, cuotas, presupuesto) | `f1-*.txt`, `f2-*.md`, `f2-*.txt`, `capturas/` | TAR-11, TAR-12 |
| 5. Observabilidad y grafo | Trazas sin contenido, errores `t25-…`, grafo con candidata en 3+ tenants | `otel-trazas.txt`, `f3-a2a-grafo.txt` | TAR-13, TAR-14 |
| 6. Operación §9 | Simulacros, error budget, baja, costo y matriz | `operacion-9*.md`, `f9-anillo-congelado.txt` | TAR-15 |
| 7. Verificación y cierre | Sabotajes, revisor fresco, `validate` en clon limpio, CDC 1 y 3 firmados; después, 0.4.4 (N19, N20, N22) | `sabotajes.md` 43/43, `veredicto-revisor.md`, `validate-final.txt`, `CAMBIOS.md` | TAR-16 a TAR-19 |

### Fase 8: La spec y la 0.4.4 entran a `main`
**Objetivo**: la spec y el #355 en `main`, con la spec en un número que no choque. Había dos «018»:
`018-plataforma-t25` (rama local `specs/018-plataforma`, sin publicar) y `018-motores-de-video` (rama **local**
`prod_video_a2a`, también sin publicar, pero citada por su goal `docs/goals/motores-de-video.md`, en `main` desde el
19/11 por el #328, con su huella y «Spec 018» en la línea 1). `verifica:specs` exige numeración correlativa, sin saltos
ni repetidos.
**Decidido por el laboratorio el 2026-11-24**: `018-motores-de-video` conserva el 018 y la de la plataforma pasa a
`019-plataforma-t25`. Así no se toca el goal de video ni su rama, que es de otra sesión.
**Hecho**:
- El #355 entró a `main` el 2026-11-24, con el #358 dentro, en el árbol `cc73840e`: el mismo que pasó el `validate`
  local (39/39) tras simular la fusión con el `main` de ese momento. El CI no corrió: la cuenta tiene la facturación
  bloqueada desde las 11:00 UTC de ese día.
- La spec renumerada, en la rama `specs/019-plataforma` sobre `main`: los tres archivos con su título en 019 y el
  origen nuevo de `TPL-plataforma` en el inventario.
- Las referencias del PRP, el SDD, el README y la memoria, ya en 019, y el inventario en la 0.4.4.
**Lo que queda**: la 019 entra a `main` justo después de `018-motores-de-video`; antes, `verifica:specs` la tumba por el
salto. Publicar y fusionar es del laboratorio. Cuando entre, se pueden borrar la rama local `specs/018-plataforma` y
su worktree `spec-plataforma`.
**Validación**: `git cat-file -e origin/main:.claude/specs/019-plataforma-t25/spec.md` existe y
`npm run -s verifica:specs` sale en verde sobre `main`.

### Fase 9: Lo menor que queda en la herramienta (0.4.5)
**Objetivo**: cerrar N21 (riesgo 16): `cifrasDorada` (`src/sync/informe-md.ts`) pierde el separador de miles al
escribir con más precisión una dorada de 1000 o más. Cerrar también el subpath `./superficies`: `package.json` lo
exporta hacia `dist/superficies/index.js`, que no existe porque no hay `src/superficies/index.ts`. La propuesta es
crear ese entry point, coherente con «adaptadores en subpaths» del README, en vez de quitar el subpath. La versión sube
en `package.json` y en `VERSION_PLATAFORMA` a la vez (`pruebas/superficies.ts` compara las superficies con
`package.json`), con su entrada en `CAMBIOS.md`.
**Validación**: una prueba que importa **cada** entrada de `exports` desde `dist`, el camino de un consumidor, y cae al
quitar el `index`. Otra prueba con una dorada ≥ 1000 distinta, que cae al quitar el arreglo. Las dos con su
contraprueba. `npm run prueba` y los sabotajes de la herramienta en verde y rojo como hoy.
**Hecho el 2026-11-24 (0.4.5)**:
- N21: con 1000 o más, la precisión sube con `toLocaleString('es-MX', { maximumSignificantDigits })`, que redondea igual
  que `toPrecision` y conserva el separador. Caso nuevo en `pruebas/sync.ts`.
- `src/superficies/index.ts` da los cuatro servidores con `metadatosIdp`, `metadatosRecurso` y `tarjeta`. Los ayudantes
  HTTP y el plan de solución siguen internos. `pruebas/paquete.ts` importa cada subpath por **el nombre del paquete**
  (`@tu-scope/plataforma/<subpath>`): Node lo resuelve con el mapa de `exports`, como en un proyecto que la instale.
- Contraprueba: sin el `index` (y sin su `dist`), caen 2 de las 6 de `paquete.ts` («falta ./dist/superficies/index.d.ts»).
  Sin el arreglo de N21, cae su caso («1234567.891» en vez de «1,234,567.891»). Con los dos de vuelta, verde.
- `npm run prueba`: 48/48 (eran 41). `npm run sabotajes`: 30/30 en rojo con el laboratorio apagado. Los 13 de las
  superficies vivas se corren en la fase 11, con el laboratorio arriba.

### Fase 10: Riesgo 4, tareas A2A en memoria — bloqueada por una decisión del laboratorio
**Objetivo**: hoy el almacén `Tareas` de `src/superficies/a2a.ts` es un `Map` en memoria; la sala sí persiste. Antes de
decidir, medir qué pasa con una aprobación de la sala cuya tarea se perdió al reiniciar: si se puede aplicar dos
veces, ninguna o se queda huérfana. **No medido.** Con esa medida, el laboratorio elige:
(a) **persistir**: el almacén en el plano de control (migración `005` expand, RLS forzada) y el dueño exigido en el
almacén como hoy; o
(b) **aceptar**: entrada firmada en `REGISTRO-RIESGO.md`, solo si la medida muestra que el daño es propio. Si recae en
un tercero, no se firma: se rediseña (límite de C5).
**Validación**: (a) una prueba que reinicia el frente con una tarea en `input_required` y la recupera solo su dueño; el
sabotaje del `task_id` de otro tenant sigue en rojo; revisor fresco sobre el cambio. (b) La entrada firmada, y el
riesgo 4 del reporte apuntándola.
**Medido el 2026-11-24** (`tools/plataforma/evidencia/riesgo-4-medida.ts` y su `.txt`): el frente real reiniciado sobre
la misma sala en disco. Una tarea perdida da `Task not found` y una terminada no se puede modificar; la aprobación va
atada al `taskId` y al sha256 del plan, así que la de una tarea perdida no se usa nunca y queda huérfana en la sala.
Falla cerrado: el daño es un arreglo retrasado y una aprobación que parece hecha y no lo está. Con tenants sintéticos,
propio.
**El revisor fresco (2026-11-25) desmintió el «nunca dos veces»**: la medida solo probaba peticiones en serie, y con dos
a la vez sobre la misma tarea aprobada **una sola aprobación se aplicaba dos veces** (dos nodos en el grafo). Arreglado
en 0.5.1: la aplicación en curso de cada tarea se toma antes del primer `await` y la segunda petición espera su
resultado. `pruebas/a2a.ts` lo prueba (contraprueba: «el runtime recibió el paso más de una vez») y la medida tiene
ahora el caso D, comprobaciones que la ponen en rojo y las huérfanas cruzadas con el grafo (2 de 4). Lo que la medida
no puede ver: una caída del **proceso** a media aplicación. El revisor la sondeó: el paso corre en el runtime sin quedar
en el grafo, y la siguiente aplicación exige otra aprobación, así que el paso puede correr dos veces con dos aprobaciones.
**Decidido por el laboratorio el 2026-11-24: (b), aceptar. Firmado el 2026-11-25** en `REGISTRO-RIESGO.md` («Plataforma
t25 · A2A — las tareas viven en memoria»), con el texto corregido tras el revisor fresco. Su vigencia acaba en la fase
13 o la 15: persistir las tareas pasa a ser condición de las dos.

### Fase 11: Próximo release del laboratorio con el Oráculo 1.6.1
**Objetivo**: el último release del registro del laboratorio es el 1.8.0 (medido el 2026-11-24), que llevaba la
plataforma 0.4.0 (`evidencia/pool-1.8.0.txt`). El `oraculo-1.6.0.tgz` del registro lleva el contrato anterior a las
correcciones del CDC con el mismo número (riesgo 17). El siguiente release lleva el Oráculo 1.6.1 y la plataforma con lo
que haya entrado desde 0.4.1. El número del release lo fija el constructor (el siguiente al 1.8.0) y no se rehace
ninguno publicado. La huella del contrato del Oráculo debe coincidir con `sha256:f5914226…`, la de la entrada firmada en
`BITACORA-CDC.md`. **Si no coincide, la fase se detiene: es un CDC.**
**Validación**: construido desde árbol limpio (RF-14) y verificado contra el ancla. En cada tenant sintético, el
preflight sin «huella distinta», la aprobación del admin sobre su informe (RF-21) y el SLO dentro tras aplicar. El
informe dice si cambiaron runtime o modelos frente al 1.8.0. La evidencia se suma en `evidencia/`.
**Hecho el 2026-11-24/25** (`tools/plataforma/evidencia/release-2.0.0.txt`):
- **1.9.0** (Oráculo 1.6.1, plataforma 0.4.5): construido desde árbol limpio, firma válida en Node y en OpenSSH, huella
  `f5914226…`. **El preflight lo rechazó** en t-golfo, t-centro y t-norte: frente al contrato instalado (el de 1.8.0),
  las entradas estrictas de `oraculo_preguntar` y el efecto de `oraculo_sincronizar_cloudflare` y de `agente_tablero`
  son un cambio **mayor**, y lo declaraba como parche. Doradas 6/6 iguales. Queda en el registro, inmutable.
- **Decidido por el laboratorio**: seguir la regla del preflight. Oráculo 2.0.0 y plataforma 0.5.0 (en 0.x el menor es
  el mayor), y el constructor exige la misma regla antes de publicar (0.5.0, con prueba y contraprueba).
- **El revisor fresco encontró dos huecos en ese guarda** (2026-11-25): solo revisaba los canales pasados al construir
  (construir sin canal y promover después lo esquivaba), y comparaba con el release al que apunta el canal, no con lo
  que un tenant puede tener instalado: el 2.0.0 se comparó con el 1.9.0 rechazado y no probó nada. En 0.5.1 compara
  con **cada release publicado desde el que un tenant puede llegar** (los anteriores, desde `minimoInstalado`), vive
  también en `publicaCanal` (el único punto que mueve punteros), falla cerrado si no puede leer un contrato, y el
  defecto sembrado solo deja pasar el Oráculo. `saltoCubre` ya no cuenta una bajada de versión como salto (lo usa
  también el preflight). Tres pruebas nuevas en `pruebas/release.ts`; las tres caen con el constructor de 0.5.0.
- **Segunda pasada del revisor** (2026-11-25): los tres bloqueantes y los seis menores, cerrados; dos menores nuevos,
  arreglados en la misma 0.5.1. (1) El 1.4.0 sembrado, tomado como base, impedía promover cualquiera de 1.5.0 a 1.9.0:
  ya no sirve de base para el Oráculo. Sobre una copia del registro real, el 1.8.0 a LTS y el 2.0.0 pasan, y el 1.9.0
  y el 1.4.0 se niegan (`evidencia/release-2.0.0.txt`, §4). (2) Si un paso corre pero su respuesta no se lee, la
  aplicación queda en el grafo como interrumpida: así la entrada firmada del riesgo 4 («solo una caída del proceso deja
  un paso sin rastro») sigue siendo cierta sin reemplazarla.
- El 2.0.0 lleva la plataforma 0.5.0, con el preflight que aún contaba una bajada como salto: el próximo release
  lleva la 0.5.1. No se rehace ninguno.
- **2.0.0**: huella `f5914226…`; runtime, modelos y migraciones iguales al 1.8.0, así que no aplica la condición del
  CDC 7. Preflight sin huella distinta y con 6/6 doradas iguales; aprobación del admin sintético sobre su informe;
  aplicado en los tres con el SLO dentro (0 % de error, p95 29–32 ms, unos 510 MB de 1536).
- **No lo recibieron, y es lo correcto**: t-sureste (`ANILLO_CONGELADO`: su celda agotó el error budget y 2.0.0 no es un
  arreglo; expira el 21/12) y t-occidente (`AL_DIA` en LTS 1.1.0: mover LTS es decisión del laboratorio).
- Sabotajes con el laboratorio arriba: **43/43 en rojo** (`evidencia/sabotajes.md`). Al pararlo, 0 puertos abiertos.
- Visto de paso: el puntero de t-norte guardaba en `ranura` la ruta de antes de moverlo de celda. Nadie la lee (todos
  calculan la ranura desde la carpeta del tenant) y al aplicar 2.0.0 quedó bien. Menor, sin arreglo.

### Fase 12: Lo que el laboratorio firma sin cliente — bloqueada por firma
**Objetivo**: (a) la entrada de la plataforma en el decision tree de `AGENTS.md` (borrador `decision-tree.md`; es CDC
porque cambia el enrutado del agente). (b) El destino de la regla candidata `reconstruye-indice@1`: un arreglo del
Oráculo con su CDC o una regla en `tools/conocimiento` por `npm run registra`. Sembrar es del laboratorio.
**Desbloquea**: la firma del CDC (a) con diff y regresión, y la decisión (b).
**Validación**: (a) `npm run regresion`, `verify:gobernanza` y `sincroniza:gemini` en verde con la entrada en la bitácora.
(b) La que fije el destino elegido.

### Fase 13: Publicar el MCP remoto y el frente A2A (CDC 6) — bloqueada por firma
**Objetivo**: exponer las superficies fuera de `127.0.0.1` a un cliente o partner real. **Fuera del alcance de la spec
019**: desbloquearla exige, además de las firmas, enmendar la spec (o una spec nueva) con su QUÉ. Este PRP no la diseña.
**Desbloquea**: las tareas A2A persistidas (fase 10, vía a: la aceptación del riesgo 4 vence aquí), el C3 firmado (con
la fila O2 del grafo que hoy falta), la AISIA de los agentes firmada y un IdP real
(OIDC o SAML del cliente, con SCIM). Siguen abiertas dos dudas de la spec: el IdP y el backend de observabilidad de
producción. Registrar el MCP en un `.mcp.json` es otro CDC.
**Validación**: la que fije el C3 firmado. Como mínimo, los sabotajes de F2 y F3 re-ejecutados contra la superficie
publicada y un revisor fresco (RNF-6, RNF-7).

### Fase 14: Cloudflare como borde elástico (CDC 4) — decidida con sintéticos el 2026-11-28; para un cliente, bloqueada
**Objetivo**: pasar del borde emulado (Miniflare) a una cuenta real. **Fuera del alcance de la spec 019**, con la misma
condición de enmienda que la fase 13.
**Desbloquea**: la AISIA del modo Cloudflare firmada (residencia, sin jurisdicción México; Time Travel de 30 días en la
baja; credencial de cuenta), el C3 y medidas de una cuenta real (coste, latencia desde México, límites). Antes, la duda
de residencia de la spec: Postgres elástico en una región mexicana o solo el modo en su red. Containers, Hyperdrive y
Postgres elástico no se ejercieron (riesgo 9).
**Validación**: la de la AISIA y el C3 firmados. Las mismas respuestas en el borde y fuera de él desde el mismo release
(RF-49), medido en la cuenta real. La telemetría del proveedor, revisada en cada versión.
**Avance (2026-11-28): medidas de una cuenta real, hechas; la fase sigue bloqueada por firma.** El laboratorio abrió una
cuenta nueva (plan gratuito) y un token de 7 días solo para ella; `cli-borde-real` creó las tres D1 (`us`), el Worker y
su Durable Object, midió y borró todo (`tools/plataforma/evidencia/borde-cuenta-real.md`). Desde la máquina del
laboratorio, atendida en DFW: `preguntar` p50 158–172 ms y p95 164–178 ms (sin token, 66/80 ms); el SQL en D1 tarda
0,6–1,9 ms y lee 11 filas, así que casi todo es red (el Worker en DFW y la D1 servida en WNAM). Fuga entre bases 0·0,
token alterado 401, DO por tenant, CPU p50 1,8 ms y p99 3,5 ms (el plan gratuito corta a 10 ms), 0 errores. **No
medido**: R2 (activarlo pide tarjeta; su aislamiento sigue demostrado solo en emulación), el coste en dinero (las
unidades sí) y los límites de un plan de pago. Lo que mordió (auto-blindaje, en el código): `wrangler delete` borra el
script y después lista los KV, que el token no puede, y sale con error; un Worker borrado aparece en la analítica como
`__unknown__`; la analítica de Workers muestrea (contó 405 de 410).
**Decisión (2026-11-28)**: el laboratorio firmó la AISIA del borde con su C3 (§2 bis), **solo con datos sintéticos**
(`.claude/gobernanza/AISIA-borde-cloudflare.md`), resolvió la duda de residencia (lo que no puede salir de México va en
el modo en su red) y aprobó la enmienda de la spec 019 (RF-48, RF-57 a RF-59). En ese alcance no es CDC de C1 y se
cierra sin entrada en la bitácora, como el CDC 2. **Queda sin validar** de esta fase: RF-49 en la cuenta real (las
mismas respuestas en D1 y en SQLite; demostrado solo en emulación; `cli-borde-real` ya lo compara, pero el token se
revocó antes de correrlo), R2, el coste en dinero y los límites de un plan de
pago. Para un cliente hace falta otra revisión de la AISIA antes de cargar nada (TAR-27 de la spec).

### Fase 15: Primer cliente real — bloqueada por la decisión del laboratorio
**Objetivo**: llevar un producto a un cliente real. **Fuera del alcance de la spec 019** (datos reales, IdP real).
**Desbloquea**, en este orden:
1. Qué producto sale primero y en qué modo (primera duda de la spec).
2. Su contrato de negocio y su AISIA con `/new-app`, con el inventario de respaldo.
   Antes, las tareas A2A persistidas si el producto expone el frente A2A (la aceptación del riesgo 4 vence aquí).
3. El CDC 5, la custodia de la llave real: HSM, llave por persona o firma 2 de 3, y su rotación, que con el ancla
   fijada en cada tenant es una operación con fecha.
4. El CDC 7: el constructor exige nombrar un CDC firmado si el runtime o los modelos cambian frente al release
   anterior del canal.
5. Los umbrales del presupuesto de celda, la cadencia del canal estable y del LTS, y el calendario de simulacros, que
   hoy están «por medir».

Con datos reales sin la AISIA firmada, no se hace.
**Validación**: la que fijen esas firmas. RPO/RTO de producción solo con restauración probada; hasta entonces,
«desconocidos».

### Fase 16: Validación final (de las fases 8 a 11)
**Objetivo**: lo que este PRP cierra, de punta a punta.
**Validación**:
- [ ] `npm run validate` completo en verde tras el último commit, también en el CI.
- [x] `cd tools/plataforma && npm run prueba` y `npm run sabotajes`: 55/55, y 43/43 sabotajes en rojo con el laboratorio
  arriba (30/30 apagado, tras 0.5.1).
- [x] Revisor fresco (RNF-7) sobre el código de las fases 9 a 11: dos pasadas el 2026-11-25. La primera, tres bloqueantes
  y seis menores; la segunda, todo cerrado y dos menores nuevos, arreglados. Todo en 0.5.1, con prueba y contraprueba.
- [x] El reporte del goal con los riesgos 4, 16 y 17 en su estado nuevo, y la memoria de la plataforma al día.
- [x] Las fases 12 a 15 siguen bloqueadas, con su condición escrita: ninguna se marca hecha sin su firma.

### Fase 17: Índice de aplicaciones por tenant, ajustes y análisis de anuncios — enmienda aprobada; la fase, bloqueada
**Objetivo**: llevar a la plataforma lo que hoy es prototipo:
- el índice de aplicaciones por tenant (RF-60 a RF-68);
- los ajustes del tenant (RF-69 a RF-96);
- el análisis de anuncios de Growth NOVA (RF-97 a RF-105).

Todo con la enmienda de la spec 019 del 2026-12-04, aprobada por el laboratorio ese día.

**Qué existe hoy (prototipo, no la plataforma)**:
- **La pestaña Ajustes del tablero bayesiano de anuncios**, un artefacto privado del laboratorio con datos
  sintéticos: modo de operación, dictado y conversación, conexiones, infraestructura sin llaves, plan y cobro, y
  control de consumo. Guarda en el almacén del artefacto: lo lee quien lo abre y solo quien lo edita lo cambia. Hay un
  solo cliente y no hay índice.
- **La conversación por escrito**, en una página aparte con los datos del tablero copiados. Responde Claude con la
  cuenta de quien pregunta, sin herramientas y sin cambiar nada.
- **Growth NOVA**:
  - los componentes del anuncio, en `main` por el #405;
  - la prueba A/B, en la rama `growth-nova/prueba-ab-titulos`, con validate 43/43;
  - la conciliación de ventas y el ROAS de equilibrio, en la rama `growth-nova/ventas-y-utilidad`, con validate 43/43.

**Desbloquea**, en este orden:
1. ~~La aprobación de la enmienda~~: **aprobada el 2026-12-04**. ~~Sus cinco dudas abiertas~~: **decididas el
   2026-12-14** (RF-33 enmendado y RF-133 a RF-144):
   - al llegar al presupuesto, el admin elige entre pausar y solo avisar, y el tope del plan corta siempre;
   - el registro de infraestructura lo ven solo los admins y el auditor;
   - la lista de cambios reversibles vive en el contrato de cada aplicación, y sin ella el modo agente es mixto;
   - para el cobro cuenta el análisis entregado completo, y Turno 25 factura al tenant;
   - un presupuesto que cambia a mitad de mes se mide contra el nuevo.

   Quedan para el primer cliente el tope de cada plan y el proveedor de pagos.
2. Los PR de las dos ramas de Growth NOVA.
3. Para la conversación con un modelo en la plataforma: el prompt y su clase en `routing-modelos.json` son CDC (C1 y
   C8), con su caso de regresión.
4. Para procesar voz fuera de la máquina de quien habla, o guardar audio: la AISIA firmada. Es daño sobre quien no
   firmó, así que no hay vía de registro de riesgo.

**Cómo (propuesta; se cierra al entrar a la fase, con el contexto real)**:
- **El índice** vive en el plano de control, con RLS forzada como los tenants. RF-62 se prueba con el mismo sabotaje
  que RF-8.
- **Los ajustes** se guardan por tenant y aplicación en el plano de control.
  - El registro de infraestructura guarda nombres de variable, nunca valores.
  - La llave se carga en el servidor del tenant (modo en su red) o en su gestor de secretos.
- **El modo de operación** se aplica sobre la cola de aprobación que ya existe (RF-36):
  - mixto: todo va a la cola;
  - agente: pasa solo la lista cerrada de la aplicación;
  - en cualquier modo, lo que publica, sube el gasto o cobra va a la cola.
- **El presupuesto y el aviso** se apoyan en RF-31 a RF-33 y RF-43, ya construidos.
- **La voz** usa `tools/dictado` y `tools/bucle-voz`, con reconocimiento y síntesis locales; al modelo solo llega
  texto.
- **Growth NOVA** entra como una aplicación más del índice, con su contrato único (RF-1).

**Validación**:
- Cada RF con su prueba y un sabotaje en rojo (RNF-6). Como mínimo:
  - mezclar el índice de dos tenants (RF-62);
  - guardar una llave en un ajuste (RF-80, RF-81);
  - aplicar en modo agente un cambio que sube el gasto (RF-77);
  - pedirle a la conversación una cifra que no está en los datos (RF-94);
  - sumar dos configuraciones de atribución (RF-102).
- El revisor fresco (RNF-7).
- `npm run validate` completo tras el commit.

---

## 🧠 Aprendizajes (Self-Annealing / Neural Network)

> Esta sección CRECE con cada error encontrado durante la implementación.
> El conocimiento persiste para futuros PRPs. El mismo error NUNCA ocurre dos veces.

### 2026-11-24: la otra 018 no estaba publicada, y eso cambiaba la decisión
- **Error**: este PRP decía que `018-motores-de-video` estaba «en la rama publicada `prod_video_a2a`». Se había mirado
  la rama local: `origin/prod_video_a2a` no la tiene. Lo que sí está en `main` es su goal, que la cita por ruta y
  huella. Con el dato equivocado, la pregunta al laboratorio («la que entre segunda se renumera») no decía lo que
  costaba cada opción.
- **Fix**: antes de preguntar, `git ls-tree` sobre `origin/<rama>` y sobre la local, y `git grep` en `origin/main`
  para ver quién cita cada número. Así salió el coste real: renumerar la de video rompía su goal.
- **Aplicar en**: todo choque de numeración entre ramas, y toda afirmación «está publicada»: se mira el remoto.

### 2026-11-24: una prueba con la versión escrita a mano dejó de probar al subir la versión
- **Error**: `pruebas/release.ts` y el sabotaje L3 añadían un byte a `releases/1.0.0/oraculo-1.6.0.tgz`. Con el
  Oráculo en 1.6.1 ese archivo ya no existe: `appendFileSync` lo creó nuevo, el artefacto real quedó intacto y la
  verificación pasó. La prueba cayó (esperaba el rechazo) y así se vio. El sabotaje habría dado «PASÓ».
- **Fix**: el nombre sale de `release.json` (`productos.oraculo.artefacto.archivo`), y si el archivo no existe, la
  prueba lo dice en vez de crearlo.
- **Aplicar en**: toda prueba o sabotaje que rompe un archivo a propósito: se rompe el que el sistema va a leer,
  tomado de donde él lo toma, y se comprueba que existe antes de romperlo.

### 2026-11-24: un release que todos los tenants rechazan no se puede retirar
- **Error**: el 1.9.0 se publicó declarando como parche un cambio de contrato mayor. El preflight lo paró en cada tenant,
  que es lo que tenía que hacer. Pero un release publicado es inmutable, así que el error quedó fijo en el registro y
  el siguiente tuvo que llevar otro número. El CDC del 22/11 había llamado «menor» al cambio, y nadie lo midió antes
  de publicar.
- **Fix**: el constructor compara cada contrato con el que el canal sirve hoy, con `clasifica` y `saltoCubre` del
  preflight, y se niega antes de escribir nada (0.5.0).
- **Aplicar en**: toda regla que se aplica tarde y sobre algo inmutable: se aplica también donde todavía se puede
  corregir, con el mismo código, no con una copia.

### 2026-11-25: el revisor fresco entró por donde la medida y el guarda no miraban
- **Error**: tres bloqueantes. (1) La medida del riesgo 4 solo probaba peticiones en serie y concluyó «nunca dos
  veces»: con dos a la vez, una aprobación se aplicaba dos veces. (2) El guarda del constructor solo revisaba los canales
  pasados al construir. (3) Comparaba contra el puntero del canal, no contra lo que un tenant puede tener instalado.
  También: fallaba abierto con un tgz ilegible, una bajada de versión contaba como salto y `cifrasDorada` fallaba justo
  alrededor de 1000. Las pruebas que escribí pasaban: vigilaban el camino que yo imaginé.
- **Fix**: 0.5.1, cada hallazgo con su prueba y su contraprueba. La entrada del riesgo 4 se reescribió antes de firmarse.
- **Aplicar en**: una medida que concluye «nunca» prueba también la concurrencia y la caída a medias, y lleva
  comprobaciones que la pongan en rojo. Un guarda vive en el punto por el que pasa TODO, no en el camino más común.

---

## Gotchas

- [ ] **Ningún gate lee el campo `Spec` de un PRP.** `verifica-specs.mjs` solo recorre `.claude/specs/`.
  `verifica-gobernanza.mjs` solo lee `prp-base.md` dentro de `.claude/PRPs/` (sus tres secciones), y sus referencias
  por backtick solo las comprueba dentro de `GOBERNANZA.md`. Una ruta a una spec que no existe pasa todos los gates en
  silencio. Este PRP entró a `main` antes que su spec (#355), así que su campo **Spec** apunta a una ruta que no existe
  hasta que entre la 019.
- [x] **Dos specs «018»**: resuelto el 2026-11-24. El 018 es de `motores-de-video` y la plataforma es 019 (fase 8). La
  019 no entra antes que la 018: `verifica:specs` no admite saltos.
- [x] **El inventario iba desfasado** (`TPL-plataforma` en `0.3.0` con el paquete en `0.4.4`): la versión se corrige en
  esta rama, y el origen nuevo (la spec) entra con la spec, porque `verifica:inventario` exige que cada origen exista
  (`scripts/inventario/nucleo.mjs`).
- [ ] **«T» seguida de uno o dos dígitos como palabra** tumba `verify:gobernanza` en cualquier archivo versionado (la
  comprobación 3i). Los códigos van `t25-…` y el nombre, «Turno 25».
- [ ] **`audita:secretos` lee todas las ramas locales**: un hex de 64 en cualquier documento da rojo. Las huellas se
  citan con prefijo (`sha256:f5914226…`).
- [ ] `pruebas/release.ts` necesita `ssh-keygen`. Si falta, la suite da rojo y lo dice.
- [ ] `./contratos` y `./superficies` importan el `dist` de `tools/estudio-dashboards` y `tools/sala-a2a` por ruta
  relativa: solo cargan dentro del monorepo y con esas dos herramientas construidas. Empaquetar fuera del monorepo está
  pendiente (README) y no lo pide ningún consumidor.
- [ ] El preflight no ve fallas de carga (release 1.3.0): el SLO tras aplicar no es opcional.

## Anti-Patrones

- NO crear nuevos patrones si los existentes funcionan
- NO ignorar errores de TypeScript
- NO hardcodear valores (usar constantes): la versión sale de `package.json` y de `VERSION_PLATAFORMA`, que se prueban juntas
- NO omitir validación Zod en inputs de usuario
- NO usar `service_role` en superficies de negocio (control C7: tiene BYPASSRLS). Aquí, ninguna superficie entra como dueño de la base
- NO editar un skill o cambiar de modelo sin CDC (control C1)
- NO sacar nada de `127.0.0.1` ni usar datos reales antes de las firmas de las fases 13 a 15
- NO marcar como hecha una fase bloqueada, ni escribir «pendiente» dentro de un registro de gobernanza: la propuesta va
  fuera y se pega al firmarse
- NO rehacer un release ya publicado: el siguiente lleva otro número

---

*PRP aprobado el 2026-11-24 para las fases 8 a 11. Las 12 a 15 siguen bloqueadas por firma.*
