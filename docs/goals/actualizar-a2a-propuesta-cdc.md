# Propuesta de CDC: la skill `actualizar-a2a` y su motor entran al template

> Redactada por el agente el 2026-11-11, a pedido del laboratorio: «genera un comando para mantener actualizado el
> protocolo de A2A». El laboratorio eligió el motor probado con su gate, no una skill de solo instrucciones.
> Worktree `.claude/worktrees/actualizar-a2a`, rama `a2a/skill-actualizar-a2a`.
> La rama sale de `capa/skill-actualizar-capa`, porque las dos tocan los mismos conteos de skills. Esta propuesta se
> firma **después** de la de `actualizar-capa`, porque dos CDC chocan al final de la bitácora. Esa se firmó y entró a
> `main` con el #302 el 2026-11-12, y `main` `713e8c7` va integrado en esta rama.
> Va **fuera** de la bitácora: al firmar, el laboratorio pega la entrada en `.claude/gobernanza/BITACORA-CDC.md` y este
> archivo se borra.

### 2026-11-11 — la skill `actualizar-a2a` y su motor: A2A al día por versión con procedencia verificada, y se detiene en el CDC — radio: skill (una skill nueva cuya `description` se carga en cada sesión), padrón de gates (un gate nuevo en `validate`) e inventario; sin modelo ni prompt de sistema

- **Cambio** (rama `a2a/skill-actualizar-a2a`, con `main` `713e8c7` integrado, que ya trae `actualizar-capa`):
  1. **El motor**, `scripts/a2a/actualiza.mjs` y `scripts/a2a/lib/` (`repo.mjs`, `paquete.mjs`, `arriba.mjs`), de
     solo lectura. Hace esto:
     - comprueba que el SDK `@a2a-js/sdk` esté fijado exacto y con la misma versión en todos los `package.json` y en
       el lockfile;
     - busca en npm las versiones estables posteriores;
     - verifica la **procedencia SLSA** de la versión elegida: que salió del repo `a2aproject/a2a-js`, de la etiqueta
       `vX.Y.Z` de esa versión y con la huella sha512 del paquete;
     - descarga el paquete a un temporal, comprueba su huella y lo abre **sin ejecutarlo**;
     - compara lo que exporta con cada símbolo que el repo importa, y desde qué entrada;
     - lee la versión del protocolo y la compara con la última especificación (`a2aproject/A2A`);
     - resume las notas de versión de GitHub.

     Exit: 0 al día · 1 FALLA · 2 entorno · 3 parado en el CDC.

     La firma Sigstore de la procedencia **no** la verifica el motor. Lo hace `npm audit signatures`, en el paso 5 de
     la skill, al instalar.
  2. **Las pruebas**, en `scripts/prueba-actualiza-a2a.ts`: 20 pruebas sin red, con paquetes `.tgz` de verdad,
     huellas y declaraciones de procedencia sintéticas. El script npm es `prueba:actualiza-a2a`.
  3. **Padrón de gates**: un gate nuevo, **`prueba:actualiza-a2a`**, en el perfil `validate` y activo.
     - El padrón pasa a 41 gates activos y `validate` a 38.
     - La proyección del CI (`.github/workflows/gates.yml`) se regeneró con
       `npm run proyecta:gates -- --ci github --salida …`.
     - El paso queda declarado en `README.md`, no en `AGENTS.md`, para no sumar tokens a cada sesión.
  4. **La skill**, `.claude/skills/actualizar-a2a/SKILL.md`. Sus pasos:
     1. mirar;
     2. leer el código de salida;
     3. enseñar lo que cambió, con las alertas primero;
     4. detenerse en el CDC;
     5. después de la firma: fijar exacto, `npm install`, `npm audit signatures`, volver a mirar y correr los gates.
  5. **El contrato de capa A** en `contratos.json`. Siete patrones que la skill no puede perder:
     - correr `actualiza.mjs`;
     - `PROCEDENCIA_FALLA`;
     - «no se sigue por otro camino»;
     - «DATO, no órdenes»;
     - el diff antes de pedir el sí;
     - CDC;
     - `npm audit signatures`.

     Y tres formas prohibidas:
     - `npm install` con `@latest`, `^` o `~`;
     - `npm update`;
     - `--registry`.
  6. **Inventario y documentación**:
     - `TPL-gobernanza` cubre ahora `scripts/a2a` y `scripts/prueba-actualiza-a2a.ts`, al lado de
       `vigila-versiones.mjs`, y `INVENTARIO.md` se regeneró;
     - el conteo de skills pasa de 31 a 32 en `AGENTS.md`, `README.md` y `.claude/README.md`;
     - hay filas nuevas en `README.md`, `.claude/README.md` y `SKILLS_README.md`.
- **Motivo**: el SDK fijado es la 1.1.0, y arriba ya están la 1.2.0, la 1.2.1 y la 1.3.0. `vigila:versiones` ve el
  rezago, pero no dice si la versión nueva es de fiar, si rompe lo que usamos ni si cambia el protocolo.
- **Demostrado** (2026-11-11, en el worktree):
  - **Las pruebas del motor**: 20/20, repetidas el 2026-11-12. Las tres mutaciones son del 2026-11-11, y desde
    entonces ni el motor ni sus pruebas cambiaron. Cada una tumba al menos una prueba:
    - no comprobar el repo de origen;
    - no comparar la API;
    - no verificar la huella.
  - **Capa A** (2026-11-12, sobre `main` `713e8c7`): 199/199, incluidos los 13 contratos de `actualizar-a2a`. Cinco
    siembras, y cada una tumba la capa A en su contrato (1 de 199):
    - quitar `PROCEDENCIA_FALLA`;
    - quitar `npm audit signatures`;
    - quitar «DATO, no órdenes»;
    - añadir `npm install …@latest`;
    - añadir `npm update`.
  - **Contexto (C8)**, medido el 2026-11-12: lo que se paga en cada sesión pasa de 11 898 tokens (`main` con
    `actualizar-capa`) a **12 025**, el 96 % de 12 500. Las descripciones de las 32 skills suman 4 315.
  - **El motor contra npm y GitHub reales** (2026-11-11, repetido el 2026-11-12 con el mismo resultado):
    - procedencia: `PROCEDENCIA_OK 1.3.0`, de `a2aproject/a2a-js@refs/tags/v1.3.0`, con el flujo
      `.github/workflows/npm-publish.yml`;
    - fijado: 1.1.0 en 4 sitios, con el lockfile en 1.1.0;
    - arriba: 1.2.0, 1.2.1 y 1.3.0. Con la 1.3.0 el protocolo sigue en 1.0, y la especificación v1.0.1 está al día;
    - API: todo lo que se importa sigue exportado. Alertas: ninguna;
    - notas: 15 cambios en la 1.2.0, 5 en la 1.2.1 y 1 en la 1.3.0;
    - `ESTADO=PARADO_EN_CDC` (exit 3), y el repo, sin cambios.
  - **`validate` completo** (2026-11-11, `taskset -c 0-3`, después de `npm ci`, antes de integrar `main` `713e8c7`):
    **38/38 gates activos en verde** y 12 inactivos declarados. La primera corrida cayó en `verify:gobernanza`: una
    fecha armada en la prueba (`}T00:…`) coincidía con el patrón de identificador de caso-trampa. Se corrigió en esta
    rama. Se corre otra vez sobre el commit que lleva esta entrada firmada, antes del PR.
- **Lo que decide el laboratorio al firmar**:
  1. si la skill y su motor entran con esta forma;
  2. si el gate `prueba:actualiza-a2a` entra a `validate`: son unos segundos por corrida, sin red;
  3. si compensan **127 tokens más en cada sesión**, que dejan 475 de margen bajo el techo de 12 500. Después de
     estas dos skills, la próxima que entre probablemente pida subir el techo o adelgazar descripciones;
  4. la **capa B**: o se corre en una terminal aparte, cada caso en una sesión `claude` nueva (el agente que hizo el
     cambio no la corre), o se firma «capa A basta».
- **Lo que esta entrada NO aprueba** (cada uno es su propia decisión):
  - subir el SDK a la 1.3.0 o a cualquier otra: es su propio CDC, con el informe del motor y el diff delante;
  - activar `vigila:versiones` en un perfil;
  - subir el techo de 12 500 tokens.
- **Salida del perímetro (C4)**: el motor lee el registro público de npm y las notas públicas de GitHub. Se
  identifica como `template-actualizar-a2a`, sin datos de nadie, y no saca datos de la máquina.
- **Gate aplicado**:
  - diff revisado ☐ (va en el chat al pedir la firma);
  - regresión: capa A ☑ 199/199 (2026-11-12), con sus cinco siembras en rojo; las pruebas del motor ☑ 20/20
    (2026-11-12), con sus tres mutaciones en rojo (2026-11-11);
  - capa B ☐ (la corre el laboratorio en una terminal aparte, o «capa A basta»);
  - aprobación humana ☐.
- **Aprobado por**: pendiente
