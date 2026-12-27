# Propuesta de CDC: el modo automático reconoce `lisagomez/template` como repo de confianza

> **Propuesta, no entrada de bitácora.** Se redacta fuera de `.claude/gobernanza/BITACORA-CDC.md` (una entrada sin
> firma tumba `verify:gobernanza`, aprendizaje del 2026-09-20). La firma la escribe el laboratorio. Al firmar, la
> entrada se anexa a la bitácora y este archivo se borra.

---

### 2026-12-27 — el modo automático reconoce `lisagomez/template` como repo de confianza: los agentes suben sus ramas y abren sus PR — radio: configuración del agente (`autoMode.environment` de `~/.claude/settings.json`, nivel usuario: todas las sesiones de esta máquina); sin modelo, skill, ruteo ni `gates.json`

- **Cambio** (en `~/.claude/settings.json`, fuera del repo; respaldo en `~/.claude/backups/settings.json.2026-12-27`):
  1. «Repository visibility»: dice que `lisagomez/template` es público y que todo lo que se sube ahí se lee desde fuera;
  2. «Default / protected branches»: `main` en los dos repos de confianza, ninguno con reglas de rama;
  3. «Source control»: pasa de un repo de confianza a dos, `meeting-copilot` (privado, de otra cuenta) y `lisagomez/template` con
     sus worktrees;
  4. una línea «Trusted repo» nueva para el template: que un agente suba sus ramas y abra y actualice sus PR con `gh` es
     el flujo normal. Como el repo es público, subir secretos, `.env`, credenciales o datos de clientes o personales
     sigue bloqueado. Hacer force-push a `main` o borrarla, reescribir su historia, cambiar la visibilidad, los ajustes o
     las reglas del repo, y fusionar un PR, solo cuando el laboratorio lo pida de forma explícita.
  - Las líneas de `meeting-copilot` y `soft_deny` (`$defaults` y `npx playwright`) no cambian.
- **Por qué**:
  - desde el 2026-10-06 el clasificador del modo automático niega `git push` y `gh pr create` en este repo («Out-of-Place
    Publication»), y cada PR le pide al laboratorio dos o tres pasos con `!` (nota `push-y-pr-van-con-bang`);
  - la causa probable: `autoMode.environment` solo nombraba como repo de confianza `meeting-copilot` (privado, de otra cuenta);
  - hoy las cuatro sesiones `claude` de esta máquina corren con `--dangerously-skip-permissions`, que quita todas las
    paradas, también la de las firmas. Con el template de confianza, el modo automático deja subir y abrir PR y conserva
    las demás paradas;
  - el laboratorio lo pidió el 2026-12-27 como primer paso para que los agentes lleven el ciclo completo de sus PR.
- **Evidencia** (2026-12-27):
  - el diff se le enseñó al laboratorio antes de pedir el sí. El JSON propuesto es válido, y fuera de esas cuatro líneas
    sale idéntico byte a byte;
  - `gh repo view`: `lisagomez/template` es público. `gh api …/rulesets` da `[]` y `…/branches/main/protection` da 404
    («Branch not protected»);
  - `npm run regresion` (capa A) sobre `ceca4b6d`: 212/212. El cambio no toca ningún archivo versionado;
  - **en uso real** (se completa antes de la firma): una sesión nueva en modo automático sube la rama de esta entrada y
    abre su PR sin `!`. Si el clasificador lo niega, la causa supuesta cae y este CDC no se promueve.
- **Lo que queda abierto** (esta entrada NO lo aprueba):
  - la regla de rama en `main` (PR obligatorio y check `veredicto`): hasta que exista, nada en GitHub impide fusionar en
    rojo, y fusionar sigue siendo del laboratorio;
  - el archivo vive fuera del repo: ningún gate lo lee ni avisa si cambia después. La constancia es esta entrada y el
    respaldo;
  - vale para todas las sesiones de esta máquina, en cualquier carpeta;
  - el repo es público y la nota del CI lo daba por privado a propósito: confirmar que debe seguir así;
  - integrar pstack (el estante, una skill `/ciclo-pr` y un gate para las rutas de C1) va en CDC aparte;
  - la capa B la decide el laboratorio.
- **Gate aplicado**: diff visible ☑ · regresión ☑ (capa A; la capa B la decide el laboratorio) · aprobación humana ☐
- **Aprobado por**: pendiente
