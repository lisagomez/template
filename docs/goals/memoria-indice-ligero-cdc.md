# Propuesta de CDC — el aviso de la memoria antes del rojo

> **Propuesta fuera del registro.** La redactó el agente el 2026-12-27. Al firmarla, el laboratorio pega la entrada en
> `.claude/gobernanza/BITACORA-CDC.md` y borra este archivo. El recorte del índice que va en la misma rama es
> mantenimiento de la memoria (el paso 3 del skill `memory-manager`), no este CDC: aquí entra solo lo que cambia un
> gate, su descripción en el padrón y el skill.

### 2026-12-27 — memoria: `revisa:memoria` avisa cuando el índice pasa del 90 % de su tope, contado como `mide:contexto` — radio: el gate `revisa:memoria` (`scripts/revisa-memoria.mjs`, una siembra nueva) y su `evidencia` en `.claude/gates.json`, el contador de `mide:contexto` (a `scripts/lib/cuenta-tokens.mjs`, sin cambio de conducta) y el punto 8 del skill `memory-manager` (sin tocar su `description`), rama `memoria/indice-ligero`; sin modelo, ruteo, prompt ni gate nuevo

- **Cambio**:
  1. `revisa:memoria` suma un aviso, que no pone rojo: «`MEMORY.md` va en N tokens, el X % de su tope». Salta pasado el
     90 % del tope que declara `.claude/presupuesto-contexto.json` para el índice. Una siembra nueva lo exige (índice al
     95 %) y el control pasa a medirse con el índice al 80 %, sin aviso: 9 siembras. El tope solo se mide sobre la
     memoria del proyecto; con `--dir` no.
  2. El contador sale de `mide-contexto.mjs` a `scripts/lib/cuenta-tokens.mjs` y lo usan los dos: BPE real si está
     `gpt-tokenizer`, si no el ratio calibrado. El aviso da la misma cifra que el rojo.
  3. `gates.json`: la `evidencia` de `revisa:memoria` dice 9 siembras y el aviso nuevo. La `guarda` no cambia.
  4. Skill `memory-manager`, punto 8: el aviso, y que entonces se archiva lo cerrado antes de sumar líneas.
- **Va con** (sin cambio de conducta):
  - el índice de la memoria, de 1300 a 1123 tokens (86 % de su tope). El total de cada sesión baja de 12 336 a 12 159
    (97 %). Cinco temas cerrados pasan a `MEMORY-archivo.md` (editor de landings, trayectorias, `/update-sf`, origen de
    la gobernanza y voz). Las líneas de `project/` dejan fechas, PR y estado, que ya viven en su nota. Sale la sección
    vacía `user/`;
  - la cabecera del índice dice el criterio: una línea por nota, con de qué trata o la regla que no espera;
  - el README (`revisa:memoria` en la lista de comandos) y las notas `feedback/validate-completo-antes-del-pr.md` y
    `project/eficiencia-tokens.md`.
- **Por qué**:
  - `revisa:memoria` cuidaba el largo de cada línea y no el del índice entero. El tope lo vigilaba solo
    `mide:contexto`, que pasaba de verde a rojo sin aviso. El #468 se enteró en el CI con 1305 de 1300 tokens, y su
    reintento del 2026-12-27 dio el mismo rojo;
  - el índice estaba en 1300 de 1300 en `main` y el total de cada sesión en 12 336 de 12 500 (99 %). Subir el tope del
    índice pide subir también el total, y cada token se paga en todas las sesiones;
  - las líneas con estado (fechas, PR, «falta X») envejecían: eran casi todos los avisos de «más de 30 días», y cada
    cambio del índice invalida el caché de prefijo de las sesiones que vienen.
- **Evidencia** (2026-12-27):
  - `revisa:memoria`: 9 de 9 siembras. Con el índice de `main` (1300 tokens) avisa «el 100 % de su tope (1300)»; con el
    nuevo (1123, 86 %) no avisa. 61 notas, 30 en el índice, 0 rojos y 16 avisos, antes 22;
  - `mide:contexto`: el índice en 1123 de 1300 y el total en 12 159 de 12 500, con el contador movido; da las mismas
    cifras que antes del cambio sobre el mismo árbol;
  - calidad del índice nuevo, a ciegas: dos agentes, uno con el índice de `main` y otro con el nuevo, sin abrir ningún
    archivo, ante los mismos 30 pedidos (8 reglas de `feedback/`, la del puerto, 21 de ruteo). Los dos llevan los 30 a
    la nota correcta y aplican las 9 reglas sin abrir nada. Con el nuevo, los 5 temas archivados pasan antes por
    `MEMORY-archivo.md`: un salto más, solo en temas cerrados;
  - el `validate` completo de la rama: lo pega el laboratorio al firmar, con el hash.
- **Gate aplicado**:
  diff visible ☐ (`scripts/revisa-memoria.mjs`, `scripts/lib/cuenta-tokens.mjs`, `scripts/mide-contexto.mjs`,
  `.claude/gates.json`, el punto 8 de `memory-manager`)
  regresión ☐ (capa A y el `validate`; la capa B la decide el laboratorio: el skill cambia una frase sobre el gate, no
  su conducta)
  aprobación humana ☐
- **Aprobado por**: (la firma del laboratorio, al pegar la entrada)
