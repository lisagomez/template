# Modelo de amenazas (C3) — las superficies del grafo (propuesta sin firmar)

## Activos

La regla citada (y la que NO se cita: la fuente de `sap-soporte` y `mx-guion-documental`); la bitácora de cada vertical;
las credenciales (tres DSN de Postgres, dos tokens de vertical, el token de la puerta); el veredicto mismo, del que se
fían las verticales.

## Fronteras de confianza y flujos

```
Hermes negocio ─MCP→ puente-grafo-negocio ─A2A→ grafo-a2a-negocio ─HTTP+token negocio→ grafo ─rol grafo_negocio→ Postgres
Hermes clientes ─MCP→ puente-grafo-clientes ─A2A→ grafo-a2a-clientes ─HTTP+token clientes→ grafo ─rol grafo_clientes→ Postgres
(copiloto, si se publica) ─HTTPS→ Caddy ─→ grafo-gate (Bearer ≥32, solo POST /evaluaciones) ─→ grafo
```

Cada vertical en SU red interna (`grafo-negocio`, `grafo-clientes`: su puente, su `grafo-a2a` y el grafo), Postgres
en la suya (`grafo-db`) y el grafo también en `interna`, donde sin token no evalúa. **Ningún puerto publicado**
(medido: 0). Medido también que un contenedor de `interna` no alcanza el `grafo-a2a` de negocio (`f9b`). La puerta va
en su propio perfil (`grafo-gate`), sin ruta en Caddy, y no arranca sin el token de una vertical.

## Objetivos del atacante y controles

| Objetivo | Por dónde | Control | Probado |
|---|---|---|---|
| Leer la fuente de un dominio interno | cualquier ruta | `publica.py`, un solo sitio; se tacha también en razón y banderas | `test_ninguna_ruta_expone…` + contraprueba |
| Leer la bitácora de la otra vertical | el servicio con el token propio | rol por vertical + RLS forzada; la vertical la pone la base | `test_postgres`, `test_servicio_pg` |
| Escribir como la otra vertical | el servicio | `WITH CHECK` de la política | `test_una_vertical_no_puede_firmar…` |
| Reescribir la bitácora | cualquier rol | sin UPDATE/DELETE + disparador (choca hasta el superusuario); su dueño es `grafo_bitacora`, sin login: ni el migrador puede desactivar el disparador | `test_postgres` |
| Llamar al A2A de una vertical desde otro contenedor | la red | una red interna por vertical | `f9b-tras-revision.log` |
| Llenar la bitácora (es de solo añadir) | cualquier vertical | topes: 100 conceptos y 2000 caracteres por descripción | `test_hallazgos` |
| Evaluar sin dejar rastro | el servicio | sin token no hay evaluación; sin bitácora no hay veredicto | `test_api`, en vivo |
| Inventar un veredicto | grafo caído, conflicto, base caída | fallo tipado sin forma de veredicto en HTTP, A2A y MCP | en vivo (`f6`, `f9`) |
| Un contenedor de la red interna se hace pasar por una vertical | la red `interna` | el token: sin él, 401; los tokens viven solo en el `grafo` y en su `grafo-a2a` | `test_api` |

## Lo que decide el laboratorio

1. **Quién puede preguntar por `sap-soporte` y `mx-guion-documental`.** Hoy cualquier vertical con token. ¿Solo `negocio`?
   Si la respuesta es «solo negocio», el control natural es un tercer rol o una lista de dimensiones por token.
2. **Publicar la puerta** (Caddy → `grafo-gate`): gate humano con este C3 y la AISIA de la bitácora firmada. Y qué token
   de vertical lleva la puerta hacia el grafo (hoy no lleva ninguno: el grafo la rechazaría con 401).

**Medido el 2026-12-16 desde una vertical** (`f9c-vertical-del-compose.log`): el contenedor de la vertical clientes
resuelve su puente, su `grafo-a2a` y el grafo, y no el puente de negocio ni la base. Del grafo lee sin token
`/health` y `/dominios` (los 19); `POST /evaluaciones` sin token da 401. Es la superficie de la pregunta abierta de
arriba: si las lecturas de los dominios internos deben pedir token, se decide aquí.

**Aprobado por**:
