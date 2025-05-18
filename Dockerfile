# Base stage
FROM node:20-slim as base
WORKDIR /app

# Install pnpm (Nest CLI is now a dev dependency)
RUN npm install -g pnpm

# Development stage
FROM base as development
COPY package.json pnpm-lock.yaml ./
RUN pnpm install
COPY . .
EXPOSE 3000
CMD ["pnpm", "run", "start:dev"]

# Build stage
FROM base as builder
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs && \
    chown -R nestjs:nodejs /app

COPY --chown=nestjs:nodejs package.json pnpm-lock.yaml ./
COPY --chown=nestjs:nodejs tsconfig*.json ./
USER nestjs
RUN pnpm install --frozen-lockfile
COPY --chown=nestjs:nodejs src/ ./src/
RUN pnpm run build

# Production stage
FROM node:20-slim as production
WORKDIR /app

RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs && \
    chown -R nestjs:nodejs /app

ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=512"

COPY --chown=nestjs:nodejs package.json pnpm-lock.yaml ./
USER nestjs
RUN pnpm install --prod --frozen-lockfile
COPY --chown=nestjs:nodejs --from=builder /app/dist ./dist

EXPOSE 3000
CMD ["pnpm", "run", "start:prod"]