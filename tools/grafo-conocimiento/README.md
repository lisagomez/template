# @tu-scope/grafo-conocimiento

Motor de reglas de la **spec 004**: responde una pregunta con un veredicto acotado,
`categoría (keywords + exclusiones) → regla → veredicto`, calculado **siempre** por un motor
determinista. Cuando no hay regla, lo dice con una forma que no se puede confundir con una
respuesta.

## Qué hace

- Responde «¿esto está permitido?» (o deducible, o procedente) con un veredicto calculado por un motor determinista
  sobre reglas con fuente, y cita la fuente cuando el dominio es público.
- Sin regla, en conflicto, sobre el tope o con la categoría en duda, **no da veredicto**, y lo dice con una forma que no
  se confunde con una respuesta.
- Entiende la pregunta en lenguaje natural con un modelo que el proyecto inyecta y que solo estructura, o sin modelo,
  por las keywords de las reglas.
- Valida el conocimiento antes de usarlo y da el gate de siembra (`./gate`).

### Qué no hace

- No deja que el modelo dé el veredicto: el parser solo estructura y su esquema no tiene campo de veredicto.
- No trae las reglas: vienen de `@tu-scope/conocimiento`, la fuente única.
- No trae modelo ni proveedor: se inyectan, con el nivel de `routing-modelos.json` y el gasto en la contabilidad del
  proyecto.

## Casos de uso

- **Un proyecto que responde con reglas citadas**: «¿Puedo repartir paquetes con un dron?» en MX, régimen GENERAL, da
  el veredicto de la regla o un fallo tipado (`sin_regla`, `conflicto`, `tope_excedido`).
- **Una app con chat**: la pregunta pasa por `responde` con el modelo del proyecto; si el parser cae, sale
  `parser_no_disponible`, que no se redacta como «no hay regla».
- **Sin gastar en modelo**: `estructuradorSinModelo` responde las preguntas que usan el vocabulario de las reglas, de
  forma determinista y gratuita.
- **Fuera de lo legal**: una política de devoluciones (ejemplo ficticio, `ejemplos/politica-devoluciones.json`).
- **El laboratorio al sembrar**: el gate de siembra rechaza una versión que borra o edita una regla en su sitio sin
  firma.

## Requerimientos de infraestructura

- **Runtime**: Node `>=22.18` (`engines`).
- **Dependencias del sistema**: `zod` (`^4.4.3`, en `dependencies`). Para `./lenguaje`, el SDK `ai` y el modelo los
  trae el proyecto. Regenerar la paridad pide un clon de Hermes.
- **CPU, GPU y memoria**: no medido. Tampoco está medida la precisión del parser con un modelo real.
- **Servicios externos**: ninguno para el motor. Para `./lenguaje`, el proveedor del modelo que inyecte el proyecto.
- **Variables de entorno**: ninguna.
- **Almacenamiento**: ninguno: recibe el conocimiento y devuelve el resultado.
- **Salida del perímetro (C4)**: el motor no sale a la red. Con `./lenguaje`, el texto de la pregunta va al modelo que
  el proyecto inyecte: es decisión C4 del proyecto. Sin modelo, nada sale.

## Estado

> **Estado: construido (PRP-005, las 9 fases, 2026-09-27).** Contrato, selección de dominios, motor en paridad
> con el de Hermes, gate de siembra (`./gate`), capa de lenguaje natural (`./lenguaje`), empaquetado y aviso de
> versión. **Qué puede fallar en producción**: la «Autocrítica (TAR-15)» de
> `.claude/PRPs/PRP-005-grafo-de-conocimiento-al-golden-path.md`. El primer punto sigue abierto: el parser con un modelo
> real no está medido.

## Uso

```ts
import conocimiento from '@tu-scope/conocimiento'
import { evaluaSeguro, seleccionaDominios, validaConocimiento } from '@tu-scope/grafo-conocimiento'

const mio = seleccionaDominios(validaConocimiento(conocimiento).conocimiento!, ['mx-drones-de-reparto'])
const r = evaluaSeguro(mio, {
  contexto: { jurisdiccion: 'MX', dimension: 'regulatorio', regimen: 'GENERAL', fecha: '2026-09-27' },
  conceptos: [{ descripcion: 'reparto de paquetes con dron' }],
})
// r.conceptos[0].motivo: 'regla' | 'sin_regla' | 'conflicto' | 'tope_excedido'. Solo 'regla' trae veredicto.
// Si el conocimiento o la pregunta no tienen forma: { tipo, detalle }, que no admite veredicto.
```

## El motor (`src/motor.ts`)

Es el port del motor de Hermes (`evaluador.py`, corte `97d9f9e`): clasificación por la keyword
más larga, sin acentos y con frontera de palabra; exclusiones; vigencia a la **fecha del hecho**;
regla rectora; conflicto; tope. Lo que decide distinto, a propósito y declarado:

- **fail-safe tipado**: sin regla, en conflicto o sobre el tope, `veredicto: null`;
- **empates por clave**, no por el orden de llegada;
- **régimen obligatorio**;
- **`fecha_supuesta`** cuando el hecho no trae fecha.

**Paridad**: sobre la fuente única da las mismas respuestas que el motor de Hermes en los 782
casos del corpus, salvo las 12 firmadas en `@tu-scope/conocimiento` 0.2.0.

## La capa de lenguaje natural (`./lenguaje`)

```ts
import { generateObject } from 'ai'                 // lo trae el proyecto, no este paquete
import { responde } from '@tu-scope/grafo-conocimiento/lenguaje'

const r = await responde('¿Puedo repartir paquetes con un dron?', {
  conocimiento: mio, jurisdiccion: 'MX', regimen: 'GENERAL',
  // El modelo se inyecta: nivel según routing-modelos.json, y el gasto a tu contabilidad.
  estructurador: async ({ instrucciones, texto, esquema }) =>
    (await generateObject({ model, schema: esquema, system: instrucciones, prompt: texto })).object,
})
// r.tipo === 'resultado' → r.texto: la respuesta redactada · r.tipo === 'fallo' → r.texto: por qué no hay respuesta
```

- **El parser solo estructura**: su salida es un esquema estricto **sin campo de veredicto**, y la
  categoría sale de una lista cerrada. Cada `descripcion` tiene que ser un fragmento literal de la
  pregunta, y el motor contrasta la categoría con sus keywords y exclusiones. Si no cuadran:
  `clasificacion_dudosa`, sin veredicto.
- **Parser caído** (error, tiempo o salida sin forma) es `parser_no_disponible`, que no se redacta como
  «no hay regla».
- **El redactor es determinista.** Cita la fuente solo si el dominio es `publica`. En uno `interna` no
  dice de qué regla ni de qué fuente sale, **pero muestra los requisitos y banderas del autor tal cual**:
  no escribas en ellos la fuente.
- **No medido**: la precisión del parser con un modelo real.
- **Sin modelo**: `estructuradorSinModelo(conocimiento, 'MX')` estructura por keywords, de forma determinista y
  gratuita. Entiende oraciones que usan el vocabulario de las reglas; una paráfrasis da «no hay información
  suficiente». Pruébalo: `node ejemplos/pregunta.mjs "¿Puedo devolver unos zapatos?"`.
- **Ejemplo no legal**: `ejemplos/politica-devoluciones.json`, ficticio. Una dimensión puede declarar sus `frases`
  («procede la devolución»), así que el redactor tampoco queda atado a lo legal.

## El contrato (`src/contrato.ts`, `src/valida.ts`)

Los nombres de campo son los del seed de `hermes-os-a2a` a propósito: este paquete será la fuente
única de la que Hermes lea después. Lo que se **añade** es lo que decidió la Fase 0:

| Decisión | En el contrato |
|---|---|
| Vocabulario por dimensión (RF-1) | `Dimension.vocabulario`; un veredicto ajeno no siembra |
| Cita por dominio (RF-5) | `Dominio.cita`: `publica` cita la fuente, `interna` no |
| Solo se añade (RF-14) | sin `_bajas`: se retira cerrando `vigente_hasta`, y un significado nuevo declara `reemplaza` |
| Fail-safe tipado (RF-6) | `ConceptoEvaluado.motivo`; `sin_regla` ⇔ `veredicto: null` |
| Fecha del hecho (RF-13) | `Resultado.contexto.fecha_supuesta` cuando el hecho no la trae |
| Sin veredicto no hay respuesta | `FalloSinVeredicto`: no admite nada con forma de veredicto |

`validaConocimiento(x)` devuelve **problemas tipados** en vez de lanzar: esquema, bajas por
borrado, referencias rotas, veredictos fuera de vocabulario, reemplazos abiertos, **conflictos de
veredicto con vigencias solapadas**, keywords repetidas, cifras sin verificar y categorías sin
dominio.

## La paridad con Hermes (`pruebas/paridad/`)

| Archivo | Qué es |
|---|---|
| `corpus.json` | 782 casos con la salida **exacta** del motor Python de Hermes en el corte `97d9f9e` (compactada sin pérdida: 2,98 MB → 387 KB) |
| `validacion-seed.json` | lo que este contrato dice del seed de ese corte |
| `divergencias.json` | lo que Hermes hace distinto de la Fase 0, declarado con su porqué |

La prueba exige que la validación del seed dé **exactamente** las divergencias declaradas.

Para regenerarlo hace falta un clon de Hermes. Lee motor y seed con `git show` del commit
pineado, comprueba sus sha256, y es determinista:

```bash
npm run paridad:genera -- --hermes ~/code/hermes-os-a2a
```

## Pruebas

```bash
npm run prueba      # contrato (fixtures sintéticos) + integridad del corpus
```

## Lo que decía el árbol de decisión de `AGENTS.md`

Trasladado de la rama de `AGENTS.md` con el CDC «contexto fijo» del goal `optimiza-repo` (2026-11-24), texto
original. Lo que obliga sigue inline en esa rama, que entra en cada sesión; aquí queda además el detalle que solo
describe, que se lee al usar la herramienta y ya no se paga en el prefijo de todas.

```
    ├── "¿Esto esta permitido?" / "¿es deducible?" / "responder con reglas citadas"
    |   "motor de reglas" / "grafo de conocimiento" / "sembrar una regla" / "regulatorio"
    |       → Herramienta YA CONSTRUIDA: `tools/grafo-conocimiento/` (motor) + `tools/conocimiento/`
    |         (la FUENTE UNICA de las reglas, por dominio). El proyecto registra sus dominios
    |         (`seleccionaDominios`) y FIJA la version exacta: `vigila:versiones` avisa, no mueve
    |         El veredicto lo da SIEMPRE el motor determinista; el LLM solo estructura (RF-4) y se
    |         INYECTA. Sin regla, en conflicto o con la categoria en duda: sin veredicto. Una
    |         certeza inventada dana a terceros: NO es firmable (limite de C5)
    |         Sembrar: SOLO en `tools/conocimiento` (dominio + version + CAMBIOS + `npm run registra`);
    |         el gate rechaza borrar o editar en su sitio sin firma. Hermes esta CONGELADO: alla
    |         no se siembra. Lo que cambia un veredicto va firmado por el laboratorio
    |         Que hace: `.claude/specs/004-grafo-de-conocimiento/` · PRP-005 · `docs/SDD-grafo-hermes-a-template.md`
```

Todo lo del grafo (este paquete, el servicio `grafo/`, la historia y lo firmado) se encuentra desde `grafo/GRAFO.md`,
en «Todo lo del grafo, desde aquí».
