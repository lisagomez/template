# Borrador de CDC-2 — el catálogo del arnés cobra la escritura de 1 h y conoce Sonnet 5.5 y Haiku 5.5

> **Borrador fuera de la bitácora** (goal `optimiza-tokens`). No está aplicado. Se pega en
> `.claude/gobernanza/BITACORA-CDC.md` con la firma del laboratorio y este archivo se borra.

### AAAA-MM-DD — las trayectorias cobran lo que el arnés paga: escritura de caché a 1 h y los dos modelos que faltaban

- **Qué cambia**:
  1. `.claude/routing-modelos.json`, bloque `arnes.modelos`: cada modelo gana `escritura_cache_1h` (2× su
     `entrada`, multiplicador de la doc de prompt caching de Anthropic) y entran `claude-sonnet-5-5` y
     `claude-haiku-5-5`, que los subagentes ya usan. Diff exacto (se muestra un modelo; los demás igual, con su
     valor: `claude-opus-5` 10, `claude-fable-5-1` 20, `claude-sonnet-5` 4, `claude-haiku-4-5-20251001` 2,
     `claude-fable-5` 20, `claude-opus-4-8` 10):

     ```diff
           "claude-opus-5-5": {
             "catalogo": "anthropic/claude-opus-5.5",
             "precio": {
               "entrada": 4.0,
               "salida": 20.0,
               "lectura_cache": 0.2,
     -         "escritura_cache": 5.0
     +         "escritura_cache": 5.0,
     +         "escritura_cache_1h": 8.0
             }
           },
     +      "claude-sonnet-5-5": {
     +        "catalogo": "anthropic/claude-sonnet-5.5",
     +        "precio": { "entrada": 2.0, "salida": 10.0, "lectura_cache": 0.1, "escritura_cache": 2.5, "escritura_cache_1h": 4.0 }
     +      },
     +      "claude-haiku-5-5": {
     +        "catalogo": "anthropic/claude-haiku-5.5",
     +        "precio": { "entrada": 0.1, "salida": 0.5, "lectura_cache": 0.01, "escritura_cache": 0.125, "escritura_cache_1h": 0.2 }
     +      },
     ```
     y en `arnes._comentario`, al final: «`escritura_cache_1h` es la escritura con TTL de 1 h, la que usa el hilo
     principal de Claude Code (medido el 2026-11-15: el 100 % de sus escrituras); Haiku 5.5 va con su tramo de hasta
     100 k tokens de entrada, el que usan sus llamadas aquí». `consultado` pasa a la fecha de la firma, **tras
     verificar las cifras contra la fuente declarada del bloque (OpenRouter)**. Las de arriba son las de
     `platform.claude.com/docs/en/about-claude/pricing`, consultada el 2026-11-15; Haiku 5.5 coincide con la que
     el catálogo ya tiene en `niveles.voz`.
  2. `scripts/trayectorias/captura-sesion.mjs`, `costeDe`: separa el TTL. Diff exacto:

     ```diff
          const precio = PRECIOS[modeloPorMensaje.get(id) ?? '']?.precio
          if (precio === undefined) return null
     -    total += ((u.input_tokens ?? 0) * precio.entrada + (u.output_tokens ?? 0) * precio.salida
     -      + (u.cache_read_input_tokens ?? 0) * precio.lectura_cache + (u.cache_creation_input_tokens ?? 0) * precio.escritura_cache) / 1e6
     +    const w1h = u.cache_creation?.ephemeral_1h_input_tokens ?? 0
     +    if (w1h > 0 && precio.escritura_cache_1h === undefined) return null
     +    total += ((u.input_tokens ?? 0) * precio.entrada + (u.output_tokens ?? 0) * precio.salida
     +      + (u.cache_read_input_tokens ?? 0) * precio.lectura_cache
     +      + ((u.cache_creation_input_tokens ?? 0) - w1h) * precio.escritura_cache + w1h * (precio.escritura_cache_1h ?? 0)) / 1e6
     ```
     Sin precio de 1 h el coste va `null`, no se estima con el de 5 min: la misma regla que ya tiene el archivo.
- **Motivo, medido** (ventana 2026-10-18 → 2026-11-15): el recálculo con el método actual cuadra al centavo con las
  trayectorias (US$634,46 = US$634,46 en 22 sesiones), pero cobra toda escritura a 1,25× y el hilo principal escribe
  **solo a 1 h** (2×): US$733,96 frente a **US$795,32 reales (+8,4 %)**. Y 430 llamadas de subagente (413 Sonnet
  5.5, 17 Haiku 5.5) quedan sin precio: con la doc, **US$28,03** en la ventana. Contando además subagentes y llamadas
  del arnés fuera del transcript (factor medido 1,133), **las trayectorias ven ~67 % de lo que se paga**.
- **Ahorro**: cero directo. Es la condición para medir todos los demás: sin él, cualquier palanca se mide sobre
  dos tercios de la factura.
- **Lo que esta entrada NO aprueba**: sumar los transcripts de subagente (`<sesion>/subagents/*.jsonl`) a la
  trayectoria. Eso cambia el formato de la spec 011 y va aparte.
- **Riesgo** (1 de 5): un precio mal copiado. **Qué control podría dejar de disparar**: ninguno; `verifica-routing`
  no lee el bloque `arnes`, y el coste `null` sigue declarando el hueco.
- **Salida del perímetro (C4)**: ninguna.
- **Gate aplicado**: las casillas vacías son del laboratorio.
  - diff revisado ☐;
  - precios verificados contra OpenRouter el día de la firma ☐;
  - `npm run prueba:trayectorias` ☐ — con un caso nuevo: un `usage` con `ephemeral_1h_input_tokens`
    cuesta 2× la entrada, y sin `escritura_cache_1h` da `null`;
  - regresión capa A ☐ — `npm run regresion`;
  - `npm run validate` ☐ — en worktree con `npm ci` real, tras el commit;
  - capa B: no aplica (no cambia conducta del agente, solo la contabilidad). Decide el laboratorio ☐;
  - aprobación humana ☐;
  - pineo ☐ — sin modelo nuevo en uso: solo se le pone precio a los que el arnés ya usa.
- **Medida después**: `npm run trayectorias:informe` con las sesiones nuevas: `costoUsd` de una sesión ≈ la cifra
  «USD real» de `optimiza-tokens-mide.mjs` para la misma sesión (hilo principal).
- **Aprobado por**: — (lo escribe el laboratorio al pegar la entrada)
