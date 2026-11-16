#!/usr/bin/env bash
# Conecta la cuenta de Google de la empresa a gog, solo lectura (Gmail, Calendar y Drive), para las cargas del Oráculo.
# Lo corre la persona que opera el Oráculo, una vez, en su terminal:
#   bash conectar-google.sh /ruta/a/client_secret_….json
# Pide el correo y una contraseña para el llavero cifrado de gog; la contraseña no se muestra ni se escribe en pantalla.
set -euo pipefail

VERSION=v0.48.0
DIR="$HOME/.config/gogcli"
ENV="$DIR/oraculo.env"

command -v gog >/dev/null || { echo "✗ Falta gog $VERSION: instálalo antes (la guía dice cómo)."; exit 1; }
[ "$(gog --version | cut -d' ' -f1)" = "$VERSION" ] || { echo "✗ El Oráculo se probó con gog $VERSION; esta máquina tiene $(gog --version | cut -d' ' -f1)."; exit 1; }
JSON="${1:-}"
[ -n "$JSON" ] && [ -f "$JSON" ] || { echo "✗ Uso: bash conectar-google.sh /ruta/a/client_secret_….json (el JSON del cliente OAuth de escritorio)"; exit 1; }

mkdir -p "$DIR" && chmod 700 "$DIR"
if [ ! -f "$ENV" ]; then
  read -rp "Correo de la cuenta de Google de la empresa: " CUENTA
  read -rsp "Elige una contraseña para el llavero cifrado de gog (no se muestra): " PASS; echo
  read -rsp "Repítela: " PASS2; echo
  [ -n "$PASS" ] && [ "$PASS" = "$PASS2" ] || { echo "✗ Vacía o no coinciden."; exit 1; }
  ( umask 077; printf 'GOG_ACCOUNT=%q\nGOG_KEYRING_BACKEND=file\nGOG_KEYRING_PASSWORD=%q\n' "$CUENTA" "$PASS" > "$ENV" )
  unset PASS PASS2
fi
chmod 600 "$ENV"
set -a; . "$ENV"; set +a

gog auth keyring file >/dev/null
gog auth credentials set "$JSON"
echo
echo "gog te da un enlace: ábrelo en el navegador, elige la cuenta de la empresa y acepta los permisos (solo lectura)."
echo "Al final el navegador va a una página que no carga (localhost): copia esa dirección completa y pégala aquí."
gog auth add "$GOG_ACCOUNT" --services gmail,calendar,drive --readonly --manual

echo
echo "Comprobando, solo lectura…"
gog gmail labels list --json --results-only --no-input --gmail-no-send >/dev/null && echo "  ✓ Gmail responde"
gog calendar calendars --json --results-only --no-input >/dev/null && echo "  ✓ Calendar responde"
gog drive ls --max 1 --json --no-input >/dev/null && echo "  ✓ Drive responde"
echo "✓ Conectado. En cada terminal nueva, antes de usar el Oráculo con Google:"
echo "    set -a; . $ENV; set +a"
