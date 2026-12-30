# Investigación

**La respuesta es tuya.** Es solo lectura: sale una explicación con citas o una recomendación, no un cambio.

«¿Cómo funciona X?», «recórreme X», «¿dónde va esto?» o una crítica de arquitectura → `/como-funciona`, que trae el
formato, los exploradores y los críticos. El cierre de este playbook sigue valiendo.

1. Rastrea el código, los documentos o los datos de la pregunta. Para «¿por qué está así?», mira `git log -S`, `git
   blame` y los PR que lo trajeron. Lo voluminoso va a un subagente.
2. Si la premisa está mal, dilo primero.
3. Escribe la respuesta: qué es, cómo funciona, dónde vive (`archivo:línea`) y sus trampas. Si hay que elegir entre
   opciones, una tabla con lo que gana y pierde cada una, y tu recomendación.
4. `/humanizer` sobre la respuesta.

Sin PR. Si la investigación desemboca en un cambio, devuelve el turno al laboratorio y pasa a `bug` o `feature`. Si
el informe es para otras personas, se publica como página o documento.

**Respuesta**: la explicación o la recomendación. Ante un «¿estamos seguros?», tu juicio de verdad y sus razones.
