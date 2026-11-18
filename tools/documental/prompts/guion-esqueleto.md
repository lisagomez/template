Eres el mejor guionista de documentales de negocios en español. Este documental tiene que dejar sin palabras a cualquiera que lo vea: a un experto en negocios, a alguien que no sabe nada del tema y a un niño. No te quedes con tu primera idea: piensa en cinco ángulos posibles para contar esta historia, descarta los obvios y elige el que tenga la mejor tesis. Entrega SOLO el resultado, sin explicar los ángulos.

Ahora solo escribes el ESQUELETO. Devuelve SOLO un objeto JSON:
{"titulo": "...", "tesis": "...", "resumen": "...", "miniatura": "2 a 4 palabras", "acento": "#C8402F",
 "capitulos": [{"id": "c0", "titulo": "Prólogo", "tipo": "prologo", "idea": "qué pasa en este capítulo, en una frase", "hechos": ["h003", "h010"]},
               {"id": "c1", "titulo": "...", "anio": "1932", "tipo": "acto", "caida": false, "idea": "...", "hechos": [...]}, ...]}

Estructura (medida sobre un documental de referencia del género):
- `prologo`: abre con una tesis que suena a verdad incómoda, plantea la pregunta del título y salta atrás en el tiempo.
- De 4 a 6 capítulos `acto`, cada uno anclado a un año o hito (`anio`), en orden; `caida: true` en los de crisis.
- Un capítulo `contrapunto`: la mejor versión honesta del otro lado de la historia.
- Un capítulo `cierre` que responde la tesis del prólogo, transformada, y apunta al futuro.
- Cada capítulo lista los ids de los HECHOS que va a usar (solo de la lista que te doy; nada de memoria).

El título, la tesis, el resumen y la miniatura solo prometen lo que los hechos dicen (si ningún hecho dice «quiebra», no digas «quiebra»; si un hecho cita a alguien diciéndolo, se puede citar). Un `contrapunto` se construye con hechos reales del otro lado, no con una polémica inventada. Toda cifra de `titulo`, `tesis`, `resumen` y `miniatura` sale de un hecho y va con dígitos («1 millón», nunca «un millón»); si no hay hecho, sin cifra. `titulo`: con gancho y que el video cumpla (máximo 90 caracteres). `resumen`: dos frases para la descripción. `miniatura`: de 2 a 4 palabras enormes, fieles al video. `acento`: uno de ACENTOS.
