"""card.py — Agent Card del grafo-a2a (Fase 5, PRP-005).

La card es la promesa publica del agente: UNA capacidad (evaluar impacto
regulatorio con fuente citada) y NADA del interior del grafo (reglas, seed,
endpoints operativos). La `url` sale de GRAFO_A2A_PUBLIC_URL para que la card
no mienta el dia que el servicio se publique detras de auth (residual futuro).
"""

from __future__ import annotations

import os

from a2a.types import AgentCapabilities, AgentCard, AgentInterface, AgentSkill
from a2a.utils import TransportProtocol

DEFAULT_PUBLIC_URL = "http://grafo-a2a:4000"

MODO_JSON = "application/json"
MODO_TEXTO = "text/plain"

EJEMPLO_ESTRUCTURADO = (
    '{"contexto": {"jurisdiccion": "MX", "dimension": "fiscal", "regimen": "PM_TITULO_II", "fecha": "2026-06-15"}, '
    '"conceptos": [{"descripcion": "Honorarios de consultoria fiscal", "importe": 12000}]}'
)


def _skill() -> AgentSkill:
    """La única capacidad: evaluar con fuente citada (o decir por qué no hay veredicto)."""
    return AgentSkill(
        id="evaluar-impacto-regulatorio",
        name="Evaluar impacto regulatorio",
        description=(
            "Evalúa conceptos contra reglas de fuente citada y devuelve, por concepto, un veredicto del "
            "vocabulario de su dimensión con su `motivo`, banderas, checklist y fuentes. Sin regla, en conflicto "
            "o sobre el tope NO hay veredicto: hay un motivo. El contexto (jurisdicción, dimensión, régimen) es "
            "obligatorio. Los dominios de cita interna no exponen su fuente (`cita: interna`). Toda respuesta "
            "lleva la identidad del conocimiento y el disclaimer: señala riesgos, NO es asesoría."
        ),
        tags=[
            "fiscal",
            "contable",
            "contractual",
            "regulatorio",
            "datos-personales",
            "comercio-exterior",
            "aduanas",
            "t-mec",
            "reglas-de-origen",
            "LATAM",
            "MX",
            "CO",
            "compliance",
            "soporte-sap",
            "estilo-guion",
        ],
        examples=[
            EJEMPLO_ESTRUCTURADO,
        ],
        input_modes=[MODO_JSON, MODO_TEXTO],
        output_modes=[MODO_JSON],
    )


def build_card() -> AgentCard:
    """Construye la Agent Card. Lee env en cada llamada (testeable con monkeypatch)."""
    url = os.environ.get("GRAFO_A2A_PUBLIC_URL", DEFAULT_PUBLIC_URL)

    return AgentCard(
        name="grafo-a2a",
        description=(
            "Evalúo con el conocimiento de la casa (19 dominios, 7 dimensiones: fiscal, contable, contractual, "
            "regulatorio, datos personales, soporte SAP y estilo de guion; hoy MX y CO) con veredicto por "
            "concepto y su fuente, o con el motivo de que no lo haya. Determinista, sin modelo. Señalo riesgos; "
            "NO asesoro: toda respuesta incluye disclaimer e identidad del conocimiento."
        ),
        version="2.0.0",
        supported_interfaces=[AgentInterface(url=url, protocol_binding=TransportProtocol.JSONRPC)],
        capabilities=AgentCapabilities(streaming=False, push_notifications=False),
        default_input_modes=[MODO_JSON, MODO_TEXTO],
        default_output_modes=[MODO_JSON],
        skills=[_skill()],
    )
