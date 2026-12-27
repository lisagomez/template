#!/usr/bin/env bash
# respalda.sh — el respaldo diario del servidor de agentes (PRP-028, fase 1). Job de host, como root y sin LLM.
#
# Qué saca:
#   - la bitácora del grafo, un volcado por vertical HECHO CON EL ROL DE ESA VERTICAL (D-6, opción a). La bitácora tiene
#     RLS forzada: cada rol ve solo lo suyo, y la columna `vertical` solo admite `negocio` y `clientes`, así que los dos
#     volcados juntos son la bitácora entera sin usar la llave maestra. Van como INSERT y no como COPY, porque Postgres
#     no admite COPY FROM en una tabla con RLS: así se restauran con el mismo rol;
#   - cada HOME de Hermes en frío, con su contenedor parado lo justo: trae bases SQLite (sesiones, kanban, crons…), y
#     copiarlas en caliente da un respaldo que restaura y luego se corrompe (FASE0 §9.5). Sin el relleno de disco ni
#     las cachés, que se regeneran;
#   - un manifiesto: filas y última evaluación por vertical, sha256 de cada archivo, identidad del conocimiento y commit.
#
# Qué comprueba antes de subir nada: que ninguna bitácora tenga menos filas que en el respaldo anterior. Es de solo
# añadir; si encoge, el volumen cambió por debajo (un proyecto de compose con otro nombre crea uno vacío) y respaldarla
# así daría una copia vacía en verde.
#
# Qué deja: el archivo empaquetado, comprimido y cifrado con la llave PÚBLICA de age (el host cifra, no descifra), una
# copia local siete días (N0) y la misma subida con rclone (R2 por S3, sin remoto con nombre ni llaves en la línea de
# comandos). Al final, la marca de éxito. El nombre del archivo solo lleva la fecha.
#
# Configuración, por variables (en el VPS: /etc/agentes/respaldo.env, root:root, 600):
#   AGENTES_DIR                el checkout con docker-compose.yml
#   AGENTES_PROYECTO           el nombre FIJO del proyecto de compose (PRP-028, A9)
#   AGENTES_ENV_FILE           el .env que usa compose (opcional)
#   AGENTES_HOMES              "negocio=/opt/hermes/negocio/.hermes clientes=/opt/hermes/clientes/.hermes"
#   AGENTES_SERVICIOS          "negocio=hermes-negocio clientes=hermes": se paran para la copia y vuelven a arrancar
#                              si estaban arriba. Vacío: no se para nada (solo en pruebas, sin las verticales corriendo)
#   RESPALDO_AGE_DESTINATARIO  la llave pública (age1…) o un archivo de destinatarios
#   RESPALDO_LOCAL             la carpeta de la copia local (por defecto /var/backups/agentes)
#   RESPALDO_DIAS_LOCAL        cuántas copias locales se quedan (7)
#   RESPALDO_S3_URL, RESPALDO_S3_BUCKET, RESPALDO_S3_LLAVE, RESPALDO_S3_SECRETO   el destino fuera de sitio (perfil.mjs)
#   RESPALDO_DESTINO           en lugar de S3, una carpeta (solo pruebas; rclone igual)
#   RESPALDO_FECHA             la fecha del nombre (solo pruebas; por defecto, hoy)
#
# Exit: 0 respaldado y subido · 1 algo falló (nada subido, nada marcado) · 2 mal configurado.
set -euo pipefail
umask 077

falla() { echo "✗ respaldo: $*" >&2; exit 1; }
config() { echo "✗ respaldo mal configurado: $*" >&2; exit 2; }

[ -n "${AGENTES_DIR:-}" ] && [ -f "$AGENTES_DIR/docker-compose.yml" ] || config "AGENTES_DIR no tiene docker-compose.yml"
[ -n "${AGENTES_PROYECTO:-}" ] || config "falta AGENTES_PROYECTO (el nombre fijo del proyecto de compose)"
[ -n "${RESPALDO_AGE_DESTINATARIO:-}" ] || config "falta RESPALDO_AGE_DESTINATARIO (la llave pública de age)"
if [ -n "${RESPALDO_S3_URL:-}" ]; then
  [[ "$RESPALDO_S3_URL" == https://* ]] || config "RESPALDO_S3_URL no es https: las llaves viajarían en claro"
  for v in RESPALDO_S3_BUCKET RESPALDO_S3_LLAVE RESPALDO_S3_SECRETO; do [ -n "${!v:-}" ] || config "falta $v"; done
elif [ -z "${RESPALDO_DESTINO:-}" ]; then
  config "sin destino fuera de sitio (RESPALDO_S3_*): una copia solo en el VPS se pierde con el VPS"
fi
for b in docker tar gzip sha256sum age rclone; do command -v "$b" >/dev/null || config "falta el programa $b"; done

LOCAL=${RESPALDO_LOCAL:-/var/backups/agentes}
DIAS=${RESPALDO_DIAS_LOCAL:-7}
FECHA=${RESPALDO_FECHA:-$(date +%F)}
HOMES=${AGENTES_HOMES-"negocio=/opt/hermes/negocio/.hermes clientes=/opt/hermes/clientes/.hermes"}
SERVICIOS=${AGENTES_SERVICIOS-"negocio=hermes-negocio clientes=hermes"}
VERTICALES=(negocio clientes)
ARCHIVO="$LOCAL/$FECHA.tar.gz.age"
ESTADO="$LOCAL/estado"  # solo números (filas por vertical): lo que hace falta para saber si la bitácora encogió

[[ "$FECHA" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]] || config "RESPALDO_FECHA no es AAAA-MM-DD"
mkdir -p "$LOCAL"
[ ! -e "$ARCHIVO" ] || falla "ya hay un respaldo con la fecha $FECHA ($ARCHIVO): no se pisa"

export COMPOSE_PROFILES=grafo,hermes
dc() {
  docker compose -p "$AGENTES_PROYECTO" --project-directory "$AGENTES_DIR" -f "$AGENTES_DIR/docker-compose.yml" \
    ${AGENTES_ENV_FILE:+--env-file "$AGENTES_ENV_FILE"} "$@"
}
de() { local par; for par in $1; do [ "${par%%=*}" = "$2" ] && { echo "${par#*=}"; return; }; done; }

STAGING=$(mktemp -d "${TMPDIR:-/var/tmp}/respaldo-agentes.XXXXXX")
PARADOS=()
limpia() {
  local s
  for s in "${PARADOS[@]}"; do dc start "$s" >/dev/null 2>&1 || echo "✗ no volvió a arrancar $s: revísalo" >&2; done
  rm -rf "$STAGING" "$STAGING.manifiesto"
}
trap limpia EXIT

# --- 1. La bitácora, un volcado por vertical con su rol (D-6 a) --------------------------------------------------
declare -A FILAS ULTIMO
for v in "${VERTICALES[@]}"; do
  dc exec -T grafo-db pg_dump -U "grafo_$v" -d grafo --data-only --column-inserts --enable-row-security \
    --table=bitacora.evaluaciones > "$STAGING/bitacora-$v.sql" || falla "pg_dump de la bitácora de $v"
  FILAS[$v]=$(grep -c '^INSERT INTO bitacora\.evaluaciones ' "$STAGING/bitacora-$v.sql" || true)
  ULTIMO[$v]=$(dc exec -T grafo-db psql -U "grafo_$v" -d grafo -Atc \
    "select coalesce((select id::text || ' ' || creada::text from bitacora.evaluaciones order by creada desc, id desc limit 1), '')") \
    || falla "no pude leer la última evaluación de $v"
done

# --- 2. Que ninguna haya encogido ---------------------------------------------------------------------------------
if [ -f "$ESTADO" ]; then
  for v in "${VERTICALES[@]}"; do
    antes=$(sed -n "s/^$v=//p" "$ESTADO")
    [ -z "$antes" ] || [ "${FILAS[$v]}" -ge "$antes" ] \
      || falla "la bitácora de $v encogió: $antes filas en el respaldo anterior, ${FILAS[$v]} ahora. Es de solo añadir: ¿cambió el volumen o el nombre del proyecto? No subo nada"
  done
fi

# --- 3. Cada HOME, en frío ----------------------------------------------------------------------------------------
for v in "${VERTICALES[@]}"; do
  home=$(de "$HOMES" "$v")
  [ -n "$home" ] && [ -d "$home" ] || falla "no encuentro el HOME de $v (${home:-sin ruta en AGENTES_HOMES})"
  svc=$(de "$SERVICIOS" "$v")
  if [ -n "$svc" ] && [ -n "$(dc ps -q --status running "$svc" 2>/dev/null)" ]; then
    dc stop "$svc" >/dev/null || falla "no pude parar $svc para copiar su HOME en frío"
    PARADOS+=("$svc")
  fi
  tar -C "$home" -cf "$STAGING/home-$v.tar" \
    --exclude=./.disk_reserve --exclude=./models_dev_cache.json \
    --exclude=./cache --exclude=./image_cache --exclude=./audio_cache . || falla "no pude empaquetar el HOME de $v"
  if [ -n "$svc" ] && [ "${#PARADOS[@]}" -gt 0 ] && [ "${PARADOS[-1]}" = "$svc" ]; then
    dc start "$svc" >/dev/null || falla "no volvió a arrancar $svc"
    unset 'PARADOS[-1]'
  fi
done

# --- 4. El manifiesto ---------------------------------------------------------------------------------------------
identidad=$(dc exec -T grafo python -c 'import json, urllib.request
print(json.load(urllib.request.urlopen("http://127.0.0.1:3000/health", timeout=10)).get("identidad") or "")' 2>/dev/null || true)
commit=$(git -C "$AGENTES_DIR" rev-parse HEAD 2>/dev/null || echo desconocido)
# Se escribe FUERA de la carpeta y se mueve al final: con `> $STAGING/manifiesto.json`, la redirección crea el archivo
# vacío antes de que el bucle recorra la carpeta, y el manifiesto se anotaba su propia huella (vacía).
{
  printf '{\n  "fecha": "%s",\n  "commit": "%s",\n  "identidad": "%s",\n  "verticales": {\n' \
    "$FECHA" "$commit" "${identidad:-no disponible}"
  sep=""
  for v in "${VERTICALES[@]}"; do
    printf '%s    "%s": {"filas": %s, "ultima": "%s"}' "$sep" "$v" "${FILAS[$v]}" "${ULTIMO[$v]}"
    sep=$',\n'
  done
  printf '\n  },\n  "archivos": {\n'
  sep=""
  for f in "$STAGING"/*; do
    printf '%s    "%s": "sha256:%s"' "$sep" "$(basename "$f")" "$(sha256sum "$f" | cut -d' ' -f1)"
    sep=$',\n'
  done
  printf '\n  },\n  "programas": {"pg_dump": "%s", "age": "%s", "rclone": "%s"}\n}\n' \
    "$(dc exec -T grafo-db pg_dump --version | tr -d '\r')" "$(age --version)" "$(rclone version 2>/dev/null | head -n1)"
} > "$STAGING.manifiesto"
mv "$STAGING.manifiesto" "$STAGING/manifiesto.json"

# --- 5. Empaquetar, comprimir y cifrar con la llave PÚBLICA ---------------------------------------------------------
if [[ "$RESPALDO_AGE_DESTINATARIO" == age1* ]]; then destino=(-r "$RESPALDO_AGE_DESTINATARIO")
else destino=(-R "$RESPALDO_AGE_DESTINATARIO"); fi
tar -C "$STAGING" -cf - . | gzip -9 | age "${destino[@]}" -o "$ARCHIVO.parcial" || falla "no pude cifrar el archivo"
age "${destino[@]}" -o "$LOCAL/$FECHA.manifiesto.json.age" "$STAGING/manifiesto.json" || falla "no pude cifrar el manifiesto"

# --- 6. Fuera de sitio (rclone; las llaves por el entorno, nunca en la línea de comandos) ---------------------------
if [ -n "${RESPALDO_S3_URL:-}" ]; then
  export RCLONE_S3_PROVIDER=Cloudflare RCLONE_S3_ENDPOINT="$RESPALDO_S3_URL" \
    RCLONE_S3_ACCESS_KEY_ID="$RESPALDO_S3_LLAVE" RCLONE_S3_SECRET_ACCESS_KEY="$RESPALDO_S3_SECRETO"
  remoto=":s3:$RESPALDO_S3_BUCKET/agentes/$FECHA.tar.gz.age"
  extra=(--s3-no-check-bucket)
else
  remoto="$RESPALDO_DESTINO/$FECHA.tar.gz.age"
  extra=()
fi
rclone copyto "${extra[@]}" "$ARCHIVO.parcial" "$remoto" || { rm -f "$ARCHIVO.parcial"; falla "rclone no pudo subirlo"; }
mv "$ARCHIVO.parcial" "$ARCHIVO"

# --- 7. Estado, rotación de la copia local y marca de éxito ---------------------------------------------------------
{ for v in "${VERTICALES[@]}"; do echo "$v=${FILAS[$v]}"; done; echo "fecha=$FECHA"; } > "$ESTADO"
ls -1 "$LOCAL"/*.tar.gz.age 2>/dev/null | sort | head -n "-$DIAS" | while read -r viejo; do
  rm -f "$viejo" "${viejo%.tar.gz.age}.manifiesto.json.age"
done
date -Iseconds > "$LOCAL/ultimo-ok"
echo "✓ respaldo $FECHA: negocio ${FILAS[negocio]} filas, clientes ${FILAS[clientes]} filas, dos HOME; $(du -h "$ARCHIVO" | cut -f1) cifrado, subido a $([ -n "${RESPALDO_S3_URL:-}" ] && echo "s3:$RESPALDO_S3_BUCKET" || echo "$RESPALDO_DESTINO")"
