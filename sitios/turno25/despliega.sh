#!/usr/bin/env bash
# Despliega turno25.com (Worker de archivos estáticos) y comprueba el sitio en vivo.
# Vive en el monorepo (sitios/turno25): revisa y etiqueta solo lo de esta carpeta.
#   ./despliega.sh --dry-run   compila y revisa sin subir nada
#   ./despliega.sh             publica el commit actual
set -euo pipefail
cd "$(dirname "$0")"

REAL_HOME="$HOME"
# Sesión de wrangler aparte, solo con la cuenta de turno25.com (la de «plataforma» no se toca).
WR_HOME="$REAL_HOME/.config/turno25-web"
# La caché de la cuenta también va aparte: sin WRANGLER_CACHE_DIR, wrangler la busca en el node_modules más cercano,
# que dentro del monorepo es el de la raíz y guarda la cuenta de «plataforma» (2026-12-21: el deploy fue a esa cuenta
# y lo frenó un error de autenticación). Con la caché vacía, wrangler toma la única cuenta que ve la sesión aislada.
mkdir -p -m 700 "$WR_HOME/cache"
wr() { HOME="$WR_HOME" WRANGLER_CACHE_DIR="$WR_HOME/cache" WRANGLER_SEND_METRICS=false npm_config_cache="$REAL_HOME/.npm" npx -y wrangler@4.143.1 "$@"; }

# Las páginas salen de plantilla/ + mensajes/ (genera.mjs): public/ tiene que ser exactamente lo generado y pasar
# el candado (esquema, huecos, «POR CONFIRMAR» y solo cifras de mensajes/aprobado.json). Los borradores no se suben.
node genera.mjs --comprueba || { echo "✘ public/ no coincide con plantilla/ + mensajes/, o no pasa el candado." >&2; exit 1; }
if grep -rl "POR CONFIRMAR" public/ >/dev/null; then
  echo "✘ Quedan datos POR CONFIRMAR en:" >&2; grep -rl "POR CONFIRMAR" public/ >&2; exit 1
fi
# Solo esta carpeta: el resto del monorepo puede tener trabajo de otras sesiones.
if [ -n "$(git status --porcelain -- .)" ]; then
  echo "✘ Hay cambios sin commit en sitios/turno25: se despliega un commit, no un árbol sucio." >&2; exit 1
fi
# El último commit que tocó esta carpeta, no el HEAD del monorepo.
SHA=$(git log -1 --format=%h -- .)

if [ "${1:-}" = "--dry-run" ]; then
  wr deploy --dry-run
  exit 0
fi

wr deploy --tag "$SHA" --message "turno25.com en el commit $SHA"

echo "· Comprobando el sitio en vivo (el certificado puede tardar unos minutos la primera vez)…"
# Se resuelve por DNS público: el resolutor de la máquina puede guardar un «no existe» viejo.
c() { curl -s --doh-url https://cloudflare-dns.com/dns-query --max-time 15 "$@"; }
ok=""
for _ in $(seq 1 30); do
  code=$(c -o /dev/null -w '%{http_code}' https://turno25.com/ || true)
  [ "$code" = "200" ] && { ok=1; break; }
  sleep 10
done
[ -n "$ok" ] || { echo "✘ https://turno25.com no respondió 200 (último código: ${code:-ninguno})." >&2; exit 1; }
c -I https://turno25.com/ | grep -qi '^content-security-policy:' \
  || { echo "✘ Falta la cabecera Content-Security-Policy." >&2; exit 1; }
for u in https://www.turno25.com/ http://turno25.com/ http://www.turno25.com/; do
  r=$(c -o /dev/null -w '%{http_code} %{redirect_url}' "$u" || true)
  [ "$r" = "301 https://turno25.com/" ] || { echo "✘ $u debía redirigir 301 a https://turno25.com/ (dio: $r)." >&2; exit 1; }
  echo "· $u → $r"
done
echo "· https://turno25.com → 200 con CSP"
for r in $(node genera.mjs --rutas); do
  [ "$r" = "/" ] && continue
  code=$(c -o /dev/null -w '%{http_code}' "https://turno25.com$r" || true)
  [ "$code" = "200" ] || { echo "✘ https://turno25.com$r no respondió 200 (dio: ${code:-nada})." >&2; exit 1; }
  echo "· https://turno25.com$r → 200"
done
echo "✔ Publicado el commit $SHA"
