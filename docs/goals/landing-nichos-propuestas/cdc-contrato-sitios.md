# Propuesta de CDC: el contrato «product first» de los README alcanza a los sitios (`sitios/*`)

> **Estado (2026-12-21): sin firmar.** La redactó el agente; la firma la escribe el laboratorio. Al firmar, la entrada
> de abajo se anexa a `.claude/gobernanza/BITACORA-CDC.md` y este archivo se borra en el mismo commit.

---

### 2026-12-21 — readme: el contrato «product first» alcanza a los sitios estáticos (`sitios/*`) — radio: el skill `readme` (`.claude/skills/readme/contrato.json`) y lo que audita el gate `revisa:readmes`

- **Cambio** (commit `e3ca3a3f`):
  1. `contrato.json`: `alcance` suma `sitios/*/README.md` y `carpetasDeProducto` suma `sitios/*`. Un sitio sin README
     sale en la lista de pendientes, como una herramienta o una app;
  2. `sitios/turno25/README.md` (antes `LEEME.md`) sigue el contrato: «Qué hace» (con «Qué no hace»), «Casos de uso»
     y los siete rubros de «Requerimientos de infraestructura». Después va lo de antes: la plantilla y los mensajes,
     el candado, las pruebas y el despliegue.

  No cambian `SKILL.md` ni su `description` (la que entra en cada sesión): el alcance se declara en el contrato, que es
  lo que leen el skill y el auditor.
- **Por qué**: el 2026-12-21 el laboratorio pidió que el sitio lleve `README.md`, «para que mantenga el estándar».
  Fuera del alcance, el auditor lo marca «sin clasificar» y pone el `validate` en rojo. Excluirlo con un motivo
  también lo callaría, pero lo dejaría fuera del estándar. `sitios/` entró al repo con `TPL-landing-turno25` (#458).
- **Evidencia** (2026-12-21):
  - `npm run revisa:readmes -- sitios/turno25/README.md`: conforme; el repo entero, 49 en alcance y 49 conformes (antes 48), 13 excluidos, 22 sin README (pendientes), 0 sin clasificar;
  - `npm run revisa:readmes -- --prueba`: 8 de 8 siembras cazadas;
  - `npm run regresion` (capa A): 212/212 en verde;
  - `npm run validate` completo sobre `88bd5ab4` (la rama con el cambio y esta propuesta): 44/44 gates activos en
    verde, 13 inactivos declarados.
- **Lo que queda abierto**:
  - la `description` del skill sigue nombrando solo `tools/*` y `src/features/*`. Cambiarla mueve el prefijo que se
    paga en cada sesión (`mide:contexto` está al 99 % del total), así que es otro CDC, si hace falta;
  - la capa B la decide el laboratorio.
- **Gate aplicado**:
  diff visible ☐ (`contrato.json`, dos líneas; el README del sitio)
  regresión ☐ (capa A y `revisa:readmes -- --prueba`; la capa B la decide el laboratorio)
  aprobación humana ☐
- **Aprobado por**: pendiente
