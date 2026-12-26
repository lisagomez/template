# puente-grafo: MCP → A2A para una vertical de Hermes. Solo librería estándar: no hay dependencias que fijar.
FROM python:3.12-slim@sha256:57cd7c3a7a273101a6485ba99423ee568157882804b1124b4dd04266317710de

WORKDIR /app
RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin grafo
COPY mcp_grafo.py ./

USER 10001
EXPOSE 8091
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8091/health', timeout=4)"]
CMD ["python", "mcp_grafo.py"]
