# Propuesta — revisión 2 de la AISIA del grafo (la bitácora sale cifrada del perímetro)

> Propuesta fuera del registro, redactada por el agente el 2026-12-27 (PRP-028). Al firmarse se aplican en
> `.claude/gobernanza/AISIA-grafo.md` los tres cambios de abajo, tal cual, con la firma del laboratorio en la línea
> nueva del pie, y este archivo se borra. La revisión la dispara la propia AISIA: «el respaldo con la restauración probada
> (GATE 3)» es una de las condiciones antes de la primera pregunta real, y la bitácora pasa a vivir en el disco de un
> proveedor y a salir, cifrada, a R2.

## Cambio 1 — la nota de la revisión, después del párrafo de la revisión 1

```markdown
> **Revisión 2** (2026-12-27): la bitácora sale del perímetro **cifrada**. Cada día, `infra/agentes/respaldo/respalda.sh`
> la saca en un volcado por vertical **con el rol de esa vertical** (D-6 del PRP-028: sin la llave maestra y sin rol
> nuevo; la RLS forzada hace que cada rol vea solo lo suyo y la columna `vertical` solo admite las dos, así que los dos
> volcados son la bitácora entera), la cifra con la llave pública `age` del laboratorio y la sube a R2 (Cloudflare,
> jurisdicción `us`), con una copia local de 7 días. El ensayo (`restaura.sh`) la carga en un grafo limpio con el mismo
> rol, así que la RLS y el disparador de solo añadir quedan como en producción, y prueba que una evaluación de cada
> vertical se **reproduce**. Medido en local el 2026-12-27 (`npm run prueba:respaldo-agentes`, 12/12, cinco sabotajes en
> rojo). El servidor y su puerta tienen su propia AISIA (`AISIA-servidor-agentes.md`). Cambian el asiento de respaldo y
> los encargados; la decisión (§5) no: sigue sin autorizarse ninguna pregunta real.
```

## Cambio 2 — el asiento de respaldo (reemplaza la fila de la bitácora)

Antes decía: `` | Bitácora del grafo | volumen `grafo_pg`, esquema `bitacora` | `pg_dump -n bitacora` diario | **desconocidos** hasta cerrar el GATE 3 (restauración probada) | ``

```markdown
| Bitácora del grafo | volumen `grafo_pg`, esquema `bitacora` | un `pg_dump` diario por vertical, con su rol, cifrado con `age` a R2 y 7 días en el VPS (`infra/agentes/respaldo/`; revisión 2) | **desconocidos** hasta el ensayo del GATE 3 en producción (el local del 2026-12-27 es medición de laboratorio) |
```

## Cambio 3 — la firma, al pie

```markdown
Revisión 2 (la bitácora sale cifrada a R2, un volcado por vertical con su rol, con el ensayo de restauración), firmada por: <nombre>  Rol: responsable del proyecto  Fecha: <fecha>
```

`<nombre>` y `<fecha>` los escribe el laboratorio al firmar.
