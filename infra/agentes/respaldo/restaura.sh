#!/usr/bin/env bash
# restaura.sh — el ensayo del GATE 3 (PRP-028, fase 1): restaura un respaldo de respalda.sh en un grafo LIMPIO y prueba
# su contenido, no solo que el archivo abre. Lo corre el laboratorio, donde está la llave privada (D-7).
#
#   bash infra/agentes/respaldo/restaura.sh <archivo.tar.gz.age> <llave-privada-age>
#
# Pasos: descifra; comprueba el sha256 de cada archivo contra el manifiesto; instala un grafo nuevo en un proyecto de
# compose PROPIO del ensayo (nunca el de producción: lo baja con sus volúmenes al empezar y al terminar); regenera el
# conocimiento desde el pin del checkout; carga la bitácora de cada vertical CON SU ROL (la RLS y el disparador de solo
# añadir quedan como en producción) y corre las tres aserciones:
#   1. las filas de cada vertical son las del manifiesto, y está la última evaluación que había al empezar el respaldo
#      (se lee antes del volcado: las verticales siguen escribiendo, así que el volcado puede traer más, nunca menos);
#   2. una evaluación de cada vertical se REPRODUCE (`POST /evaluaciones/{id}/reproduccion`) con el mismo resultado,
#      sobre el conocimiento regenerado: la bitácora restaurada sirve, no solo existe;
#   3. cada HOME trae SOUL.md, AGENTS.md, MEMORY.md y config.yaml, y los tres primeros son los del commit desplegado.
# Antes de la 2, la identidad del conocimiento regenerado tiene que ser la del manifiesto: si no, el checkout no está en
# el commit del respaldo, y eso se dice así y no como «no se reprodujo». Los .env van en el archivo y se comprueba que
# están; nunca se imprimen.
# Al final dice cuánto tardó (el RTO de ESTE ensayo, en esta máquina: no incluye levantar un VPS) y la edad de la copia
# (el RPO de esa copia).
#
# Configuración, por variables:
#   ENSAYO_DIR        el checkout con docker-compose.yml, en el commit del manifiesto (si no, la aserción 3 lo dice)
#   ENSAYO_PROYECTO   el proyecto de compose del ensayo (por defecto grafo-ensayo; nunca el de producción)
#   ENSAYO_ENV_FILE   el .env del ensayo: claves NUEVAS del grafo (no las de producción) y los tokens de las verticales
#   ENSAYO_CONSERVA   1 deja el ensayo arriba al terminar (para mirar a mano)
#
# Exit: 0 las tres aserciones en verde · 1 alguna en rojo o algo falló · 2 mal configurado.
set -euo pipefail
umask 077

ARCHIVO=${1:-}; LLAVE=${2:-}
config() { echo "✗ ensayo mal configurado: $*" >&2; exit 2; }
rojo() { echo "✗ $*" >&2; exit 1; }
[ -f "$ARCHIVO" ] || config "uso: restaura.sh <archivo.tar.gz.age> <llave-privada-age>"
[ -f "$LLAVE" ] || config "no encuentro la llave privada"
[ -n "${ENSAYO_DIR:-}" ] && [ -f "$ENSAYO_DIR/docker-compose.yml" ] || config "ENSAYO_DIR no tiene docker-compose.yml"
[ -n "${ENSAYO_ENV_FILE:-}" ] && [ -f "$ENSAYO_ENV_FILE" ] || config "falta ENSAYO_ENV_FILE"
PROYECTO=${ENSAYO_PROYECTO:-grafo-ensayo}
[[ "$PROYECTO" == *ensayo* || "$PROYECTO" == *prueba* ]] \
  || config "ENSAYO_PROYECTO=$PROYECTO no parece un ensayo: este script baja el proyecto con sus volúmenes"
for b in docker tar gzip sha256sum age git; do command -v "$b" >/dev/null || config "falta el programa $b"; done

INICIO=$(date +%s)
VERTICALES=(negocio clientes)
DIR=$(mktemp -d "${TMPDIR:-/tmp}/ensayo-agentes.XXXXXX")
dc() {
  docker compose -p "$PROYECTO" --project-directory "$ENSAYO_DIR" -f "$ENSAYO_DIR/docker-compose.yml" \
    --env-file "$ENSAYO_ENV_FILE" --profile grafo --profile grafo-instala "$@"
}
fin() {
  [ "${ENSAYO_CONSERVA:-0}" = 1 ] || dc down -v --remove-orphans >/dev/null 2>&1 || true
  rm -rf "$DIR"
}
trap fin EXIT

# --- descifrar y comprobar huellas ---------------------------------------------------------------------------------
mkdir -p "$DIR/archivo"
age -d -i "$LLAVE" "$ARCHIVO" | gzip -d | tar -x -C "$DIR/archivo" \
  || rojo "no se pudo descifrar o abrir el archivo (¿llave equivocada o archivo dañado?)"
M="$DIR/archivo/manifiesto.json"
[ -f "$M" ] || rojo "el archivo no trae manifiesto"
campo() { sed -n "s/^  \"$1\": \"\(.*\)\",\{0,1\}$/\1/p" "$M"; }
filas() { sed -n "s/^    \"$1\": {\"filas\": \([0-9]*\), .*/\1/p" "$M"; }
ultima() { sed -n "s/^    \"$1\": {\"filas\": [0-9]*, \"ultima\": \"\(.*\)\"}.*/\1/p" "$M"; }
huellas=$(sed -n 's/^    "\([^"]*\)": "sha256:\([0-9a-f]\{64\}\)".*/\2  \1/p' "$M")
[ -n "$huellas" ] || rojo "el manifiesto no trae huellas"
( cd "$DIR/archivo" && echo "$huellas" | sha256sum -c --quiet - ) || rojo "una huella no coincide con el manifiesto"
for v in "${VERTICALES[@]}"; do [ -f "$DIR/archivo/bitacora-$v.sql" ] && [ -f "$DIR/archivo/home-$v.tar" ] \
  || rojo "al archivo le falta la bitácora o el HOME de $v"; done
for e in env-negocio env-clientes env-grafo; do [ -s "$DIR/archivo/$e" ] || rojo "al archivo le falta $e (los .env del servidor)"; done
FECHA=$(campo fecha); COMMIT=$(campo commit)
echo "· archivo del $FECHA (commit ${COMMIT:0:12}), huellas en orden"

# --- un grafo limpio, el conocimiento desde el pin, la bitácora con el rol de cada vertical -------------------------
dc down -v --remove-orphans >/dev/null 2>&1 || true
dc build grafo-instala >/dev/null 2>&1 || rojo "no se pudo construir el grafo del ensayo"
dc up -d grafo-db >/dev/null 2>&1 || rojo "no arrancó el Postgres del ensayo"
for _ in $(seq 1 60); do dc exec -T grafo-db pg_isready -U postgres -d grafo >/dev/null 2>&1 && break; sleep 1; done
dc run --rm grafo-instala >/dev/null 2>&1 || rojo "falló la instalación del grafo del ensayo"
dc run --rm grafo-migra >/dev/null 2>&1 || rojo "falló la siembra del conocimiento desde el pin"
for v in "${VERTICALES[@]}"; do
  dc exec -T grafo-db psql -q -v ON_ERROR_STOP=1 -U "grafo_$v" -d grafo < "$DIR/archivo/bitacora-$v.sql" >/dev/null \
    || rojo "no se pudo cargar la bitácora de $v con su rol"
done
dc up -d grafo >/dev/null 2>&1 || rojo "no arrancó el grafo del ensayo"

# --- aserción 1: filas y última evaluación ---------------------------------------------------------------------------
for v in "${VERTICALES[@]}"; do
  esperadas=$(filas "$v"); hay=$(dc exec -T grafo-db psql -U "grafo_$v" -d grafo -Atc 'select count(*) from bitacora.evaluaciones')
  [ -n "$esperadas" ] && [ "$hay" = "$esperadas" ] || rojo "aserción 1: $v tiene $hay filas y el manifiesto dice ${esperadas:-?}"
  u=$(ultima "$v")
  if [ -n "$u" ]; then
    esta=$(echo "select count(*) from bitacora.evaluaciones where id::text || ' ' || creada::text = :'u';" \
      | dc exec -T grafo-db psql -U "grafo_$v" -d grafo -At -v u="$u")
    [ "$esta" = 1 ] || rojo "aserción 1: falta la última evaluación de $v que había al respaldar ($u)"
  fi
done
echo "✓ aserción 1: negocio $(filas negocio) filas, clientes $(filas clientes) filas, con la última evaluación de cada una"

# --- aserción 2: una evaluación de cada vertical se reproduce ---------------------------------------------------------
for _ in $(seq 1 60); do
  dc exec -T grafo python -c 'import urllib.request; urllib.request.urlopen("http://127.0.0.1:3000/health", timeout=3)' \
    >/dev/null 2>&1 && break; sleep 1
done
IDENTIDAD=$(campo identidad)
cargada=$(dc exec -T grafo python -c 'import json, urllib.request
print(json.load(urllib.request.urlopen("http://127.0.0.1:3000/health", timeout=10)).get("identidad") or "")' 2>/dev/null || true)
[ "$IDENTIDAD" = "no disponible" ] || [ "$cargada" = "$IDENTIDAD" ] \
  || rojo "el conocimiento regenerado (${cargada:-sin identidad}) no es el del respaldo ($IDENTIDAD): ¿ENSAYO_DIR está en el commit ${COMMIT:0:12}?"
for v in "${VERTICALES[@]}"; do
  ident=$(ultima "$v"); ident=${ident%% *}
  if [ -z "$ident" ]; then echo "· aserción 2: $v no tiene evaluaciones que reproducir"; continue; fi
  r=$(dc exec -T -e VERTICAL="$v" -e IDENT="$ident" grafo python -c 'import json, os, urllib.request
token = os.environ["GRAFO_TOKEN_" + os.environ["VERTICAL"].upper()]
req = urllib.request.Request("http://127.0.0.1:3000/evaluaciones/" + os.environ["IDENT"] + "/reproduccion",
                             method="POST", headers={"Authorization": "Bearer " + token})
try:
    print(json.load(urllib.request.urlopen(req, timeout=20))["reproducida"])
except urllib.error.HTTPError as e:
    print("HTTP", e.code, e.read(300).decode(errors="replace").replace("\n", " "))' 2>/dev/null || echo "sin respuesta del grafo")
  [ "$r" = True ] || rojo "aserción 2: la evaluación de $v no se reprodujo ($r)"
done
echo "✓ aserción 2: una evaluación de cada vertical se reproduce igual sobre el conocimiento regenerado"

# --- aserción 3: los HOME ----------------------------------------------------------------------------------------------
for v in "${VERTICALES[@]}"; do
  h="$DIR/home-$v"; mkdir -p "$h"; tar -C "$h" -xf "$DIR/archivo/home-$v.tar"
  for a in SOUL.md AGENTS.md MEMORY.md config.yaml; do [ -s "$h/$a" ] || rojo "aserción 3: el HOME de $v no trae $a"; done
  for a in SOUL.md AGENTS.md MEMORY.md; do
    git -C "$ENSAYO_DIR" show "$COMMIT:hermes/verticales/$v/$a" 2>/dev/null | cmp -s - "$h/$a" \
      || rojo "aserción 3: $a de $v no es el del commit ${COMMIT:0:12}"
  done
done
echo "✓ aserción 3: los dos HOME traen sus cuatro archivos, y SOUL, AGENTS y MEMORY son los del commit; los tres .env, dentro"

FIN=$(date +%s)
edad=$(( ( $(date +%s) - $(date -d "$FECHA" +%s) ) / 3600 ))
echo "✓ GATE 3 en verde. Restaurar tomó $(( FIN - INICIO )) s en esta máquina (no incluye levantar un VPS). La copia tiene ~${edad} h."
