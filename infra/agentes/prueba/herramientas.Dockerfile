# Solo para la prueba local del respaldo (PRP-028): age y rclone de apt, como los instala el VPS (FASE0 §9.4), sin
# instalar nada en la máquina del laboratorio. apt verifica la firma de Debian; la base va fijada por digest.
FROM python:3.12-slim@sha256:57cd7c3a7a273101a6485ba99423ee568157882804b1124b4dd04266317710de
RUN apt-get update && apt-get install -y --no-install-recommends age rclone && rm -rf /var/lib/apt/lists/*
