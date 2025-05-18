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
# Copy package files
COPY package.json pnpm-lock.yaml ./
# Copy TypeScript configuration
COPY tsconfig*.json ./
# Install dependencies
RUN pnpm install
# Copy source code
COPY src/ ./src/
# Build the application
RUN pnpm run build

# Production stage
FROM base as production
# Copy package files
COPY package.json pnpm-lock.yaml ./
# Install production dependencies
RUN pnpm install --prod
# Copy built application
COPY --from=builder /app/dist ./dist
EXPOSE 3000

# Set production environment variable
ENV NODE_ENV=production

# Start the server using production command
CMD ["pnpm", "run", "start:prod"]
