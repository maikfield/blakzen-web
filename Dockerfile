# Web de Blakzen: se construye con Node y se sirve como estática con nginx.
# Una sola imagen para el Mac (arm64) y el mini PC (amd64).

# ── Construcción ────────────────────────────────────────────────────────────
FROM node:24-bookworm-slim AS construccion
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ── Servidor ────────────────────────────────────────────────────────────────
FROM nginxinc/nginx-unprivileged:1.29-alpine
COPY despliegue/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=construccion /app/dist /usr/share/nginx/html
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --start-period=5s \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/salud || exit 1
