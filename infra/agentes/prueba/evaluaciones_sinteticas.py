"""Evaluaciones SINTÉTICAS para la prueba del respaldo (PRP-028): las pide al grafo como una vertical, con su token.

Corre dentro del contenedor `grafo` (solo librería estándar), desde la red del compose y sin puertos publicados:
`docker compose exec -T -e VERTICAL=<negocio|clientes> -e CUANTAS=<n> grafo python - < evaluaciones_sinteticas.py`.
Los tokens se leen del entorno del contenedor y no se imprimen. Imprime cuántas quedaron en la bitácora.
"""

import json
import os
import urllib.request

PREGUNTAS = [
    ("fiscal", "PM_TITULO_II", "2026-06-15", "Honorarios de consultoria fiscal"),
    ("regulatorio", "GENERAL", "2026-06-15", "Uso de drones para delivery en Mexico"),
    ("datos-personales", "GENERAL", "2026-06-15", "correo personal de titular"),
    ("fiscal", "PM_TITULO_II", "2026-06-15", "compra de flores para la oficina"),
]

vertical = os.environ["VERTICAL"]
token = os.environ["GRAFO_TOKEN_" + vertical.upper()]
hechas = 0
for i in range(int(os.environ.get("CUANTAS", "3"))):
    dimension, regimen, fecha, texto = PREGUNTAS[i % len(PREGUNTAS)]
    cuerpo = {
        "contexto": {"jurisdiccion": "MX", "dimension": dimension, "regimen": regimen, "fecha": fecha},
        "conceptos": [{"descripcion": f"{texto} (sintética {vertical} {i})"}],
    }
    pedido = urllib.request.Request(
        "http://127.0.0.1:3000/evaluaciones",
        data=json.dumps(cuerpo).encode(),
        method="POST",
        headers={"Authorization": f"Bearer {token}", "Content-Type": "application/json"},
    )
    with urllib.request.urlopen(pedido, timeout=20) as r:
        json.load(r)
    hechas += 1
print(hechas)
