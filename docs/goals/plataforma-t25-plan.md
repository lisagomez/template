# Plan de orquestación — Plataforma de producción de Turno 25: contrato único, release firmado, tenants y grafo de soluciones

> Derivado DETERMINISTA del grafo `plataforma-t25` por grafo2plan.py — no es juicio, es topología.
> Regla: dentro de una fase, grupos hacia artefactos DISTINTOS corren EN PARALELO;
> los gates de la fase se corren ANTES de avanzar a la siguiente.

## Fase 1 · ⚡ GRUPOS EN PARALELO

**→ produce `Tenants sintéticos: al menos 4 (2 pool, 1 silo, 1 en su red) con datos distintos derivados de Golfo Norte, sin una persona real`**
- ▸ correr script (determinista) · **derivar tenants sintéticos con datos y perfiles distintos, fijados por sha256** (desde tools/estudio-dashboards 0.1.0: CLI en seco, capa MetricFlow/dbt, laboratorio Golfo Norte (DuckDB))

**→ produce `Contrato único por herramienta: un esquema zod genera tools/list, --help y las skills de la Agent Card de Oráculo y Estudio`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **extraer las herramientas del Oráculo a un esquema único y generar de él MCP, CLI y Agent Card** (desde tools/oraculo-empresarial 1.5.0: CLI + MCP stdio, almacén SQLite+FTS5 con inquilino y cadena SHA-256, adaptador D1/R2)
- ◆ spawnear subagente (Sonnet) · **igual para el Estudio, sin romper su CLI en seco** (desde tools/estudio-dashboards 0.1.0: CLI en seco, capa MetricFlow/dbt, laboratorio Golfo Norte (DuckDB))

**→ produce `Plano de control: tenants, celdas, enrutador tenant→celda→región, RBAC común con catálogo de permisos, credenciales de agente revocables, break-glass con caducidad`**
- ◆ spawnear subagente (Sonnet) · **modelar tenants, celdas, roles→permisos y credenciales; el tenant sale del token, nunca de un argumento** (desde Propuesta t25 (F1-F3, §8 Cloudflare, §9 largo plazo), en docs/goals/plataforma-t25-propuesta.md)

**Gates al cerrar la fase:**
- ↻ prueba de contrato [morado] — referencia: tools/list, --help y Agent Card salen del mismo esquema; cambiar un lado a mano da rojo
- ↻ datos sintéticos fijados [morado] — referencia: sha256 por archivo; ningún dato de una persona real

## Fase 2 · ⚡ GRUPOS EN PARALELO

**→ produce `Paquete semántico base pineado + overlay por tenant + consultas doradas por tenant`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **separar el paquete dbt base del overlay; escribir consultas doradas por tenant** (desde tools/estudio-dashboards 0.1.0: CLI en seco, capa MetricFlow/dbt, laboratorio Golfo Norte (DuckDB))
- ▸ correr script (determinista) · **fijar las cifras esperadas de cada consulta dorada contra los datos del tenant** (desde Tenants sintéticos: al menos 4 (2 pool, 1 silo, 1 en su red) con datos distintos derivados de Golfo Norte, sin una persona real)

**→ produce `release.json firmado: versiones exactas, digests, migraciones, versión semántica, pineos de modelo, protocolos MCP/A2A, huella del validate, SBOM y procedencia; registro privado local; canales lab→canario→estable y LTS`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ subagente con scripts · **empaquetar, generar SBOM y procedencia, y firmar con llave del laboratorio fuera del repo** (desde Contrato único por herramienta: un esquema zod genera tools/list, --help y las skills de la Agent Card de Oráculo y Estudio)
- ▸ correr script (determinista) · **reusar empaqueta, pin exacto y el patrón de firma SSH con ancla de la capa** (desde Piezas de plataforma ya en main: empaqueta, vigila:versiones, firma SSH con ancla (scripts/capa/firma.mjs), sala-a2a, compose despacho, laboratorio alojado (wrangler 4.143.1), contabilidad, @a2a-js/sdk 1.3.0)

**→ produce `§8 emulado en local: Oráculo en D1 por binding (una base por tenant), Durable Objects para coordinación y presupuesto, R2 para artefactos; adaptadores fuera del núcleo`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **Oráculo en D1 por binding en emulación local; medir §8.6** (desde tools/oraculo-empresarial 1.5.0: CLI + MCP stdio, almacén SQLite+FTS5 con inquilino y cadena SHA-256, adaptador D1/R2)
- ▸ correr script (determinista) · **una base D1 por tenant y un Durable Object por tenant, tenant desde el token** (desde Plano de control: tenants, celdas, enrutador tenant→celda→región, RBAC común con catálogo de permisos, credenciales de agente revocables, break-glass con caducidad)

**→ produce `F3: frente A2A multitenant con Agent Cards firmadas; las tareas que aplican algo pasan por sala-a2a (input-required → aprobación humana)`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **Agent Card generada del contrato, firmada, multitenant** (desde Contrato único por herramienta: un esquema zod genera tools/list, --help y las skills de la Agent Card de Oráculo y Estudio)
- ▸ correr script (determinista) · **aprobaciones por sala-a2a con sha256 del artefacto aprobado** (desde Piezas de plataforma ya en main: empaqueta, vigila:versiones, firma SSH con ancla (scripts/capa/firma.mjs), sala-a2a, compose despacho, laboratorio alojado (wrangler 4.143.1), contabilidad, @a2a-js/sdk 1.3.0)
- ▸ correr script (determinista) · **credencial de agente por tenant y alcance, revocable, con bitácora; tenant desde el token** (desde Plano de control: tenants, celdas, enrutador tenant→celda→región, RBAC común con catálogo de permisos, credenciales de agente revocables, break-glass con caducidad)

**Gates al cerrar la fase:**
- ↻ firma contra ancla [morado] — referencia: verifica con el ancla fuera del repo; llave ajena, release alterado o versión vieja = rechazo
- ↻ consultas doradas [morado] — referencia: misma cifra que el conteo directo o diferencia explicada en el informe
- ↻ núcleo sin plataforma [morado] — referencia: el núcleo no importa APIs de Cloudflare, React, Next ni Supabase; fuga entre dos bases D1 = 0
- ↻ nada se aplica sin persona [morado] — referencia: sin aprobación, o con sha256 distinto del aprobado, la tarea no aplica; sin credencial 401

## Fase 3

**→ produce `Agente de sync del tenant: pull solo saliente, verifica firma contra ancla, preflight en sombra, informe, aprobación del admin, aplica expand/contract, health + SLO, rollback automático, reporta estado`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **construir el agente de sync que consume releases del canal** (desde release.json firmado: versiones exactas, digests, migraciones, versión semántica, pineos de modelo, protocolos MCP/A2A, huella del validate, SBOM y procedencia; registro privado local; canales lab→canario→estable y LTS)
- ◆ spawnear subagente (Sonnet) · **preflight: migraciones en copia, dbt build/test, mf validate, diff semántico, consultas doradas, contrato, regresión** (desde Paquete semántico base pineado + overlay por tenant + consultas doradas por tenant)
- ▸ correr script (determinista) · **el sync pide aprobación al rol admin del tenant y reporta estado al plano de control** (desde Plano de control: tenants, celdas, enrutador tenant→celda→región, RBAC común con catálogo de permisos, credenciales de agente revocables, break-glass con caducidad)

**Gates al cerrar la fase:**
- ↻ preflight bloquea [morado] — referencia: una consulta dorada que cambia sin explicación o un contrato incompatible = no se aplica
- ↻ rollback por SLO [morado] — referencia: SLO quemado tras aplicar = vuelta automática a N y estado reportado

## Fase 4 · ⚡ GRUPOS EN PARALELO

**→ produce `F1: cliente sintético en su red (redes internal: true, una sola salida) con CLI + MCP stdio de Oráculo y Estudio, actualizado solo por el agente de sync`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ subagente con scripts · **levantar el cliente en su red y actualizarlo de N a N+1 solo por el sync** (desde Agente de sync del tenant: pull solo saliente, verifica firma contra ancla, preflight en sombra, informe, aprobación del admin, aplica expand/contract, health + SLO, rollback automático, reporta estado)
- ▸ correr script (determinista) · **CLI + MCP stdio generados del contrato, sin red de salida** (desde Contrato único por herramienta: un esquema zod genera tools/list, --help y las skills de la Agent Card de Oráculo y Estudio)

**→ produce `F2: celda pool multitenant con SSO OIDC (IdP local) + RBAC común, web por rol, MCP remoto sin sesión con OAuth 2.1 (RFC 9728 + RFC 8707), cuotas y presupuesto fail-closed por tenant; y un silo`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **SSO OIDC con IdP local, RBAC común, web por rol, cuotas y presupuesto fail-closed** (desde Plano de control: tenants, celdas, enrutador tenant→celda→región, RBAC común con catálogo de permisos, credenciales de agente revocables, break-glass con caducidad)
- ◆ spawnear subagente (Sonnet) · **MCP remoto sin sesión con OAuth 2.1 como resource server; tools/list filtrado por rol** (desde Contrato único por herramienta: un esquema zod genera tools/list, --help y las skills de la Agent Card de Oráculo y Estudio)
- ▸ correr script (determinista) · **la celda pool y el silo también se actualizan por anillo con el mismo sync** (desde Agente de sync del tenant: pull solo saliente, verifica firma contra ancla, preflight en sombra, informe, aprobación del admin, aplica expand/contract, health + SLO, rollback automático, reporta estado)

**Gates al cerrar la fase:**
- ↻ nada sale [morado] — referencia: la red interna no tiene salida salvo el pull del sync; un intento de salida falla y se registra
- ↻ fuga entre tenants [morado] — referencia: 0 filas ajenas por SQL, por MCP remoto y por la web; token con audiencia ajena = 401

## Fase 5

**→ produce `Observabilidad: traza OTel de punta a punta (web→agente→modelo→herramienta/MCP/A2A→MetricFlow→almacén), colector local con redacción, errores t25-<área>-<n> · traza <id>, SLO`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **instrumentar web, agente, modelo y herramientas con traceparent y atributos sin contenido** (desde F2: celda pool multitenant con SSO OIDC (IdP local) + RBAC común, web por rol, MCP remoto sin sesión con OAuth 2.1 (RFC 9728 + RFC 8707), cuotas y presupuesto fail-closed por tenant; y un silo)
- ▸ correr script (determinista) · **colector local con redacción en su red: solo agregados y huellas suben** (desde F1: cliente sintético en su red (redes internal: true, una sola salida) con CLI + MCP stdio de Oráculo y Estudio, actualizado solo por el agente de sync)
- ▸ correr script (determinista) · **SLO del sync: health tras aplicar alimenta el rollback** (desde Agente de sync del tenant: pull solo saliente, verifica firma contra ancla, preflight en sombra, informe, aprobación del admin, aplica expand/contract, health + SLO, rollback automático, reporta estado)

**Gates al cerrar la fase:**
- ↻ traza sin contenido [morado] — referencia: un solo trace_id de la web al almacén; ningún span lleva texto de negocio

## Fase 6 · ⚡ GRUPOS EN PARALELO

**→ produce `Grafo de soluciones: Incidente(huella)→Diagnóstico→Solución@versión→Aplicación→Verificación→Release/Regla; Postgres + CTE recursivas, append-only con cadena SHA-256`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **huella del error desde la traza; búsqueda por huella entre tenants (solo conteos)** (desde Observabilidad: traza OTel de punta a punta (web→agente→modelo→herramienta/MCP/A2A→MetricFlow→almacén), colector local con redacción, errores t25-<área>-<n> · traza <id>, SLO)
- ◆ spawnear subagente (Sonnet) · **cada tarea A2A que aplica emite trace_id, huella, solucion@version, sha256, aprobación y resultado verificado** (desde F3: frente A2A multitenant con Agent Cards firmadas; las tareas que aplican algo pasan por sala-a2a (input-required → aprobación humana))

**→ produce `§9 operación: presupuesto por celda (umbrales por medir), mover tenant de celda, error budget que congela el anillo, matriz de compatibilidad, costo y margen por tenant, simulacros (restaurar celda, salida de Cloudflare, baja de tenant)`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **celdas con presupuesto, enrutador, mover tenant de celda** (desde F2: celda pool multitenant con SSO OIDC (IdP local) + RBAC común, web por rol, MCP remoto sin sesión con OAuth 2.1 (RFC 9728 + RFC 8707), cuotas y presupuesto fail-closed por tenant; y un silo)
- ▸ correr script (determinista) · **celda de salida fuera de Cloudflare desde el mismo release.json** (desde §8 emulado en local: Oráculo en D1 por binding (una base por tenant), Durable Objects para coordinación y presupuesto, R2 para artefactos; adaptadores fuera del núcleo)
- ▸ correr script (determinista) · **error budget por celda congela su anillo; costo por tenant con null declarados** (desde Observabilidad: traza OTel de punta a punta (web→agente→modelo→herramienta/MCP/A2A→MetricFlow→almacén), colector local con redacción, errores t25-<área>-<n> · traza <id>, SLO)
- ▸ correr script (determinista) · **matriz de compatibilidad producto × MCP × A2A × semántica, generada** (desde release.json firmado: versiones exactas, digests, migraciones, versión semántica, pineos de modelo, protocolos MCP/A2A, huella del validate, SBOM y procedencia; registro privado local; canales lab→canario→estable y LTS)

**Gates al cerrar la fase:**
- ↻ cadena íntegra [morado] — referencia: alterar un eslabón rompe la verificación; una regla candidata exige 3+ tenants verificados
- ↻ simulacros verificados [morado] — referencia: restaurar, mover y salir se verifican con las consultas doradas; costo sin dato = null, nunca 0

## Fase 7 · ⚡ GRUPOS EN PARALELO

**→ produce `Suite de sabotajes: cada control roto a propósito sale en rojo y la suite queda en verde`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **romper a propósito cada control de las aristas anteriores** (desde Grafo de soluciones: Incidente(huella)→Diagnóstico→Solución@versión→Aplicación→Verificación→Release/Regla; Postgres + CTE recursivas, append-only con cadena SHA-256)
- ◆ spawnear subagente (Sonnet) · **sabotear simulacros y presupuesto** (desde §9 operación: presupuesto por celda (umbrales por medir), mover tenant de celda, error budget que congela el anillo, matriz de compatibilidad, costo y margen por tenant, simulacros (restaurar celda, salida de Cloudflare, baja de tenant))

**→ produce `Borradores SIN firmar: CDC (contrato, Cloudflare en el golden path, gates nuevos, registrar MCP), C3 por superficie, AISIA del modo cloudflare, decision tree propuesto`**
- ◆ spawnear subagente (Sonnet) · **redactar CDC, C3 y AISIA como borradores; nunca firmarlos** (desde §9 operación: presupuesto por celda (umbrales por medir), mover tenant de celda, error budget que congela el anillo, matriz de compatibilidad, costo y margen por tenant, simulacros (restaurar celda, salida de Cloudflare, baja de tenant))

## Fase 8

**→ produce `Veredicto de un revisor fresco que no construyó: re-ejecuta gates y sabotajes de cero`**
- ◆ spawnear subagente (Sonnet) · **revisor fresco re-ejecuta todo de cero, sin el contexto del constructor** (desde Suite de sabotajes: cada control roto a propósito sale en rojo y la suite queda en verde)

**Gates al cerrar la fase:**
- ↻ validate tras el commit [gris] — referencia: npm run validate completo en verde en el worktree, después del commit

## Fase 9

**→ produce `Cierre: reporte de decisiones, evidencia pegada, este grafo con estados honestos, lista de cómo podría estar mal`** ⚠ CONVERGENCIA: varias transformaciones al mismo artefacto (mismo worker o merge explícito — un merge que tira una fuente en silencio es EL fallo de grafo)
- ◆ spawnear subagente (Sonnet) · **reporte de decisiones y estados del grafo** (desde Veredicto de un revisor fresco que no construyó: re-ejecuta gates y sabotajes de cero)
- ⏸ checkpoint de Daniel · **las firmas quedan para el laboratorio** (desde Borradores SIN firmar: CDC (contrato, Cloudflare en el golden path, gates nuevos, registrar MCP), C3 por superficie, AISIA del modo cloudflare, decision tree propuesto)
