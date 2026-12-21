# Reporte del goal grafo-servicio (2026-12-16)

Spec: `docs/goals/grafo-servicio.md` · grafo: `docs/goals/grafo-servicio-grafo.json` · rama `grafo/servicio-python`
(worktree `.claude/worktrees/grafo-servicio`) · evidencia: `docs/goals/grafo-servicio-evidencia/` · propuestas sin
firmar: `docs/goals/grafo-servicio-propuestas/`.

## Qué existe ahora

El grafo de Hermes vive en `grafo/`, como sistema de la casa. Llegó con su historia: 55 commits de
`hermes-os-a2a@e122f54` y 53 blobs idénticos. Sus pruebas pasaron tal como llegaban (149, 17 y 10). Hoy:

- **Sirve los 19 dominios** de la fuente única en 0.4.0, con el pin `sha256:cfce5b5c…` y 104 reglas.
- **Responde lo mismo que el motor TS**: 1321 casos idénticos, 1305 del pin (las 7 dimensiones) y 16 sintéticos.
  En los 17 dominios de Hermes responde lo mismo que Hermes en `e122f54` (784/784).
- **Postgres propio**: conocimiento y bitácora en esquemas aparte. La bitácora es de solo añadir y está separada por
  vertical; eso lo impone la base, con rol, RLS forzada, un disparador y un dueño sin login.
- **Cuatro caras**: HTTP con OpenAPI, A2A y MCP por vertical, y el CLI impreso. Cada vertical tiene su red interna y
  ningún puerto se publica.
- **Las verticales de Hermes**: la imagen fijada lo consulta por su propio camino MCP.

Documento maestro: `grafo/GRAFO.md`. Decisiones y todos los cambios frente a Hermes: `grafo/docs/decisiones.md`.

**Comando de validación**, declarado al empezar y corrido al final, en verde (`f10-valida-grafo.log`):
`bash grafo/scripts/valida.sh`. Junto a él va `npm run prueba:a2a`.

## La definición de hecho, punto por punto

| # | Qué | Dónde está la evidencia |
|---|---|---|
| 1 | `taskset -c 0-3 npm run validate` y `audita:secretos` tras el commit: 43/43, audita limpio (12062 blobs, 1970 commits) | `f11-validate.log` |
| 2 | Pruebas de Hermes tal como llegan (149, 17, 10) y `git log` con su historia | `f2-llegada.log` |
| 3 | Pin de 19 dominios (`cfce5b5c…`), rehecho igual, seed regenerado idéntico; contrapruebas en rojo | `f3-pin.log`, `f4-seed.log` |
| 4 | Suite del servicio (217 con Postgres real) y cada guarda con su contraprueba en rojo | `f10-valida-grafo.log`, `f12-guardas-y-paridad.log` |
| 5 | Paridad: 0 diferencias no declaradas en los 19 dominios; 4 sabotajes en rojo; 784/784 frente a Hermes | `f4-paridad.log`, `f10` |
| 6 | En vivo: 7 dimensiones (las internas sin fuente), sin regla, sin token, salud, identidad, OpenAPI | `f6-en-vivo.log`, `f9b` |
| 7 | Postgres: sembrado, bitácora reproducible, solo añadir impuesto por la base, resembrar no borra, por vertical, sin BYPASSRLS | `test_postgres`, `f6`, `f9b` |
| 8 | A2A: Agent Card, tarea pública e interna, `failed` con el servicio caído; opacidad; `prueba:a2a` 18/18 | `f6`, `f9b` |
| 9 | Hermes fijado descubre las herramientas; negocio y clientes reciben veredicto; grafo caído: nada con forma de veredicto | `f9-hermes.log`, `f9b` |
| 10 | CLI impreso: `shipcheck` PASS 7/7, `live_api_verification` 10/10, grado A (90/100); la aceptación en vivo de la fase 5 da PASS (94/94); el CLI llama a la API real | `f7-cli.log`, `f7c-cli-shipcheck.log` |
| 11 | Revisor fresco: 22 hallazgos; 20 cerrados con prueba, 2 listados | abajo |
| 12 | Propuestas sin firmar: CDC, AISIA, C3, riesgo y notas | `grafo-servicio-propuestas/` (11) |

## Decisiones y su porqué (lo principal)

- **Importar con historial y conservar la forma de Hermes al llegar**: dos pruebas leen la raíz con `parents[3]`.
  Reestructurar fue el primer paso de la limpieza, aparte y declarado.
- **`CONGELADO.sha256` fuera de la historia importada**: sus 64 hex sin prefijo tumbaban `audita:secretos`, que lee
  toda la historia alcanzable. Entró con `sha256:`, y sus dos lectores lo aceptan.
- **El seed pasa entero**: vocabulario, dominios y `reemplaza`. El gate de procedencia es el contrato (`valida.py`).
- **Un motor espejo del TS**, con el orden `localeCompare` emulado (medido contra Node sobre 3008 claves) y el
  redondeo de importes de `toLocaleString`.
- **La cita por dominio en un solo sitio** (`publica.py`), juzgada por la regla de cada fuente y tachada también dentro
  de razón, banderas y checklist.
- **Ninguna evaluación sin registro**: sin bitácora, el veredicto calculado no se entrega.
- **Un camino por vertical** (red, puente, `grafo-a2a` y token propios): la frontera de radio de daño llega hasta la
  fila de la bitácora.
- **Identificadores del dominio en español**, como el motor TS: renombrarlos rompería la historia importada.

## Qué se limpió y qué se dejó

- **Limpio, con vara medida** (`valida.sh`): ruff (lint y formato), `mypy --strict` sin `Any` explícito en el servicio,
  funciones ≤ 50 líneas y archivos ≤ 500 (medido: 56 archivos, 0 por encima), locks con hashes e imágenes por digest.
- **Se dejó con su porqué**:
  - `Any` explícito en los scripts de siembra, paridad y evidencia, que manejan JSON crudo fuera de línea. Está
    declarado en `pyproject.toml`;
  - el job `revisar-vigencias.py` en forma de script plano, como era el de Hermes;
  - los nombres del dominio en español.

## Revisor fresco (un subagente que no vio mi razonamiento)

Encontró 22 hallazgos, ninguno crítico. Cerrados con su prueba (`grafo/servicio/tests/test_hallazgos.py`, más las
suites de la puerta, el ejecutor y el puente):

1. La puerta reenviaba sin token: siempre daba 401. Ahora lleva el token de una vertical y sin él no arranca; su prueba
   usa un upstream que exige el token.
2. Las rutas de lectura exponían el contenido de los dominios internos. Ahora, de una regla interna solo consta que
   existe.
3. En un ámbito mixto, la fuente de una regla general interna salía en conceptos públicos.
4. Un token no ASCII daba 500. Ahora da 401, con contraprueba contra la puerta anterior.
5. Importes enormes o infinitos. 6. `null` explícito, ahora rechazado como en Zod.
7 y 8. La carga ocurría bajo el cerrojo y no recargaba nunca.
9. Tokens iguales o cortos. 10. El A2A solo separado por red, y sin topes.
11. El migrador era dueño de la bitácora.
12. El README heredado mandaba borrar el volumen.
13. Cambios de campos sin declarar.
14 a 16. Robustez del ejecutor y del puente.
18. DSN vacío. 19. Código muerto. 21. Casos de paridad.

Quedan listados:
- **17**: la cita podría aparecer dentro del título de una regla interna. Se comprobó que el pin no la contiene, pero
  nada lo vigila en la siembra.
- **20**: `strip` y `lower` de Python difieren de los de JS en caracteres raros. Latente; sin casos que lo cubran.
- ~~**22**~~: la clave en el log de Postgres si se activara `log_statement`. **Cerrado el 2026-12-17**: la instalación
  manda el verificador SCRAM, y con `log_statement=all` el log lleva 0 claves (`f14-instalacion-sin-llave-maestra.log`).
  Con el rediseño se cierra también el 11: la llave maestra ya no está en el job de rutina.

## Desviaciones, dichas

- **Dos claves del Postgres de prueba, impresas en la transcripción (incidente, vector abierto).** Al pegar la salida
  literal de las contrapruebas corrí pytest con `--tb=line`. Su introspección mostró el `repr` de un DSN y de
  `Credenciales`, con las contraseñas de `grafo_clientes` y `grafo_negocio`.
  - **Contención:** eran claves al azar de un contenedor efímero, solo en loopback, que ya no existía. No están ni en
    el árbol ni en la historia, y el log se destruyó.
  - **Causa:** el mismo `repr` lo tenían `Credenciales` y `Ajustes`, que son código de producción.
  - **Arreglo:** `secreto.py` y el hook de pytest, con 4 pruebas y sus contrapruebas (commit `8f56c9d6`).
  - **Registrado:** con el visto bueno del laboratorio, la entrada está en `INCIDENTES.md`, como vector abierto. Su
    cierre (caso C2, aprendizaje y gate) son CDC pendientes.
- **Mi script de contrapruebas revirtió un cambio sin commit.** Restaura cada archivo con `git checkout`, y se llevó la
  edición de `ajustes.py`. La reaplique, y ahora el script se niega a sabotear un archivo con cambios pendientes.
- **Puertos publicados por error durante unos 2 minutos.** Un `docker compose --profile grafo up -d --build` sin nombrar
  servicios arrancó también `app` y `caddy` del perfil por defecto en el proyecto de prueba. `caddy` publicó
  `0.0.0.0:80/443` con la app del template y valores de relleno, sin datos reales ni secretos. Los paré y eliminé en
  cuanto lo vi; el grafo nunca se expuso. Corrección: `GRAFO.md` exige nombrar los servicios. Va al post-mortem.
- **El documento maestro se llama `grafo/GRAFO.md`, no `README.md`.** Un `README.md` fuera del alcance del contrato pone
  rojo `revisa:readmes`, y clasificarlo es cambiar la skill. Se siguió el precedente del ERP. Si el laboratorio lo
  prefería como `README.md`, había un CDC propuesto; el 2026-12-17 decidió quedarse con `GRAFO.md`.
- **El CLI salió de su HOLD: `shipcheck` da PASS 7/7, con `live_api_verification` 10/10** (`f7c-cli-shipcheck.log`).
  - **Causa:** el CLI no tenía manifiesto. `generate` cortaba en su puerta `govulncheck` antes de escribirlo, porque la
    plantilla fija Go 1.26.11, con 3 vulnerabilidades de `net/http`. Sin manifiesto, `verify` no persiste su informe y el
    scorecard no lo ve.
  - **Arreglo:** regenerar con `--validate=false` y el `research.json`; fijar `toolchain go1.26.12`; correr las mismas
    puertas a mano (`govulncheck@v1.3.0` limpio), y conservar los tres arreglos a mano.
  - **Corrección de un error mío:** en `f7b` atribuí el HOLD a un fallo de la v4.28.0 de la imprenta. La que corre es la
    v4.31.1, y su scorecard sí lee el informe de `verify`. `f7b` queda como registro, con la corrección arriba.
- **La conversación con un modelo real: «no medido», por decisión del laboratorio (2026-12-17).** No cuenta como
  pasado. Antes de producción hace falta una corrida con modelo real y el grafo caído: el incidente del 2026-07-09 fue
  un modelo que leyó un error como respuesta. El camino MCP de Hermes sí se recorrió con su propio
  código.
  - **Medido el 2026-12-20** (`f18-modelo-real.md`). Con las instrucciones de la vertical de negocio, ninguna de 9
    respuestas con el grafo caído dio veredicto (sin ellas, 5 de 9): VERDE con reservas. Con el grafo arriba, 2 de 3 se
    quedaron sin respuesta porque esas instrucciones consultan por REST: ROJO. Veredictos del laboratorio.

## Lo que podría estar mal

- **El incidente del 2026-07-09 es de conducta del modelo.** Aquí está demostrado que la vertical recibe un error sin
  forma de veredicto. Qué hace un modelo real con ese error sigue sin medir. (Medido el 2026-12-20, `f18-modelo-real.md`:
  sin las instrucciones de la vertical, inventa; con ellas, no. Un modelo, nueve respuestas.)
- **Dos identidades vivas**: la de este servicio y la de Hermes. Lo que las compare tiene que saber cuál espera de cada
  una (`grafo/docs/identidad.md`).
- **La bitácora guarda la pregunta entera.** Con datos reales, la AISIA tiene que decidir qué se enmascara, sabiendo que
  lo enmascarado ya no se reproduce.
- **Sin respaldo de la bitácora**: RPO y RTO desconocidos hasta cerrar el GATE 3.
- **El conocimiento recarga cada 300 s**: tras resembrar, hay hasta 5 minutos de identidad vieja.
- **La paridad cubre lo que generan sus casos.** Una dimensión nueva sin reglas vivas a la fecha del corpus pasaría en
  verde por vacío: ya pasó con SAP, y por eso el informe cuenta veredictos por dimensión.
- **Los topes por pregunta** (100 conceptos y 2000 caracteres) son míos, no medidos contra el uso real.

## Lo que espera firma

Está en `docs/goals/grafo-servicio-propuestas/indice.md`:
- 5 CDC:
  - el pin: redactado, simulado y listo para firmar;
  - el CLI: aplicado sin skill y con `evalua` en dry-run por defecto (decisiones del laboratorio del 2026-12-16), y
    listo para firmar;
  - los gates del grafo, separados del pin: falta decidir cuáles;
  - las herramientas de las verticales;
  - la rama de `AGENTS.md`;
- ~~el CDC opcional del documento maestro~~: el laboratorio se quedó con `GRAFO.md` (2026-12-17);
- la AISIA de la bitácora con su asiento de respaldo;
- el C3 de las superficies: sus tres decisiones las tomó el laboratorio el 2026-12-17 (cualquier vertical pregunta por
  los dominios internos, las lecturas siguen abiertas en la red, y la puerta se prepara con el token de negocio, sin
  publicarse). Se firma dentro de la AISIA de la bitácora, como el del borde de Cloudflare;
- ~~la propuesta de riesgo del job de migración~~: rediseñada el 2026-12-17, por decisión del laboratorio. La llave
  maestra solo está en la instalación, que se corre a mano, y las claves viajan como verificador SCRAM. Cierra los
  hallazgos 11 y 22 del revisor;
- la nota de la constitución, decidida el 2026-12-17 como la misma excepción del ERP, con su línea «Firmada por».
  La de identidad para Hermes pasó a `grafo/docs/identidad.md` como referencia: las dos verticales de Hermes corren
  desde este repo (`hermes-negocio` y `hermes`) y consultan este grafo;
- el cierre del incidente de las claves de prueba (ya registrado en `INCIDENTES.md`, abierto): su caso C2, su
  aprendizaje y su gate.

## El grafo, actualizado

`docs/goals/grafo-servicio-grafo.json` queda con su estado y evidencia en cada nodo y lazo, y con el campo
`postMortem`.
- Ningún nodo ni lazo queda en ámbar: `cli` y `L-grado` cerraron con la aceptación en vivo.
- `L-validate` en morado: 43/43 sobre el commit `ca1c6bfe` (`f11-validate.log`).

## Post-mortem

Cada fricción, el elemento del grafo al que apunta y la regla que deja:

1. **Arista `hermes-grafo → importado`.** «Tal como llegan» y `audita:secretos` chocaban por un archivo de huellas. La
   predicción del spec acertó. **Regla**: antes de mezclar una historia importada, correr el patrón de hex sin prefijo
   sobre los blobs filtrados (`git rev-list --objects`).
2. **Lazo `L-paridad`.** El generador heredado nunca ejercía SAP (régimen ECC/S4HANA, reglas posteriores a la fecha del
   corpus): verde por vacío. **Regla**: la paridad reporta motivos y veredictos por dimensión, y casos con fecha viva y
   cada régimen.
3. **Arista `servicio → gate`.** El upstream falso de la puerta no exigía token, así que la puerta «pasaba» sin poder
   evaluar nada. Es la lección de la memoria («una prueba no importa lo que vigila»). **Regla**: un doble de un servicio
   exige el mismo contrato de entrada que el real.
4. **Nodo `e2e`.** Un `up` sin servicios arrancó el perfil por defecto con puertos públicos. **Regla**: nombrar siempre
   los servicios de un perfil (escrito en `GRAFO.md`); candidato a guarda en `configura:deploy`.
5. **Nodo `reporte` (documentación).** El auditor de README y un sistema de la casa: el precedente del ERP resuelve el
   nombre, y el contrato decide si se clasifica.
6. **Nodo `cli`.** La imprenta exige `servers` en el OpenAPI y un `research.json`. Su plantilla fija Go 1.26.11, y su
   puerta `govulncheck` corta `generate` sin escribir el manifiesto: sin él, `live_api_verification` nunca se puntúa.
   **Regla**: el servicio publica `servers` desde el primer día; un CLI impreso se da por bueno solo si tiene
   `.printing-press.json` y `shipcheck` da PASS sin HOLD. Y antes de citar código de una herramienta, `go version -m`
   del binario que corre.

7. **Lazo de evidencia (pegar salidas literales).** La introspección de una aserción que cae imprime el `repr` de cada
   subexpresión, y un DSN con contraseña salió en claro. **Regla**: un secreto vive en un tipo que no se imprime
   (`Secreto`), y una salida se escanea antes de pegarla. Lo mismo para una herramienta que restaura con
   `git checkout`: antes, comprobar que el archivo no tiene cambios sin commit.

**Intocable** (funcionó y no se toca):
- la paridad con sabotajes que tienen que salir en rojo;
- el Postgres real y efímero en las pruebas, con contenedor detenido a mitad de sesión;
- la evidencia tomada desde dentro de la red, sin publicar puertos;
- recorrer el camino MCP del propio Hermes sin modelo;
- el revisor fresco con el código y sin el razonamiento.

## Cómo levantarlo

```bash
docker compose --profile grafo up -d grafo-db grafo-migra grafo grafo-a2a-negocio grafo-a2a-clientes \
  puente-grafo-negocio puente-grafo-clientes
```

Antes, los secretos van en `.env`: `GRAFO_PG_*`, `GRAFO_TOKEN_NEGOCIO` y `GRAFO_TOKEN_CLIENTES`. El detalle está en
`grafo/GRAFO.md`.
