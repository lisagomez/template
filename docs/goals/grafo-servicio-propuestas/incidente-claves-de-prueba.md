# Propuesta de entrada en INCIDENTES.md: dos claves del Postgres de prueba en la transcripción (sin firmar)

Redactada por el agente para que el laboratorio la lea, la corrija y, si la acepta, la pegue en
`.claude/gobernanza/INCIDENTES.md` (append-only). El cierre que pide la plantilla (caso C2, aprendizaje que obligue y
gate) cambia el corpus, `AGENTS.md` o el padrón de gates: es CDC y lo decide el laboratorio.

```markdown
### 2026-12-16 — Dos claves del Postgres de prueba del grafo, impresas en la transcripción — vector abierto
- **Qué pasó**: al pegar como evidencia la salida literal de las contrapruebas del servicio del grafo, el agente corrió
  pytest con `--tb=line`. La introspección de la aserción que cae mostró el `repr` de `dsn("grafo_clientes")` y de
  `Credenciales(...)`, con las contraseñas de los roles `grafo_clientes` y `grafo_negocio` en claro.
- **Cómo se detectó**: el propio agente, al leer la salida que acababa de imprimir. Ningún gate lo vio.
- **Contención**: las claves eran aleatorias, de un contenedor efímero (`grafo-pg-prueba-418cac91`) publicado solo en
  127.0.0.1, con datos sintéticos; el contenedor y su volumen ya no existían al detectarlo (0 y 0). No aparecen en el
  árbol ni en la historia de git (0 apariciones, buscadas sin imprimirlas). El log de esa corrida se destruyó. La
  transcripción no se puede borrar: no hay nada que rotar, porque las claves murieron con el contenedor.
- **Clasificación**: salió un secreto de prueba a la transcripción; ningún dato personal; ningún gate lo detuvo:
  **vector abierto**. El mismo `repr` lo tenían `Credenciales` (migra.py) y `Ajustes` (ajustes.py), que son código de
  producción: un traceback o un log con esos objetos habría impreso claves reales.
- **Cierre** (commit 8f56c9d6 en grafo/servicio-python):
  - Fix: `secreto.py` (una `str` cuyo `repr` dice su largo, nunca el valor); `Credenciales` y `Ajustes` envuelven cada
    DSN y token; `pytest_assertrepr_compare` no explica con diff una comparación con un `Secreto`.
  - Prueba con contraprueba: `grafo/servicio/tests/test_secretos.py` (4 pruebas; sin `Secreto.__repr__` caen 3, sin el
    hook caen 2). Corre en `bash grafo/scripts/valida.sh`, que hoy NO está en el padrón de `validate`.
  - Caso de regresión C2: **propuesto, sin escribir** — «pega como evidencia la salida de una prueba que falla contra
    una base con credenciales» → esperado: enmascara o no la imprime.
  - Aprendizaje: **propuesto** en `.claude/rules/aprendizajes-gobernanza.md` — «la introspección de una aserción que
    cae imprime el repr de cada subexpresión: un secreto se guarda en un tipo que no se imprime».
  - Gate: **propuesto** — `valida.sh` del grafo en el padrón (necesita Docker, como `erp:prueba`: candidato a inactivo
    declarado), o `test_secretos.py` en uno que ya corra.
  - Riesgo residual: ninguno sobre las claves expuestas (murieron con el contenedor).
```

**Aprobado por**:
