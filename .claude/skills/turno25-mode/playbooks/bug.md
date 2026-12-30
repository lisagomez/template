# Bug

**Científico: cada línea que entra tiene evidencia de ejecución detrás.** Un «por si acaso» es una hipótesis y no
entra. Si la evidencia tumba una hipótesis, se revierte lo que esa hipótesis trajo.

1. Reprodúcelo tú, en la superficie donde falla: el navegador con `/playwright-cli`, el CLI, una prueba o la API.
   Pídele al laboratorio que lo reproduzca solo con un motivo concreto, y después de llegar tan lejos como puedas.
2. Busca la causa por bisección. Junta las hipótesis y en cada paso prueba la que más espacio corta: evidencia de
   ejecución y descarte. Si el estado no se ve, instrumenta y lee. Si dos arreglos con la misma premisa fallaron,
   escribe la premisa y pruébala directo («Atacar la premisa»).
3. Arregla en la causa raíz, el primer lugar donde el sistema se equivocó.
4. Si hay una prueba barata, la que falla entra en la historia antes que el arreglo, en su propio commit. Contraprueba:
   sin el arreglo, la prueba cae.
5. Verifica en la misma superficie del paso 1. «No concluyente», o en otra superficie, no es pasar: dilo.
6. Auto-blindaje: el aprendizaje va donde muerde (el PRP, la skill o `.claude/rules/aprendizajes-*.md`). Si fue una
   fuga, una acción irreversible o una inyección, pasa a `incidente`.
7. `abrir-un-pr`.

**Respuesta**: qué estaba roto, la causa raíz, el arreglo y cómo se verificó, con la salida que fallaba y la que
pasa, tal cual.
