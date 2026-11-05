# Parada de la corrida 1

> Corrida 1 terminada el 2026-11-05. La corrida 2 no se empezó: espera tu respuesta al final de esta nota.
> Nada se publicó, se desplegó ni se empujó. Rama `landing/trio-nicho`, sin PR.

## Lo que te toca mirar

**La galería: <http://127.0.0.1:4780/>.** Mira sobre todo las diez páginas de Turno 25. Cada una se abre en móvil y escritorio,
con su huella y lo que falta confirmar. Si la liga no abre, pídeme levantarla: vive en esta máquina y depende de que el worktree
siga en pie.

Cuatro preguntas, y una quinta que surgió al construir:

1. ¿Pondrías esta página en tu sitio?
2. ¿Suena al nicho o a plantilla?
3. ¿La primera pantalla dice qué haces y para quién?
4. ¿Se nota el cambio de etapa? Compara `descubre` y `decide` del mismo nicho.
5. **¿Dejas el «Estado» a la vista?** Debajo de cada promesa técnica la página dice «Estado: construido, probado en laboratorio» o
   «probado solo contra el simulador de Meta». Nadie lo pidió: salió del campo `respaldo` y lo puse yo. Es honesto y es raro para
   una página de venta. Si no lo quieres, se quita y las promesas quedan solas.

## Lo que se construyó

- **`tools/trio`**: Orquestador, Ejecutor y Supervisor en tres procesos por A2A. Contrato en paridad con `contrato.py`: 66 casos y
  64 transiciones que generó el propio `contrato.py`. Estado en PGlite con RLS forzada y sin `service_role`.
- **`tools/landing-nicho`**: ocho etapas canónicas y tres perfiles, resolutor de marca, lector de contexto, redactor con modelo
  real, render estático y 27 chequeos del Supervisor.
- **31 páginas**: 2 marcas ficticias × 3 nichos × 3 etapas con sus madres, Turno 25 igual, y una sin contexto. Las 31 aprobadas
  por el Supervisor. Ninguna persona ha aprobado ninguna: esa es tu parte.

**Una aprobación que no es tuya.** Para probar la revocación por huella registré yo una aprobación a nombre de «el laboratorio» en
la página sin contexto de Nogal y Sal, que es ficticia. Por eso esa página consta como concretada y no se puede volver a aprobar. No
la cuentes como una decisión tuya. Ninguna página de Turno 25 está tocada.

**Lo que no se probó de punta a punta.** La marca cargada entró por una frase, con Faro Textil. La carga desde una liga pasó por
pruebas unitarias, no por los tres procesos.

Toda la evidencia está en `docs/goals/landing-nicho-evidencia.md`. El mapa de lo que se trajo de Hermes, en
`docs/goals/landing-nicho-triaje.md`.

## Lo gastado

| | |
|---|---|
| Gasto de modelo total | **US$0.6289** de US$3, en 82 llamadas |
| Según OpenRouter | La llave pasó de US$14.059051 a US$14.687929: US$0.628878, igual al libro |
| Matriz final | US$0.2732 por 31 páginas, unos US$0.0088 por página |
| Lo demás | US$0.3557: dos pruebas de la primera página y la primera matriz, que descarté |
| Estimado del spec | US$0.023 por intento. Medido: US$0.0077 por llamada |

La matriz se corrió dos veces a propósito. La primera sirvió para leer lo que el modelo escribía y ajustar el filtro. La final
se hizo con el código de ahora, para no mezclar páginas viejas con reglas nuevas.

## Lo que el filtro no caza

Esto es lo que más importa de la nota. **Una página aprobada por el Supervisor no es una página sin riesgo.** El filtro caza
palabras, no sabe qué es una promesa.

**Lo que se coló en la primera matriz.** Las tres frases son falsas o inventadas, las tres las aprobó el Supervisor, y las
encontré al leer, no por una prueba:

- «qué parte del sistema **ya opera en almacén**»: falso, todo está en laboratorio.
- «qué está **listo para usarse**»: falso, solo corre contra el simulador.
- «Sabes qué hay en cada nivel del rack sin desarmar la tarima»: una promesa inventada.

El filtro y el prompt ya las rechazan, y en la matriz final no aparecen. Pero salieron de un solo modelo y una sola lectura mía:
habrá otras.

**Lo que sigue en las páginas aprobadas, y te toca juzgar:**

| Frase | Dónde | Por qué importa |
|---|---|---|
| «Sin compromiso» | Turno 25: madre y despachos en `compara`. Faro Textil y Nogal y Sal: tres páginas más | Es una condición comercial que nadie aprobó. Si el diagnóstico tuviera costo, sería falsa |
| «Aquí revisas precio, integración y manejo de datos» | Turno 25, CEDIS en `compara`, descripción para buscadores | La página no trae precio |
| «con la decisión de contratar ya tomada» | Turno 25, WhatsApp en `decide`, descripción para buscadores | Suena raro y supone algo de quien lee. Esa página no se indexa |
| «Puedes ver cómo se adapta a lo que ya haces» | Turno 25, WhatsApp en `compara` | Roza una promesa: se apoya en G2, que sí está aprobada |

No endurecí el filtro después de juzgar: cambiaría las reglas con las que se aprobaron estas páginas. Si te convence, «sin
compromiso» entra al filtro en la siguiente vuelta.

**Hasta dónde llegó, medido.** En la primera matriz hubo 12 rechazos con 22 hallazgos. De esos hallazgos, 11 fueron un falso
positivo mío («antes de que» contaba como urgencia) y 8 venían de contar `GS1-128` como cifra, lo que además hizo escalar una
página. En la final hubo 5 rechazos, corregidos por el modelo a la segunda: 36 intentos para 31 páginas.

Y lo incómodo: **los 5 rechazos de la final también fueron falsos positivos** («desde cero», «al momento», «ya sabes que»). En esa
corrida el filtro no cazó ninguna promesa real. El modelo, con el prompt ajustado, casi no las escribe, y lo que sí escribe, como «sin
compromiso», el filtro no lo ve. Hoy lo que contiene al modelo es el prompt y las ranuras, no el filtro. El filtro es el respaldo
para cifras y garantías, probado solo con siembras. Quien de verdad revisa eres tú.

## Lo que queda POR CONFIRMAR en Turno 25

Las páginas lo dicen y no inventan nada. Sin esto ninguna se puede publicar:

- **La liga de agenda.** Hoy el botón «Agenda un diagnóstico» baja al cierre y ahí dice «Liga de agenda: POR CONFIRMAR».
- **El aviso de privacidad.** Por eso Turno 25 no lleva formulario: la regla no deja recoger datos sin aviso.
- **El dominio.** Las URL canónicas apuntan a `dominio-por-confirmar.invalid`.
- **El logo.** No existe y no se inventó: el nombre va en texto.
- **El precio orientativo.** `compara` no lo trae.

Y antes de publicar, revisar cada promesa contra el estado de ese día.

## Lo que cambió de la propuesta, con su porqué

- **El Orquestador le pasa el RESULTADO al Supervisor.** En Hermes lo hace el Ejecutor. Así el Ejecutor no conoce al Supervisor y
  no puede usarlo de oráculo, y el veredicto no pasa por las manos del juzgado.
- **Las reglas son JSON, no TOML.** Node no trae lector de TOML y no valía una dependencia.
- **«Sin veredicto» es un hallazgo que escala, no un cuarto estado de gate.** Así el contrato sigue en paridad.
- **27 chequeos en vez de 13 familias.** Cada familia se partió en lo que se puede sembrar por separado. Añadí dos que la tabla no
  pedía: que todo texto visible tenga dueño, y que el paquete sea la página que se pidió.
- **`decide` va sin indexar y fuera del sitemap.** Con su propia URL competiría con `descubre`. Sale de la política de Google contra
  páginas parecidas que empujan a un mismo destino.
- **Etapas:** las ocho propuestas, sin cambios de nombre. `descubre` vive en la raíz del nicho, `compara` en `/comparar/` y `decide`
  en `/empezar/`.

## Referencias

- [Políticas de spam de Google](https://developers.google.com/search/docs/essentials/spam-policies): doorway y scaled content
  abuse. De ahí que solo se publiquen nichos con material propio y que cada página cambie su anatomía.
- [Web Vitals](https://web.dev/articles/vitals): LCP hasta 2.5 s y CLS hasta 0.1. Medido aquí en laboratorio con móvil simulado:
  LCP de unos 560 ms y CLS 0. Con tráfico real es otra medición, y no la hay.
- [Baymard, formularios móviles](https://baymard.com/blog/mobile-form-usability-label-position) y
  [una sola columna](https://baymard.com/blog/avoid-multi-column-forms): etiquetas arriba, una columna, nombre en un solo campo.

## Retrospectivo al grafo

| Elemento | Hallazgo | Propuesta |
|---|---|---|
| Arista `redactor → generador` | Era la frágil, y el filtro léxico no la cubre: tres frases falsas aprobadas | Lazo nuevo: lectura de muestra por una persona, o un segundo juez, antes de dar por bueno un cambio de prompt |
| Lazo L19 «se ve de verdad» | El chequeo de desborde **nunca daba rojo**: en móvil Chrome ensancha `innerWidth`. Pasó las 53 siembras con medidor inyectado y solo lo cazó la siembra con navegador real | Meter `siembras-navegador.ts` al padrón, en un perfil con Chromium. Es CDC: no lo toqué |
| Lazo L13 «cada chequeo se pone rojo» | Mis copias de prueba compartían expediente y una siembra contaminaba a la siguiente. Y dos chequeos no cazaban su siembra hasta que los corregí | Regla para siembras: cada una en su copia completa, incluida la referencia |
| Lazo L5 «reintento con tope» | Se gastan intentos en hallazgos que el redactor no puede corregir: el enlace entre nichos falló tres veces igual | Marcar cada regla como corregible o no: lo no corregible escala a la primera |
| Nodo `redactor` | `claude-sonnet-5` razona por defecto y se comió los 2,000 tokens sin devolver nada. Costó US$0.0228 | Apagar el razonamiento por omisión en toda redacción corta |
| Nodo `reglas-landing` | El `\b` de JavaScript no ve la «ú»: «único» pasaba | Límites de palabra Unicode en todo filtro en español |

**Intocable, porque funcionó:** el libro de gasto llamada por llamada, que cuadró al centavo con el proveedor. Medir la primera
página antes de seguir. Y que el Supervisor clasifique cada texto por su referencia y no por la etiqueta que le puso el Ejecutor.

**C1, cómo vigilar las reglas.** `reglas/landing.json` y el prompt de `src/redactor/redactor.ts` deciden qué sale a terceros. La huella
de las reglas ya viaja en cada veredicto. Propongo un gate que compare esa huella y la del prompt contra la última fila de la
bitácora: cambiarlas sin CDC pondría `validate` en rojo. No lo hice: tocar `gates.json` es CDC.

**Gobernanza.** Las reglas, el prompt y el uso del modelo son superficie de CDC y siguen sin firmar. C3, C4/AISIA y riesgos son
borradores de la corrida 2. Toqué `scripts/marca/capturas.mjs` solo para sacar la medición a un módulo: da el mismo 2.56 % en la
madre de Turno 25.

## Siguientes pasos, sin hacer

- Migrar los tres pares ejecutor-supervisor al trío: `soporte-sap`, `agora` y `crecimiento-demostrado`.
- Decidir si Hermes adopta este trío. Hoy hay dos.
- Sacar el token HMAC a una pieza común: esta es su tercera copia.
- Para la primera landing real: lo POR CONFIRMAR de arriba, la revisión de cada promesa, C3, C4 y el CDC del prompt.

## Tu respuesta

Una de tres, y lo que quieras añadir. Sin esto la corrida 2 no arranca.

- **Sigue:** las páginas sirven y se lanza la corrida 2.
- **Ajusta:** di qué falla, se itera la corrida 1 y se vuelve a parar.
- **Para:** no convencen. Se cierra con un reporte y el trío queda como activo del repo.

**Respuesta del laboratorio:**

**Sobre el «Estado» a la vista:**

**Sobre «sin compromiso»:**
