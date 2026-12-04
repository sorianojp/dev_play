#!/usr/bin/env bash
set -euo pipefail

# One-time setup script for Ubuntu/Debian DigitalOcean Droplet (104.248.154.168)
# Run as root: bash setup-droplet.sh

APP_DIR="/var/www/devplay"
APP_PORT="3005"
DOMAIN="devplay.mycampus.ph"

echo "==> Installing Node.js 22 (if missing)..."
if ! command -v node >/dev/null 2>&1 || [ "$(node -v | cut -d. -f1 | tr -d v)" -lt 22 ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y nodejs
fi

echo "==> Installing nginx, rsync, unzip, and certbot (if missing)..."
apt-get update -y
apt-get install -y nginx rsync unzip certbot python3-certbot-nginx

echo "==> Creating app directory ${APP_DIR}..."
mkdir -p "${APP_DIR}"

echo "==> Creating systemd service /etc/systemd/system/devplay.service..."
cat <<EOF >/etc/systemd/system/devplay.service
[Unit]
Description=DevPlay Next.js Showcase App
After=network.target

[Service]
Type=simple
WorkingDirectory=${APP_DIR}
Environment=NODE_ENV=production
Environment=PORT=${APP_PORT}
Environment=HOSTNAME=127.0.0.1
EnvironmentFile=-${APP_DIR}/.env
ExecStart=/usr/bin/node ${APP_DIR}/server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable devplay

echo "==> Configuring Nginx reverse proxy for ${DOMAIN}..."
cat <<EOF >/etc/nginx/sites-available/devplay
server {
    listen 80;
    server_name ${DOMAIN} 104.248.154.168;

    client_max_body_size 1100M;

    location / {
        proxy_pass http://127.0.0.1:${APP_PORT};
        proxy_http_version 1.1;
        proxy_request_buffering off;
        proxy_read_timeout 600s;
        proxy_send_timeout 600s;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF

ln -sf /etc/nginx/sites-available/devplay /etc/nginx/sites-enabled/devplay
rm -f /etc/nginx/sites-enabled/default
nginx -t
systemctl reload nginx

echo "==> Requesting Let's Encrypt HTTPS certificate for ${DOMAIN}..."
certbot --nginx -d "${DOMAIN}" --non-interactive --agree-tos --register-unsafely-without-email --redirect || echo "Certbot skipped/failed (check DNS propagation and re-run certbot --nginx -d ${DOMAIN})"

echo ""
echo "Setup complete! Next steps:"
echo "1. Add your droplet SSH private key as GitHub secret DROPLET_SSH_KEY in sorianojp/dev_play."
echo "2. Push to main (or trigger the 'Deploy DevPlay to Droplet' workflow in GitHub Actions)."
echo "3. Visit https://${DOMAIN}"
