FROM oven/bun:1-alpine
WORKDIR /app

COPY package.json ./
RUN bun install --production

COPY src ./src
COPY public ./public

ENV PORT=8787
ENV COLLECTOR_DB_PATH=/data/telemetry.sqlite

EXPOSE 8787
CMD ["bun", "run", "src/index.ts"]
