# Principios

Adaptados de los 24 principios de pstack (ver `../ORIGEN.md`). Cada uno dice cuándo aplica, qué cambia y, si existe,
su equivalente en la casa. En la respuesta se nombra el que cambió una decisión.

## Núcleo

- **Pereza bien entendida.** Al dimensionar un diff, o con ganas de añadir capas: sesgo a borrar y el cambio más
  chico que resuelve. Casa: KISS y YAGNI.
- **Cimientos primero.** Antes de escribir lógica: los tipos y las estructuras de datos, qué es andamio y qué es la
  feature, y qué comparten los actores concurrentes.
- **Rediseñar desde primeros principios.** Al meter un requisito nuevo en un diseño viejo, diseña como si hubiera
  estado desde el primer día.
- **Atacar la premisa.** Si dos arreglos con la misma premisa fallaron, escribe la premisa y pruébala directo antes
  del tercero.
- **Restar antes de sumar.** Antes de añadir, quita lo muerto y construye sobre la base más simple.
- **Menos carga para el lector.** Ante código difícil de seguir, cuenta las capas y el estado oculto, y colapsa los
  envoltorios de un solo llamador. Casa: archivos de 500 líneas como máximo, funciones de 50.
- **Ir al resultado.** En una migración por fases, converge en la arquitectura final. No conserves estados de
  compatibilidad que se van a tirar.
- **La experiencia primero.** En decisiones de producto, lo que vive la pyme y su cliente le gana a la comodidad de
  implementar. Si el daño cae sobre terceros, va por C4.
- **Agotar el espacio de diseño.** Ante una decisión sin precedente, haz 2 o 3 prototipos que compitan, y después
  elige.
- **Construir la palanca.** En el trabajo no trivial, construye el script, el generador o la siembra que lo hace o
  lo prueba, en vez de hacerlo a mano. Es lo que otro puede volver a correr. Casa: los `npm run …` y las siembras de
  los gates.

## Arquitectura

- **Modelar el dominio.** En la lógica con estado o con muchas ramas, usa una máquina de estados, una tabla o
  registro, un tipo o un reductor, no condicionales sueltos.
- **Disciplina de fronteras.** La validación y los errores van en las fronteras del sistema. Dentro, confía en los
  tipos y deja la lógica pura. Casa: Zod en toda entrada.
- **Disciplina de tipos.** Haz irrepresentables los estados ilegales, marca los primitivos y parsea lo externo en la
  frontera. Casa: nunca `any`.
- **Operaciones idempotentes.** Los comandos o pasos que corren entre caídas y reintentos convergen al mismo estado
  final.
- **Migrar a los llamadores y borrar la API vieja**, en la misma ola.
- **Separar antes de serializar.** Si dos actores pueden escribir lo mismo, quita primero lo compartido. Casa: un
  worktree por sesión, la pila de stash es de todos, un bloque de núcleos por validate.

## Verificación

- **Probar que funciona.** Antes de decir «hecho», comprueba contra el artefacto real, no contra un sustituto ni con
  «compila». Casa: «Demostrar, no citar»; lo documentado y nunca ejecutado es una afirmación.
- **Arreglar la causa raíz.** Arregla en el primer lugar donde el sistema se equivocó. Una guarda es un arreglo solo
  si el estado que atiende es legítimo.
- **Unidades verificables en secuencia.** En el trabajo de varios pasos, haz unidades chicas que terminen en una
  comprobación, cada una verificada antes de la siguiente. Los commits y los PR van en ese orden.
- **Probar la conducta, no la implementación.** La prueba afirma lo que ven quienes usan el código: cae si la
  conducta se rompe y sigue verde si solo cambian las tripas. Casa: una prueba no importa lo que vigila, y lleva su
  contraprueba.
- **Explicar el número.** Antes de medir, y antes de confiar en un número: qué lo limita y si mide lo que crees.
  Casa: preguntar qué mide un gate, no si está verde; un costo sin datos es `null`, no cero.

## Delegación

- **Cuidar la ventana de contexto.** Las salidas grandes, los archivos largos y las lecturas repetidas van a un
  subagente. Al hilo principal, el resumen.
- **No bloquear al laboratorio.** En lo reversible, hazlo, enseña el resultado y deja que corrija. Lo irreversible
  sigue lo que dice «Autonomía» en la skill.

## Meta

- **Codificar la lección en estructura.** Si te descubres escribiendo la misma instrucción por segunda vez,
  conviértela en un lint, un contrato, una prueba o un script. Casa: el auto-blindaje; un control escrito solo en el
  documento no dispara.
