# Propuesta — las filas del inventario de respaldo del servidor de agentes

> Propuesta fuera del registro, redactada por el agente el 2026-12-27 (PRP-028). Al firmarse se aplican en
> `BUSINESS_LOGIC.md` §4 (índice firmado) y en `docs/FASE0-INFRAESTRUCTURA.md` §9.1, y este archivo se borra. RPO y RTO
> siguen «desconocidos»: se escriben solo tras el ensayo del GATE 3 en producción (fase 6 del PRP-028).

## `BUSINESS_LOGIC.md` §4 — la fila de la bitácora cambia de destino y entran dos

Antes decía: `` | Bitácora del grafo (esquema `bitacora`, volumen `grafo_pg`) | **No** — es de solo añadir y no se regenera | **Crítica** | `pg_dump -n bitacora` diario (`docs/FASE0-INFRAESTRUCTURA.md` §9.1); RPO y RTO desconocidos hasta cerrar el GATE 3 | ``

```markdown
| Bitácora del grafo (esquema `bitacora`, volumen `grafo_pg`) | **No** — es de solo añadir y no se regenera | **Crítica** | un `pg_dump` diario por vertical con su rol, cifrado con `age` a R2 y 7 días en el VPS (`infra/agentes/respaldo/`); RPO y RTO desconocidos hasta el ensayo del GATE 3 en producción |
| HOME de Hermes ×2 (`negocio`, `clientes`) | **No** — memoria, sesiones e instrucciones desplegadas | **Crítica** | en frío, en el mismo archivo cifrado a R2 (sin el relleno de disco ni las cachés) |
| `.env` del servidor de agentes (uno por vertical y el del grafo) | No — contiene secretos | Crítica | solo dentro del archivo cifrado con `age`; la llave privada, fuera del servidor y de Cloudflare |
```

La firma del índice se pone al día al pie: `**Firma del índice:**` con la fecha de esta firma y «CDC del mismo día».

## `docs/FASE0-INFRAESTRUCTURA.md` §9.1 — la fila de la bitácora

Antes decía: `` | Bitácora del grafo (esquema `bitacora`) | volumen `grafo_pg` | `pg_dump -n bitacora` diario, a borg; RPO y RTO **desconocidos** hasta cerrar el GATE 3 | **Crítica** — es de solo añadir y no se regenera | Si el grafo está desplegado | ``

```markdown
| Bitácora del grafo (esquema `bitacora`) | volumen `grafo_pg` | un `pg_dump` por vertical con su rol, en el archivo diario cifrado a R2 (`infra/agentes/respaldo/respalda.sh`); RPO y RTO **desconocidos** hasta el ensayo del GATE 3 en producción | **Crítica** — es de solo añadir y no se regenera | Si el grafo está desplegado |
```

La fila de los volúmenes `.hermes` ×2 de §9.1 ya existe («borg (root)»); con este despliegue cambia su método a «en frío, en el archivo diario cifrado a R2 (`infra/agentes/respaldo/`)».
