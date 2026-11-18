# syntax=docker/dockerfile:1
# =============================================================================
# SaaS Factory — imagen de produccion para Hetzner Cloud cx33 (4 vCPU / 8 GB)
# Multi-stage: la imagen final NO contiene codigo fuente ni devDependencies.
# =============================================================================

# La base va PINEADA por version exacta y digest, la misma linea que `.nvmrc` y `engines` (CDC de la
# linea 26). Antes era `node:22-alpine`, una etiqueta que se movia sola en cada release: la imagen de
# produccion cambiaba de Node sin diff ni regresion. Moverla es un CDC (C1).

# ---- Stage 1: dependencias -------------------------------------------------
FROM node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS deps
WORKDIR /app
# libc6-compat: Next.js/SWC lo necesita en Alpine (musl)
RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci


# ---- Stage 2: build --------------------------------------------------------
FROM node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS builder
WORKDIR /app
RUN apk add --no-cache libc6-compat
COPY --from=deps /app/node_modules ./node_modules
COPY . .
# Ningun `.env*` entra al build: Next standalone los copiaria a la imagen final y los cargaria al
# arrancar, con `service_role` y todas las llaves del servidor (PRP-010 H-29). Si alguien afloja
# `.dockerignore`, el build cae aqui en vez de desplegar los secretos.
RUN if find . -path ./node_modules -prune -o -name '.env*' -print | grep -q .; then \
      echo 'ERROR: hay un .env* en el contexto del build (revisa .dockerignore)' >&2; exit 1; fi

# GOTCHA CRITICO: las variables NEXT_PUBLIC_* se INLINEAN en el bundle
# durante el build, no se leen en runtime. Si las pasas solo por
# docker-compose environment:, el navegador recibe `undefined` y Supabase
# revienta con "supabaseUrl is required". Por eso viajan como build args.
ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_ANON_KEY
ARG NEXT_PUBLIC_SITE_URL
ENV NEXT_PUBLIC_SUPABASE_URL=$NEXT_PUBLIC_SUPABASE_URL \
    NEXT_PUBLIC_SUPABASE_ANON_KEY=$NEXT_PUBLIC_SUPABASE_ANON_KEY \
    NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL

ENV NEXT_TELEMETRY_DISABLED=1
# El pico de memoria de todo el deploy es ESTE build, no el runtime. El valor sale de
# `scripts/configura-deploy.mjs`, que lo deriva de la RAM real del servidor: cablearlo a
# un modelo concreto envejece mal el dia que cambias de maquina. El default es
# conservador a proposito — arranca en un servidor pequeño sin configurar nada.
ARG NODE_HEAP_MB=2048
ENV NODE_OPTIONS=--max-old-space-size=${NODE_HEAP_MB}

RUN npm run build


# ---- Stage 3: runtime ------------------------------------------------------
FROM node:26.13.1-alpine@sha256:6bd9ab43c0ec0190ca7b2d193906cb8b7edf6e7f4afa43ddeccd6452710bffb5 AS runner
WORKDIR /app

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0

# Usuario sin privilegios: si alguien escapa del proceso, no es root
RUN addgroup --system --gid 1001 nodejs \
 && adduser  --system --uid 1001 nextjs

# public/ siempre existe en este boilerplate (lleva .gitkeep). COPY plano:
# el glob `publi[c]` solo funciona con BuildKit y rompe en el builder legacy.
COPY --from=builder /app/public ./public

# standalone ya trae server.js + las deps minimas resueltas
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs
EXPOSE 3000

# Healthcheck: Caddy y compose lo usan para no enrutar a un contenedor muerto
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server.js"]
