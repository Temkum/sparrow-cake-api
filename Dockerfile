# Base stage for both development and production
FROM node:20-slim as base
WORKDIR /app

# Install pnpm and NestJS CLI
RUN npm install -g pnpm @nestjs/cli

# Development stage
FROM base as development
COPY package.json pnpm-lock.yaml ./
RUN pnpm install
COPY . .
EXPOSE 3000
CMD ["pnpm", "run", "start:dev"]

# Build stage
FROM base as builder
# Set build arguments
ARG NODE_ENV=production
ENV NODE_ENV=${NODE_ENV}

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs && \
    chown -R nestjs:nodejs /app

# Copy package files
COPY --chown=nestjs:nodejs package.json pnpm-lock.yaml ./
# Copy TypeScript configuration
COPY --chown=nestjs:nodejs tsconfig*.json ./
# Install dependencies with frozen lockfile
USER nestjs
RUN pnpm install --frozen-lockfile
# Copy source code
COPY --chown=nestjs:nodejs src/ ./src/
# Build the application with production optimizations
RUN pnpm run build

# Production stage
FROM node:20-slim as production
WORKDIR /app

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nestjs && \
    chown -R nestjs:nodejs /app

# Install only necessary global packages
RUN npm install -g pnpm

# Set production environment
ENV NODE_ENV=production
ENV NODE_OPTIONS="--max-old-space-size=512"

# Copy package files
COPY --chown=nestjs:nodejs package.json pnpm-lock.yaml ./
# Install production dependencies with frozen lockfile
USER nestjs
RUN pnpm install --prod --frozen-lockfile

# Copy built application
COPY --chown=nestjs:nodejs --from=builder /app/dist ./dist

EXPOSE 3000

# Start the server using production command
CMD ["pnpm", "run", "start:prod"]
