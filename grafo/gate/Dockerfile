# grafo-gate: la puerta pública del grafo (solo POST /evaluaciones, Bearer de ≥ 32 caracteres, fail-closed).
# Aquí no se publica: va solo en la red interna hasta que el C3 diga otra cosa.
FROM python:3.12-slim@sha256:57cd7c3a7a273101a6485ba99423ee568157882804b1124b4dd04266317710de

WORKDIR /app
COPY requirements.lock ./
RUN pip install --no-cache-dir --require-hashes -r requirements.lock \
 && useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin grafo

COPY app.py asgi.py ./

USER 10001
EXPOSE 5200
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:5200/health', timeout=4)"]
CMD ["uvicorn", "asgi:app", "--host", "0.0.0.0", "--port", "5200"]
