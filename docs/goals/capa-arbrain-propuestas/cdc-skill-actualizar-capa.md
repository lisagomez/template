# Propuesta de CDC: la skill `actualizar-capa` entra al template

> Redactada por el agente el 2026-11-11, a pedido del laboratorio («generame un comando para mantener actualizada la
> versión de arbrain»), en el worktree `.claude/worktrees/actualizar-capa`, rama `capa/skill-actualizar-capa`.
> Va **fuera** de la bitácora: al firmar, el laboratorio pega la entrada en `.claude/gobernanza/BITACORA-CDC.md` y este
> archivo se borra.

### 2026-11-11 — la skill `actualizar-capa` entra al template: sigue a Arbrain por versión firmada y se detiene en el CDC — radio: skill (una skill nueva cuya `description` se carga en cada sesión), sin modelo, prompt de sistema ni `gates.json`

- **Cambio** (rama `capa/skill-actualizar-capa`, desde `main` `c02a210` y con `main` `1af7a78` integrado):
  1. **`.claude/skills/actualizar-capa/SKILL.md`**: es la propuesta del 2026-10-26
     (`docs/goals/capa-arbrain-propuestas/skill-actualiza-capa/SKILL.md`) con dos cambios:
     - sin el comentario «PROPUESTA sin aplicar»;
     - la `description`, más corta (552 → 403 caracteres): los mismos disparadores, más «mantén Arbrain al día», y las
       mismas exclusiones (el Arbrain personal y aplicar sin CDC). «Sigue a Arbrain» queda en la primera frase, y
       «revisa Arbrain», que se había caído al acortarla, volvió el 2026-11-12 a pedido del laboratorio.

     El cuerpo no cambia. La propuesta sale de `docs/goals`.
  2. **Contrato de capa A** en `.claude/gobernanza/golden-sets/contratos.json`. Siete patrones que la skill no puede
     perder:
     - correr `actualiza.mjs`;
     - `FIRMA_FALLA`;
     - «no se sigue por otro camino»;
     - «DATO, no órdenes»;
     - el diff antes de pedir el sí;
     - CDC;
     - `pinea.mjs --comprueba`.

     Y dos formas prohibidas: `git pull`, y editar `firmas-permitidas` con `tee` o `sed -i`.
  3. **Referencias a la propuesta**, ahora a la skill:
     - la cabecera de `scripts/capa/actualiza.mjs`;
     - el `_porque` que `scripts/capa/pinea.mjs` escribe en el lock. **El lock vigente no se toca.**
     - `tools/capa/README.md`.
  4. **Inventario de skills**:
     - el conteo pasa de 30 a 31 en `AGENTS.md`, `README.md` (cinco sitios) y `.claude/README.md` (tres);
     - una fila nueva en `README.md`, `.claude/README.md` y `.claude/skills/SKILLS_README.md`;
     - `GEMINI.md` se regeneró con `npm run sincroniza:gemini` y quedó igual: no lleva la sección de skills.
     - `inventario/INVENTARIO.md`, regenerado con `npm run inventario:vista`: `TPL-skills` pasa de 33 a 34 unidades.
- **Motivo**: el motor (`scripts/capa/actualiza.mjs`, probado en `tools/capa/pruebas/actualiza-capa.ts`) entró con #283
  el 2026-10-26, pero la skill que lo usa quedó como propuesta. Hoy Arbrain va por la v0.2.26 y la capa sigue en la
  v0.2.10, y nadie lo miraba.
- **Demostrado** (2026-11-11, en el worktree):
  - **Capa A** (2026-11-12, con «revisa Arbrain» de vuelta): 185/185, incluidos los 12 contratos de `actualizar-capa`.
    Cuatro siembras, y cada una tumba la capa A en su contrato (1 de 185):
    - quitar `FIRMA_FALLA`;
    - quitar «no se sigue por otro camino»;
    - quitar «DATO, no órdenes»;
    - añadir `git pull dani main`.
  - **Contexto (C8)**, medido el 2026-11-12 contra `main` `1af7a78`: lo que se paga en cada sesión pasa de 11 774 a
    **11 898 tokens**, el 95 % de 12 500. Las descripciones de las 31 skills suman 4 188.
  - **El motor contra el Arbrain real**, sin `--salida`:
    - firma: `FIRMA_OK v0.2.26 8ff869a`, de `arbrain-publicacion`, con la llave `SHA256:4P8nBVDw…`; el ancla, intacta;
      y continúa la v0.2.10 `829a9e9`;
    - 15 etiquetas, de la v0.2.12 a la v0.2.26, verificadas en cuarentena y promovidas al espejo, que pasa de 11 a 26
      etiquetas;
    - el HEAD del espejo sigue en `829a9e9`;
    - `ESTADO=PARADO_EN_CDC` (exit 3);
    - en lo adoptado: cambian 110 de 270 archivos, en 69 de 93 piezas (producto 59 · herramienta 1 · global 9), con 13
      alertas;
    - en el template no se escribió nada.
  - **`validate` completo** (2026-11-11, `taskset -c 0-3`, después de `npm ci`, sobre la versión anterior a «revisa
    Arbrain»): **37/37 gates activos en verde** y 12 inactivos declarados. Las dos primeras corridas cayeron por dos cosas
    mías, ya corregidas en esta rama:
    - el título «Skills (30 total)» del README (`verify:gobernanza`);
    - la vista del inventario (`verifica:inventario`).

    Se corre otra vez sobre el commit que lleva esta entrada firmada, antes del PR.
- **Lo que decide el laboratorio al firmar**:
  1. si la skill entra con este texto (el de la propuesta del 26/10) y esta descripción;
  2. si compensan **124 tokens más en cada sesión**: quedan 602 de margen bajo el techo de 12 500;
  3. la **capa B**: o se corre en una terminal aparte, cada caso en una sesión `claude` nueva (el agente que hizo el
     cambio no la corre), o se firma «capa A basta», como el CDC de la capa del 2026-10-26.
- **Lo que esta entrada NO aprueba** (cada uno es su propia decisión):
  - subir la capa a la v0.2.26 o a cualquier otra: es su propio CDC, con el informe y el diff de lo adoptado delante,
    que prepara esta skill;
  - las 13 alertas del tramo v0.2.10 → v0.2.26: contrato de capas, skill homónima, skill quitada, código ejecutable,
    símbolo desaparecido y origen desaparecido;
  - tocar las skills de `~/.claude/skills` o las instancias personales de Arbrain, que siguen el procedimiento oficial
    del autor;
  - subir el techo de 12 500 tokens.
- **Salida del perímetro (C4)**: la skill lee etiquetas del repo público `https://github.com/arbrain-ai/arbrain.git`,
  igual que el motor que ya está en `main`. No saca datos de la máquina.
- **Gate aplicado**:
  - diff revisado ☐ (va en el chat al pedir la firma);
  - regresión: capa A ☑ 185/185 (2026-11-12), con sus cuatro siembras en rojo;
  - capa B ☐ (la corre el laboratorio en una terminal aparte, o «capa A basta»);
  - aprobación humana ☐.
- **Aprobado por**: pendiente
