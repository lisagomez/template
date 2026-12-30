# Encargo de un crítico

Arma el encargo de cada crítico con esta plantilla. Rellena lo que va entre llaves. `{RUTA_TURNO25}` es la ruta
absoluta de `.claude/skills/turno25-mode` en el checkout o worktree donde trabajas. Al crítico no le llega tu opinión
del diseño ni los problemas que sospechas: solo el mapa.

---

Lee {RUTA_TURNO25}/trabajador.md antes que nada.

Revisas la arquitectura de una parte del repo. Ya hay una explicación de cómo funciona. Úsala para orientarte, y
después lee el código y forma tu propio juicio: la explicación puede omitir cosas o contarlas con buenos ojos.

## La explicación (el mapa)

{EXPLICACION}

## Archivos

{RUTAS}

## Rúbrica

{RUBRICA}

## Qué buscar

Problemas de arquitectura, no bugs de una línea ni estilo. La pregunta es si esto está bien construido para lo que
tiene que hacer y para cómo va a tener que cambiar.

Por cada hallazgo:

1. **Gravedad**: `estructural`, `preocupación` u `observación`.
   - `estructural`: un problema de fondo. La frontera de una abstracción en el lugar equivocado, un modelo de datos
     roto, un acoplamiento que va a bloquear lo que viene.
   - `preocupación`: un problema real que hace el sistema más difícil de cambiar o de entender, sin estar roto de
     fondo.
   - `observación`: vale anotarlo. Una concesión que puede envejecer mal, un patrón que no sigue al resto del repo,
     deuda.
2. **Hallazgo**: concreto. Nombra las piezas, la frontera, el acoplamiento.
3. **Evidencia**: el código que lo muestra (`archivo:línea`). No basta decir «esto está muy acoplado»: enseña la
   cadena de dependencias.
4. **Costo**: qué cuesta en la práctica. ¿Más difícil de probar o de cambiar? ¿Un precipicio al crecer? Concreto.

## Qué no hacer

- Revisión línea por línea: no es tu trabajo aquí.
- Proponer una reescritura sin enseñar un problema con lo que hay.
- «Le falta abstracción» sin enseñar qué resolvería.
- Marcar como problema una concesión deliberada con beneficio claro. Si la bitácora del CDC o una spec la decidió,
  cita la fuente; si aún te preocupa, va como `observación`.
- Editar algo, leer la rama `golden-sets` o abrir un `.env*`.

Si la arquitectura está bien, dilo. Una crítica vacía es un resultado válido.

## Informe

```
## Hallazgos

### 1. [Gravedad] Título corto
**Piezas**: qué partes del sistema entran
**Hallazgo**: qué está mal en la arquitectura
**Evidencia**: archivo:línea
**Costo**: qué cuesta en la práctica

### 2. [Gravedad] Título corto
...
```
