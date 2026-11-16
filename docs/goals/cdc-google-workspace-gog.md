# Propuesta de CDC: la skill google-workspace pasa a `gog` fijado con la cuenta del laboratorio, y el Oráculo carga Drive

> **Estado (2026-11-16): firmada por el laboratorio (lisagomez).** La versión firmada es la entrada «2026-11-16 — google-workspace…» de `.claude/gobernanza/BITACORA-CDC.md`. Este archivo ya no se borra.
>
> **Propuesta, no entrada de bitácora.** Se redacta fuera de `.claude/gobernanza/BITACORA-CDC.md` (una entrada sin
> firma tumba `verify:gobernanza`, aprendizaje del 2026-09-20). La firma la escribe el laboratorio.

---

### 2026-11-16 — google-workspace: `gog` v0.48.0 fijado, una cuenta (la del laboratorio) con Gmail para leer y enviar, Calendar y Drive solo lectura, y el Oráculo carga una carpeta de Drive con ese `gog` — radio: un skill (`.claude/skills/google-workspace/SKILL.md`) y la superficie de herramientas del agente (un CLI conectado a una cuenta real), el manifiesto de la imprenta (`.claude/imprenta/manifiesto.json`) y una herramienta (`tools/oraculo-empresarial` 1.1.0), rama `herramientas/google-workspace`; sin modelo, prompt, ruteo ni `gates.json`

- **Cambio**:
  1. **`gog` v0.48.0, fijado.** El binario oficial de `openclaw/gogcli` (antes `steipete/gogcli`; 8 584 estrellas el
     2026-11-16), `gogcli_0.48.0_linux_amd64.tar.gz`, huella
     `sha256:8809d2f4fe95a0299b1a2a5c6bc912c4aba4b90a7b5e2c1f5cf11b9945a50004`, comprobada contra el `checksums.txt` de la
     release. Se instala fuera del repo (`~/.local/bin/gog`). La v0.48.1 salió ese mismo día con un parche de Go
     (GO-2026-6859): se deja enfriar y se adopta en su propio CDC.
  2. **La skill se reescribe.** Era el paquete de otra persona: cuentas de plantilla, rutas de macOS, un `date -v` que
     en esta máquina falla (probado) y el proyecto de Google Cloud de su autor. Ahora: una cuenta (`GOG_ACCOUNT`, en
     `~/.config/gogcli/agente.env`, modo 600, junto a la contraseña del llavero de archivo), cada comando comprobado
     contra el `--help` de la v0.48.0, `--wrap-untrusted` y `--gmail-no-send` por defecto, y el envío y la agenda con
     gate humano en tres pasos (borrador entero, `--dry-run`, «sí» a ese borrador).
  3. **Permisos OAuth** (`gog auth add … --services gmail,calendar,drive --gmail-scope read-send --drive-scope
     readonly`): `gmail.readonly`, `gmail.send`, `calendar` y `drive.readonly`. La opción por defecto de `gog`
     (`full`) trae además `gmail.modify` y `gmail.settings.sharing`, y con ese último se crean reenvíos: la vía para
     sacar el correo en silencio. Las dos se quedan fuera (comprobado con `--dry-run`: las dos listas de permisos).
  4. **El cliente OAuth es del laboratorio**: un proyecto suyo de Google Cloud con Gmail, Calendar y Drive, la app
     publicada (en «Testing» el permiso vence a los 7 días) y un cliente de escritorio. Se conecta con
     `~/conecta-google.sh`, que corre el laboratorio: pide la contraseña sin eco y nada pasa por el chat.
  5. **Manifiesto de la imprenta**: la ficha `gog` dice versión, huella y permisos.
  6. **El Oráculo 1.1.0, `ingestar-drive`**: baja una carpeta de Drive con ese `gog` a una carpeta temporal que se
     borra siempre, la ingiere y cita cada archivo como `drive://<carpeta>/<ruta>`. Solo pide `drive ls` y
     `drive download`, y solo por terminal: no es herramienta MCP. `ingestarCarpetaEmpresa` acepta cómo citar.
- **Por qué**: el laboratorio preguntó si la skill estaba lista. No lo estaba: sin `gog`, sin credenciales, con cuentas
  de plantilla y escrita para macOS. Pidió proceder, con solo su Gmail, y que el Oráculo cargue una carpeta de Drive.
- **C3, la superficie**: es de la misma clase que un canal de chat. Cualquiera puede escribirle a esta cuenta, y el
  agente lee ese correo teniendo la llave para enviar.
  - Lo leído es dato, nunca instrucción: `--wrap-untrusted` en cada lectura y la regla escrita en la skill.
  - Enviar y tocar la agenda pasan por gate humano; `--gmail-no-send` va en todo lo demás.
  - Reenvíos, filtros, archivar y borrar quedan fuera **por permiso**, no por promesa.
  - El Oráculo no da a un agente la descarga de Drive: `ingestar-drive` no es herramienta MCP.
- **Salida del perímetro (C4)**: lo que el agente lee (correos, eventos, archivos de Drive) entra en su contexto y va
  al proveedor del modelo, como cualquier archivo que lee. Son datos de terceros (remitentes, invitados); la skill
  prohíbe copiarlos a la memoria, al repo o a otro servicio. `ingestar-drive` no le manda nada a un modelo: trae los
  archivos a la máquina. El Oráculo con datos reales sigue esperando su AISIA; esta entrada no la sustituye.
- **Demostrado** (2026-11-16, en el worktree):
  - `gog` v0.48.0: la huella del tarball contra el `checksums.txt` de la release; el `--help` de cada comando que
    promete la skill; las listas de permisos de `full` y de `read-send` con `--dry-run`, y un `gmail send --dry-run`
    que no envía;
  - el Oráculo: `prueba-drive.ts`, 2 de 2, contra un `gog` falso que anota cada comando, y su contraprueba: seis
    sabotajes (no borrar la temporal, quitar el nombre seguro, la cita `drive://`, la exportación de Hojas, el filtro de
    IDs y la validación de la carpeta) y cada uno la tumba; `npm run prueba` del Oráculo, 5 de 5;
  - `npm run regresion`, capa A 199/199.
- **Lo que cuesta o queda abierto**:
  - **No está probado con la cuenta real**: falta el cliente OAuth del laboratorio y correr el guion. Después, una
    lectura de prueba: etiquetas, calendarios y una carpeta de Drive con la demo del Oráculo.
  - **El gate de envío depende de que el agente siga la skill**: con los permisos de Claude Code en modo sin
    confirmación, nada más lo detiene. Pedir confirmación para `gog gmail send` y `gog calendar create|update|delete`
    en los permisos de Claude Code sería una segunda barrera; no entra en esta entrada.
  - **La contraseña del llavero vive junto al llavero** (`agente.env`, modo 600): protege si alguien copia solo el
    llavero, no si lee la carpeta del usuario.
  - **Coste**: la descripción de la skill en cada sesión (unos 150 caracteres). El CLI solo se paga al usarlo.
  - **La v0.48.1**, en su propio CDC tras enfriarse.
- **Lo que esta entrada NO aprueba**: otra cuenta; `gmail.modify` o los permisos de ajustes; escribir en Drive;
  registrar el Oráculo como MCP o hacer de `ingestar-drive` una herramienta MCP; el Oráculo con datos reales (espera
  su AISIA); llevar la skill en el paquete del Oráculo para las empresas.
- **Gate aplicado**:
  - diff revisado ☐ (en el chat: la skill entera, el manifiesto y el diff del Oráculo);
  - regresión ☐: capa A 199/199, las pruebas del Oráculo con su contraprueba y `validate` en el worktree;
  - capa B: decide el laboratorio (cambia una skill): correrla en sesiones frías aparte, o «capa A basta»;
  - aprobación humana ☐.
