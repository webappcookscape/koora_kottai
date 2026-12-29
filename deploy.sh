#!/usr/bin/env bash
set -e

APP_DIR="/home/deploy/koorakottai_project"
cd "$APP_DIR"

echo "==> Pulling latest code from GitHub..."
git pull origin main

echo "==> Installing dependencies..."
npm run install:all

echo "==> Syncing Prisma schema & generating client..."
npm run prisma:generate
npm run prisma:push

echo "==> Building React frontend (client/dist)..."
npm run build:client

echo "==> Restarting PM2 API..."
pm2 startOrReload ecosystem.config.js
pm2 save

echo "==> Deployment complete! Health check:"
curl -s http://127.0.0.1:5030/api/health || true
echo ""
