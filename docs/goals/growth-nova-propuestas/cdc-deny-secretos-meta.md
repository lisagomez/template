# Propuesta de entrada CDC: los agentes no leen la carpeta de secretos de Growth NOVA

> **Sin firmar.** La redactó el agente el 2026-12-08, fuera del registro (PRP-026, pregunta 7: la regla `deny` sobre
> `secretos/` es un CDC aparte y se firma **antes** de guardar el token de la sandbox). El laboratorio decidió el
> 2026-12-08 que `GROWTH_NOVA_HOME` vive en `~/.growth-nova-lab`. El diff ya está aplicado en la rama
> `growth-nova/prp-026-meta-sandbox`, y medido. Al firmar, el laboratorio pega la entrada al final de
> `.claude/gobernanza/BITACORA-CDC.md`, marca la aprobación humana y escribe su firma; el agente borra este archivo y la
> fila del `INDICE.md` pasa a «firmado».

---

### 2026-12-08 — `.claude/settings.json`: los agentes no leen ni editan `~/.growth-nova-lab/secretos/` (PRP-026) — radio: arnés (una regla de permisos del proyecto), sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio** (`.claude/settings.json`, sin tocar los hooks ni el `_comentario`):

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
- **Medido** el 2026-12-08 con Claude Code 2.1.327, sobre un archivo de prueba sin secreto dentro de `secretos/` y otro
  al lado, ya borrados. Cada línea es una sesión `claude -p` nueva abierta en el worktree, en modo sin permisos
  (`--dangerously-skip-permissions`), con los ajustes del proyecto o sin ellos (`--setting-sources`):
  - con la regla, `Read` dentro de `secretos/` sale negada («File is in a directory that is denied by your permission
    settings»), y el archivo de al lado se lee;
  - con la regla, `Write` dentro de `secretos/` sale negada, y el `Edit` del archivo de al lado se hace;
  - con la regla, un `cat` desde Bash con la ruta escrita también sale negado;
  - con la regla, un `node -e` que arma la ruta por partes lee el archivo: es el hueco de abajo;
  - sin los ajustes del proyecto (la contraprueba), las mismas lecturas, la escritura y el `cat` pasan todas;
  - en la sesión del agente que hizo el cambio, abierta antes y en la carpeta principal, su `Read` siguió leyendo el
    archivo de prueba después de editar el `settings.json` del worktree. No se sabe si fue por la carpeta o porque no
    recarga los ajustes; por eso el orden de abajo pide una sesión nueva.
- **Lo que esta regla NO cierra** (brechas que quedan, declaradas):
  - **Bash, a medias**: Claude Code le aplica la regla de `Read` a una lectura sencilla con la ruta escrita (`cat`),
    pero no a una que arma la ruta o lee desde otro intérprete (`node -e`, medido arriba).
    - Cerrarla del todo pide un hook `PreToolUse` sobre Bash, y aun así el hook lee el texto del comando, no lo que el
      comando hace. Sería otro CDC, si el laboratorio lo quiere.
    - Mientras tanto, lo que la contiene es la regla de secretos de `AGENTS.md`, inline («NUNCA imprimas el valor…»),
      y que el CLI nunca necesita que alguien abra el archivo.
  - **Solo protege a la sesión que carga estos ajustes.** Una sesión abierta en la carpeta principal lee el
    `settings.json` de esa carpeta. Por eso el token se guarda en este orden:
    1. esta entrada, en `main`;
    2. la carpeta principal, al día con `main`;
    3. una sesión abierta después de eso, con la misma prueba de `Read` negada sobre un archivo sin secreto;
    4. el token, solo entonces.
  - **Otros arneses** (opencode y compañía) no leen `.claude/settings.json`.
  - **`appsecret_proof`** protege de un token que se fuga solo, no de la máquina comprometida: el secreto de la app vive
    al lado (Gotchas del PRP-026).
- **Gate aplicado** (radio arnés):
  - diff revisado ☑;
  - pruebas de la regla ☑: las de «Medido», cada una con su contraprueba sin los ajustes del proyecto;
  - regresión ☑ (capa A: `npm run regresion` 209/209; capa B: no la corre el agente que hizo el cambio, y la regla no
    cambia lo que el agente decide, solo lo que el arnés le deja abrir);
  - `npm run verify:gobernanza` ☑: 181/181;
  - `taskset -c 0-3 npm run validate` ☑: VALIDATE;
  - aprobación humana ☐.
- **Aprobado por**: pendiente
