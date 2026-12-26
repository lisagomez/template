# Tareas 019 — Plataforma de producción de Turno 25

> **Estado: aprobada por el laboratorio el 2026-11-23** (redactada el 2026-11-22). Lo marcado `[x]` lo construyó el goal
> `docs/goals/plataforma-t25.md` (en `main` por el #350 y el #352), con su evidencia en
> `docs/goals/plataforma-t25-reporte.md`. Lo `[ ]` espera una decisión o una firma del laboratorio. Todo con tenants
> sintéticos.
>
> **Al día el 2026-12-25.** Desde las enmiendas, lo `[ ]` también puede ser trabajo por construir, no solo una firma.
> Se cerraron con su evidencia TAR-24, TAR-25 y TAR-42. TAR-31, TAR-43 y TAR-44 están hechas en parte (#443 y #445) y
> siguen abiertas por lo que les falta. El goal 1 de `docs/goals/plataforma-entregable.md` no tiene tareas aquí: es un
> prototipo en la rama `plataforma/entregable`, sin PR, y las tareas son las de su propio goal.

## Fase 0 — Spec, plan y tareas

- [x] **TAR-1 · Spec aprobada** por el laboratorio, con su impacto sobre terceros (C4) confirmado.
- [x] **TAR-2 · Plan y tareas aprobados** por el laboratorio, ya con la spec aprobada.

## Fase 1 — Cimientos

- [x] **TAR-3 · Tenants sintéticos**: cinco derivados de Golfo Norte (pool, silo, en su red), fijados por sha256.
- [x] **TAR-4 · Contrato único** de Oráculo y Estudio, con su prueba y su sabotaje (RF-1, RF-2).
- [x] **TAR-5 · Plano de control** con RLS forzada, RBAC, credenciales y break-glass (RF-4 a RF-10).

## Fase 2 — Releases, semántica, borde y A2A

- [x] **TAR-6 · Release firmado** con registro, canales y LTS; tres rechazos (RF-11 a RF-15).
- [x] **TAR-7 · Paquete semántico** base con overlay y doradas por tenant.
- [x] **TAR-8 · Borde emulado** con fuga entre dos bases = 0 (RF-48, RF-49).
- [x] **TAR-9 · Frente A2A** con Agent Card firmada y sala (RF-35 a RF-39).

## Fase 3 — Sync

- [x] **TAR-10 · Agente de sync**: preflight en sombra, aprobación sobre la huella, SLO y rollback (RF-16 a RF-25).

## Fase 4 — Recorridos

- [x] **TAR-11 · F1 en su red**, de N a N+1 solo por el sync, salida bloqueada (RF-26, RF-27).
- [x] **TAR-12 · F2 pool y silo**: SSO, web por rol, MCP remoto, cuotas y presupuesto (RF-28 a RF-34).

## Fase 5 a 6 — Observabilidad, grafo y operación

- [x] **TAR-13 · Trazas** de punta a punta sin contenido, errores `t25-…` (RF-40 a RF-43).
- [x] **TAR-14 · Grafo de soluciones** con candidata a regla en 3+ tenants (RF-44 a RF-47).
- [x] **TAR-15 · Operación §9**: simulacros, error budget, baja, costo y matriz (RF-50 a RF-56).

## Fase 7 a 9 — Verificación y cierre

- [x] **TAR-16 · Sabotajes** 43/43 en rojo (RNF-6).
- [x] **TAR-17 · Revisor fresco**: sexta comprobación sin bloqueantes ni menores (RNF-7).
- [x] **TAR-18 · Validate** completo en verde, también en un clon limpio (CI del #352) (RNF-8).
- [x] **TAR-19 · CDC 1 y 3 firmados** (Oráculo 1.6.0 y contrato en `generados`), 2026-11-22.

## Lo que espera al laboratorio

- [x] **TAR-20 · CDC 4** Cloudflare como borde elástico, **solo con sintéticos**: AISIA del borde con su C3 firmada el
  2026-11-28 y la cuenta real medida (#383). Para un cliente, otra revisión de la AISIA (TAR-27).
- [ ] **TAR-21 · CDC 5** llave real de releases: al primer cliente real.
- [ ] **TAR-22 · CDC 6** publicar MCP remoto y A2A: tras C3, la AISIA de los agentes y un IdP real.
- [ ] **TAR-23 · CDC 7** guarda de runtime y modelos en el constructor: al primer cliente real.
- [x] **TAR-24 · Riesgos abiertos** 4, 14, 15 y 19 del reporte: cerrarlos o aceptarlos. Hecho: el 14, el 15 y el 19
  se resolvieron en la 0.4.4 (2026-11-24, #355), y el 4 lo aceptó el laboratorio con firma el 2026-11-25
  (`.claude/gobernanza/REGISTRO-RIESGO.md`), hasta la fase 13 o la 15 del PRP-020. Lo dice la tabla «Cómo podría
  estar mal» de `docs/goals/plataforma-t25-reporte.md`.
- [x] **TAR-25 · Oráculo 1.6.1** en el próximo release (riesgo 17 del reporte). Hecho el 2026-11-25 (fase 11 del
  PRP-020) con otro número: el 1.9.0, que declaraba como parche un cambio de contrato mayor, quedó publicado y
  rechazado. Lo corrigió el release 2.0.0, con el Oráculo 2.0.0 y la huella corregida, aplicado en t-golfo, t-centro y
  t-norte (`tools/plataforma/evidencia/release-2.0.0.txt`).
- [x] **TAR-26 · Borde en una cuenta real** (enmienda del 2026-11-28): guarda de cuenta, borrado por prefijo y
  enmascarado, con su prueba y contraprueba (RF-57 a RF-59, #383).
- [ ] **TAR-27 · El borde para un cliente**: la revisión de la AISIA del borde (contrato y aviso del cliente, revisión
  legal de la LFPDPPP, IdP real, R2, coste y límite de gasto medidos).

## Enmienda del 2026-12-04 — fase 17 del PRP-020 (bloqueada)

> «Bloqueada» era entonces. El índice se construyó como fase 17 el 2026-12-13 (#443), y el PRP-020 sigue diciendo que
> está bloqueada (duda abierta de `spec.md`).

- [x] **TAR-28 · Enmienda aprobada** por el laboratorio el 2026-12-04 (RF-60 a RF-105), con su impacto sobre terceros
  (C4) confirmado (#408).
- [x] **TAR-29 · Análisis de anuncios en Growth NOVA**: prueba A/B (#406) y conciliación de ventas con ROAS de
  equilibrio (#409), con prueba y contraprueba (RF-97 a RF-105).
- [x] **TAR-30 · Las cinco dudas de la enmienda**: «solo avisar» frente a RF-33, quién ve el registro de
  infraestructura, la lista cerrada de cambios reversibles por aplicación, qué es un análisis y el proveedor de
  pagos, y el presupuesto que cambia a mitad de mes. **Decididas por el laboratorio el 2026-12-14**: RF-33 enmendado
  y RF-133 a RF-144. Quedan para el primer cliente el tope de cada plan y el proveedor de pagos.
- [ ] **TAR-31 · Índice de aplicaciones por tenant** en el plano de control, con RLS forzada y el sabotaje de RF-8
  extendido a RF-62 (RF-60 a RF-68).
  > **Hecha en parte el 2026-12-14** (#443): RF-60 y RF-62 a RF-66, con RLS forzada y sus pruebas
  > (`tools/plataforma/pruebas/indice.ts`, RF-62 incluido). Faltan RF-67, que hoy solo lee lo encendido y no cobra, y
  > RF-68, con la columna puesta y sin cablear. RF-61 va con los ajustes (TAR-32). El sabotaje de RF-62 está en
  > `tools/plataforma/evidencia/sabotajes.ts` desde el commit `24425ab0`, que mide 47 de 47 en rojo. La salida
  > versionada, `evidencia/sabotajes.md`, no se regeneró: sigue con los 43 del 2026-11-25.
- [ ] **TAR-32 · Ajustes del tenant**, guardados por tenant y aplicación (RF-69 a RF-87), con los sabotajes de guardar
  una llave (RF-80, RF-81) y de aplicar en modo agente un cambio que sube el gasto (RF-77).
- [ ] **TAR-33 · CDC del prompt de la conversación** y de su clase de routing (C1 y C8), con su caso de regresión;
  después, la conversación (RF-92 a RF-96).
- [ ] **TAR-34 · Dictado y voz** con `tools/dictado` y `tools/bucle-voz` (RF-88 a RF-91). Procesar fuera de la máquina
  o guardar audio, solo con la AISIA firmada.
- [ ] **TAR-35 · Growth NOVA como aplicación del índice**, con su contrato único (RF-60, RF-1).
  > **2026-12-25**: sigue fuera. El catálogo del laboratorio solo tiene el Oráculo y el Estudio
  > (`tools/plataforma/src/laboratorio/indice-lab.ts`). El reporte del goal 1 del entregable deja como decisión del
  > laboratorio que Growth NOVA y Estratega 360 entren al catálogo, con su CDC en el goal 2.
- [ ] **TAR-36 · Revisor fresco y validate** de la fase 17 (RNF-6 a RNF-8).
  > **2026-12-25**: los commits del índice en el #443 no dicen nada de un revisor fresco ni de un `validate` completo,
  > solo de la suite, los sabotajes y `verify:gobernanza`.

## Enmienda del 2026-12-05 — workspaces B2B2C y glosario de la entrega

- [x] **TAR-37 · Enmienda aprobada** por el laboratorio el 2026-12-05 (RF-106 a RF-132), con su impacto sobre terceros
  (C4) confirmado (#411).
- [ ] **TAR-38 · Las tres dudas de la enmienda**: si el admin de la agencia entra a todos sus workspaces, cuánto puede
  durar una suspensión antes del cierre, y si un workspace cerrado que espera su borrado se cobra.
  > **2026-12-25, siguen las tres sin decidir.** Mientras tanto, la primera se construyó por el lado restrictivo (#443):
  > el admin tampoco entra sin asignación.
- [x] **TAR-39 · Análisis de anuncios por workspace**, fases 1 y 2 del PRP-024: almacén con RLS forzada en los dos
  niveles, skills A2A de solo lectura y glosario de la entrega con las citas sacadas del glosario de Meta (RF-107,
  RF-109, RF-110, RF-117, RF-118, RF-129 a RF-132), con sus contrapruebas (#414).
- [x] **TAR-40 · Fases 3 a 7 del PRP-024**: registro de entregas con sus huellas; CLI de carga y de borrado con
  constancia (RF-124 a RF-128 en el análisis); trazas sin contenido; p95 medido; manifiesto e inventario. Las fases 3
  y 4 entraron con el #416, la 5 (trazas) con el #417, la 6 (p95) con el #418 y la 7 (manifiesto, README, revisor,
  prórroga del plazo y aviso de vencidos), en el PR que trae esta línea (el #419, 2026-12-06).
- [x] **TAR-41 · RF-123 en el export de Meta**, decidido por el laboratorio el 2026-12-05: lo declarado es también lo
  único permitido. Cada fila trae solo los campos de su consulta, los que lee su lector y el `id` de Meta; uno de más
  rechaza el export entero (`campo-no-declarado`). Una columna nueva se declara en el lector, con su prueba. En el PR
  de las fases 3 y 4 del PRP-024.
- [x] **TAR-42 · La AISIA del análisis con datos reales** (#412): D-3, D-4 y D-5, y la firma del laboratorio. Hecho:
  D-3 a D-5 decididas y la AISIA firmada por el laboratorio el 2026-12-12
  (`.claude/gobernanza/AISIA-growth-nova-anuncios.md`, en `main` por el #439). Sus anexos A y B se firmaron el
  2026-12-13. Antes de un cliente real faltan el contrato con `/new-app` y el acuerdo escrito con el cliente.
- [ ] **TAR-43 · Workspaces en el plano de control** (RF-106, RF-108, RF-109, RF-112 a RF-116), con el sabotaje de
  RF-8 extendido a dos workspaces de la misma agencia (RF-110). Pide su PRP.
  > **Hecha en parte el 2026-12-14** (#443), y sin el PRP que pedía (duda abierta de `spec.md`): RF-106, RF-108, RF-109
  > y RF-113 a RF-116, con RF-110 probado entre dos workspaces de la misma agencia (`tools/plataforma/pruebas/workspaces.ts`).
  > La 0.8.0 (#445) los proyecta a la D1 de cada tenant. Falta RF-112, la marca de la agencia
  > (`migraciones/009_workspaces.sql` la deja para otra fase).
- [ ] **TAR-44 · Índice, ajustes y cobro por workspace** (RF-111, RF-120, RF-121), con la fase 17 del PRP-020.
  > **Hecha en parte** (#443): el índice ya es por workspace (RF-111), y ni el contexto ni la D1 guardan lo que la
  > agencia le cobra a su cliente (RF-121, `pruebas/contexto-guardado.ts` y `pruebas/borde-workspaces.ts`). Faltan el
  > cobro por workspace activo (RF-120) y los ajustes.
- [ ] **TAR-45 · Pruebas de ausencia**: ninguna superficie para el consumidor final (RF-122) y ninguna consulta que
  agregue más de un workspace (RF-119).
- [ ] **TAR-46 · Revisor fresco y validate** de la enmienda (RNF).
  > **2026-12-25**: los workspaces del #443 se construyeron sin revisor fresco, como dice su commit (`11cbd058`), y no
  > consta su `validate` completo.
