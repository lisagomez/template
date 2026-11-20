# Deploy en un VPS (cualquier proveedor)

Runbook completo para poner esta app en un servidor propio con TLS automatico. De
servidor vacio a produccion. **No depende de un proveedor**: el nombre del archivo es
historico (y lo enlazan `AGENTS.md`, el README y el inventario), pero nada de lo que sigue
supone uno. El proveedor y la region son un dato de cada instalacion (`.env.production`).

**Stack:** Docker + Next.js standalone + Caddy (reverse proxy y certificados).

---

## Que servidor necesitas

**Este runbook no te dice un modelo.** Los nombres y las specs de los planes cambian, y
una tabla copiada envejece sin que nadie lo note. Lo que importa no es como se llame el
plan, sino lo que hay dentro:

| Recurso | Minimo real | Por que |
|---------|-------------|---------|
| RAM | **2 GB duros**, 4 GB comodos | El pico de todo el deploy es el **build de Next.js**, no el runtime |
| vCPU | 2 | Con 1 el build tarda, pero entra |
| Disco | 40 GB | Imagen ~200 MB + capas + logs rotados |
| Swap | **obligatorio** con 8 GB o menos | Sin el, el build muere por OOM sin avisar (paso 3) |

Quien decide los limites exactos no es este documento: es
**`npm run configura:deploy`**, que corre EN EL SERVIDOR, mide `nproc` y `/proc/meminfo`
y deriva de ahi cuanta CPU y RAM se lleva la app, cuanta Caddy y cuanto heap usa el
build. Si mañana mueves la app a una maquina mas grande, lo vuelves a correr y ya.

Si el trafico crece, el primer cuello es **CPU en SSR**, no RAM: sube de plan antes de
ponerte a optimizar codigo.

---

## 1. Crear el servidor

En la consola del proveedor que elegiste (el del laboratorio o el de la consultora):
- **Tipo:** el que cumpla la tabla de arriba (2 GB de RAM como minimo duro) y, si el
  producto declara su perfil, el **tamaño contratado** (ver «El perfil del producto» abajo)
- **Region:** la que fije la decision del producto sobre donde quedan los datos (en
  Soporte SAP, **D10**: `us-east-1` en el modo gestionado; en despacho, la que decida quien pone la
  maquina). Mientras una decision siga abierta, `configura:deploy` dira «pendiente», nunca «cumple»
- **Imagen:** Ubuntu 24.04 LTS
- **SSH key:** subir la tuya (NO uses password)
- **Firewall:** permitir solo `22`, `80`, `443`

**Crear el servidor no se automatiza**: es un cobro, pasa por gate humano, y solo se
automatiza despues de haberlo hecho tres veces a mano.

Apunta tu dominio antes de seguir: registro **A** de `tuapp.com` -> IP del servidor.
Verifica con `dig +short tuapp.com` que ya responde la IP correcta. Sin DNS
propagado, Caddy no puede emitir el certificado.

---

## 2. Hardening basico

```bash
ssh root@TU_IP

adduser --disabled-password --gecos "" deploy
usermod -aG sudo deploy
rsync --archive --chown=deploy:deploy ~/.ssh /home/deploy/

# Cerrar login root y passwords
sed -i 's/^#\?PermitRootLogin.*/PermitRootLogin no/'            /etc/ssh/sshd_config
sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
systemctl restart ssh

ufw allow OpenSSH && ufw allow 80 && ufw allow 443 && ufw --force enable
apt update && apt install -y fail2ban && systemctl enable --now fail2ban
```

Reconecta como `deploy` **antes de cerrar esta sesion** (si algo salio mal, la
sesion abierta es tu unica via de rescate).

---

## 3. Swap (obligatorio en 8 GB)

Evita que el OOM killer mate el build a la mitad:

```bash
sudo fallocate -l 4G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile && sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
echo 'vm.swappiness=10' | sudo tee -a /etc/sysctl.conf && sudo sysctl -p
free -h
```

---

## 4. Docker

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker deploy
newgrp docker
docker --version && docker compose version
```

---

## 5. Codigo y variables

```bash
git clone https://github.com/TU_USUARIO/TU_REPO.git app && cd app
cp .env.production.example .env.production
nano .env.production      # rellenar DOMAIN, TLS_EMAIL, claves y APP_NAME
chmod 600 .env.production

# Mide el servidor, valida el .env y escribe el bloque de tamaño:
npm run configura:deploy -- --escribir
```

> **`.env.production` esta en `.gitignore` a proposito.** Vive solo en el
> servidor. Si alguna vez lo ves en un diff, para y revisa.

El configurador **no es cosmetico**: caza tres fallos que de otro modo descubres tarde.

| Lo que comprueba | Por que importa |
|---|---|
| `NEXT_PUBLIC_SITE_URL` apunta a `DOMAIN` | Si no, **los redirects de OAuth se rompen sin dar error**: el build pasa, el certificado pasa, y el usuario no vuelve del login |
| Placeholders sin tocar (`tuapp.com`, `tu@email.com`) | Caddy pediria un certificado para un dominio que no es tuyo |
| Swap y RAM reales | Sin swap en 8 GB o menos, el build muere por OOM a mitad |
| `SUPABASE_SERVICE_ROLE_KEY` sin prefijo `NEXT_PUBLIC_` | Con el prefijo se inlinea en el bundle del navegador (C7) |

De los secretos solo dice **presente/ausente y el largo**: nunca imprime el valor.

### El perfil del producto (PRP-010, fase 3)

Si el `.env.production` dice `PRODUCTO=<slug>`, `configura:deploy` mide la instalacion contra el
bloque `despliegue` de `productos/<slug>.json` (plantilla v3). El producto declara **requisitos,
no proveedores**:

| Lo que mide | Contra que | Si no cumple |
|---|---|---|
| vCPU, RAM y disco de esta maquina | el `DESPLIEGUE_TAMANO` contratado (S, M o L), con su fuente | no pasa |
| `DESPLIEGUE_REGION` | la decision del producto sobre la region | abierta: **«pendiente»**, nunca «cumple»; decidida y fuera: no pasa |
| `RESPALDO_S3_*` (URL https, bucket, llaves y dias de bloqueo) | respaldo inmutable fuera de sitio (FASE0 §9.2, N2) | si falta, aviso; sin https o sin dias de bloqueo, no pasa |
| los `secretos` del producto | presencia y 32 caracteres o mas | no pasa (nunca imprime el valor) |

Con `--escribir` deja la medicion, **sin un solo secreto**, en `.despliegue/medicion.json`, que
no entra a git ni a la imagen. Es la que lee la **ficha de servidor** del producto, que no dice
«apto» sin una restauracion probada en esa maquina (GATE 3).

**El respaldo, por protocolo.** El destino es cualquier almacen compatible con S3 **con bloqueo
de objetos** (Object Lock). El proveedor se reduce a una URL y unas llaves: no hay codigo por
proveedor. El bucket se crea con el bloqueo encendido (eso lo hace una persona, en la consola del
proveedor); `rclone` lo usa sin un remoto con nombre:

```bash
rclone copyto "$ARCHIVO" ":s3,provider=Other,endpoint=$RESPALDO_S3_URL,access_key_id=$RESPALDO_S3_LLAVE,secret_access_key=$RESPALDO_S3_SECRETO:$RESPALDO_S3_BUCKET/$(date +%Y-%m)/$(basename "$ARCHIVO")"
```

**Control negativo, a mano y una vez** (como GATE 1): con esas mismas llaves, borrar lo que se
acaba de subir **tiene que fallar**. Si se borra, no hay bloqueo, y el respaldo se va con la misma
llave que lo sube.

---

## 6. Levantar

```bash
npm run deploy
```

Equivale a `build` + `up -d` + `ps`, y antes pasa el gate (`predeploy`: gobernanza,
regresion y auditoria de credenciales). El primer build tarda **3-6 min** en 4 vCPU.
Caddy pide el certificado solo; la app queda en `https://tuapp.com`.

```bash
npm run deploy:logs      # seguir el arranque
curl -I https://tuapp.com
```

---

## 7. Cerrar el circulo en Supabase

En **Dashboard > Authentication > URL Configuration**:

- **Site URL:** `https://tuapp.com`
- **Redirect URLs:** `https://tuapp.com/**`

Sin esto el login funciona en local y **falla en produccion** redirigiendo a
`localhost:3000`. Es el fallo #1 al estrenar dominio.

---

## 8. Actualizar

```bash
cd ~/app && git pull && npm run deploy
```

Docker reusa capas: los rebuilds bajan a ~1-2 min si no cambiaron las dependencias.

---

## Gotchas que ya estan resueltos aqui

| Sintoma | Causa | Donde se resolvio |
|---------|-------|-------------------|
| `supabaseUrl is required` en el navegador | `NEXT_PUBLIC_*` se inlinea en **build**, no en runtime | Pasadas como `ARG` en `Dockerfile` y `build.args` en compose |
| Certificado no se emite | DNS aun no propaga, o puerto 80 cerrado | Paso 1: verificar `dig` + `ufw` |
| Let's Encrypt rate limit tras varios deploys | Certificados no persistian | Volumenes `caddy_data` / `caddy_config` |
| Build muere sin mensaje (exit 137) | OOM durante `next build` | Swap (paso 3) + `--max-old-space-size=3072` |
| Imagen de ~1 GB | Sin `output: 'standalone'` | Activado en `next.config.ts` |
| Disco lleno a los meses | Logs de Docker sin rotar | `max-size: 10m` / `max-file: 3` en compose |
| App accesible por `IP:3000` saltandose TLS | Puerto publicado por la app | La app usa `expose`, no `ports` |

---

## Operacion

```bash
npm run deploy:ps       # estado y health
npm run deploy:logs     # logs en vivo
npm run deploy:down     # parar todo
docker stats            # CPU/RAM real
docker system prune -af --volumes   # liberar disco (cuidado: borra volumenes sin uso)
```

**Backups:** los datos viven en Supabase, no en el VPS. Este servidor es
desechable: si se pierde, se reconstruye con los pasos 1-6. Lo unico
irrecuperable es `.env.production` — guardalo en tu gestor de contrasenas.

> ⚠️ **"Viven en Supabase" no es un plan de respaldo, es una dependencia.** Lo que
> recuperas es lo que dé **tu plan contratado**, y el PITR es un add-on de pago: en los
> planes bajos no existe. Y en el plan **Free no hay ningun respaldo**: la doc de Supabase
> pide exportar con `supabase db dump` y guardarlo fuera. Con Pro y sin PITR confirmado en el
> dashboard, el RPO real de tus datos **es 24h** (respaldo diario, 7 dias). En Free, sin un dump
> propio, el RPO es **todo lo que haya desde el principio**. Compruebalo mirando, no suponiendo
> (verificado en la doc el 2026-10-04) — y si el proyecto necesita mas, el
> contrato de respaldo completo esta en
> [FASE0-INFRAESTRUCTURA.md §9](FASE0-INFRAESTRUCTURA.md).
>
> Y "desechable" vale para **este** servidor. Si algun dia corre algo con estado propio
> (agentes, colas, volumenes), deja de serlo: ver §0 de ese mismo documento.


## Anexo (2026-09-13) — El extractor documental y la GPU como servicio del VPS

El compose lleva tres perfiles opcionales (spec 010): `ocr` (Tesseract en CPU, red interna, sin
puertos), `ocr-gpu` (vLLM con reserva de dispositivo; exige `OCR_GPU_MODELO` pineado y una GPU
expuesta a Docker con el NVIDIA Container Toolkit) y `hermes` (Hermes por digest + el puente
MCP→A2A). `npm run configura:deploy` mide la GPU y escribe `OCR_GPU`, `OCR_CPUS`, `OCR_MEM` y
`OCR_EN_VUELO`. Sin GPU: `docker compose --profile ocr up -d`. Con GPU: añade `--profile ocr-gpu`.
Los pesos del modelo van fijados por commit en `OCR_GPU_REVISION`, y `configura:deploy` no deja
desplegar sin él (2026-11-20). En una máquina de desarrollo con GPU **AMD bajo WSL2** el perfil es
`ocr-gpu-rocm` (vLLM de ROCm por digest, `/dev/dxg` + ROCDXG en `OCR_ROCDXG_LIB`); el configurador
escribe cuál toca en `OCR_GPU_PERFIL`.
El puente A2A (`app:3000/a2a`) solo existe en la red `interna`; **Caddy no lo enruta, y exponerlo
es gate humano** (C3 + C4). Detalle: `tools/extractor-documental/README.md`, sección «Desplegar
en el VPS del cliente».

## Anexo (2026-10-07) — En la máquina de un despacho contable (spec 015)

El piloto del buzón de CFDI corre **entero en la máquina del despacho**, y ningún documento sale de ella. Usa su
propio compose, `docker-compose.despacho.yml`, no el de este runbook: aquí la app tiene salida a internet y allí
no puede tenerla.

- **Supabase autohospedado**, reducido a base, auth, rest y storage, con las imágenes pineadas por digest. No hay
  proyecto en supabase.com: `configura:deploy` **rechaza** un `NEXT_PUBLIC_SUPABASE_URL` gestionado.
- **Caddy es la única salida y la pasarela**: `/auth/v1`, `/rest/v1` y `/storage/v1` van al mismo dominio que la
  app (`despacho/Caddyfile`). Todo lo demás vive en dos redes sin salida, `frente` e `interna`.
- **Nadie se registra solo**: el operador da de alta las cuentas del despacho. Sin SMTP, porque no hay salida.
- **La cola de visión va fija en «ninguno».** No hay Mistral ni ninguna otra API externa (RF-7).

```bash
# en la máquina del despacho, con DOMAIN, TLS_EMAIL y NEXT_PUBLIC_SITE_URL ya en .env.production
echo "NEXT_PUBLIC_SUPABASE_URL=https://$DOMAIN" >> .env.production   # el mismo origen que la app
node scripts/despacho/llaves.mjs              # secretos: una sola vez, nunca los reescribe ni los imprime
npm run configura:deploy -- --escribir        # modo despacho: mide la RAM y comprueba el perímetro
docker compose -f docker-compose.despacho.yml --env-file .env.production up -d
```

Medido el 2026-10-07 con datos sintéticos: desde auth, storage, la base y cualquier contenedor de `frente` o de
`interna` **no se llega a internet**, y desde Caddy sí. A través de Caddy, el operador da de alta una cuenta, el
autorregistro se niega, el inicio de sesión da un token `authenticated`, y rest y storage responden. En reposo,
la pila de Supabase gasta unos 230 MB. Los límites declarados suman 2 GB, y el mínimo que exige `configura:deploy`
sale de ellos.

