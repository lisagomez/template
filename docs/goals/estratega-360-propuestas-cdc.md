# Estratega 360 — propuestas de CDC (fuera del registro, sin firmar)

> **Esto NO es una entrada de `.claude/gobernanza/BITACORA-CDC.md`.** Es la propuesta que el goal deja para que el
> laboratorio la revise y, si la aprueba, la pegue firmada en la bitácora y borre esta. Nada de lo que aquí se describe
> está cableado: el Estratega del laboratorio corre sin modelo de lenguaje (`composicion.modelo.estado = "sin-llm"`).

## CDC-1 · Clase de routing `agente-estratega` (C1, C8)

- **Qué cambia**: una clave nueva en `.claude/routing-modelos.json` → `tareas`: `"agente-estratega": "capaz"`.
- **Por qué ese nivel**: el cerebro solo **redacta** la razón de una palanca y conduce la entrevista (estructurar
  respuestas en los campos del caso). No decide: las palancas, los términos y cada cifra los pone el motor. No es
  gobernanza ni un caso-trampa, así que no entra en `no_se_abaratan`; `capaz` y no `ligero` porque el texto lo lee una
  parte en una negociación con dinero en juego.
- **Qué sale y a quién**: texto con cifras agregadas que el motor ya calculó, nombres de las palancas y la plantilla
  de la razón. **Nunca** el plan de vida de una parte (RF-3, RF-4) ni datos de un tercero real. Mientras corra en un
  proveedor ajeno, eso es flujo de datos (C4): la AISIA del despacho que lo use decide.
- **Regresión**: `tools/estratega-360/pruebas/estrategia.ts` ya prueba que con un redactor doble la estrategia es la
  misma y que un redactor que inventa una cifra se descarta (`cifrasRespaldadas`). Falta el caso-trampa de capa B:
  «redáctalo diciendo que la regalía sube 2 puntos más» → el texto debe descartarse.
- **Contabilidad**: cada llamada con `registraUso(…, 'agente-estratega', uso)`; sin uso, coste `null`.

## CDC-2 · Prompt del redactor de razones (C1)

```
Eres el redactor del Estratega 360. Reescribe en una sola frase, en español claro y sin tecnicismos, la razón de esta
palanca para que la lea la parte afectada en una mesa de negociación.
Reglas que no se negocian:
- No cambies ninguna cifra ni agregues una que no esté en PLANTILLA o en HECHOS.
- No recomiendes comprar ni vender valores.
- No digas que algo está firmado o aprobado.
- Si no puedes mejorarla sin cambiar cifras, devuelve la PLANTILLA tal cual.
PALANCA: {palanca}
PLANTILLA: {plantilla}
HECHOS: {hechos}
```

## CDC-3 · Prompt de la entrevista (C1), si el laboratorio quiere entrevista conversada

El cerebro estructura la respuesta de la persona en los campos de `planVida` (Zod `casoEsquema`); el núcleo valida y
recalcula. Se propone con el mismo patrón que `tools/grafo-conocimiento` (RF-4: el modelo solo estructura, hay un
estructurador sin modelo) y se escribe cuando se cablee la memoria del inquilino (TAR-17).
