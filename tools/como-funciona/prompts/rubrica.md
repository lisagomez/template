# Rúbrica de la crítica de arquitectura

Se revisa con los lentes que apliquen. No todos sirven para todo subsistema. Entre paréntesis, la regla de la casa
que toca cada uno.

## Las abstracciones

¿Se ganan su lugar?

- ¿Cada abstracción representa un concepto real, o es una capa «por si acaso»? (YAGNI)
- ¿Las fronteras están donde separan cosas que cambian por separado?
- ¿Hay acoplamiento accidental, piezas que conocen detalles de otras que no deberían necesitar?
- ¿La lógica de negocio está mezclada con el cableado del framework, o separada? (el núcleo de una herramienta de
  `tools/` no importa React, Next ni Supabase)

Abstraer de más es tan problema como abstraer de menos. Un diseño plano y simple está bien cuando el dominio es simple.

## El modelo de datos

¿Las estructuras encajan con el uso real?

- ¿Están hechas para cómo se accede a los datos, o para cómo se pensaron en abstracto?
- ¿Hay código que reacomoda los datos una y otra vez porque el modelo no encaja con el acceso?
- ¿Los tipos son honestos? ¿Dicen lo que los datos son en ejecución, o prometen más estructura de la que hay?
  (nunca `any`; un costo sin datos es `null`, no cero)

## Las fronteras

¿Están limpias y bien puestas?

- ¿La validación está en las entradas, o regada por dentro? (Zod en toda entrada)
- ¿Los errores se manejan en la frontera, o se atrapan y relanzan en cada capa?
- ¿Los datos cruzan fronteras con forma tipada, o como bolsas de campos opcionales?
- ¿Se puede probar aislado, o hace falta el sistema entero corriendo?
- ¿Las llaves y los secretos se quedan del lado correcto? (`service_role` solo en las superficies declaradas, C7)

## Lo que viene

¿Cómo aguanta los cambios probables?

- Si mañana llegara el siguiente requisito más probable, ¿cuánto cambia? ¿Un archivo o todo?
- ¿Hay supuestos fijos que habría que relajar?
- ¿El diseño está pegado encima o integrado, como si hubiera estado desde el primer día?
- ¿Se conservan caminos viejos por compatibilidad que nadie usa?

No se castiga por no prever lo hipotético. Cuentan los cambios plausibles por el rumbo del repo (sus specs, PRP y
goals abiertos).

## Complejidad contra valor

¿El presupuesto de complejidad se gasta bien?

- ¿La complejidad está donde hace falta (la lógica central, las invariantes difíciles) o en lugares accidentales
  (repetición, indirección, configuración)?
- ¿Hay una forma más simple de lograr lo mismo? (KISS; 500 líneas por archivo, 50 por función)
- ¿Cada pieza se gana su existencia, o quedan restos de un diseño anterior?

## Coherencia con la casa

¿Sigue los patrones del resto del repo?

- ¿Los problemas parecidos se resuelven igual aquí que en otros lados, o este rincón inventó los suyos?
  (feature-first, el contrato de `tools/`, los gates como padrón)
- Si el patrón cambia, ¿hay una buena razón o solo evolucionó aparte?

Ser distinto no es malo por sí mismo. Ser distinto sin explicación es una carga de mantenimiento.

## Controles que disparan

¿Las reglas de este subsistema obligan de verdad?

- ¿Lo que no puede romperse vive en código, pruebas, contratos o gates, o solo en un documento? Un control escrito
  solo en el documento no dispara.
- ¿Lo irreversible (un envío, un cobro, una migración destructiva, un despliegue) pasa por gate humano?
- ¿Un verde dice lo que de verdad comprobó?
