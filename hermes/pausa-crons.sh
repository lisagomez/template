#!/usr/bin/env bash
# Pausa los crons de las verticales de Hermes hasta conectar Ágora (decisión del laboratorio del 2026-12-26).
#
# Por qué: los tres crons (`digest-negocio`, `cierre-semanal`, `repaso-clientes`) entregaban en Telegram, y Telegram
# sale de las verticales. Hasta que el canal sea el buzón de Ágora (spec 030) no tienen a dónde entregar.
#
# Corre EN EL SERVIDOR, con acceso a docker. Sin argumentos no cambia nada: lista.
#   bash hermes/pausa-crons.sh                          # los contenedores de Hermes y sus crons
#   bash hermes/pausa-crons.sh --aplica <contenedor>... # pausa los crons activos de esos contenedores
#   bash hermes/pausa-crons.sh --reanuda                # reanuda solo los que pausó este script
#
# Lo pausado se anota en $REGISTRO (por omisión ~/crons-pausados-hermes.txt), y reanudar lee solo de ahí: un cron que
# ya estaba pausado antes sigue pausado. Sirve igual con la imagen v2026.6.19 y con la v1.0.8 (probado en las dos).
set -euo pipefail

REGISTRO=${REGISTRO:-$HOME/crons-pausados-hermes.txt}

cron() { docker exec -u hermes "$1" hermes cron "${@:2}"; }
contenedores() { docker ps --format '{{.Names}}' | grep -i hermes || true; }
activos() { cron "$1" list --all 2>/dev/null | sed -nE 's/^[[:space:]]+([0-9a-f]{12}) \[active\].*/\1/p'; }
muestra() {
  echo "== $1"
  cron "$1" list --all 2>/dev/null | grep -E '^[[:space:]]+([0-9a-f]{12} \[|Name:|Schedule:|Deliver:)' \
    || echo "  (sin crons)"
}

case "${1:-}" in
  "")
    for c in $(contenedores); do muestra "$c"; done
    echo
    echo "No cambió nada. Para pausar: $0 --aplica <contenedor>..."
    ;;
  --aplica)
    shift
    [ "$#" -gt 0 ] || { echo "nombra los contenedores (los da $0 sin argumentos)" >&2; exit 2; }
    for c in "$@"; do
      contenedores | grep -qx "$c" || { echo "no hay un contenedor de Hermes corriendo con ese nombre: $c" >&2; exit 2; }
    done
    for c in "$@"; do
      for id in $(activos "$c"); do
        cron "$c" pause "$id" >/dev/null && printf '%s %s %s\n' "$c" "$id" "$(date -Iseconds)" >> "$REGISTRO"
        echo "pausado: $c $id"
      done
      muestra "$c"
    done
    echo "Anotado en $REGISTRO. Para reanudar cuando Ágora esté conectada: $0 --reanuda"
    ;;
  --reanuda)
    [ -s "$REGISTRO" ] || { echo "no hay nada anotado en $REGISTRO" >&2; exit 2; }
    while read -r c id _; do
      cron "$c" resume "$id" >/dev/null && echo "reanudado: $c $id"
    done < "$REGISTRO"
    mv "$REGISTRO" "$REGISTRO.reanudado-$(date +%F)"
    ;;
  *)
    echo "uso: $0 [--aplica <contenedor>... | --reanuda]" >&2; exit 2
    ;;
esac
