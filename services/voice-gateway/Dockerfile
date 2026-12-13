FROM node:22-alpine AS base
WORKDIR /app

FROM base AS build
COPY package.json package-lock.json ./
COPY services/voice-gateway/package.json ./services/voice-gateway/
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
COPY content ./content
COPY public/clips ./public/clips
COPY tools ./tools
COPY services/voice-gateway ./services/voice-gateway
RUN npx esbuild services/voice-gateway/src/server.ts \
  --bundle --platform=node --format=esm \
  --outfile=services/voice-gateway/dist/server.mjs \
  --packages=external

FROM base AS runner
ENV NODE_ENV=production
ENV GATEWAY_PORT=8080
COPY package.json package-lock.json ./
COPY services/voice-gateway/package.json ./services/voice-gateway/
RUN npm ci --omit=dev
COPY --from=build /app/services/voice-gateway/dist ./services/voice-gateway/dist
COPY --from=build /app/src ./src
COPY --from=build /app/content ./content
COPY --from=build /app/public/clips ./public/clips
COPY --from=build /app/tools ./tools
COPY tsconfig.json ./
RUN apk add --no-cache wget
EXPOSE 8080
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8080/health >/dev/null || exit 1
CMD ["node", "services/voice-gateway/dist/server.mjs"]