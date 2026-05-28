# FriendMap

Personal PWA for tracking neighbors / friends on a satellite map.

See [`docs/superpowers/specs/2026-05-27-friendmap-design.md`](docs/superpowers/specs/2026-05-27-friendmap-design.md) for the design spec.

## Develop

```bash
npm install
cp .env.example .env.local      # then set VITE_GOOGLE_CLIENT_ID
npm run dev                     # http://localhost:5173
# .env.local must contain:
#   VITE_GOOGLE_CLIENT_ID=... (for Drive sync)
#   VITE_MAPBOX_TOKEN=pk.... (for satellite tiles + geocoding)
npm test                        # vitest
```

## Build & deploy to nginx

The production build is a single self-contained `index.html` plus a service worker
and manifest. Built artifacts (`dist/`) are committed to git so the server can pull
them directly — no Node required on the nginx box.

### One-time setup on the nginx server

The site is fronted by Cloudflare, which terminates HTTPS at its edge with
its own cert and proxies to nginx — so nginx itself listens on plain HTTP.

Clone the repo somewhere outside the webroot and symlink `dist/` into place:

```bash
sudo mkdir -p /opt
sudo git clone https://github.com/Noirotic1/FriendMap.git /opt/friendmap-src
sudo ln -s /opt/friendmap-src/dist /var/www/friendmap
sudo cp /opt/friendmap-src/nginx.conf.example /etc/nginx/sites-available/friendmap
# edit server_name → your subdomain
sudo ln -sf /etc/nginx/sites-available/friendmap /etc/nginx/sites-enabled/friendmap
sudo nginx -t && sudo systemctl reload nginx
```

For Cloudflare → origin encryption, generate a free Cloudflare Origin
Certificate (dashboard → SSL/TLS → Origin Server) and uncomment the 443
block in `nginx.conf.example`. Set Cloudflare SSL mode to "Full (Strict)".

### Updating after a code change

On your dev machine:

```bash
npm run build
git add dist/
git commit -m "build: <message>"
git push
```

On the nginx server:

```bash
cd /opt/friendmap-src && sudo git pull && sudo nginx -s reload
```

The entire app code, CSS, and JS lives in `dist/index.html`. The service worker
(`sw.js`) and manifest can't be inlined — they need their own URLs — so they're
served as siblings.

See `nginx.conf.example` for the recommended server block (set `root` to
`/var/www/friendmap`).

## Manual device-test checklist

- [ ] Install on iPhone: Safari → Share → Add to Home Screen → launches as standalone
- [ ] Install on Android: Chrome install banner appears → install → launches as standalone
- [ ] GPS: prompt appears → grant → blue dot renders
- [ ] DeviceOrientation (iOS): "Enable compass" button → grant → arrow rotates with phone
- [ ] Offline: airplane mode + relaunch → app shell loads, last cached pins render
- [ ] Sync: edit on phone, edit on tablet, see conflict toast and resolve
