# Stage 1: build the static site (Astro) into /app/dist.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 2: nginx serves dist/ on :3000 as a non-root user (config: nginx.conf).
# The image comes with curl, for the Dokploy/Swarm healthcheck command (`curl -fsS http://127.0.0.1:3000/api/health`).
FROM nginx:1.31.11-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
RUN rm -r /usr/share/nginx/html \
 && touch /run/nginx.pid && chown -R nginx:nginx /run/nginx.pid /var/cache/nginx \
 && curl --version > /dev/null
COPY --from=build /app/dist /usr/share/nginx/html
USER nginx
RUN nginx -t
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -fsS http://127.0.0.1:3000/api/health || exit 1
CMD ["nginx", "-g", "daemon off;"]
