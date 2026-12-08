#!/bin/sh
set -eu

if [ -z "${DATABASE_URL:-}" ]; then
  echo "DATABASE_URL is not set"
  exit 1
fi

echo "等待数据库并同步表结构"
attempt=1
until pnpm --dir /app/packages/prisma exec prisma db push --skip-generate; do
  if [ "$attempt" -ge 60 ]; then
    echo "数据库在 3 分钟内未就绪"
    exit 1
  fi
  echo "数据库未就绪，3 秒后重试 ($attempt/60)"
  attempt=$((attempt + 1))
  sleep 3
done

echo "启动服务"
exec node /app/dist/server/main.js
