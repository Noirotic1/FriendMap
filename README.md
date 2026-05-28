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

The production build is a single self-contained HTML file plus the service worker:

```bash
npm run build
scp dist/index.html user@server:/var/www/friendmap/index.html
scp dist/sw.js user@server:/var/www/friendmap/sw.js
scp dist/manifest.webmanifest user@server:/var/www/friendmap/manifest.webmanifest
scp -r dist/icons user@server:/var/www/friendmap/
```

(The service worker and manifest can't be inlined into the HTML — they need
their own URLs. But the entire app code, CSS, and JS lives in index.html.)

See `nginx.conf.example` for the recommended server block.

## Manual device-test checklist

- [ ] Install on iPhone: Safari → Share → Add to Home Screen → launches as standalone
- [ ] Install on Android: Chrome install banner appears → install → launches as standalone
- [ ] GPS: prompt appears → grant → blue dot renders
- [ ] DeviceOrientation (iOS): "Enable compass" button → grant → arrow rotates with phone
- [ ] Offline: airplane mode + relaunch → app shell loads, last cached pins render
- [ ] Sync: edit on phone, edit on tablet, see conflict toast and resolve
