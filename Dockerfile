# Stage 1: Base image with pnpm
FROM node:18-alpine AS base
WORKDIR /app
RUN npm install -g pnpm

# Install build dependencies
RUN apk add --no-cache python3 make g++

# Stage 2: Install all dependencies (including devDependencies)
FROM base AS dependencies
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Stage 3: Build the application
FROM base AS builder
COPY --from=dependencies /app/node_modules ./node_modules
COPY . .
RUN pnpm run build

# Stage 4: Production image
FROM node:18-alpine AS production
WORKDIR /app

# Install build dependencies and pnpm
RUN apk add --no-cache python3 make g++ \
    && npm install -g pnpm

# Copy package files and install all dependencies
COPY --chown=node:node package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

# Rebuild bcrypt
RUN cd node_modules/bcrypt && npm rebuild bcrypt --build-from-source

# Copy built application from builder
COPY --chown=node:node --from=builder /app/dist ./dist

# Security best practices
USER node
ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["node", "dist/main.js"]
