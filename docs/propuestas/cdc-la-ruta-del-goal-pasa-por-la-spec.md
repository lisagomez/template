# Propuesta de CDC: la ruta `/goal` pasa por la spec

Borrador fuera del registro. Al firmarlo, la entrada pasa a `.claude/gobernanza/BITACORA-CDC.md` y este archivo se
borra. La firma es del laboratorio.

Las 15 specs retroactivas (023 a 037) van en la misma rama pero no se aprueban con esta firma: cada una sigue
«pendiente de aprobación del laboratorio», como pide el paso 7 de `/spec-generator`.

### 2026-12-25 — specs: la ruta `/goal` pasa por la spec, y la spec se pone al día al cerrar el trabajo — radio: los skills `goal-compiler`, `spec-generator` y `bucle-agentico` (sus `SKILL.md`, sin tocar ninguna `description`), el gate `verifica:specs` (su bloque 6 y `scripts/lib/goals-con-spec.mjs`) y su `guarda` y `evidencia` en `.claude/gates.json`, rama `specs/goals-con-spec`; sin modelo, ruteo ni gate nuevo

- **Cambio**:
  1. `goal-compiler`: una fase 0 antes de compilar. Si el sistema ya tiene spec en `.claude/specs/`, el goal la
     extiende y lo nuevo del QUÉ entra como enmienda con `/spec-generator`. Si no la tiene, primero `/spec-generator`
     y después el goal. Si no hay QUÉ que fijar, se declara «no aplica» con su motivo. La spec del goal lo declara en
     su cabecera, en una línea `> **Spec**:`, que también entra en la plantilla A y en la fase 4. El post-mortem suma un
     punto (5): la spec se pone al día en el mismo PR.
  2. `spec-generator`:
     - lee también los goals del sistema, y enmienda la spec que ya exista en vez de abrir otra;
     - cuenta el número en el disco (decía «seis ocupados» cuando ya había 22);
     - suma la sección «Cuando un goal o un PRP construye lo que la spec describe»: el estado en una línea de la
       cabecera, una nota fechada donde cambió el QUÉ, «Antes decía» para lo que ya no vale, y cómo es una retroactiva.
  3. `bucle-agentico`, paso 5: pone al día la spec que nombra el PRP.
  4. `verifica:specs`, bloque 6: cada spec de goal de `docs/goals/` declara una spec que existe, o «no aplica» con
     un motivo de al menos 20 caracteres, y `/goal-compiler` sigue mandando a ella. La lógica es pura y trae 13
     siembras que corren en cada pasada. En `gates.json`, la `guarda` y la `evidencia` del gate lo dicen.
- **Va con** (sin cambio de conducta):
  - las 15 specs retroactivas, de la 023 a la 037, pendientes de aprobación;
  - la 002, la 017, la 018 y la 019, al día con lo que construyeron sus goals: notas fechadas, sin tocar requisitos;
  - la línea `> **Spec**:` en las 28 specs de goal. En `optimiza-repo` dice «no aplica», como propuesta: lo decide el
    laboratorio;
  - el README (§ specs) y la nota de memoria `project/protocolo-de-specs.md`, que también se había quedado vieja.
- **Por qué**:
  - la constitución dice «la spec manda» (art. 2), y la ruta `/goal` no pasaba por ella. `/goal-compiler` escribe su
    propio `spec.md` en `docs/goals/` y nunca mandaba a `/spec-generator`;
  - medido el 2026-12-25: de 28 specs de goal, ninguna declaraba la suya y 7 citaban alguna. Había 15 sistemas
    construidos con goals que no tenían spec. La 004 pasó tres meses sin enterarse del servicio del grafo (#448),
    diciendo a la vez «CONSTRUIDA» y «sin autorizar código»;
  - `verifica:specs` miraba la forma de cada spec, no si existía ni si seguía siendo cierta, y al cerrar un trabajo
    ningún paso pedía ponerla al día;
  - el laboratorio pidió el 2026-12-25 «los arreglos necesarios para que siempre se considere la generación de las
    especificaciones conforme a la metodología». Decidió, además, poner al día los goals viejos ahora y que la regla
    alcance también a los goals en curso.
- **Evidencia** (2026-12-25):
  - antes de los arreglos, el bloque 6 dio 26 specs de goal en rojo y el skill sin el paso. Con los arreglos,
    `npm run verifica:specs` da 365/365: 37 specs correlativas, 28 specs de goal con la suya y las 13 siembras cazadas;
  - `npm run regresion` (capa A): 212/212. `verify:gobernanza`: 181/181. `verifica:gates`, `verifica:generados` y
    `proyecta:gates -- --diff`, en verde. `mide:contexto`, dentro de todos los topes; las descripciones de los skills
    no cambiaron;
  - cada spec retroactiva cita su evidencia: los PR que la llevaron a `main` y las suites que se corrieron hoy para
    fecharla;
  - `npm run validate` completo: pendiente.
- **Lo que queda abierto**:
  - las 15 retroactivas esperan la aprobación del laboratorio, con 159 dudas abiertas entre todas;
  - **la regla alcanza a los goals en curso**: seis specs de goal sin subir en la carpeta principal (`animacion-workspace`,
    `cotiza-industrial`, `landing-turno25`, `liberacion`, `plataforma-entregable-documental` y `plataforma-perfiles`)
    pondrán `validate` en rojo allí hasta que declaren su spec. Lo hace quien retome cada goal; aquí no se tocaron;
  - la 005 dice «NO CONSTRUIDA» aunque existen `add-a2a` y `prueba:a2a`; está sin revisar;
  - el aprendizaje no entró en `.claude/rules/aprendizajes-gobernanza.md`: la suma de las reglas está al 100 % de su
    tope (6500). Queda en el gate, en el skill y en la nota de memoria;
  - las specs encontraron cosas que no son de este CDC y piden una decisión del laboratorio:
    - el prompt del redactor de landings y su juego inicial de reglas están en `main` desde el #300 sin CDC en la
      bitácora (031);
    - el vendedor por WhatsApp tiene su C3 y su C4 solo en borrador, y la guarda del canal real se fía de que el host
      termine en `facebook.com`, sin prueba (036);
    - los cuatro CDC del goal `optimiza-tokens` no tienen entrada, y `optimiza-repo.md` dice que dos «entraron» (002);
    - si se borró el token de Hugging Face de la corrida de motores de video (018);
    - el chat del portal del paciente no se presenta como automatizado, como promete su AISIA (027), y Ágora no muestra
      el aviso de que el socio lee el hilo (030);
  - la capa B la decide el laboratorio.
- **Gate aplicado**:
  diff visible ☐ (los tres `SKILL.md`, `verifica-specs.mjs`, `goals-con-spec.mjs` y las dos líneas de `gates.json`)
  regresión ☐ (capa A, las siembras del bloque 6 y el `validate`; la capa B la decide el laboratorio)
  aprobación humana ☐
- **Aprobado por**: pendiente
