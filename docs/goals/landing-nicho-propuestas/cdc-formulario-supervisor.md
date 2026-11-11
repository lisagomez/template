# Propuesta de CDC: el Supervisor de landings reconoce la casilla del aviso y el campo trampa

> **Estado (2026-11-10): firmada por el laboratorio (lisagomez).** La versión firmada es la entrada «2026-11-10 —
> landing-nicho: `formulario_con_aviso` exige la casilla del aviso…» de `.claude/gobernanza/BITACORA-CDC.md`, y entró
> con el commit de la fase 8 del PRP-014. **Este archivo ya no se borra**: el PRP-014 lo cita. Abajo sigue la propuesta
> tal como se redactó.
>
> Redactada por el agente el 2026-11-10, en la fase 8 del PRP-014, después de la firma de C3 y AISIA del formulario.

---

### 2026-11-10 — landing-nicho: `formulario_con_aviso` exige la casilla del aviso y `campos_minimos` exime solo la casilla y el campo trampa — radio: herramienta (dos chequeos infirmables del Supervisor de `tools/landing-nicho`, rama `landing/editor-visual`), sin modelo, prompt, skill ni `gates.json`

- **Cambio**: `tools/landing-nicho/src/chequeos/forma.ts`.
  - **`formulario_con_aviso`, más estricto.** Si la página tiene formulario, además del enlace al aviso declarado exige
    la casilla del aviso (`input type="checkbox" name="acepto_aviso"`) y que sea obligatoria (`required`). Sin casilla
    o con una casilla opcional, hallazgo. Una casilla premarcada ya la rechaza `sin_patrones_oscuros` (sin cambio).
  - **`campos_minimos`, una excepción exacta.** No cuenta como «campo que la conversión no necesita» a esos dos campos
    fijos, solo con la forma exacta que les da el render: la casilla (`checkbox` llamado `acepto_aviso`) y el campo
    trampa (`text` llamado `pagina_web` con `tabindex="-1"`). Un campo con el nombre de la trampa pero a la vista sigue
    siendo hallazgo. Todo lo demás, igual: solo los campos que declaró el negocio y nada de la lista de datos de más.
  - Los dos nombres viven en `src/contactos/campos.ts`, que comparten el render, la lectura del envío y el chequeo.
- **Por qué**: la AISIA firmada el 2026-11-10 pide una casilla sin marcar junto al botón, y el C3 firmado (T-8) un
  campo trampa. El render los pone en todo formulario (`src/render/html.ts`). Sin este cambio, `campos_minimos`
  rechaza toda página con formulario (los dos son `input` que el negocio no declara), y nada del Supervisor exige el
  consentimiento.
- **Lo que decide el laboratorio al firmar**: si el Supervisor gana estas dos reglas. Sin la firma, se revierten este
  cambio y la casilla y la trampa del render, y la fase 8 queda sin formulario.
- **Demostrado** (2026-11-10, en el árbol de trabajo, sin commit):
  - 4 siembras nuevas en `pruebas/_siembras.ts`, cada una en rojo en su regla: el formulario sin la casilla y la casilla
    sin `required` (`formulario_con_aviso`), la casilla premarcada (`sin_patrones_oscuros`) y un campo con el nombre de
    la trampa a la vista (`campos_minimos`);
  - la siembra de siempre de `formulario_con_aviso` (un formulario sin aviso) pasa a sembrarse en Nogal y Sal, que no
    declara aviso: Turno 25 ya lo declara;
  - los controles sin sembrar pasan las 27 reglas con formulario (Turno 25, Faro Textil) y sin él, en los cuatro
    diseños.
- **Lo que cuesta o queda abierto**:
  - una página con dos formularios se revisa por página, no por formulario: el render pone uno solo (en el cierre);
  - las landings guardadas antes de este cambio con formulario (Faro Textil, ficticia) no traen la casilla: al
    revisarlas otra vez, el Supervisor las rechaza. Se crean de nuevo.
- **Salida del perímetro (C4)**: ninguna. No cambia qué datos salen ni adónde.
- **Gate aplicado**:
  - diff revisado ☐ (va en el chat al pedir la firma);
  - regresión: la suite de `tools/landing-nicho` ☑ 227/227 (2026-11-10); con el Supervisor real en Chromium,
    `formulario-navegador` 18/18, `editor-navegador` 30/30, `plantillas-navegador` 17/17, `ajustes-navegador` 40/40 y
    `libre-navegador` 40/40;
  - capa B no aplica: sin modelo, prompt ni skill;
  - aprobación humana ☐.
- **Aprobado por**: pendiente
