FROM node:20-alpine AS builder

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

FROM node:20-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY --from=builder /app/package.json /app/pnpm-lock.yaml ./
COPY --from=builder /app/dist ./dist
# COPY ormconfig.js environment.js ./

RUN pnpm install --prod --frozen-lockfile

USER node

ENV NODE_ENV=production PORT=10000

EXPOSE 10000

HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:10000/health || exit 1

CMD ["node", "dist/main.js"]