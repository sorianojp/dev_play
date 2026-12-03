# dev_play

**DevPlay** — an indie game showcase and playable browser demo hub built with Next.js, TypeScript, and Tailwind CSS.

## Features
- Browse, search, and filter indie games by genre, platform, and browser-playable status
- Built-in playable HTML5 canvas embeds + external WebGL / itch.io iframe support
- Game detail pages with screenshots, upvotes, and community comments
- Game submission form with live cover preview and image upload
- Developer accounts, profiles, and Light/Dark theme support

## Local Development

```bash
npm install
npm run dev
```

## Auto-Deploy to DigitalOcean Droplet (`devplay.mycampus.ph` / `104.248.154.168`)

Pushing to `main` automatically builds the Next.js standalone bundle and syncs it to `/var/www/devplay` via `.github/workflows/deploy.yml`.

### One-Time Setup
1. Add your SSH private key as the **`DROPLET_SSH_KEY`** repository secret in GitHub (`Settings -> Secrets and variables -> Actions`).
2. Run `deploy/setup-droplet.sh` once on `104.248.154.168` as `root` to install Node 22, systemd (`devplay.service`), Nginx reverse proxy, and Let's Encrypt HTTPS for `devplay.mycampus.ph`.
3. Push to `main` (or run the workflow manually from GitHub Actions) and visit `https://devplay.mycampus.ph`.
