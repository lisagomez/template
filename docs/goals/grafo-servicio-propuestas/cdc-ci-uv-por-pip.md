# Propuesta de CDC: uv en el CI por pip con el hash del wheel, sin actions de terceros

> **Estado (2026-12-20): sin firmar.** La redactó el agente; la firma la escribe el laboratorio. Al firmar, la entrada
> de abajo se anexa a `.claude/gobernanza/BITACORA-CDC.md` y este archivo se borra en el mismo commit.

---

### 2026-12-20 — CI: uv 0.13.12 por pip con el hash del wheel, sin actions de terceros; reemplaza el cambio del 2026-12-18 que entró a `main` sin entrada — radio: el CI de GitHub (`scripts/lib/ci.mjs` y `.github/workflows/gates.yml`, que se genera de él), rama `ci/uv-por-pip`; sin modelo, prompt, skill, ruteo ni `gates.json`

- **Cambio** (commit `b171b8a0` de la rama `ci/uv-por-pip`):
  1. el trabajo `resto` instala uv 0.13.12 con el pip de la imagen del runner, con el hash del wheel manylinux x86_64
     que publica PyPI (`sha256:b4749…`, subido el 2026-12-01): `--require-hashes`, `--only-binary :all:`,
     `--no-deps`, sin cache y en una carpeta propia (`--target`), que entra al `PATH` del trabajo;
  2. `astral-sh/setup-uv` sale de `ACCIONES` y del workflow;
  3. `.github/workflows/gates.yml` se regenera de la proyección.
- **Por qué**:
  - el commit `0a21e064` (2026-12-18) metió `astral-sh/setup-uv` para que `prueba:grafo` tuviera uv en el CI. Este
    repo solo deja correr `actions/checkout` y `actions/setup-node`, fijadas por SHA, la lista que propuso el CDC del
    2026-10-22. Desde ese commit el workflow no arranca: `startup_failure` en 0 s, con «workflow file issue», en el
    #448, el #449 y el #450. La corrida anterior, sin ese paso, corrió 9 min 27 s y cayó por falta de uv (exit 127);
  - ese commit pedía firmar su entrada antes de fusionar, y el #448 se fusionó el 2026-12-20 sin ella. Esta entrada
    reemplaza ese cambio, no lo ratifica;
  - el laboratorio eligió el 2026-12-20 instalar uv por pip con hash, antes que abrir la lista de actions a una de
    terceros o revertir el paso.
- **Evidencia** (2026-12-20):
  - el paso, sacado tal cual del workflow generado y corrido con `RUNNER_TEMP` y `GITHUB_PATH` de prueba, instala uv
    0.13.12 y deja su carpeta en el `PATH`. Corrió con un Python del sistema que se declara gestionado por el sistema
    (PEP 668), como el del runner: `--target` no lo toca;
  - contraprueba: con una cifra del hash cambiada, pip se niega («THESE PACKAGES DO NOT MATCH THE HASHES») y sale
    con 1;
  - `prueba:grafo` con ese uv primero en el `PATH`: exit 0 en 25 s (196, 26, 12 y 12 pruebas; la parte con Postgres
    real, no medida, como siempre en `--sin-docker`);
  - `verifica:gates` 12/12 con el workflow regenerado;
  - `npm run validate` completo sobre `5e974798`: 44/44 gates activos en verde, 13 inactivos declarados;
  - el CI del #451 (corrida `50634449297`) arrancó y salió en verde: el paso instaló uv 0.13.12 en 2,5 s,
    `prueba:grafo` pasó con 196, 26, 12 y 12 pruebas, `resto` dio 43/43 y los cuatro shards de `tools` también.
- **Lo que cuesta o queda abierto**:
  - el hash es del wheel manylinux x86_64. Si el runner pasa a ARM o pip elige otro wheel, el paso falla cerrado y
    hay que sumar ese hash. Subir uv es cambiar la versión y el hash juntos, en un CDC;
  - nada en el repo sabe qué actions permite GitHub: `verifica:gates` solo compara el workflow con su proyección, y
    por eso este fallo pasó en verde en local. Una guarda que compare cada `uses:` con una lista declarada sería un
    cambio del padrón, con su propio CDC;
  - el #448 en su última versión, el #449 y el #450 no tuvieron CI; sus `validate` locales sí salieron en verde.
- **Gate aplicado**:
  diff visible ☐ (2 archivos: `scripts/lib/ci.mjs` y el workflow que se genera de él)
  regresión ☐ (capa A en el `validate`; para el CI, `verifica:gates` y el paso corrido aquí con su contraprueba)
  aprobación humana ☐
- **Aprobado por**: pendiente
