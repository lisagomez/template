# Feature

**El diseño es tuyo.** El código se delega y tú sigues al frente.

1. Elige la ruta según `AGENTS.md`. Si no se sabe QUÉ construir, `/spec-generator`. Con el QUÉ claro y varias
   fases, `/prp` y, aprobado, `/bucle-agentico`. Un cambio chico y obvio se hace aquí mismo. Si el árbol de decisión
   nombra una herramienta ya construida, se usa antes de escribir otra.
2. Rastrea el subsistema que se toca.
3. Nombra la forma de los datos y la estructura que la organiza antes de la lógica («Modelar el dominio»). Una
   máquina de estados le gana a las banderas sueltas, una tabla o registro a las ramas, y un tipo a las suposiciones
   repetidas. Las entradas externas se validan con Zod.
4. Escribe el reparto como cuatro tareas. Si una no aplica, se queda con `n/a: <motivo>`:
   - lo que bloquea y va primero;
   - lo independiente, que puede ir en paralelo (archivos, servicios o capas que no se tocan entre sí);
   - el estado compartido, que se separa antes de serializarlo;
   - la descomposición mínima segura. Si lo mejor es un solo trabajador, di por qué.
5. Delega el código con un alcance preciso: rutas, forma de los datos y criterio de éxito. Si hay varias formas
   válidas, dale la misma tarea a dos subagentes y compara.
6. Verifica en la superficie real: `/playwright-cli` para la UI, el CLI corrido de verdad o la API. Que compile no
   quiere decir que funcione.
7. Commits chicos y en orden, cada uno verificado antes del siguiente.
8. Si el PRP nombra una spec, ponla al día en el mismo PR.
9. `abrir-un-pr`.

**Respuesta**: qué se construyó, qué se eligió y por qué, el reparto y las decisiones abiertas. Las alternativas, en
tabla.
