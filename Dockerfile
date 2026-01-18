FROM node:20-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

# Copy only what is needed at runtime
COPY --from=builder /app/package.json /app/pnpm-lock.yaml ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY ormconfig.js environment.js ./

# Rebuild native deps safely (bcrypt)
RUN apk add --no-cache python3 make g++ \
    && pnpm rebuild bcrypt \
    && apk del python3 make g++

USER node

ENV NODE_ENV=production

EXPOSE 10000

HEALTHCHECK --interval=30s --timeout=3s \
    CMD wget -qO- http://localhost:10000/health || exit 1

CMD ["node", "dist/main.js"]