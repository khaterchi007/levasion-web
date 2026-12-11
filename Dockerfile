FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginxinc/nginx-unprivileged:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
# config.js est réécrit au démarrage depuis API_URL (utilisateur non-root de l'image : nginx, uid 101)
COPY --chmod=755 docker-entrypoint.d/40-runtime-config.sh /docker-entrypoint.d/
USER root
RUN chown 101:101 /usr/share/nginx/html/config.js
USER 101
EXPOSE 8080
