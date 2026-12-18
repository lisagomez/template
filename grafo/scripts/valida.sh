#!/usr/bin/env bash
# El comando de validación del grafo: lint, formato, tipos, tamaño, pruebas y paridad, en uno.
#
#   bash grafo/scripts/valida.sh               # todo, con Postgres real (Docker) obligatorio
#   bash grafo/scripts/valida.sh --sin-docker  # sin las pruebas contra Postgres: lo dice, no lo cuenta como pasado
#
# Los entornos de Python se preparan desde los locks con hashes (`requirements-dev.lock`), uno por servicio, en
# GRAFO_VENVS (por defecto ~/.cache/grafo-venvs). Se rehacen solo si su lock cambió. Necesita `uv` y, para la
# paridad, `node` y el dist de tools/grafo-conocimiento (se construye si falta).
set -euo pipefail

GRAFO="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
RAIZ="$(cd "$GRAFO/.." && pwd)"
VENVS="${GRAFO_VENVS:-$HOME/.cache/grafo-venvs}"
SIN_DOCKER=0
[[ "${1:-}" == "--sin-docker" ]] && SIN_DOCKER=1
export PYTHONDONTWRITEBYTECODE=1 RUFF_CACHE_DIR="$VENVS/.ruff" MYPY_CACHE_DIR="$VENVS/.mypy"

paso() { printf '\n▸ %s\n' "$*"; }

entorno() {  # entorno <servicio>: el venv de su lock de desarrollo, rehecho si el lock cambió
  local servicio="$1" venv="$VENVS/$1" lock="$GRAFO/$1/requirements-dev.lock"
  local huella
  huella="$(sha256sum "$lock" | cut -d' ' -f1)"
  if [[ ! -f "$venv/.lock" || "$(cat "$venv/.lock")" != "$huella" ]]; then
    rm -rf "$venv"
    uv venv -q -p 3.12 "$venv"
    VIRTUAL_ENV="$venv" uv pip install -q --require-hashes -r "$lock"
    echo "$huella" > "$venv/.lock"
  fi
  echo "$venv/bin"
}

mkdir -p "$VENVS"
S="$(entorno servicio)"; A="$(entorno a2a)"; G="$(entorno gate)"

paso "ruff: lint y formato"
"$S/ruff" check "$GRAFO"
"$S/ruff" format --check "$GRAFO"

paso "mypy --strict (sin Any explícito en el servicio)"
cfg="$GRAFO/pyproject.toml"
(cd "$GRAFO/servicio" && "$S/mypy" --config-file "$cfg" ajustes.py app.py bitacora.py contrato.py db.py evaluador.py \
  migra.py nucleo.py publica.py salud.py schemas.py secreto.py valida.py)
(cd "$GRAFO/servicio/seed" && MYPYPATH=.. "$S/mypy" --config-file "$cfg" desde_paquete.py gen_seed_sql.py \
  diferencias.py actualiza_paquete.py)
(cd "$GRAFO/paridad" && MYPYPATH=../servicio:../servicio/seed "$S/mypy" --config-file "$cfg" casos.py corre.py \
  frente_a_hermes.py)
(cd "$GRAFO/a2a" && "$A/mypy" --config-file "$cfg" app.py card.py executor.py)
(cd "$GRAFO/gate" && "$G/mypy" --config-file "$cfg" app.py asgi.py)
(cd "$GRAFO/puente" && "$G/mypy" --config-file "$cfg" mcp_grafo.py)
(cd "$GRAFO/scripts" && "$S/mypy" --config-file "$cfg" en_vivo.py mide_tamano.py)

paso "tamaño: funciones ≤ 50 líneas y archivos ≤ 500"
"$S/python" "$GRAFO/scripts/mide_tamano.py"

paso "pruebas"
if [[ $SIN_DOCKER == 1 ]]; then
  echo "  (--sin-docker: las pruebas contra Postgres real NO se corren: no medido)"
  (cd "$GRAFO/servicio" && "$S/python" -m pytest tests -q -m "not pg")
else
  (cd "$GRAFO/servicio" && GRAFO_PG_OBLIGATORIO=1 "$S/python" -m pytest tests -q)
fi
(cd "$GRAFO/a2a" && "$A/python" -m pytest tests -q)
(cd "$GRAFO/gate" && "$G/python" -m pytest tests -q)
(cd "$GRAFO/puente" && PYTHONPATH=. "$G/python" -m pytest tests -q -p no:cacheprovider)

paso "seed: lo generado es lo que da el pin"
"$S/python" "$GRAFO/servicio/seed/desde_paquete.py" --check
"$S/python" "$GRAFO/servicio/seed/gen_seed_sql.py" --check
"$S/python" "$GRAFO/servicio/seed/gen_seed_sql.py" --comprueba

paso "paridad: con el motor TS y frente al motor de Hermes en e122f54"
[[ -f "$RAIZ/tools/grafo-conocimiento/dist/index.js" ]] || npm --prefix "$RAIZ/tools/grafo-conocimiento" run -s build
"$S/python" "$GRAFO/paridad/corre.py"
"$S/python" "$GRAFO/paridad/frente_a_hermes.py" > /dev/null && echo "frente a Hermes e122f54: solo lo declarado"

printf '\n✓ grafo: todo en verde%s\n' "$([[ $SIN_DOCKER == 1 ]] && echo ' (sin Postgres real: no medido)')"
