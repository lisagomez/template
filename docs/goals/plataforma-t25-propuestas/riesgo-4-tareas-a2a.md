# Riesgo 4: las tareas A2A en memoria — entrada propuesta para `REGISTRO-RIESGO.md` (sin firmar)

El laboratorio eligió el 2026-11-24 la vía (b) de la fase 10 del PRP-020: **aceptar** el riesgo con firma, porque la
medida muestra que hoy el daño es propio, y persistir las tareas antes de que deje de serlo. Esta entrada **no está en el
registro**: se pega al final de `.claude/gobernanza/REGISTRO-RIESGO.md` cuando el laboratorio la firme, y entonces se
borra este archivo (aprendizaje del 2026-09-20: una entrada sin firma dentro del registro tumba el gate).

## La medida (2026-11-24)

`tools/plataforma/evidencia/riesgo-4-medida.ts` levanta el frente A2A real (`servidorA2A`) dos veces sobre la misma
sala en disco, con un runtime de mentira que cuenta cuántas veces se ejecuta un paso de mantenimiento. La salida está en
`evidencia/riesgo-4-medida.txt`:

| Caso | Qué pasa | Aplicaciones |
|---|---|---|
| A. La persona aprueba **después** del reinicio | La sala acepta la aprobación (HTTP 200). El agente vuelve sobre la misma tarea y recibe `Task not found`. Si pide de nuevo, sale una tarea nueva con otro plan (otro sha256), y la aprobación vieja no le sirve | 0 |
| B. La persona aprueba **antes** del reinicio | Igual: el agente vuelve y recibe `Task not found` | 0 |
| C. Sin reinicio (control) | Se aplica y verifica una vez. Volver sobre la tarea terminada da `terminal state … cannot be modified`; tras otro reinicio, `Task not found` | 1, nunca 2 |

Al final, la sala tiene 3 aprobaciones y solo 1 aplicación en el grafo: **2 aprobaciones huérfanas**.

**Lectura**: nunca se aplica dos veces y nunca se aplica sin una aprobación de esa tarea exacta (falla cerrado). El daño
es que una aprobación se pierde en silencio: la sala la muestra como aprobada, no se aplicó nada, y el arreglo espera a
una segunda aprobación. Con tenants sintéticos en `127.0.0.1`, quien aprueba y quien espera es el laboratorio: el daño es
propio. Con un cliente real, quien aprueba sería del cliente, y ahí deja de serlo.

## La entrada

```markdown
### 2026-11-24 — Plataforma t25 · A2A — las tareas viven en memoria (riesgo 4 del reporte)
- **Decisión**: el frente A2A de `tools/plataforma` sigue guardando en memoria sus tareas y los planes pendientes de
  `plataforma.aplicar_solucion` mientras solo haya tenants sintéticos en `127.0.0.1`. La sala de aprobaciones sí persiste.
- **Riesgo aceptado**: si el frente se reinicia con una tarea en `input_required`, la aprobación que una persona registre
  en la sala, antes o después del reinicio, no se aplica nunca. El agente recibe «Task not found» y tiene que pedir otra
  aprobación sobre un plan nuevo. La sala guarda la vieja como huérfana: parece aprobada y no se aplicó nada, y el
  arreglo del tenant espera a la segunda aprobación.
- **Mitigaciones vigentes**:
  - Medido el 2026-11-24 (`tools/plataforma/evidencia/riesgo-4-medida.txt`): ninguna solución se aplicó dos veces. Una
    tarea perdida da «Task not found», una terminada no se puede modificar, y la aprobación va atada al `taskId` y al
    sha256 del plan, que en una tarea nueva son otros.
  - Falla cerrado: sin la tarea en memoria no se ejecuta ningún paso en el runtime del tenant.
  - Todo en `127.0.0.1` con tenants sintéticos: quien aprueba y quien espera el arreglo es el laboratorio.
- **Firmado por** (nombre y rol): **lisagomez** (el laboratorio), <fecha de la firma>
- **Vigencia / próxima revisión**: hasta la fase 13 (A2A con un partner real) o la 15 (primer cliente) del PRP-020, lo
  que llegue antes. Ahí quien aprueba es del cliente y el daño deja de ser propio: persistir las tareas (migración `005`
  con RLS forzada y el dueño exigido en el almacén) es condición para desbloquear cualquiera de las dos.
```
