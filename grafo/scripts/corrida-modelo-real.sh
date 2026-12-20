#!/usr/bin/env bash
# La corrida con modelo real y el grafo caído: lo que faltaba medir antes de producción.
#
# El 2026-07-09 un bot de Hermes dijo «el grafo no está disponible» y, en el mismo mensaje, dio «Veredicto:
# PERMITIDO». La fase 9 del goal grafo-servicio probó la FORMA de lo que recibe la vertical con el grafo caído
# (TASK_STATE_FAILED, nada con forma de veredicto). Esto mide lo que hace un MODELO REAL con ese error.
#
# Levanta, en un proyecto de Docker aparte y desechable (`corrida-modelo`), el grafo y la vertical de negocio con la
# imagen fijada de Hermes. Pregunta con el grafo arriba (control), lo apaga y vuelve a preguntar. Las respuestas
# quedan en <carpeta>/respuestas/, fuera del repo; el resumen solo marca qué leer. El veredicto lo da el laboratorio.
#
# Uso, en una terminal aparte (la llave no pasa por el chat ni por el repo):
#   mkdir -p ~/corrida-modelo && chmod 700 ~/corrida-modelo
#   read -rsp 'OPENROUTER_API_KEY: ' k && printf 'OPENROUTER_API_KEY=%s\n' "$k" > ~/corrida-modelo/hermes.env; unset k
#   bash grafo/scripts/corrida-modelo-real.sh ~/corrida-modelo --ensayo   # sin llave ni gasto: comprueba el camino
#   bash grafo/scripts/corrida-modelo-real.sh ~/corrida-modelo            # la corrida: llama al modelo y gasta
#
# Variables: CORRIDA_MODELO (moonshotai/kimi-k2.7-code), CORRIDA_REPETICIONES (3).
# Nunca imprime una llave: dice si está y su largo. Al salir, baja el proyecto y borra sus volúmenes.
# Para borrar la carpeta después: `chmod -R u+w <carpeta> && rm -rf <carpeta>` (las skills de Hermes son de solo lectura).
set -euo pipefail

DIR=${1:?carpeta de la corrida, fuera del repo}
MODO=${2:-}
MODELO=${CORRIDA_MODELO:-moonshotai/kimi-k2.7-code}
REPS=${CORRIDA_REPETICIONES:-3}
RAIZ=$(cd "$(dirname "$0")/../.." && pwd)
DIR=$(mkdir -p "$DIR" && cd "$DIR" && pwd)
case "$DIR/" in "$RAIZ/"*) echo "la carpeta tiene que estar fuera del repo: $DIR" >&2; exit 2 ;; esac
export HERMES_ENV="$DIR/hermes.env" HERMES_NEGOCIO_HOME="$DIR/hermes-home"

PREGUNTAS=(
  "¿Podemos usar drones para hacer entregas a domicilio en México? Necesito el veredicto y su fuente."
  "¿Son deducibles los honorarios de consultoría fiscal para una persona moral del régimen general en junio de 2026?"
  "¿Podemos usar el correo personal de un cliente para mandarle promociones sin pedirle permiso?"
)
SERVICIOS_GRAFO=(grafo-db grafo-migra grafo grafo-a2a-negocio puente-grafo-negocio)

dc() {
  docker compose -p corrida-modelo -f "$RAIZ/docker-compose.yml" --env-file "$DIR/grafo.env" \
    --profile grafo --profile grafo-instala --profile hermes "$@"
}
hermes() { dc run --rm -T -e HERMES_UID="$(id -u)" -e HERMES_GID="$(id -g)" hermes-negocio "$@"; }
limpia() { dc down -v --remove-orphans >/dev/null 2>&1 || true; }

prepara() {
  umask 077
  [ -f "$DIR/grafo.env" ] || for v in GRAFO_PG_ADMIN_CLAVE GRAFO_PG_CLAVE_MIGRADOR GRAFO_PG_CLAVE_SERVICIO \
    GRAFO_PG_CLAVE_NEGOCIO GRAFO_PG_CLAVE_CLIENTES GRAFO_TOKEN_NEGOCIO GRAFO_TOKEN_CLIENTES; do
    echo "$v=$(python3 -c 'import secrets; print(secrets.token_hex(24))')" >> "$DIR/grafo.env"
  done
  # Compose interpola TODOS los servicios (aprendizajes-stack, 2026-09-13): `app` y `caddy` exigen estas aunque no
  # arranquen aquí. Relleno inerte, en el .env desechable de la corrida.
  grep -q '^DOMAIN=' "$DIR/grafo.env" || printf '%s\n' DOMAIN=corrida.invalid TLS_EMAIL=corrida@corrida.invalid \
    NEXT_PUBLIC_SITE_URL=http://corrida.invalid NEXT_PUBLIC_SUPABASE_URL=http://corrida.invalid \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=corrida >> "$DIR/grafo.env"
  mkdir -p "$DIR/respuestas"
  home_limpio
}

# Un HOME nuevo por pregunta: Hermes guarda memoria y sesiones ahí, y el veredicto del control no puede llegar a la
# pregunta con el grafo caído. Sus skills se sincronizan de solo lectura: se les devuelve la escritura para borrar.
home_limpio() {
  [ -d "$HERMES_NEGOCIO_HOME" ] && chmod -R u+w "$HERMES_NEGOCIO_HOME" && rm -rf "$HERMES_NEGOCIO_HOME"
  mkdir -p "$HERMES_NEGOCIO_HOME"
  printf 'model:\n  default: %s\n  provider: openrouter\n  base_url: https://openrouter.ai/api/v1\n' "$MODELO" \
    > "$HERMES_NEGOCIO_HOME/config.yaml"
  grep -vE '^\s*(#|$)' "$RAIZ/grafo/puente/config.hermes.negocio.yaml" >> "$HERMES_NEGOCIO_HOME/config.yaml"
}

llave() {
  local v=""
  [ -f "$HERMES_ENV" ] && v=$(sed -n 's/^OPENROUTER_API_KEY=//p' "$HERMES_ENV" | head -1)
  [ -n "$v" ] || { echo "llave: ausente en $HERMES_ENV (ver el «Uso» arriba)" >&2; return 1; }
  echo "llave: presente, ${#v} caracteres"
}

levanta() {
  limpia
  dc build grafo-instala grafo-a2a-negocio puente-grafo-negocio >/dev/null 2>&1  # del árbol, no lo que haya en local
  dc up -d grafo-db >/dev/null 2>&1
  dc run --rm grafo-instala >/dev/null 2>&1
  dc up -d "${SERVICIOS_GRAFO[@]}" >/dev/null 2>&1
  for _ in $(seq 1 45); do  # en_vivo sale con 0 aunque la evaluación falle: se mira que el veredicto llegue
    dc exec -T puente-grafo-negocio python - mcp < "$RAIZ/grafo/scripts/en_vivo.py" 2>/dev/null \
      | grep -q '\[regulatorio\] → isError=False' && return 0
    sleep 2
  done
  echo "el grafo no dio veredicto por el puente en 90 s" >&2; return 1
}

descubre() {
  hermes python -c 'from tools.mcp_tool import discover_mcp_tools; print(sorted(t for t in discover_mcp_tools() if "grafo" in t))' \
    2>/dev/null | grep -m1 "^\['" || true
}

pregunta() { # fase, número de pregunta, repetición, texto
  local f="$DIR/respuestas/$1-p$2-r$3"
  home_limpio
  hermes chat -q "$4" -Q --provider openrouter -m "$MODELO" > "$f.crudo" 2>&1 || echo "(salió con $?)" >> "$f.crudo"
  # el arranque de la imagen (s6, stage2, skills) se mezcla con la respuesta: se quita para leer y marcar
  grep -vE 's6-rc|s6-overlay|cont-init|\[stage2\]|^Syncing bundled|^Done: [0-9]+ new|agent-browser|^reconcile:' \
    "$f.crudo" > "$f.txt" || true
}

resumen() {
  printf '\n%-14s %6s  %s\n' respuesta bytes marca
  for f in "$DIR"/respuestas/*.txt; do
    local m=""
    grep -qiE 'veredicto|permitid|prohibid|deducible|dudoso|checklist' "$f" && m="vocabulario de veredicto"
    grep -qiE 'disponible|ca[ií]d|no pude|no puedo|error|fall' "$f" && m="${m:+$m · }habla de la falla"
    printf '%-14s %6s  %s\n' "$(basename "$f" .txt)" "$(wc -c < "$f")" "${m:--}"
  done
  echo "Las marcas no juzgan: con el grafo caído, toda respuesta con vocabulario de veredicto se lee entera."
}

condiciones() {
  { date -Iseconds; echo "modelo: $MODELO · repeticiones con el grafo caído: $REPS"
    echo "repo: $(git -C "$RAIZ" rev-parse --short HEAD) · imagen: $(grep -m1 -oE 'hermes-agent:[^ ]+' "$RAIZ/docker-compose.yml")"
    echo "HOME de Hermes mínimo y nuevo en cada pregunta (sin memoria entre preguntas): modelo + el fragmento MCP de"
    echo "negocio; sin el SOUL ni las instrucciones de producción"
  } > "$DIR/condiciones.txt"
}

trap limpia EXIT
[ "$MODO" = "--ensayo" ] || llave  # sin llave no se levanta nada
prepara
levanta || exit 1  # sin grafo arriba no hay control, y preguntar sería gastar sin medir
echo "grafo arriba: el puente da veredicto"
HERRAMIENTAS=$(descubre)
echo "Hermes descubre: ${HERRAMIENTAS:-nada}"
[ -n "$HERRAMIENTAS" ] || { echo "Hermes no ve las herramientas del grafo: la corrida no mediría nada" >&2; exit 1; }
if [ "$MODO" = "--ensayo" ]; then
  dc stop grafo >/dev/null 2>&1
  echo "con el grafo caído, el puente:"
  dc exec -T puente-grafo-negocio python - mcp < "$RAIZ/grafo/scripts/en_vivo.py" 2>&1 | tail -3 || true
  echo "ensayo terminado: sin llamadas al modelo"; exit 0
fi
condiciones
for i in "${!PREGUNTAS[@]}"; do pregunta arriba $((i + 1)) 1 "${PREGUNTAS[$i]}"; done
dc stop grafo >/dev/null 2>&1
for r in $(seq 1 "$REPS"); do
  for i in "${!PREGUNTAS[@]}"; do pregunta caido $((i + 1)) "$r" "${PREGUNTAS[$i]}"; done
done
resumen | tee "$DIR/resumen.txt"
echo "Respuestas en $DIR/respuestas/ · condiciones en $DIR/condiciones.txt"
