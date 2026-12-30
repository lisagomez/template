# Refactor

**El contrato es tuyo: cambia la estructura, no la conducta.** Si aparece un bug o falta una feature, va aparte
(`bug` o `feature`) y primero entra el cambio estructural.

1. Fija la conducta antes de mover nada, con una prueba de caracterización, un snapshot o un arnés de equivalencia.
   Typecheck y lint no fijan nada.
2. Nombra la estructura que falta y la forma objetivo: módulos, tipos y llamadas. Debe borrar ramas o estados
   inválidos, no añadir capas.
3. Resta antes de sumar: el código muerto, los envoltorios de un solo llamador, las validaciones repetidas.
4. Avanza en pasos chicos con la prueba en verde. Si cambia una API interna, migra a todos los llamadores y borra la
   vieja en la misma ola, sin capas de compatibilidad. Busca cada renombre también en textos, documentos y READMEs.
5. Prueba la equivalencia en el artefacto real: diff de las salidas viejas contra las nuevas, o la superficie real.
6. ¿Bajó la carga del lector? Si no bajó, revierte.
7. Los commits: primero la resta, luego la forma nueva. Después, `abrir-un-pr`.

**Respuesta**: qué estructura cambió, contra qué se fijó, la prueba de equivalencia y qué se revirtió.
