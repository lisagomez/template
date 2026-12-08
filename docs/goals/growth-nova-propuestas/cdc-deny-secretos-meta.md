# Propuesta de entrada CDC: los agentes no leen la carpeta de secretos de Growth NOVA

> **Sin firmar.** La redactó el agente el 2026-12-08, fuera del registro (PRP-026, pregunta 7: la regla `deny` sobre
> `secretos/` es un CDC aparte y se recomienda firmarla **antes** de guardar el token de la sandbox). El diff de abajo
> **no está aplicado**: se aplica al firmar, en la misma rama, y con él se corre la regresión otra vez. Al firmar, el
> laboratorio pega la entrada al final de `.claude/gobernanza/BITACORA-CDC.md`, marca la aprobación humana, escribe su
> firma y borra este archivo, y la fila del `INDICE.md` pasa a «firmado».

**Antes de firmar, una decisión del laboratorio**: dónde vive `GROWTH_NOVA_HOME`. La propuesta usa `~/.growth-nova-lab`,
el valor por omisión que el README ya da para la cola HIL, fuera del repo. Si el laboratorio elige otra carpeta, la regla
cambia de ruta y nada más.

---

### 2026-12-08 — `.claude/settings.json`: los agentes no leen ni editan `~/.growth-nova-lab/secretos/` (PRP-026) — radio: arnés (una regla de permisos del proyecto), sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio** (`.claude/settings.json`, sin tocar los hooks):

  ```diff
   {
     "_comentario": "…",
     "autoMemoryEnabled": false,
  +  "permissions": {
  +    "deny": [
  +      "Read(~/.growth-nova-lab/secretos/**)",
  +      "Edit(~/.growth-nova-lab/secretos/**)"
  +    ]
  +  },
     "hooks": { … }
   }
  ```

  `Read` cubre la herramienta de lectura de Claude Code. `Edit` cubre las que escriben archivos, también `Write`.
- **Motivo**: desde el PRP-026 viven en `GROWTH_NOVA_HOME/secretos/` el token de Meta de la sandbox
  (`<agencia>/<espacio>/meta.token`) y el secreto de la app (`meta-app.secreto`). El CLI los lee, en el mismo usuario
  del sistema operativo que el agente del laboratorio, y nunca los imprime. Pero nada le impedía al agente abrir esos
  archivos con su herramienta de lectura, y un secreto leído entra al transcript. Ahí ya no se borra: solo se rota.
- **Lo que esta regla NO cierra** (brecha que queda, declarada):
  - **Bash**: un `cat` o un `node -e` desde Bash sigue pudiendo leer la carpeta. Las reglas de Bash de Claude Code van
    por prefijo de comando, no por la ruta que toca.
    - Cerrarla del todo pide un hook `PreToolUse` sobre Bash que rechace todo comando que nombre `secretos/`,
      `meta.token` o `meta-app.secreto`. Sería otro CDC, si el laboratorio lo quiere.
    - Mientras tanto, lo que la contiene es la regla de secretos de `AGENTS.md`, inline («NUNCA imprimas el valor…»),
      y que el CLI nunca necesita que alguien abra el archivo.
  - **Otros arneses** (opencode y compañía) no leen `.claude/settings.json`.
  - **`appsecret_proof`** protege de un token que se fuga solo, no de la máquina comprometida: el secreto de la app vive
    al lado (Gotchas del PRP-026).
- **Medido**: pendiente. Con el diff aplicado, al firmar:
  - `npm run regresion` (capa A);
  - `npm run verify:gobernanza`;
  - una lectura de prueba con la herramienta de lectura sobre un archivo de esa carpeta, que tiene que salir negada;
  - el `validate` completo.
- **Gate aplicado** (radio arnés): diff ☑ · regresión capa A ☐ (al aplicar) · aprobación humana ☐ · entrada en la
  bitácora ☐.
- **Firma**: (el laboratorio)
