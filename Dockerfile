FROM node:20-alpine

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@latest --activate

COPY --from=builder /app/package.json /app/pnpm-lock.yaml ./
COPY --from=builder /app/dist ./dist
COPY ormconfig.js environment.js ./

# Rebuild bcrypt + install prod deps
RUN apk add --no-cache python3 make g++ && \
    pnpm install --frozen-lockfile && \
    pnpm rebuild bcrypt && \
    apk del python3 make g++ && \
    pnpm prune --prod

USER node

ENV NODE_ENV=production PORT=3000

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s CMD wget -qO- http://localhost:3000/health || exit 1

CMD ["node", "dist/main.js"]