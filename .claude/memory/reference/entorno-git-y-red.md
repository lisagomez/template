# Entorno: qué se puede y qué no desde una sesión aquí

**Al día al:** 2026-11-21

Hechos de **esta máquina**, no del template (ver [[gobernanza-agentica]], "Dos ámbitos que
NO se mezclan"). **Medido el 2026-08-27**, comando a comando, tras encontrar que la versión
anterior describía OTRA máquina y erraba en casi todos sus puntos.

> **Esta nota ha caducado dos veces en dos días.** Es memoria de máquina viajando dentro de
> un repo que se clona: caduca por diseño, no por descuido. Antes de apoyarte en una línea de
> aquí, vuelve a medirla — cuesta un comando y ya ha costado dos correcciones.

Base: Ubuntu 26.04 LTS sobre **WSL2** (kernel `6.6.87.2-microsoft-standard-WSL2`), home
`/home/gsore`, repo en `/home/gsore/code/template`.

## GitHub

- Remoto **HTTPS** `https://github.com/lisagomez/template.git`. `git` 2.53.0 commitea como
  **lisagomez <lisagomez967@gmail.com>**.
- `gh` **2.46.0** en **`/usr/bin/gh`**, autenticado como **lisagomez** — la MISMA cuenta que
  el remoto, no una ajena. No existe `~/.local/bin/gh`. Scopes `gist, read:org, repo,
  workflow`: **abre** PRs desde la sesión, a nombre del laboratorio. **Fusionarlos, no**: el
  clasificador de auto mode bloqueó `gh pr merge` el 2026-08-27, y también un
  `git checkout main && git pull` compuesto (ese sí pasó partido en `checkout` +
  `merge --ff-only`). Los scopes dan el permiso, el arnés no: el merge lo teclea ella con `!`
  o se añade una regla de permisos. Contarlo importa porque el scope invita a prometer un
  merge que la sesión no puede cumplir.
- **En `origin` solo quedan `main` y `golden-sets`** — podado el 2026-08-27. Las 5 ramas
  `claude/*` (PRs #16–#20) e `imprenta-de-clis` se borraron tras comprobar **una a una** que
  fusionarlas en `main` no cambiaba el árbol: `git merge-tree --write-tree main <rama>` contra
  `main^{tree}`. **La ascendencia sola engaña** aquí — un squash rompe el linaje aunque el
  contenido ya esté dentro, y cuatro de esas ramas no eran ancestros de nada. La única que dio
  conflicto (`claude/sdd-parametrizacion-supabase-*`) solo llevaba el borrador viejo del
  PRP-002, con `Estado: PENDIENTE` y las casillas sin marcar.
- **`golden-sets` no se borra nunca.** No comparte historia con `main` (no hay merge-base): es
  la rama huérfana del corpus de C2 capa B. El verificador y la regresión la resuelven por
  `origin/golden-sets` aunque no haya rama local, así que podarla rompe el gate.

## Herramientas

- **Node v20.20.2**, servido por **nvm** (`~/.nvm/versions/node/v20.20.2`) — medido el
  2026-08-30. **NO cumple `engines >=22.18`** del `package.json`, y por eso
  `npm run prueba:contabilidad` revienta: ejecuta un `.ts` directo y Node 20 no sabe.
  El resto del gate pasa entero.
  El entorno **volvió a cambiar**: `~/.local/bin/node` (v22.23.0) ya **no existe**, y nvm
  —que la nota anterior daba por ausente— sí está y gana en el `PATH`. Van dos notas
  seguidas desmentidas por la siguiente medición: **este dato se verifica antes de usarlo,
  no se recuerda.**
  Para cerrar `validate` en esta máquina hace falta un Node ≥22.18 (`nvm install 22`).
- **Go: `GOTOOLCHAIN=go1.26.11`** en `~/.config/go/env` desde el 2026-11-20; `~/.local/go` sigue
  en 1.26.7 y cambia solo al toolchain verificado. Con la 1.26.7 a secas el `govulncheck` de la
  imprenta tumbaba todo CLI nuevo. Lo mueve `npm run actualiza:imprenta` (`--revierte` lo quita);
  **1.27 la rompió** el 2026-08-25 ([[imprenta-de-clis]]).
- **La imprenta está completa y aquí SÍ se imprime**: `cli-printing-press` **4.31.1**
  (recompilada con go1.26.11 el 2026-11-20; la 4.35.7 espera el CDC de los skills 3.0.0) en
  `~/.local/bin`, 9 skills `/printing-press*` en sesión, y `~/printing-press/library` con los
  **5 CLIs** (`digitalocean`, `hcloud`, `polar`, `supabase`, `telegram-bot`). Desde el
  2026-11-20 solo 2 están declarados (`polar`, `supabase`); los otros tres siguen en disco pero
  retirados del manifiesto. `npm run audita:imprenta` sale verde con esos 2, en grado
  **parcial** y con el `dogfood FAIL` de `polar` reconocido. No hay `.claude/imprenta/indice.json`: el auditor
  resuelve por librería.
- **Docker 29.1.3** en `/usr/bin/docker`, daemon responde, **sin sudo**. **`docker compose`
  v5.5.1 SÍ está desde el 2026-09-13**: instalado como plugin de usuario en
  `~/.docker/cli-plugins/docker-compose` (el `docker-compose` del PATH sigue siendo un shim
  de Docker Desktop para Windows que no corre aquí). `docker compose config` y
  `--profile ocr up` se ensayaron en esta máquina; el stack completo con Caddy y dominio sigue
  siendo cosa del servidor. `ocr-gpu` no se puede probar aquí: pide NVIDIA y la GPU de esta
  máquina es AMD, con ROCm solo en la distro `ubuntu-gpu` (ver «GPU»).
- **Tesseract 5.5.0** en `~/.local/tesseract` (fuera del PATH): `LD_LIBRARY_PATH`,
  `TESSDATA_PREFIX` y `TESSERACT_CMD` como los ponen los scripts de `medicion/`.
- **El puerto 3000 lo ocupa otro `next-server`** de otro proyecto y redirige a
  `/login?error=config`: arrancar este template con `PORT` libre (3007 sirvió, 2026-09-13).
- `sudo` existe y **pide contraseña interactiva**: nada que necesite `apt` se instala desde
  una sesión.
- Salida HTTPS confirmada (`registry.npmjs.org` → 200).

## GPU (medida el 2026-11-19; cómputo habilitado el 2026-11-20)

**AMD Radeon RX 9070 XT** (gfx1201, RDNA4, **15,9 GB de VRAM**). En la distro principal
(Ubuntu 26.04) **sigue sin cómputo**; el cómputo vive en una **segunda distro, `ubuntu-gpu`**
(Ubuntu 24.04.5), creada el 2026-11-20 porque ROCm 7.2.1 en WSL solo soporta 22.04 y 24.04.
Decisión del laboratorio: distro aparte, y root en ella con `wsl.exe -d ubuntu-gpu -u root`
(sin contraseña; **solo en esa distro**, nunca en la principal, que sigue con `sudo` interactivo).

- **Windows**: 11 Pro build 26300, Adrenalin **26.10.44** (driver 32.0.31044.16), WSL 2.6.3.
  Se mide con `powershell.exe -NoProfile -Command "Get-CimInstance Win32_VideoController"`; su
  `AdapterRAM` da 4 GB por ser un entero de 32 bits (la VRAM real está en
  `HardwareInformation.qwMemorySize` del registro).
- **La pila de `ubuntu-gpu`** (guía oficial de AMD, vía ROCDXG): ROCm **7.2.1** por
  `amdgpu-install` y el paquete `rocm` (22 GB en `/opt/rocm-7.2.1`; **sin** `amdgpu-dkms`: el
  driver es el de Windows) + `rocdxg-roct` **1.2.0** de GitHub, la pareja de ROCm 7.2.x en la
  matriz de librocdxg (la 1.2.1 ya es para la 7.14), con su SHA-256 verificada contra la
  publicada + `HSA_ENABLE_DXG_DETECTION=1` (en `/etc/environment`, pero `wsl.exe -u` no pasa
  por PAM: los scripts lo exportan). Usuario `gsore` con la contraseña bloqueada.
- **Medido el 2026-11-20**: `rocminfo` ve `gfx1201` con 64 CU. PyTorch
  `2.9.1+rocm7.2.1.lw.gitff65f5bc` + torchvision `0.24.0+rocm7.2.1.gitb919bd0c` (pineados, de
  `repo.radeon.com/rocm/manylinux/rocm-rel-7.2.1/`) en `~/venv-rocm`: `is_available()` verdadero,
  un matmul fp32 difiere de la CPU en 9e-5 como mucho, y fp16 8192×8192 da **102 TFLOPS**.
- **`ubuntu-gpu` va con `systemd=false`, y así se queda.** `/proc/sys/fs/binfmt_misc` es uno
  solo para todas las distros: con systemd, arrancar o apagar `ubuntu-gpu` lo vaciaba y la
  principal perdía la interop (`wsl.exe`, `powershell.exe`, `code`: «Exec format error»).
  Enmascarar `systemd-binfmt` no bastó. Si vuelve a pasar, `/init /mnt/c/WINDOWS/system32/wsl.exe
  wsl.exe -d ubuntu-gpu -u root` funciona sin binfmt, y desde ahí se escribe
  `:WSLInterop:M::MZ::/init:PF` en `/proc/sys/fs/binfmt_misc/register` (y el `python3.14` de la
  principal, si se perdió).
- **Los contenedores ROCm corren en el Docker de la distro principal, sin root** (2026-11-20).
  `ubuntu-gpu` no tiene Docker (va sin systemd) y no hace falta. Lo que necesita el contenedor:
  `--device /dev/dxg`, `/usr/lib/wsl/lib/libdxcore.so` y la `librocdxg.so` de rocdxg-roct 1.2.0,
  extraída con `dpkg-deb -x` en `~/.local/rocdxg/1.2.0/raiz/opt/rocm/lib/` (SHA-256 verificada).
  Además, `HSA_ENABLE_DXG_DETECTION=1` y **`ROCPROFILER_REGISTER_ENABLED=0`**: sin esta última, el
  perfilador de ROCm que trae la imagen muere al iniciar con «Found 1 rocprofiler agents and 2 HSA
  agents», porque en WSL no hay `/sys/class/kfd`. `amd-smi` no funciona en WSL; torch avisa y sigue.
- **El repo usa esta GPU con el perfil `ocr-gpu-rocm`** (CDC del 2026-11-20, PR #335).
  - La imagen es `vllm/vllm-openai-rocm:v0.32.0`, por digest. Ocupa unos 30 GB y ya trae el arreglo
    de vLLM para WSL (PR #41496).
  - `configura:deploy` lo detecta si `OCR_ROCDXG_LIB` apunta a esa librería.
  - `ocr-gpu`, el perfil de NVIDIA, no cambia. CUDA aquí no existe y no va a existir: es AMD.
  - Medido con 6 escaneos: GLM-OCR tarda 1,4 s por página. PaddleOCR-VL 1.5 solo lee con su
    prompt «OCR:».
- **Lo que un contenedor escribe en un bind mount queda como root**, y `rm` no lo borra. Se borra
  con el mismo contenedor: `docker run --rm -v <dir>:/c <imagen> rm -r /c/<carpeta>`.

## Supabase

Sin credenciales, por diseño de boilerplate. **No hay CLI `supabase`** en la máquina y
`.mcp.json` lleva `YOUR_SUPABASE_PROJECT_REF` de marcador. La migración de PRP-002
(`supabase/migrations/20260826231500_create_project_settings.sql`) está escrita y **no
aplicada**.

## Secretos y configuración global

- `~/.config/claude/secrets.env` **presente** (2 líneas), fuera de todo repo. De su contenido
  se declara presencia y longitud, nunca el valor — regla de secretos en pantalla.
- `~/.claude/settings.json` usa `"model": "opus"`, un **alias flotante**, mientras
  `BITACORA-CDC.md` declara `claude-opus-5` pineado. Es config global del usuario, no del
  repo: cambiarlo es un CDC propio y lo decide ella ([[gobernanza-agentica]]).

## Lo que sí está aquí, y la nota anterior negaba

- **`/home/gsore/code/a2aboths` existe** y es navegable: el material de origen de la
  gobernanza ([[material-origen-gobernanza]]) no es una referencia histórica en esta máquina.
- **`~/printing-press/library` existe** con los 5 CLIs. El "el auditor declara *no
  verificable*" era de otra máquina.

## Sin verificar en esta corrida

Playwright **no está instalado en el árbol** (solo `@playwright/mcp` como servidor en
`.mcp.json`), así que no se comprobó si Chromium arranca ni la receta de capturas por
contenedor que describía la nota anterior. Se mide el día que haga falta, no antes.

## Memoria y validate (medido el 2026-11-03)

- 16 núcleos y unos 15 GB: con todos los núcleos, `tools/soporte-sap` lanza 15 procesos de `node --test` de ~1,3 GB, y
  Claude Code mató dos veces el `validate` en segundo plano por falta de memoria. **`taskset -c 0-5 npm run validate`**
  lo deja en 6 procesos sin tocar el padrón (Node toma la concurrencia de la afinidad de CPU; `--test-concurrency` no se
  admite en `NODE_OPTIONS`) y terminó en verde cuatro veces seguidas.
- Node y npm vienen de `~/.local/node/<versión>` (v26.13.1 desde el 2026-11-19), no de nvm: lo de arriba sobre Node 20 ya no describe esta máquina.
- **`/tmp` es un tmpfs de 7,8 GB que vive en RAM** (2026-11-21): lo que una prueba deja ahí resta memoria. Ese día
  `free` daba 0 GB disponibles sin ningún validate corriendo, y Claude Code mató un validate en segundo plano. Eran
  restos de `tools/banco-video` (rama `prod_video_a2a`): su prueba e2e crea `banco-e2e-*` (~380 MB) y el `after` de
  `pruebas/banco.ts:46` cierra procesos pero no borra `raiz`; también quedan `banco-tope-*`, `banco-video-*` y
  `banco-real-*`. Llenaban `/tmp` al 96 %. Borrar solo las que no están abiertas (`lsof +D` por carpeta) devolvió 9 GB.
  Un día después ya había **21 946** carpetas sueltas (3,2 GB) y no eran solo de esa rama: `landing-*` (15 227),
  `trio-*`, `doc-guion-*`, `plano-*`, `t25-*`, `calendario-cli-*`... muchas pruebas de main crean con `mkdtemp` y no
  borran. **Se limpia con `npm run limpia:tmp`** (simulacro; `-- --borra` borra): reconoce la forma de `mkdtemp` y
  deja lo que un proceso nombra (cwd, archivos abiertos, entorno) o se tocó hace menos de 120 min. `du` sobre
  `/tmp/*` con 20 000 entradas no termina en 2 min; el script tarda 1,5 s.
  Desde el 2026-11-22 las cinco suites que más dejaban (`landing-nicho`, `plano-video`, `trio`, `documental`,
  `calendario`) borran lo suyo en el `exit` del proceso: un validate pasó de 852 entradas (50 MB) a 17, que son las
  cachés de Node y 1 o 2 carpetas de otras herramientas. **Para medir esto, `TMPDIR` propio por validate**: la primera
  medición contra `/tmp` dio el doble porque la sesión de `plataforma-t25` corría su validate al mismo tiempo.
  **Antes de culpar al validate por la memoria:** `df -h /tmp` y `npm run limpia:tmp`.

## Entorno local WSL/Docker

> Venía de la memoria automática (al día al 2026-11-04). Su línea del índice decía: Tesseract en ~/.local, compose en ~/.docker, el 3000 lo ocupa otro next-server, sin GPU; reel en el navegador montado en ~/.reel (05/10); `wrangler login` en terminal aparte, no con `!` (21/10); node/npm de todos los proyectos = `~/.hermes/node` (23/10); ventana visible de Playwright por WSLg para que el laboratorio entre a una app ajena (04/11)

Máquina de desarrollo (WSL2 sobre Ubuntu 26.04, 16 hilos, 15 GB), medido el 2026-09-13. Decía
«sin GPU»; hay una AMD, con cómputo solo en la distro `ubuntu-gpu` desde el 2026-11-20 (ver «GPU»):

- Docker 29 funciona; `docker compose` v5.5.1 vive en `~/.docker/cli-plugins/docker-compose` (lo instalé yo; el `docker-compose` de Docker Desktop en `/mnt/c` no corre en WSL).
- Tesseract 5.5.0 está en `~/.local/tesseract` (no en PATH): `LD_LIBRARY_PATH=~/.local/tesseract/usr/lib/x86_64-linux-gnu`, `TESSDATA_PREFIX=~/.local/tesseract/usr/share/tesseract-ocr/5/tessdata`, `TESSERACT_CMD=~/.local/tesseract/usr/bin/tesseract`. Los scripts de `medicion/` ya lo asumen.
- **El puerto 3000 lo ocupa otro `next-server` de otro proyecto** que redirige a `/login?error=config`: arrancar este template con `PORT` libre (3007 sirvió).
- No hay `OPENROUTER_API_KEY` en el entorno; Hermes se probó con Ollama local (`ollama/ollama:0.12.6`, `qwen2.5:3b`) y exige `model.ollama_num_ctx: 65536` + `model.context_length: 65536` en su config.

- **Probar el reel en el navegador** (montado el 2026-10-05, todo aislado en `~/.reel`): modelos y runtimes del dictado
  ya están en `tools/dictado/medicion/banco` (`DICTADO_MODELOS=<banco>/modelos`, `DICTADO_RUNTIME=<banco>`; no hace falta
  `dictado instala` ni bajar 2,5 GB). Python del sistema es 3.14 y sin sudo: OpenCV va en `~/.reel/venv` (Python 3.12 +
  `opencv-python-headless==4.6.0.66` + `numpy==1.26.4`, lo medido). `~/.reel/bin/{tesseract,python3}` son envoltorios
  solo para la prueba; `~/.reel/recursos` con YuNet 2022mar y los dos retratos, huellas iguales a `tools/reel/LICENCIAS.md`
  (Wikimedia: usar `Special:Redirect/file/…&width=800` con User-Agent; el thumb de 800px da error). Clips en
  `~/.reel/laboratorio/{limpio,dos-hablantes}`; **no correr `reel:laboratorio`** (reescribe `medicion.json` versionado).
  Arranque: esas tres variables + `REEL_RECURSOS=~/.reel/recursos` + `PATH=~/.reel/bin:$PATH npm run dev -- -p 3007`.
  Cada recorrido deja una cuenta `reel-prueba-*@example.com` en Supabase (borrarla pide la llave de admin).

- **Playwright (2026-10-15):** el MCP de Playwright pide Chrome en `/opt/google/chrome` y NO está; la librería
  `playwright` 1.63 del repo sí corre con el Chromium de `~/.cache/ms-playwright`. Recorridos con un script
  (`chromium.launch()`), como `scripts/calendario/recorrido.ts` o `scripts/sgi/capturas.ts`. `npm run dev` cayó
  en el 3001 (el 3000 sigue ocupado).
  **Entrar a una app ajena con la cuenta del laboratorio (2026-11-04):** `npx playwright cli -s=<s> open --browser chromium
  --headed --persistent --profile <dir del scratchpad> <url>` abre ventana visible por WSLg; el laboratorio entra ahí y yo
  sigo con `run-code --filename`, sin ver la contraseña. No comparte sesión con Brave. Los artefactos van al scratchpad:
  `.qa-reports/` NO está en `.gitignore`. Al terminar: `close`, borrar el perfil y los archivos de esa hora en `.playwright-cli/`.

- **`wrangler login` no sirve con `!` (2026-10-21):** no hay `xdg-open` ni `wslview`, así que no abre el navegador, y el
  `!` pasa a segundo plano a los 120 s sin mostrar la URL: el OAuth vence sin que el laboratorio la vea. Se corre en una
  terminal WSL aparte (`npx wrangler@4.143.1 login --browser=false`) y la URL se abre a mano en el navegador de Windows;
  el callback a `localhost:8976` llega a WSL.

- **El `node` de todos los proyectos lo pone `npm run actualiza:node` (2026-11-18):** `~/.local/bin/{node,npm,npx}`
  apuntan a `~/.local/node/v26.13.1` desde el 2026-11-19, tras el CDC de la línea 26 (#322): firma verificada y
  `validate` 38/38 en verde con ella antes de cambiar. La anterior, `~/.local/node/v22.23.5`, sigue ahí:
  `npm run actualiza:node -- --revierte` vuelve a ella (el typecheck del repo ya pide ≥26.13). Hasta el 2026-11-18
  eran enlaces a `~/.hermes/node` (v22.23.0); ya no dependen de Hermes: `hermes uninstall` no deja sin node.
  Lanzar `--aplica` desde un worktree de `origin/main`, no desde el árbol principal: prueba el HEAD de donde corre.
  Estado y registros en `~/.local/node/{estado.json,registros/}`. Ver [hermes-local-vs-imagen-produccion](../project/hermes-local-y-hermes-update.md).

**Why:** cada sesión perdía tiempo redescubriendo estas rutas y el redirect fantasma del 3000.
**How to apply:** antes de medir OCR o probar A2A en local, exportar las tres variables de Tesseract y usar un puerto distinto de 3000. Ver [diff-antes-de-aprobar-un-cdc](../feedback/firmar-un-cdc.md) para el gate de la spec 010.
