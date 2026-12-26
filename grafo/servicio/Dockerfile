# grafo: el servicio del grafo regulatorio (API del contrato) y su job de migración (migra.py), en la misma imagen.
# Base fijada por digest y dependencias con hashes: nada se resuelve en el momento de construir.
FROM python:3.12-slim@sha256:57cd7c3a7a273101a6485ba99423ee568157882804b1124b4dd04266317710de

WORKDIR /app
COPY requirements.lock .
RUN pip install --no-cache-dir --require-hashes -r requirements.lock \
 && useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin grafo

COPY ajustes.py app.py bitacora.py contrato.py db.py evaluador.py migra.py nucleo.py publica.py salud.py schemas.py secreto.py valida.py ./
COPY seed/01-schema.sql seed/01-bitacora.sql seed/02-seed.sql ./seed/

USER 10001
EXPOSE 3000
# slim no trae curl: el healthcheck usa urllib de la stdlib
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD ["python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:3000/health', timeout=4)"]
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "3000"]
