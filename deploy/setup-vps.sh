#!/bin/bash
# Setup inicial del VPS — correr como root o con sudo
# Ubuntu 22.04/24.04

set -e

# ── Node.js 22 ─────────────────────────────────────────────────────────────────
curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
apt-get install -y nodejs

# ── PM2 ────────────────────────────────────────────────────────────────────────
npm install -g pm2

# ── Nginx ──────────────────────────────────────────────────────────────────────
apt-get install -y nginx

# ── Certbot (SSL) ──────────────────────────────────────────────────────────────
apt-get install -y certbot python3-certbot-nginx

echo ""
echo "Setup base listo."
echo "Próximos pasos:"
echo "  1. Clonar el repo y configurar .env.production"
echo "  2. Correr deploy.sh"
echo "  3. certbot --nginx -d TU_DOMINIO"
