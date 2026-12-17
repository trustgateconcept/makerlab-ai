# syntax=docker/dockerfile:1
# MakerLab AI — single-origin production image: built SPA + Phase-1 API server.
# Build context is the repo root; the app lives in app/.

FROM node:22-alpine AS build
WORKDIR /app
COPY app/package.json app/package-lock.json ./
RUN npm ci
COPY app/ ./
RUN npm run build

FROM node:22-alpine
WORKDIR /srv
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 MAKERLAB_DB=/data/makerlab.db
COPY --from=build /app/dist ./dist
COPY app/server ./server
COPY app/package.json ./package.json
RUN mkdir -p /data && chown -R node:node /data /srv
VOLUME ["/data"]
USER node
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=5s --retries=3 CMD wget -qO- http://127.0.0.1:8080/v1/health || exit 1
CMD ["node", "server/index.mjs"]
