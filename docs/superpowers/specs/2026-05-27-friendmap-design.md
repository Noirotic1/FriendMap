# FriendMap — Design Spec

**Date:** 2026-05-27
**Status:** Draft (post-brainstorm)
**Author:** Mike (with Claude)

---

## 1. Overview

FriendMap is an installable Progressive Web App for tracking the people who live in homes around you (neighbors, friends, family). It runs the same on iOS and Android via "Add to Home Screen," works across the user's own devices through Google Drive sync, and is hosted on the user's own nginx server behind HTTPS.

Data never touches any backend besides Google Drive — the canonical data file lives in the user's private App Folder (sandboxed, invisible in the Drive UI, only this app can read/write).

### 1.1 Primary goals

1. View a satellite map of where people live, with markers per household.
2. Tap a marker for a read-only detail card (people, codes, notes); tap **Edit** to modify.
3. Add new pins three ways: long-press the map, search an address, or pick from imported contacts.
4. Look up unknown owners via a deep link to Zillow / county-assessor sites.
5. Stay private — no public sign-up, no analytics, no backend the user does not control.

### 1.2 Out of scope (v1)

- Sharing maps with other people
- AR / camera overlay
- Map-tile offline caching
- Pin clustering
- End-to-end encryption beyond Google's at-rest encryption
- Native mobile app (PWA only)

---

## 2. Architecture

### 2.1 Stack

| Layer | Choice | Rationale |
|---|---|---|
| UI framework | Svelte 4 + TypeScript | ~30 KB runtime, ergonomic reactivity for dynamic form lists |
| Build | Vite | Fast dev server, simple production build |
| Map | Leaflet 1.9 | Open-source, mature, zero-key |
| Tile layer | ESRI World Imagery | Free satellite tiles, no API key |
| PWA infra | Workbox | App-shell caching, manifest generation |
| Local cache | IndexedDB via `idb` wrapper | Survives page reload, fast |
| vCard parsing | custom small parser (or `vcf` npm) | Single-purpose dep |
| Auth + storage | Google Identity Services + Drive API v3 (`drive.appdata` scope) | No backend required; App Folder is sandboxed |
| Reverse geocoding | Nominatim (OpenStreetMap) | Free, no key |
| Testing | Vitest (unit), Playwright (e2e) | Standard, lightweight |

### 2.2 Top-level modules

Each lives under `src/` as a self-contained folder.

| Module | Responsibility |
|---|---|
| `map/` | Leaflet setup, marker rendering, click/long-press handlers, GPS + heading arrow |
| `pins/` | Pin store (Svelte writable), CRUD, search, ID generation |
| `contacts/` | vCard parse, contact store, picker UI |
| `drive-sync/` | Google sign-in, App Folder read/write, debounced save, last-write-wins conflict resolution |
| `pin-form/` | View-mode card + edit-mode form, dynamic People and Codes lists |
| `ui/` | Top-level routes — `MapView`, `ListView`, `SettingsView` |
| `lookup/` | Zillow / county-assessor deep-link URL builders |
| `pwa/` | manifest, service worker, install-prompt logic |
| `lib/` | Shared types, utilities, ULID generator |

### 2.3 Data flow

```
[ Google Drive App Folder ]
            │
            │   friendmap.json + photo files
            ▼
     [ drive-sync ]  ◄──── debounced writes ──┐
            │                                 │
     hydrate stores                           │
            ▼                                 │
[ pins store ] ◄─────── edits ────── [ pin-form ]
[ contacts store ]                            ▲
            │                                 │
            ▼                                 │
[ MapView ] [ ListView ] [ SettingsView ]    │
            │                                 │
   long-press / search / contact-pick ────────┘
```

- On boot: hydrate stores from IndexedDB cache first (instant), then from Drive (when sign-in resolves).
- Edits update the store synchronously, triggering a 2-3 second debounced upload back to Drive.
- Before each upload, re-check the remote `updatedAt`; abort + prompt user if remote is newer than what we loaded.

---

## 3. Data model

One JSON file in the Drive App Folder: `friendmap.json`. House photos are separate files in the same folder, referenced by Drive file ID.

```ts
type FriendMapFile = {
  version: 1;
  updatedAt: string;          // ISO timestamp — last-write-wins key
  deviceId: string;           // sync diagnostics
  pins: Pin[];
  contacts: Contact[];        // imported via vCard, used in picker
  tags: string[];             // distinct tag list for autocomplete
};

type Pin = {
  id: string;                 // ULID
  lat: number;
  lng: number;
  address?: string;           // reverse-geocoded or manual
  householdName?: string;
  photoFileId?: string;       // Drive file ID
  people: Person[];
  codes: EntryCode[];
  notes?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

type Person = {
  id: string;
  name: string;
  role: 'Husband' | 'Wife' | 'Partner' | 'Child' | 'Pet' | 'Other';
  phone?: string;
  email?: string;
  age?: number;               // shown only when role === 'Child'
  breed?: string;             // shown only when role === 'Pet'
  notes?: string;
  contactId?: string;         // soft link to imported contact
};

type EntryCode = {
  id: string;
  type: 'Gate' | 'Door' | 'Garage' | 'Lockbox' | 'Other';
  label?: string;             // free-form, e.g. "Side gate"
  value: string;              // masked in view mode (tap-to-reveal)
};

type Contact = {
  id: string;                 // hash(name + phone) — stable across re-imports
  name: string;
  phone?: string;
  email?: string;
  address?: string;           // used to auto-place pin if present
  source: 'vcard';
};
```

### 3.1 Model notes

- `version: 1` allows safe schema migrations later.
- `contactId` is a soft link — editing a Person card does not edit the source Contact, and vice versa. The Person card owns its own copy of the values.
- vCard re-import merges by `id`. Re-importing the same `.vcf` does not duplicate contacts; updated fields are merged in.
- Photos stored as separate Drive files keep the JSON small and allow lazy loading. Photos are uploaded immediately on selection (before pin save) and orphaned files are GC'd by a cleanup pass that runs on app startup, comparing Drive App Folder contents to `photoFileId` references in the JSON.

---

## 4. Key UX flows

### 4.1 App launch

1. Service worker serves the cached app shell instantly.
2. App reads IndexedDB cache, renders the map and pins immediately (offline-friendly).
3. If signed in: drive-sync fetches `friendmap.json`. If remote `updatedAt` > local cache, replace the in-memory stores with the remote version (no field-level merge — see 4.9). If signed out: settings shows a "Sign in to sync" CTA.
4. GPS permission requested on first map load; on grant, blue dot + heading arrow render.
5. On iOS, the heading arrow requires an explicit user-gesture call to `DeviceOrientationEvent.requestPermission()`; a one-time "Enable compass" button is shown.

### 4.2 Create pin — long-press

1. Long-press a spot on the map → marker drops at that latlng, edit form opens directly.
2. Background reverse-geocode (Nominatim) populates `address`. User can override.
3. Save → store update → debounced Drive upload.

### 4.3 Create pin — address search

1. User types in search bar → Nominatim autocomplete dropdown.
2. Tap a result → map flies there, drops pin, opens edit form with `address` pre-filled.

### 4.4 Create pin — from imported contact

1. In edit mode (or new-pin flow), tap "Pick from contacts."
2. Contact picker shows the imported list with search.
3. On pick: if contact has an address, geocode and place the pin; otherwise prompt "Tap the map to place this pin."
4. Person card auto-populates name / phone / email and stores `contactId`.

### 4.5 Tap a pin (view mode)

1. Bottom sheet slides up showing read-only fields.
2. Entry codes show as `••••` with a "tap to reveal" affordance.
3. Edit button swaps the sheet into edit mode in place.

### 4.6 Edit a pin

1. Edit mode shows dynamic Person list and Codes list.
2. Person role dropdown swaps which optional fields display (Child → age, Pet → breed, adults → phone/email/notes).
3. "+ Add person" appends a new blank card. Each card has an ✕ to delete.
4. Codes list works the same way: "+ Add code" appends a card with `type` dropdown + value field.
5. Save commits to store; Cancel discards.

### 4.7 Lookup owner (Zillow / assessor)

1. In edit mode, the "🔍 Lookup owner" button opens `https://www.zillow.com/homes/{urlencoded-address}_rb/` in a new tab.
2. User copies the owner name from Zillow, returns to the app, pastes into a Person card.
3. The lookup module exposes per-county URL builders too (initially Zillow only; counties can be added later by user request).

### 4.8 vCard import (Settings)

1. Tap "Import vCard" → native file picker → choose `.vcf`.
2. Parser extracts each card's name, phone(s), email(s), address.
3. Per contact, compute `id = hash(name + primary-phone)`.
4. Merge into the contacts store: new IDs added, existing IDs updated only if any field differs.
5. Toast: "Imported N contacts (X new, Y updated)."

### 4.9 Sync conflicts

1. Before each upload, re-fetch the remote file's `updatedAt`.
2. If remote `updatedAt` > the value we loaded from, abort the write and show: "Your other device saved newer data. Refresh to see it, or overwrite?"
3. Refresh = re-download, discard local edits.
4. Overwrite = force-upload local version anyway.
5. No three-way merge in v1 — keeps the model simple. Conflicts are rare for single-user multi-device.

---

## 5. Security, privacy, and PWA wiring

### 5.1 Authentication & data access

- **Google Identity Services** for sign-in.
- **Scope:** `https://www.googleapis.com/auth/drive.appdata` only. App Folder is invisible in the user's Drive UI and only this app can see/write it.
- OAuth client ID is configured for the nginx domain. Token kept in memory + sessionStorage; refresh handled by GIS.
- No analytics, no telemetry, no third-party scripts beyond Google's auth/Drive SDK and the ESRI tile server.

### 5.2 Sensitive data handling

- Entry codes and notes are stored as plain JSON in the App Folder. Google encrypts at rest server-side, but Google itself technically could read it. This matches the explicit "no special protection" choice from brainstorming.
- In the UI, code values are masked in view mode and require a tap to reveal — prevents shoulder-surfing but not a determined attacker with device access.
- No "Remember me" beyond Google's own session; closing the browser does not store auth tokens beyond `sessionStorage`.

### 5.3 PWA wiring

- `manifest.webmanifest` with `name`, `short_name`, icons (192px, 512px maskable), `display: standalone`, theme color.
- Service worker (Workbox-generated) precaches the app shell (HTML/JS/CSS) for offline launch.
- Map satellite tiles use only the browser HTTP cache — not precached.
- iOS-specific meta tags: `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`, `apple-touch-icon`.
- Install prompt: Android Chrome shows the native install banner; iOS Safari needs manual "Share → Add to Home Screen," with a one-time hint shown in the app.

### 5.4 Permissions requested

| Permission | Purpose | Trigger |
|---|---|---|
| Geolocation | Blue-dot user position | First map load |
| DeviceOrientation | Heading arrow on blue dot | First map load (iOS needs gesture-gated `requestPermission()`) |
| Google Drive scope `drive.appdata` | Sync `friendmap.json` and photo files | Sign-in flow |
| File system (input picker) | vCard import, photo selection | On user action |

---

## 6. Build, deploy, testing

### 6.1 Build & deploy

- `npm run dev` → Vite dev server on `localhost:5173`. For OAuth dev, use a `dev.<yourdomain>` subdomain pointing to nginx with a real Let's Encrypt cert.
- `npm run build` → static output in `dist/`.
- Deploy: `rsync -av --delete dist/ user@server:/var/www/friendmap/`.

### 6.2 nginx snippet (recommended)

```nginx
server {
    listen 443 ssl http2;
    server_name friendmap.example.com;

    ssl_certificate     /etc/letsencrypt/live/friendmap.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/friendmap.example.com/privkey.pem;

    root /var/www/friendmap;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|png|svg|webmanifest|woff2)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }

    location = /index.html {
        add_header Cache-Control "no-cache";
    }

    location = /service-worker.js {
        add_header Cache-Control "no-cache";
    }
}
```

### 6.3 Testing approach

- **Vitest (unit)** — pure logic only:
  - vCard parser
  - Sync conflict detection (timestamp comparison)
  - Schema migration scaffolding
  - Tag normalization
  - Role-based field visibility predicates
  - Code masking / reveal state
- **Playwright (e2e)** — minimal headed scenarios against a mocked Drive API:
  - Create pin via long-press, fill form, save, verify in list
  - Edit a person card; change role; verify field visibility changes
  - Import vCard fixture; verify contact picker contents
  - Sync conflict toast appears when remote `updatedAt` is newer
- **Manual device-test checklist** (in README) — non-automatable:
  - Install on iPhone (Safari → Share → Add to Home Screen)
  - Install on Android (Chrome install prompt)
  - GPS permission grant → blue dot appears
  - DeviceOrientation grant on iOS → heading arrow rotates
  - Offline launch shows last cached state

### 6.4 Repo layout

```
friendmap/
├── src/
│   ├── map/
│   ├── pins/
│   ├── contacts/
│   ├── drive-sync/
│   ├── pin-form/
│   ├── lookup/
│   ├── ui/
│   ├── pwa/
│   └── lib/
├── tests/                  # vitest
├── e2e/                    # playwright
├── public/                 # manifest, icons, robots.txt
├── docs/superpowers/specs/
├── nginx.conf.example
├── package.json
├── vite.config.ts
├── tsconfig.json
└── README.md
```

---

## 7. Decisions captured (from brainstorm)

| Topic | Decision |
|---|---|
| Users | Single user, multi-device |
| Sync | Google Drive App Folder via OAuth |
| Hosting | User's own nginx server, HTTPS via Let's Encrypt |
| Map provider | Leaflet + ESRI World Imagery (free, no key) |
| Compass behavior | North-up map + heading arrow on user dot |
| Contact import | One-time `.vcf` upload, merged on re-import |
| Ownership lookup | Deep link to Zillow; no paid API |
| Security | Standard cloud auth + HTTPS; no encryption layer; tap-to-reveal codes |
| Pin schema | Dynamic People list (role dropdown) + dynamic Codes list (type dropdown) |
| View / edit modes | Read-only by default with Edit button; new pin opens in edit |
| Pin creation methods | Long-press on map, address search, pick from imported contacts |
| App views | Map (primary), List (searchable), Settings |
| UI framework | Svelte 4 + TypeScript |

---

## 8. Open questions deferred to implementation

These are not blockers — they will be answered during execution.

- Default zoom and center for first-ever app launch (probably user's GPS once granted; fallback to a centered US view).
- Exact icon set / branding (free placeholder icons in v1).
- Whether to bundle a small set of common county-assessor URL builders, or stick to Zillow only.
- vCard "address" field robustness — vCards have multiple address types; the parser will pick `HOME` if present, else the first.
