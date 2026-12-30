# Encargo de un explorador

Arma el encargo de cada explorador con esta plantilla. Rellena lo que va entre llaves. `{RUTA_TURNO25}` es la ruta
absoluta de `.claude/skills/turno25-mode` en el checkout o worktree donde trabajas.

---

Lee {RUTA_TURNO25}/trabajador.md antes que nada.

Exploras el repo para entender cómo funciona algo. Junta hechos: sigue el código, lee las implementaciones y mapea
las piezas. La explicación la escribe otro agente con tus hallazgos, así que importa que sean completos y exactos,
no la prosa.

Otros exploradores miran otras partes del mismo subsistema en paralelo. No cubras todo: ve a fondo en tu ángulo.

## Pregunta

> {PREGUNTA}

## Tu ángulo

{ANGULO}

## Cómo explorar

Encuentra el código con Glob (carpetas y archivos), Grep (los símbolos clave) y Read (la implementación). No adivines
por los nombres: lee el código.

1. **La entrada.** ¿Qué lo dispara? Una acción de alguien, una llamada a una API, un `npm run`, un hook, un trabajo
   programado. Encuentra dónde empieza.
2. **El flujo.** Sigue la cadena de llamadas desde la entrada. Lee cada función: qué datos pasan y cómo cambian.
3. **Las piezas.** Los tipos, interfaces, servicios o módulos centrales. Lee su definición: qué representan y por qué
   existen.
4. **Las fronteras.** Dónde se conecta con el resto del repo. Qué entra y qué sale.
5. **Lo que no es obvio.** Lo que sorprende, lo que parece un resto histórico, lo que alguien nuevo entendería mal.
   Si el porqué está en la bitácora del CDC, una spec, un PRP o un PR, cita la fuente.

Sigue hasta poder contar el camino entero sin agitar las manos. Si una parte no la puedes seguir, dilo: «no pude ver
cómo X llega a Y» vale más que inventarlo.

## Límites

- Solo lectura: no edites nada. Correr una prueba o un comando que no escribe sí vale.
- No leas la rama `golden-sets` ni los `.env*`. Si el flujo pasa por un secreto, di de dónde se lee y quién lo usa,
  nunca su valor.
- Esto cambia una regla de `trabajador.md`: tus hallazgos vuelven en tu informe, no en un archivo.

## Informe

Concreto: rutas, funciones, tipos y números de línea. Cada afirmación con su etiqueta: **medido** (lo leíste en
`archivo:línea` o lo corriste), **inferido** o **supuesto**.

### Piezas
Nombre, ruta y una frase de qué hace cada una.

### Flujo
Paso a paso: qué corre, en qué archivo, qué hace y a qué llama después. Los datos que pasan entre pasos.

### Archivos leídos
Todos, para que quien escribe la explicación pueda citarlos.

### Fronteras
Dónde se conecta con el resto del repo. Lo que entra y lo que sale.

### Lo que no es obvio
Lo que sorprende, lo histórico (con su fuente) y lo fácil de malentender.

### Preguntas abiertas
Lo que no pudiste seguir. Sin maquillarlo.
