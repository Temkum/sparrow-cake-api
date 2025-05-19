# Stage 1: Base image with pnpm
FROM node:18-alpine AS base
WORKDIR /app
RUN npm install -g pnpm

# Install build dependencies
RUN apk add --no-cache python3 make g++ git

# Stage 2: Dependencies and approve build scripts
FROM base AS dependencies
COPY package.json pnpm-lock.yaml ./

# Install all dependencies, approve build scripts, and rebuild
RUN pnpm install --frozen-lockfile --ignore-scripts \
    && pnpm dlx pnpm-approve-builds --all \
    && pnpm rebuild

# Stage 3: Build the application
FROM base AS builder
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN pnpm run build

# Stage 4: Production image
FROM node:18-alpine AS production
WORKDIR /app

# Install runtime dependencies
RUN apk add --no-cache libstdc++ libgcc

# Copy package files
COPY --chown=node:node package.json pnpm-lock.yaml ./

# Copy node_modules including compiled bcrypt
COPY --chown=node:node --from=dependencies /app/node_modules ./node_modules

# Copy built application
COPY --chown=node:node --from=builder /app/dist ./dist

# Security best practices
USER node
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "dist/main.js"]
