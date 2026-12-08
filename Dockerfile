FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*

RUN corepack enable && corepack prepare pnpm@10.13.1 --activate

WORKDIR /app

COPY . .

# 仅构建期提供给 prisma generate，不会写入镜像环境。
ARG DATABASE_URL
RUN pnpm install --frozen-lockfile \
  && pnpm build:dist \
  && chmod +x /app/docker/entrypoint.sh

ENV NODE_ENV=production
ENV PORT=3000
ENV CI=true
EXPOSE 3000

ENTRYPOINT ["/app/docker/entrypoint.sh"]
