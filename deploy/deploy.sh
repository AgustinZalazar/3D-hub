#!/bin/bash
# deploy.sh — correr en el VPS desde el directorio del repo
# Uso: bash deploy/deploy.sh

set -e

APP_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$APP_DIR"

echo "[deploy] Pulling latest..."
git pull

echo "[deploy] Installing dependencies..."
npm ci --omit=dev

echo "[deploy] Applying DB schema..."
npx prisma db push

echo "[deploy] Building..."
npm run build

echo "[deploy] Restarting PM2..."
pm2 startOrRestart ecosystem.vps.config.js --env production
pm2 save

echo "[deploy] Done."
pm2 status
