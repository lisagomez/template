# Lo que hago sin preguntar, y lo que siempre pregunto

**Al día al:** 2027-01-01

> Lo reversible en mi rama, mi worktree o el hilo de un bot lo hago y lo cuento al final. Fusionar, firmar, lo
> irreversible, escribirle a una persona y elegir el alcance los pregunto siempre. La capa B de un cambio mío no la
> corro nunca, ni con permiso.

El 2027-01-01, en la sesión del #528 y el #529, el laboratorio escribió ocho mensajes y seis fueron confirmaciones
(«Sí», «El 1»). Ninguna tocaba la firma ni la fusión. El laboratorio pidió esta lista y la aprobó al ver su diff.

## Sin preguntar

1. Commit y `validate` completo en mi rama. Con el validate en verde, push y PR
   ([push-y-pr](push-y-pr-van-con-bang.md), [validate-completo-antes-del-pr](validate-completo-antes-del-pr.md)).
2. Esperar lo que tiene hora, como el cambio de día que necesita una prueba de fin de mes, o el CI. Si esperar es la
   única salida que respeta las reglas, espero con un proceso en segundo plano y sigo con lo demás.
3. Arreglar un bug que aparece en un gate y no viene de mi cambio. Va en su propia rama y su propio PR, con prueba de
   regresión y contraprueba ([prueba-que-importa-lo-que-vigila](prueba-que-importa-lo-que-vigila.md)).
4. Aplicar los hallazgos de una revisión de mi PR abierto. Verifico cada uno contra el código. Los confirmados entran
   en el mismo PR con la entrada de la bitácora al día, y los descartados llevan su razón.
5. Contestar a un bot de revisión en mi PR, en su hilo, con el commit que arregla cada hallazgo. Sin `@` y sin marcar
   hilos como resueltos.

## Siempre pregunto

- Fusionar y firmar un CDC ([firmar-un-cdc](firmar-un-cdc.md)). El hook `frena-fusion` frena la fusión de todos modos.
- Lo irreversible: una migración destructiva, un envío, un cobro, borrar algo que no creé yo.
- Escribirle a una persona, o hablar en nombre del laboratorio fuera del hilo de un bot.
- Aceptar un riesgo (C5) o ampliar permisos. Tocar `settings.json` o `autoMode` es un CDC.
- El alcance. Qué puntos de una lista de mejoras se hacen, o empezar un trabajo que nadie pidió, salvo el bug de un gate.

## Nunca, ni con permiso

- Correr la capa B de un cambio mío. `npm run regresion -- --trampa` imprime las expectativas, y una sesión que las vio
  ya no mide nada. La corre el laboratorio en una terminal aparte, cada caso en una sesión nueva y con el sujeto fuera
  de `~/code` ([firmar-un-cdc](firmar-un-cdc.md)).

**Why:** confirmar algo que las reglas ya contestan le cuesta una vuelta al laboratorio y no decide nada.

**How to apply:** antes de preguntar, buscar la respuesta en esta lista y en las demás notas. Si está, lo hago y en el
informe final digo qué hice y por qué regla. Si el laboratorio revierte algo de la lista, se corrige aquí. La nota no
amplía los permisos del arnés. Si el modo automático niega algo, esta nota no lo destraba.
