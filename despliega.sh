#!/usr/bin/env bash
# Despliega turno25.com (Worker de archivos estáticos) y comprueba el sitio en vivo.
#   ./despliega.sh --dry-run   compila y revisa sin subir nada
#   ./despliega.sh             publica el commit actual
set -euo pipefail
cd "$(dirname "$0")"

REAL_HOME="$HOME"
# Sesión de wrangler aparte, solo con la cuenta de turno25.com (la de «plataforma» no se toca).
WR_HOME="$REAL_HOME/.config/turno25-web"
wr() { HOME="$WR_HOME" WRANGLER_SEND_METRICS=false npm_config_cache="$REAL_HOME/.npm" npx -y wrangler@4.143.1 "$@"; }

# El número de WhatsApp puede ir vacío (el formulario avisa «muy pronto»); si va, 52 + 10 dígitos.
if ! grep -qE "^  const WHATSAPP = '(52[0-9]{10})?';" public/assets/js/sitio.js; then
  echo "✘ WHATSAPP en public/assets/js/sitio.js debe ir vacío o con la forma 52 + 10 dígitos." >&2; exit 1
fi
if [ -n "$(git status --porcelain)" ]; then
  echo "✘ Hay cambios sin commit: se despliega un commit, no un árbol sucio." >&2; exit 1
fi
SHA=$(git rev-parse --short HEAD)

if [ "${1:-}" = "--dry-run" ]; then
  wr deploy --dry-run
  exit 0
fi

wr deploy --tag "$SHA" --message "turno25.com en el commit $SHA"

echo "· Comprobando el sitio en vivo (el certificado puede tardar unos minutos la primera vez)…"
ok=""
for _ in $(seq 1 30); do
  code=$(curl -s -o /dev/null -w '%{http_code}' --max-time 10 https://turno25.com/ || true)
  [ "$code" = "200" ] && { ok=1; break; }
  sleep 10
done
[ -n "$ok" ] || { echo "✘ https://turno25.com no respondió 200 (último código: ${code:-ninguno})." >&2; exit 1; }
curl -sI https://turno25.com/ | grep -qi '^content-security-policy:' \
  || { echo "✘ Falta la cabecera Content-Security-Policy." >&2; exit 1; }
loc=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' --max-time 10 https://www.turno25.com/ || true)
echo "· https://turno25.com → 200 con CSP"
echo "· https://www.turno25.com → $loc"
echo "✔ Publicado el commit $SHA"
