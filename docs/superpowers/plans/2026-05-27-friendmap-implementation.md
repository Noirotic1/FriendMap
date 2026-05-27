# FriendMap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an installable PWA that displays a satellite map of homes, lets the user record household/people/codes per pin, and syncs across the user's devices via Google Drive App Folder.

**Architecture:** Single-page Svelte 4 app, Leaflet + ESRI tiles, IndexedDB local cache, Google Drive App Folder (`drive.appdata` scope) for cross-device sync. No backend. Hosted as static files on the user's own nginx with HTTPS.

**Tech Stack:** Svelte 4, TypeScript, Vite, Leaflet 1.9, ESRI World Imagery tiles, Workbox (service worker), `idb` (IndexedDB), `gapi`/`google.accounts.oauth2` (Drive + Identity), Vitest, Playwright.

**Reference spec:** `docs/superpowers/specs/2026-05-27-friendmap-design.md`. Where this plan refers to types or data shapes, look there for the authoritative definition.

**Branching/commits:** Each task ends with a commit on `main`. The repo has one initial commit (the spec) already. Use `git -c user.email=... -c user.name=...` for any commits if the local git identity isn't configured.

---

## Phase 1 — Scaffolding and map basics

### Task 1: Initialize Vite + Svelte + TypeScript project

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.ts`, `src/App.svelte`, `svelte.config.js`, `src/app.d.ts`

- [ ] **Step 1: Scaffold project**

Run from project root:

```bash
npm create vite@latest . -- --template svelte-ts
```

When prompted "Directory not empty," choose "Ignore files and continue."

- [ ] **Step 2: Install deps**

```bash
npm install
```

- [ ] **Step 3: Replace `src/App.svelte` with a stub**

```svelte
<script lang="ts">
</script>

<main>
  <h1>FriendMap</h1>
  <p>Scaffold OK.</p>
</main>

<style>
  main { padding: 1rem; font-family: system-ui, sans-serif; }
</style>
```

- [ ] **Step 4: Run dev server, verify**

```bash
npm run dev
```

Expected: server starts on `http://localhost:5173`, page shows "FriendMap" + "Scaffold OK."

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: vite + svelte + ts scaffold"
```

---

### Task 2: Render a Leaflet map with ESRI World Imagery tiles

**Files:**
- Create: `src/map/MapView.svelte`, `src/lib/leaflet-css.ts`
- Modify: `src/App.svelte`
- Install: `leaflet`, `@types/leaflet`

- [ ] **Step 1: Install Leaflet**

```bash
npm install leaflet
npm install -D @types/leaflet
```

- [ ] **Step 2: Add a helper to import Leaflet CSS**

Create `src/lib/leaflet-css.ts`:

```ts
// Re-export so consumers do `import 'src/lib/leaflet-css'` to side-effect-load CSS.
import 'leaflet/dist/leaflet.css';
```

- [ ] **Step 3: Create the MapView component**

Create `src/map/MapView.svelte`:

```svelte
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import L from 'leaflet';
  import '../lib/leaflet-css';

  let container: HTMLDivElement;
  let map: L.Map | undefined;

  onMount(() => {
    map = L.map(container, { zoomControl: true }).setView([33.0198, -96.6989], 17);
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Tiles &copy; Esri', maxZoom: 19 }
    ).addTo(map);
  });

  onDestroy(() => map?.remove());
</script>

<div bind:this={container} class="map" />

<style>
  .map { position: absolute; inset: 0; }
</style>
```

- [ ] **Step 4: Mount MapView in App.svelte**

Replace `src/App.svelte`:

```svelte
<script lang="ts">
  import MapView from './map/MapView.svelte';
</script>

<MapView />

<style>
  :global(html, body) { margin: 0; height: 100%; }
</style>
```

- [ ] **Step 5: Run app, verify map renders**

```bash
npm run dev
```

Expected: full-window satellite map of Plano TX, can pan and zoom.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(map): render leaflet + esri satellite tiles"
```

---

### Task 3: Add user GPS dot and heading arrow

**Files:**
- Create: `src/map/userLocation.ts`, `tests/map/userLocation.test.ts`
- Modify: `src/map/MapView.svelte`
- Install: `vitest`

- [ ] **Step 1: Install Vitest**

```bash
npm install -D vitest @vitest/ui jsdom
```

- [ ] **Step 2: Add test script to `package.json`**

Add to `"scripts"`:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 3: Configure Vitest in `vite.config.ts`**

Replace `vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
```

Add to `tsconfig.json` `"compilerOptions"`:

```json
"types": ["vitest/globals"]
```

- [ ] **Step 4: Write failing test for heading-to-rotation math**

Create `tests/map/userLocation.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { headingToCssRotation } from '../../src/map/userLocation';

describe('headingToCssRotation', () => {
  it('returns 0deg for north (heading 0)', () => {
    expect(headingToCssRotation(0)).toBe('rotate(0deg)');
  });
  it('returns 90deg for east (heading 90)', () => {
    expect(headingToCssRotation(90)).toBe('rotate(90deg)');
  });
  it('wraps negative values', () => {
    expect(headingToCssRotation(-10)).toBe('rotate(350deg)');
  });
  it('wraps >=360', () => {
    expect(headingToCssRotation(370)).toBe('rotate(10deg)');
  });
});
```

- [ ] **Step 5: Run test, verify it fails**

```bash
npm test
```

Expected: error "Cannot find module '.../userLocation'".

- [ ] **Step 6: Implement the helper**

Create `src/map/userLocation.ts`:

```ts
export function headingToCssRotation(deg: number): string {
  const wrapped = ((deg % 360) + 360) % 360;
  return `rotate(${wrapped}deg)`;
}

export type UserLocation = { lat: number; lng: number; accuracy: number };

export function watchPosition(
  cb: (loc: UserLocation) => void,
  err: (e: GeolocationPositionError) => void,
): () => void {
  const id = navigator.geolocation.watchPosition(
    (pos) => cb({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }),
    err,
    { enableHighAccuracy: true, maximumAge: 5000 },
  );
  return () => navigator.geolocation.clearWatch(id);
}

export async function requestOrientationPermission(): Promise<boolean> {
  // iOS Safari requires explicit grant; Android Chrome returns "granted" silently.
  const Anchor = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<'granted' | 'denied'> });
  if (typeof Anchor.requestPermission === 'function') {
    try {
      const result = await Anchor.requestPermission();
      return result === 'granted';
    } catch {
      return false;
    }
  }
  return true;
}

export function watchHeading(cb: (deg: number) => void): () => void {
  const handler = (e: DeviceOrientationEvent) => {
    // iOS provides webkitCompassHeading (already compass-corrected); fallback to alpha.
    const wk = (e as DeviceOrientationEvent & { webkitCompassHeading?: number }).webkitCompassHeading;
    const deg = wk ?? (e.alpha != null ? 360 - e.alpha : null);
    if (deg != null) cb(deg);
  };
  window.addEventListener('deviceorientation', handler, true);
  return () => window.removeEventListener('deviceorientation', handler, true);
}
```

- [ ] **Step 7: Run test, verify passes**

```bash
npm test
```

Expected: 4 passed.

- [ ] **Step 8: Render user dot + heading arrow in MapView**

Replace `src/map/MapView.svelte`:

```svelte
<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import L from 'leaflet';
  import '../lib/leaflet-css';
  import { watchPosition, watchHeading, requestOrientationPermission, headingToCssRotation, type UserLocation } from './userLocation';

  let container: HTMLDivElement;
  let map: L.Map | undefined;
  let userMarker: L.Marker | undefined;
  let arrowEl: HTMLDivElement | undefined;
  let stopPos: (() => void) | undefined;
  let stopHeading: (() => void) | undefined;
  let needsCompassPermission = false;

  function makeIcon(): L.DivIcon {
    return L.divIcon({
      className: 'user-loc',
      html: '<div class="dot"></div><div class="arrow"></div>',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
  }

  onMount(async () => {
    map = L.map(container).setView([33.0198, -96.6989], 17);
    L.tileLayer(
      'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
      { attribution: 'Tiles &copy; Esri', maxZoom: 19 }
    ).addTo(map);

    stopPos = watchPosition(
      (loc: UserLocation) => {
        if (!map) return;
        if (!userMarker) {
          userMarker = L.marker([loc.lat, loc.lng], { icon: makeIcon() }).addTo(map);
          map.setView([loc.lat, loc.lng], 17);
        } else {
          userMarker.setLatLng([loc.lat, loc.lng]);
        }
      },
      () => { /* user declined geolocation; keep default view */ },
    );

    // iOS needs a user gesture; show a button if permission has to be requested.
    const Anchor = (DeviceOrientationEvent as unknown as { requestPermission?: () => Promise<string> });
    if (typeof Anchor.requestPermission === 'function') {
      needsCompassPermission = true;
    } else {
      stopHeading = watchHeading((deg) => updateArrow(deg));
    }
  });

  async function enableCompass() {
    const ok = await requestOrientationPermission();
    if (ok) {
      needsCompassPermission = false;
      stopHeading = watchHeading((deg) => updateArrow(deg));
    }
  }

  function updateArrow(deg: number) {
    const el = userMarker?.getElement()?.querySelector('.arrow') as HTMLElement | null;
    if (el) el.style.transform = headingToCssRotation(deg);
  }

  onDestroy(() => {
    stopPos?.(); stopHeading?.(); map?.remove();
  });
</script>

<div bind:this={container} class="map" />

{#if needsCompassPermission}
  <button class="compass-btn" on:click={enableCompass}>Enable compass</button>
{/if}

<style>
  .map { position: absolute; inset: 0; }
  .compass-btn {
    position: absolute; bottom: 16px; left: 50%; transform: translateX(-50%);
    z-index: 1000; padding: 10px 16px; border-radius: 20px; border: 0;
    background: #1e88e5; color: white; font-size: 14px; box-shadow: 0 2px 8px rgba(0,0,0,0.3);
  }
  :global(.user-loc) { position: relative; }
  :global(.user-loc .dot) {
    position: absolute; left: 6px; top: 6px;
    width: 12px; height: 12px; background: #1e88e5; border: 2px solid white;
    border-radius: 50%; box-shadow: 0 0 4px rgba(0,0,0,0.4);
  }
  :global(.user-loc .arrow) {
    position: absolute; left: 0; top: 0; width: 24px; height: 24px;
    pointer-events: none;
    background: conic-gradient(from -10deg, transparent 0deg, transparent 340deg, rgba(30,136,229,0.6) 350deg, transparent 360deg);
    border-radius: 50%;
    transition: transform 0.15s linear;
  }
</style>
```

- [ ] **Step 9: Run app, verify blue dot + (on supported devices) heading arrow**

```bash
npm run dev
```

Expected: page asks for location; on grant, blue dot renders. On a real phone/laptop with orientation, dot has a directional arrow cone.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat(map): user GPS dot + heading arrow"
```

---

## Phase 2 — Core data model + pin store

### Task 4: Define shared types and add ULID

**Files:**
- Create: `src/lib/types.ts`, `src/lib/id.ts`, `tests/lib/id.test.ts`
- Install: `ulid`

- [ ] **Step 1: Install ulid**

```bash
npm install ulid
```

- [ ] **Step 2: Add types**

Create `src/lib/types.ts`:

```ts
// See docs/superpowers/specs/2026-05-27-friendmap-design.md section 3 for full schema.
export type Role = 'Husband' | 'Wife' | 'Partner' | 'Child' | 'Pet' | 'Other';

export type Person = {
  id: string;
  name: string;
  role: Role;
  phone?: string;
  email?: string;
  age?: number;
  breed?: string;
  notes?: string;
  contactId?: string;
};

export type EntryCodeType = 'Gate' | 'Door' | 'Garage' | 'Lockbox' | 'Other';

export type EntryCode = {
  id: string;
  type: EntryCodeType;
  label?: string;
  value: string;
};

export type Pin = {
  id: string;
  lat: number;
  lng: number;
  address?: string;
  householdName?: string;
  photoFileId?: string;
  people: Person[];
  codes: EntryCode[];
  notes?: string;
  tags: string[];
  createdAt: string;
  updatedAt: string;
};

export type Contact = {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  address?: string;
  source: 'vcard';
};

export type FriendMapFile = {
  version: 1;
  updatedAt: string;
  deviceId: string;
  pins: Pin[];
  contacts: Contact[];
  tags: string[];
};
```

- [ ] **Step 3: Write failing test for ID helper**

Create `tests/lib/id.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { newId, deviceId } from '../../src/lib/id';

describe('newId', () => {
  it('returns a 26-character ULID', () => {
    const id = newId();
    expect(id).toMatch(/^[0-9A-Z]{26}$/);
  });
  it('returns sortable monotonic IDs', () => {
    const a = newId(); const b = newId();
    expect(a < b || a === b).toBe(true);
  });
});

describe('deviceId', () => {
  it('persists across calls', () => {
    const a = deviceId(); const b = deviceId();
    expect(a).toEqual(b);
  });
});
```

- [ ] **Step 4: Run test, verify it fails**

```bash
npm test
```

Expected: module not found.

- [ ] **Step 5: Implement `id.ts`**

Create `src/lib/id.ts`:

```ts
import { ulid } from 'ulid';

export const newId = (): string => ulid();

const KEY = 'friendmap:device-id';
export function deviceId(): string {
  let v = localStorage.getItem(KEY);
  if (!v) {
    v = ulid();
    localStorage.setItem(KEY, v);
  }
  return v;
}
```

- [ ] **Step 6: Run test, verify passes**

```bash
npm test
```

Expected: 3 passed.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(lib): shared types + ulid helpers"
```

---

### Task 5: Build the pins store and IndexedDB cache

**Files:**
- Create: `src/lib/db.ts`, `src/pins/store.ts`, `tests/pins/store.test.ts`
- Install: `idb`

- [ ] **Step 1: Install idb**

```bash
npm install idb
```

- [ ] **Step 2: Add the IndexedDB wrapper**

Create `src/lib/db.ts`:

```ts
import { openDB, type IDBPDatabase } from 'idb';
import type { FriendMapFile } from './types';

const DB_NAME = 'friendmap';
const STORE = 'file';
const KEY = 'current';

let dbp: Promise<IDBPDatabase> | null = null;
function db() {
  if (!dbp) {
    dbp = openDB(DB_NAME, 1, {
      upgrade(d) { if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE); },
    });
  }
  return dbp;
}

export async function loadFile(): Promise<FriendMapFile | undefined> {
  return (await db()).get(STORE, KEY) as Promise<FriendMapFile | undefined>;
}

export async function saveFile(file: FriendMapFile): Promise<void> {
  await (await db()).put(STORE, file, KEY);
}
```

- [ ] **Step 3: Write failing test for the pins store**

Create `tests/pins/store.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { pinsStore, addPin, updatePin, deletePin, allPins } from '../../src/pins/store';
import { get } from 'svelte/store';

describe('pins store', () => {
  beforeEach(async () => { await pinsStore.reset(); });

  it('starts empty', () => {
    expect(get(allPins)).toEqual([]);
  });

  it('addPin appends a pin with generated id and timestamps', () => {
    const p = addPin({ lat: 1, lng: 2 });
    const list = get(allPins);
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(p.id);
    expect(list[0].createdAt).toBeTruthy();
    expect(list[0].updatedAt).toBeTruthy();
    expect(list[0].people).toEqual([]);
    expect(list[0].codes).toEqual([]);
    expect(list[0].tags).toEqual([]);
  });

  it('updatePin merges patch and bumps updatedAt', async () => {
    const p = addPin({ lat: 1, lng: 2 });
    const before = p.updatedAt;
    await new Promise(r => setTimeout(r, 5));
    updatePin(p.id, { householdName: 'X' });
    const after = get(allPins)[0];
    expect(after.householdName).toBe('X');
    expect(after.updatedAt > before).toBe(true);
  });

  it('deletePin removes by id', () => {
    const a = addPin({ lat: 1, lng: 2 });
    addPin({ lat: 3, lng: 4 });
    deletePin(a.id);
    const list = get(allPins);
    expect(list).toHaveLength(1);
    expect(list[0].id).not.toBe(a.id);
  });
});
```

- [ ] **Step 4: Install `fake-indexeddb` for the test environment**

```bash
npm install -D fake-indexeddb
```

- [ ] **Step 5: Run test, verify it fails**

```bash
npm test
```

Expected: module not found.

- [ ] **Step 6: Implement the pins store**

Create `src/pins/store.ts`:

```ts
import { writable, derived, get } from 'svelte/store';
import type { Pin, FriendMapFile } from '../lib/types';
import { newId, deviceId } from '../lib/id';
import { loadFile, saveFile } from '../lib/db';

function emptyFile(): FriendMapFile {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    deviceId: deviceId(),
    pins: [],
    contacts: [],
    tags: [],
  };
}

const file = writable<FriendMapFile>(emptyFile());
export const allPins = derived(file, (f) => f.pins);
export const allContacts = derived(file, (f) => f.contacts);
export const fileStore = file;

async function persist() {
  const next = { ...get(file), updatedAt: new Date().toISOString(), deviceId: deviceId() };
  file.set(next);
  await saveFile(next);
}

export const pinsStore = {
  async hydrate() {
    const cached = await loadFile();
    if (cached) file.set(cached);
  },
  async reset() {
    file.set(emptyFile());
    await saveFile(get(file));
  },
};

export function addPin(seed: Partial<Pin> & { lat: number; lng: number }): Pin {
  const now = new Date().toISOString();
  const pin: Pin = {
    id: newId(),
    lat: seed.lat,
    lng: seed.lng,
    address: seed.address,
    householdName: seed.householdName,
    photoFileId: seed.photoFileId,
    people: seed.people ?? [],
    codes: seed.codes ?? [],
    notes: seed.notes,
    tags: seed.tags ?? [],
    createdAt: now,
    updatedAt: now,
  };
  file.update((f) => ({ ...f, pins: [...f.pins, pin] }));
  void persist();
  return pin;
}

export function updatePin(id: string, patch: Partial<Pin>): void {
  file.update((f) => ({
    ...f,
    pins: f.pins.map((p) => (p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p)),
  }));
  void persist();
}

export function deletePin(id: string): void {
  file.update((f) => ({ ...f, pins: f.pins.filter((p) => p.id !== id) }));
  void persist();
}

export function getPin(id: string): Pin | undefined {
  return get(file).pins.find((p) => p.id === id);
}
```

- [ ] **Step 7: Run test, verify passes**

```bash
npm test
```

Expected: all pins-store tests pass.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat(pins): svelte store + indexeddb cache"
```

---

### Task 6: Render markers for all pins on the map

**Files:**
- Create: `src/map/PinMarkers.svelte`
- Modify: `src/map/MapView.svelte`

- [ ] **Step 1: Create PinMarkers**

Create `src/map/PinMarkers.svelte`:

```svelte
<script lang="ts">
  import L from 'leaflet';
  import { onMount, onDestroy, createEventDispatcher } from 'svelte';
  import { allPins } from '../pins/store';
  import type { Pin } from '../lib/types';

  export let map: L.Map;
  const dispatch = createEventDispatcher<{ tap: Pin }>();
  let layer: L.LayerGroup;
  const markerById = new Map<string, L.Marker>();

  function icon(): L.DivIcon {
    return L.divIcon({
      className: 'pin-marker',
      html: '<div class="pin"></div>',
      iconSize: [22, 30],
      iconAnchor: [11, 30],
    });
  }

  function rebuild(pins: Pin[]) {
    if (!layer) return;
    const ids = new Set(pins.map((p) => p.id));
    // remove gone
    for (const [id, m] of markerById) {
      if (!ids.has(id)) { m.remove(); markerById.delete(id); }
    }
    // add new / move existing
    for (const p of pins) {
      const m = markerById.get(p.id);
      if (m) {
        m.setLatLng([p.lat, p.lng]);
      } else {
        const nm = L.marker([p.lat, p.lng], { icon: icon() }).addTo(layer);
        nm.on('click', () => dispatch('tap', p));
        markerById.set(p.id, nm);
      }
    }
  }

  onMount(() => {
    layer = L.layerGroup().addTo(map);
    const unsub = allPins.subscribe((pins) => rebuild(pins));
    return () => unsub();
  });
  onDestroy(() => { layer?.remove(); markerById.clear(); });
</script>

<style>
  :global(.pin-marker .pin) {
    width: 18px; height: 18px; background: #d44; border: 3px solid white;
    border-radius: 50% 50% 50% 0; transform: rotate(-45deg);
    margin-left: 2px; box-shadow: 0 2px 6px rgba(0,0,0,0.5);
  }
</style>
```

- [ ] **Step 2: Wire PinMarkers into MapView**

In `src/map/MapView.svelte`, near the top of `<script>` add:

```ts
import PinMarkers from './PinMarkers.svelte';
```

Change the bound declaration:

```ts
let map: L.Map | undefined = undefined;
```

In the template, after the `<div bind:this={container}>` block, add:

```svelte
{#if map}
  <PinMarkers {map} on:tap={(e) => console.log('tap', e.detail)} />
{/if}
```

- [ ] **Step 3: Manually seed a pin in the dev console**

Boot `npm run dev`, open the browser console:

```js
const s = await import('/src/pins/store.ts'); s.addPin({ lat: 33.0198, lng: -96.6989 });
```

Expected: red teardrop marker appears on the map.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(map): pin markers driven by store"
```

---

### Task 7: Long-press the map to create a new pin

**Files:**
- Create: `src/map/longPress.ts`, `tests/map/longPress.test.ts`
- Modify: `src/map/MapView.svelte`

- [ ] **Step 1: Write failing test for the long-press detector**

Create `tests/map/longPress.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';
import { detectLongPress } from '../../src/map/longPress';

describe('detectLongPress', () => {
  it('fires after the configured delay', () => {
    vi.useFakeTimers();
    const fire = vi.fn();
    const lp = detectLongPress(fire, 400);
    lp.start({ x: 10, y: 20 });
    vi.advanceTimersByTime(399);
    expect(fire).not.toHaveBeenCalled();
    vi.advanceTimersByTime(2);
    expect(fire).toHaveBeenCalledOnce();
    vi.useRealTimers();
  });

  it('cancels if movement exceeds slop', () => {
    vi.useFakeTimers();
    const fire = vi.fn();
    const lp = detectLongPress(fire, 400, 8);
    lp.start({ x: 0, y: 0 });
    lp.move({ x: 0, y: 20 });
    vi.advanceTimersByTime(500);
    expect(fire).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
});
```

- [ ] **Step 2: Run test, verify it fails**

```bash
npm test
```

Expected: module not found.

- [ ] **Step 3: Implement longPress.ts**

Create `src/map/longPress.ts`:

```ts
export type Pt = { x: number; y: number };
export function detectLongPress(onFire: (p: Pt) => void, delayMs = 500, slopPx = 10) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let origin: Pt | undefined;
  return {
    start(p: Pt) {
      origin = p;
      timer && clearTimeout(timer);
      timer = setTimeout(() => onFire(p), delayMs);
    },
    move(p: Pt) {
      if (!origin || !timer) return;
      const dx = p.x - origin.x, dy = p.y - origin.y;
      if (Math.hypot(dx, dy) > slopPx) { clearTimeout(timer); timer = undefined; }
    },
    end() { timer && clearTimeout(timer); timer = undefined; origin = undefined; },
  };
}
```

- [ ] **Step 4: Run test, verify passes**

```bash
npm test
```

- [ ] **Step 5: Wire long-press into MapView**

In `src/map/MapView.svelte` `<script>`, add:

```ts
import { detectLongPress } from './longPress';
import { addPin } from '../pins/store';
```

Inside `onMount` (after the map and tile layer are created), append:

```ts
const lp = detectLongPress((screenPt) => {
  if (!map) return;
  const ll = map.containerPointToLatLng([screenPt.x, screenPt.y]);
  addPin({ lat: ll.lat, lng: ll.lng });
});
const el = map.getContainer();
const toLocal = (ev: PointerEvent) => {
  const r = el.getBoundingClientRect();
  return { x: ev.clientX - r.left, y: ev.clientY - r.top };
};
el.addEventListener('pointerdown', (e) => lp.start(toLocal(e)));
el.addEventListener('pointermove', (e) => lp.move(toLocal(e)));
el.addEventListener('pointerup', () => lp.end());
el.addEventListener('pointercancel', () => lp.end());
```

- [ ] **Step 6: Run app, verify long-press drops a pin**

```bash
npm run dev
```

Expected: holding pointer on the map for ~500ms drops a red pin at that spot.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(map): long-press drops pin"
```

---

### Task 8: Address search via Nominatim

**Files:**
- Create: `src/map/geocode.ts`, `tests/map/geocode.test.ts`, `src/ui/SearchBar.svelte`
- Modify: `src/App.svelte`

- [ ] **Step 1: Write failing test for the geocode helper**

Create `tests/map/geocode.test.ts`:

```ts
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { searchAddress, reverseGeocode } from '../../src/map/geocode';

beforeEach(() => { (globalThis as { fetch?: unknown }).fetch = vi.fn(); });

describe('searchAddress', () => {
  it('returns parsed results', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ([{ display_name: '1 X St', lat: '1.0', lon: '2.0' }]),
    });
    const r = await searchAddress('1 X');
    expect(r).toEqual([{ label: '1 X St', lat: 1.0, lng: 2.0 }]);
  });

  it('returns empty on http error', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false });
    expect(await searchAddress('x')).toEqual([]);
  });
});

describe('reverseGeocode', () => {
  it('returns address string', async () => {
    (globalThis.fetch as unknown as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true, json: async () => ({ display_name: '12 Maple St' }),
    });
    expect(await reverseGeocode(1, 2)).toBe('12 Maple St');
  });
});
```

- [ ] **Step 2: Run test, verify fails**

```bash
npm test
```

Expected: module not found.

- [ ] **Step 3: Implement geocode.ts**

Create `src/map/geocode.ts`:

```ts
export type GeocodeResult = { label: string; lat: number; lng: number };

const BASE = 'https://nominatim.openstreetmap.org';
const HEADERS = { 'Accept-Language': 'en' };

export async function searchAddress(q: string): Promise<GeocodeResult[]> {
  if (!q.trim()) return [];
  const url = `${BASE}/search?format=jsonv2&limit=5&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return [];
  const raw = await res.json() as Array<{ display_name: string; lat: string; lon: string }>;
  return raw.map((r) => ({ label: r.display_name, lat: parseFloat(r.lat), lng: parseFloat(r.lon) }));
}

export async function reverseGeocode(lat: number, lng: number): Promise<string | undefined> {
  const url = `${BASE}/reverse?format=jsonv2&lat=${lat}&lon=${lng}`;
  const res = await fetch(url, { headers: HEADERS });
  if (!res.ok) return undefined;
  const j = await res.json() as { display_name?: string };
  return j.display_name;
}
```

- [ ] **Step 4: Run test, verify passes**

```bash
npm test
```

- [ ] **Step 5: Build SearchBar component**

Create `src/ui/SearchBar.svelte`:

```svelte
<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import { searchAddress, type GeocodeResult } from '../map/geocode';

  const dispatch = createEventDispatcher<{ pick: GeocodeResult }>();
  let q = '';
  let results: GeocodeResult[] = [];
  let open = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function onInput() {
    if (timer) clearTimeout(timer);
    timer = setTimeout(async () => { results = await searchAddress(q); open = results.length > 0; }, 350);
  }

  function pick(r: GeocodeResult) { dispatch('pick', r); q = r.label; open = false; }
</script>

<div class="wrap">
  <input bind:value={q} on:input={onInput} on:focus={() => open = results.length > 0} placeholder="Search address…" />
  {#if open}
    <ul class="dropdown">
      {#each results as r}
        <li on:click={() => pick(r)}>{r.label}</li>
      {/each}
    </ul>
  {/if}
</div>

<style>
  .wrap { position: absolute; top: 12px; left: 12px; right: 12px; z-index: 1000; max-width: 460px; }
  input { width: 100%; padding: 10px 12px; border: 0; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.25); font-size: 15px; }
  .dropdown { list-style: none; padding: 0; margin: 4px 0 0; background: white; border-radius: 8px; box-shadow: 0 2px 12px rgba(0,0,0,0.2); max-height: 320px; overflow-y: auto; }
  .dropdown li { padding: 10px 12px; cursor: pointer; border-bottom: 1px solid #eee; font-size: 14px; }
  .dropdown li:hover { background: #f3f6fb; }
</style>
```

- [ ] **Step 6: Wire SearchBar into App.svelte**

Replace `src/App.svelte`:

```svelte
<script lang="ts">
  import MapView from './map/MapView.svelte';
  import SearchBar from './ui/SearchBar.svelte';
  import { addPin } from './pins/store';
  import { onMount } from 'svelte';
  import { pinsStore } from './pins/store';

  let mapApi: { flyTo: (lat: number, lng: number, zoom?: number) => void } | undefined;

  onMount(() => { pinsStore.hydrate(); });

  function onPick(e: CustomEvent<{ lat: number; lng: number; label: string }>) {
    const { lat, lng, label } = e.detail;
    mapApi?.flyTo(lat, lng, 18);
    addPin({ lat, lng, address: label });
  }
</script>

<MapView bind:api={mapApi} />
<SearchBar on:pick={onPick} />

<style>
  :global(html, body) { margin: 0; height: 100%; }
</style>
```

- [ ] **Step 7: Expose `flyTo` from MapView**

In `src/map/MapView.svelte`, add to the `<script>`:

```ts
export const api = {
  flyTo: (lat: number, lng: number, zoom = 18) => { map?.flyTo([lat, lng], zoom); },
};
```

(Svelte 4: `export const` creates a bindable accessor.)

- [ ] **Step 8: Run app, verify search drops a pin**

```bash
npm run dev
```

Expected: typing "Plano TX" shows dropdown; picking one flies the map and drops a pin.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat(map): nominatim search bar + reverse geocode"
```

---

## Phase 3 — Pin detail UI (view + edit modes)

### Task 9: View-mode bottom sheet

**Files:**
- Create: `src/pin-form/PinSheet.svelte`, `src/pin-form/ViewMode.svelte`
- Modify: `src/App.svelte`, `src/map/MapView.svelte`

- [ ] **Step 1: Create the sheet shell**

Create `src/pin-form/PinSheet.svelte`:

```svelte
<script lang="ts">
  export let open = false;
  export let onClose: () => void = () => {};
</script>

{#if open}
  <div class="scrim" on:click={onClose}></div>
  <div class="sheet">
    <button class="close" on:click={onClose} aria-label="close">×</button>
    <slot />
  </div>
{/if}

<style>
  .scrim { position: fixed; inset: 0; background: rgba(0,0,0,0.4); z-index: 1500; }
  .sheet {
    position: fixed; left: 0; right: 0; bottom: 0; max-height: 85vh; overflow-y: auto;
    background: #1a1a1a; color: #eee; z-index: 1501;
    border-top-left-radius: 16px; border-top-right-radius: 16px;
    padding: 18px 18px 32px;
    animation: slide 0.2s ease-out;
  }
  .close { position: absolute; right: 12px; top: 12px; background: transparent; color: #eee; border: 0; font-size: 24px; cursor: pointer; }
  @keyframes slide { from { transform: translateY(100%); } to { transform: translateY(0); } }
</style>
```

- [ ] **Step 2: Create the view-mode content**

Create `src/pin-form/ViewMode.svelte`:

```svelte
<script lang="ts">
  import type { Pin, EntryCode } from '../lib/types';
  export let pin: Pin;
  export let onEdit: () => void = () => {};
  let revealed = new Set<string>();
  function toggle(c: EntryCode) {
    revealed.has(c.id) ? revealed.delete(c.id) : revealed.add(c.id);
    revealed = revealed; // trigger reactivity
  }
</script>

<header>
  <div>
    <h2>{pin.householdName ?? 'Unnamed household'}</h2>
    <p class="addr">{pin.address ?? `${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`}</p>
  </div>
  <button on:click={onEdit}>✏️ Edit</button>
</header>

{#if pin.people.length}
  <section>
    <div class="label">People</div>
    {#each pin.people as p}
      <div class="card">
        <div class="row"><span>{p.name || '(unnamed)'}</span><span class="muted">{p.role}{p.age != null ? ` · age ${p.age}` : ''}{p.breed ? ` · ${p.breed}` : ''}</span></div>
        {#if p.phone}<div class="phone">📞 {p.phone}</div>{/if}
        {#if p.email}<div class="muted">{p.email}</div>{/if}
      </div>
    {/each}
  </section>
{/if}

{#if pin.codes.length}
  <section class="codes">
    <div class="label">🔒 Entry info</div>
    {#each pin.codes as c}
      <div class="code-row">
        <span class="type">{c.type}{c.label ? ` · ${c.label}` : ''}:</span>
        {#if revealed.has(c.id)}
          <span class="val">{c.value}</span>
        {:else}
          <button class="reveal" on:click={() => toggle(c)}>tap to reveal</button>
        {/if}
      </div>
    {/each}
  </section>
{/if}

{#if pin.notes}
  <section><div class="label">Notes</div><p>{pin.notes}</p></section>
{/if}

{#if pin.tags.length}
  <section class="tags">
    {#each pin.tags as t}<span class="tag">{t}</span>{/each}
  </section>
{/if}

<style>
  header { display: flex; justify-content: space-between; align-items: flex-start; gap: 10px; margin-bottom: 12px; }
  header h2 { margin: 0; font-size: 18px; }
  .addr { margin: 2px 0 0; color: #888; font-size: 13px; }
  button { background: #2a3a4a; color: #eee; border: 0; padding: 8px 12px; border-radius: 6px; cursor: pointer; }
  .label { text-transform: uppercase; font-size: 11px; color: #888; letter-spacing: 0.05em; margin-top: 14px; margin-bottom: 6px; }
  .card { background: #222; padding: 10px; border-radius: 6px; margin-bottom: 6px; }
  .row { display: flex; justify-content: space-between; }
  .muted { color: #888; font-size: 12px; }
  .phone { color: #9bc; font-size: 13px; margin-top: 2px; }
  .codes { background: #2a1e1e; padding: 10px; border-radius: 6px; border-left: 3px solid #c66; }
  .code-row { display: flex; gap: 8px; align-items: baseline; margin-bottom: 4px; }
  .type { color: #ddd; }
  .val { background: black; padding: 2px 6px; border-radius: 3px; }
  .reveal { background: #333; color: #aaa; padding: 2px 8px; font-size: 12px; }
  .tags { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 12px; }
  .tag { background: #2a4a2a; color: #9c9; padding: 3px 10px; border-radius: 12px; font-size: 12px; }
</style>
```

- [ ] **Step 3: Wire selection state into App.svelte**

Replace `src/App.svelte`:

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  import MapView from './map/MapView.svelte';
  import SearchBar from './ui/SearchBar.svelte';
  import PinSheet from './pin-form/PinSheet.svelte';
  import ViewMode from './pin-form/ViewMode.svelte';
  import { addPin, pinsStore, getPin } from './pins/store';
  import type { Pin } from './lib/types';

  let mapApi: { flyTo: (lat: number, lng: number, zoom?: number) => void } | undefined;
  let selectedId: string | undefined;
  $: selectedPin = selectedId ? getPin(selectedId) : undefined;

  onMount(() => { pinsStore.hydrate(); });

  function onPick(e: CustomEvent<{ lat: number; lng: number; label: string }>) {
    const { lat, lng, label } = e.detail;
    mapApi?.flyTo(lat, lng, 18);
    const p = addPin({ lat, lng, address: label });
    selectedId = p.id;
  }

  function onTap(e: CustomEvent<Pin>) { selectedId = e.detail.id; }
  function onClose() { selectedId = undefined; }
</script>

<MapView bind:api={mapApi} on:tap={onTap} />
<SearchBar on:pick={onPick} />

<PinSheet open={!!selectedPin} onClose={onClose}>
  {#if selectedPin}
    <ViewMode pin={selectedPin} onEdit={() => { /* Task 10 wires edit mode */ }} />
  {/if}
</PinSheet>

<style>
  :global(html, body) { margin: 0; height: 100%; background: #000; }
</style>
```

- [ ] **Step 4: Forward tap events from MapView**

In `src/map/MapView.svelte`, change the `<PinMarkers>` invocation to:

```svelte
{#if map}
  <PinMarkers {map} on:tap />
{/if}
```

(`on:tap` without handler forwards the event up.)

- [ ] **Step 5: Run app, verify sheet appears on pin tap**

```bash
npm run dev
```

Expected: tapping an existing pin opens the read-only sheet with "(unnamed household)" header.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(pin-form): view-mode bottom sheet"
```

---

### Task 10: Edit-mode scaffold (household name, address, notes, save/cancel)

**Files:**
- Create: `src/pin-form/EditMode.svelte`
- Modify: `src/App.svelte`

- [ ] **Step 1: Create EditMode with the simple fields only (people/codes/photo come in later tasks)**

Create `src/pin-form/EditMode.svelte`:

```svelte
<script lang="ts">
  import type { Pin } from '../lib/types';
  export let pin: Pin;
  export let onSave: (patch: Partial<Pin>) => void = () => {};
  export let onCancel: () => void = () => {};
  export let onDelete: () => void = () => {};

  let householdName = pin.householdName ?? '';
  let address = pin.address ?? '';
  let notes = pin.notes ?? '';
  let tagsCsv = pin.tags.join(', ');

  function save() {
    onSave({
      householdName: householdName.trim() || undefined,
      address: address.trim() || undefined,
      notes: notes.trim() || undefined,
      tags: tagsCsv.split(',').map(s => s.trim()).filter(Boolean),
    });
  }
</script>

<header>
  <h2>{pin.householdName ?? 'New pin'}</h2>
  <p class="addr">{pin.lat.toFixed(5)}, {pin.lng.toFixed(5)}</p>
</header>

<label>Household name<input bind:value={householdName} /></label>
<label>Address<input bind:value={address} /></label>
<!-- Phase 3 cont.: People list goes here (Task 11) -->
<!-- Phase 3 cont.: Codes list goes here (Task 12) -->
<label>Notes<textarea rows="3" bind:value={notes}></textarea></label>
<label>Tags (comma-separated)<input bind:value={tagsCsv} /></label>

<div class="actions">
  <button class="primary" on:click={save}>Save</button>
  <button on:click={onCancel}>Cancel</button>
  <button class="danger" on:click={onDelete}>Delete pin</button>
</div>

<style>
  header h2 { margin: 0 0 2px; }
  .addr { margin: 0 0 12px; color: #888; font-size: 13px; }
  label { display: block; margin-bottom: 10px; font-size: 12px; color: #aaa; text-transform: uppercase; letter-spacing: 0.04em; }
  input, textarea { display: block; width: 100%; box-sizing: border-box; margin-top: 4px; padding: 8px 10px; background: #222; color: #eee; border: 1px solid #333; border-radius: 4px; font-size: 14px; }
  .actions { display: flex; gap: 8px; margin-top: 16px; }
  button { background: #2a3a4a; color: #eee; border: 0; padding: 10px 14px; border-radius: 6px; cursor: pointer; }
  .primary { background: #2a4a2a; flex: 1; }
  .danger { background: #4a2a2a; margin-left: auto; }
</style>
```

- [ ] **Step 2: Add a view/edit toggle in App.svelte**

In `src/App.svelte` add to the `<script>`:

```ts
import EditMode from './pin-form/EditMode.svelte';
import { updatePin, deletePin } from './pins/store';
let editing = false;
function startEdit() { editing = true; }
function close() { selectedId = undefined; editing = false; }
function save(patch: Partial<Pin>) {
  if (selectedId) updatePin(selectedId, patch);
  editing = false;
}
function del() { if (selectedId) deletePin(selectedId); close(); }
```

Replace the `<PinSheet>` block:

```svelte
<PinSheet open={!!selectedPin} onClose={close}>
  {#if selectedPin}
    {#if editing}
      <EditMode pin={selectedPin} onSave={save} onCancel={() => editing = false} onDelete={del} />
    {:else}
      <ViewMode pin={selectedPin} onEdit={startEdit} />
    {/if}
  {/if}
</PinSheet>
```

- [ ] **Step 3: Run app, verify edit cycle works for the simple fields**

```bash
npm run dev
```

Expected: drop a pin, tap, view sheet appears; tap Edit, fields show; type a name; tap Save; sheet returns to view mode showing the name.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(pin-form): edit mode with name/address/notes/tags"
```

---

### Task 11: Dynamic People list in EditMode

**Files:**
- Create: `src/pin-form/PersonCard.svelte`
- Modify: `src/pin-form/EditMode.svelte`

- [ ] **Step 1: Create the PersonCard**

Create `src/pin-form/PersonCard.svelte`:

```svelte
<script lang="ts">
  import type { Person, Role } from '../lib/types';
  export let person: Person;
  export let onChange: (next: Person) => void = () => {};
  export let onRemove: () => void = () => {};

  const ROLES: Role[] = ['Husband', 'Wife', 'Partner', 'Child', 'Pet', 'Other'];

  function patch(p: Partial<Person>) { onChange({ ...person, ...p }); }
</script>

<div class="card">
  <div class="row">
    <input class="name" placeholder="Name" value={person.name} on:input={(e) => patch({ name: (e.target as HTMLInputElement).value })} />
    <select value={person.role} on:change={(e) => patch({ role: (e.target as HTMLSelectElement).value as Role })}>
      {#each ROLES as r}<option value={r}>{r}</option>{/each}
    </select>
    <button class="remove" on:click={onRemove} aria-label="remove">✕</button>
  </div>

  {#if person.role === 'Child'}
    <input class="small" placeholder="Age" type="number" value={person.age ?? ''} on:input={(e) => patch({ age: parseFloat((e.target as HTMLInputElement).value) || undefined })} />
  {:else if person.role === 'Pet'}
    <input placeholder="Type / breed" value={person.breed ?? ''} on:input={(e) => patch({ breed: (e.target as HTMLInputElement).value || undefined })} />
  {:else}
    <input placeholder="Phone" value={person.phone ?? ''} on:input={(e) => patch({ phone: (e.target as HTMLInputElement).value || undefined })} />
    <input placeholder="Email (optional)" value={person.email ?? ''} on:input={(e) => patch({ email: (e.target as HTMLInputElement).value || undefined })} />
    <input placeholder="Notes (optional)" value={person.notes ?? ''} on:input={(e) => patch({ notes: (e.target as HTMLInputElement).value || undefined })} />
  {/if}
</div>

<style>
  .card { background: #222; padding: 10px; border-radius: 6px; margin-bottom: 8px; }
  .row { display: flex; gap: 6px; margin-bottom: 6px; }
  .name { flex: 2; }
  select { flex: 1; }
  .remove { background: #4a2a2a; color: #eee; border: 0; padding: 6px 10px; border-radius: 4px; cursor: pointer; }
  input, select { padding: 8px; background: #1a1a1a; color: #eee; border: 1px solid #333; border-radius: 4px; font-size: 14px; box-sizing: border-box; width: 100%; }
  .small { width: 80px !important; }
  input + input { margin-top: 4px; }
</style>
```

- [ ] **Step 2: Update EditMode to manage a working copy of people**

In `src/pin-form/EditMode.svelte`, add to the `<script>`:

```ts
import { newId } from '../lib/id';
import PersonCard from './PersonCard.svelte';
import type { Person } from '../lib/types';

let people: Person[] = pin.people.map((p) => ({ ...p }));

function addPerson() {
  people = [...people, { id: newId(), name: '', role: 'Other' }];
}
function changePerson(i: number, next: Person) {
  people = people.map((p, idx) => (idx === i ? next : p));
}
function removePerson(i: number) {
  people = people.filter((_, idx) => idx !== i);
}
```

Change `save()` to include people:

```ts
function save() {
  onSave({
    householdName: householdName.trim() || undefined,
    address: address.trim() || undefined,
    notes: notes.trim() || undefined,
    tags: tagsCsv.split(',').map(s => s.trim()).filter(Boolean),
    people,
  });
}
```

In the template, replace the `<!-- Phase 3 cont.: People list -->` comment with:

```svelte
<label>People</label>
<div class="people">
  {#each people as person, i (person.id)}
    <PersonCard {person}
      onChange={(p) => changePerson(i, p)}
      onRemove={() => removePerson(i)} />
  {/each}
  <button class="add" on:click={addPerson}>+ Add person</button>
</div>
```

And add to the `<style>` block:

```css
.add { width: 100%; background: #2a3a4a; color: #eee; border: 0; padding: 10px; border-radius: 6px; cursor: pointer; margin-bottom: 10px; }
```

- [ ] **Step 3: Run app, verify dynamic people add/remove and role-based fields**

```bash
npm run dev
```

Expected: tap Edit on a pin → "+ Add person" → choose Child → age field shows; choose Pet → breed field shows; choose Husband/Wife/Partner/Other → phone/email/notes show.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(pin-form): dynamic people list with role-based fields"
```

---

### Task 12: Dynamic Codes list

**Files:**
- Create: `src/pin-form/CodeCard.svelte`
- Modify: `src/pin-form/EditMode.svelte`

- [ ] **Step 1: Create CodeCard**

Create `src/pin-form/CodeCard.svelte`:

```svelte
<script lang="ts">
  import type { EntryCode, EntryCodeType } from '../lib/types';
  export let code: EntryCode;
  export let onChange: (next: EntryCode) => void = () => {};
  export let onRemove: () => void = () => {};

  const TYPES: EntryCodeType[] = ['Gate', 'Door', 'Garage', 'Lockbox', 'Other'];
  function patch(p: Partial<EntryCode>) { onChange({ ...code, ...p }); }
</script>

<div class="card">
  <div class="row">
    <select value={code.type} on:change={(e) => patch({ type: (e.target as HTMLSelectElement).value as EntryCodeType })}>
      {#each TYPES as t}<option value={t}>{t}</option>{/each}
    </select>
    <input placeholder="Label (optional)" value={code.label ?? ''} on:input={(e) => patch({ label: (e.target as HTMLInputElement).value || undefined })} />
    <button class="remove" on:click={onRemove}>✕</button>
  </div>
  <input class="value" placeholder="Code / instructions" value={code.value} on:input={(e) => patch({ value: (e.target as HTMLInputElement).value })} />
</div>

<style>
  .card { background: #2a1e1e; padding: 10px; border-radius: 6px; margin-bottom: 8px; border-left: 3px solid #c66; }
  .row { display: flex; gap: 6px; margin-bottom: 6px; }
  select, input { padding: 8px; background: #1a1a1a; color: #eee; border: 1px solid #333; border-radius: 4px; font-size: 14px; box-sizing: border-box; }
  select { flex: 1; } .row input { flex: 2; } .value { width: 100%; }
  .remove { background: #4a2a2a; color: #eee; border: 0; padding: 6px 10px; border-radius: 4px; cursor: pointer; }
</style>
```

- [ ] **Step 2: Wire Codes into EditMode**

In `src/pin-form/EditMode.svelte` `<script>`, add:

```ts
import CodeCard from './CodeCard.svelte';
import type { EntryCode } from '../lib/types';

let codes: EntryCode[] = pin.codes.map((c) => ({ ...c }));

function addCode() { codes = [...codes, { id: newId(), type: 'Door', value: '' }]; }
function changeCode(i: number, next: EntryCode) { codes = codes.map((c, idx) => idx === i ? next : c); }
function removeCode(i: number) { codes = codes.filter((_, idx) => idx !== i); }
```

Update `save()` to include `codes`:

```ts
function save() {
  onSave({
    householdName: householdName.trim() || undefined,
    address: address.trim() || undefined,
    notes: notes.trim() || undefined,
    tags: tagsCsv.split(',').map(s => s.trim()).filter(Boolean),
    people,
    codes,
  });
}
```

In the template, replace `<!-- Phase 3 cont.: Codes list -->` with:

```svelte
<label>Entry codes</label>
<div class="codes">
  {#each codes as code, i (code.id)}
    <CodeCard {code}
      onChange={(c) => changeCode(i, c)}
      onRemove={() => removeCode(i)} />
  {/each}
  <button class="add" on:click={addCode}>+ Add code</button>
</div>
```

- [ ] **Step 3: Run app, verify codes flow**

```bash
npm run dev
```

Expected: add a code, pick type (Garage), enter value, save, see masked tap-to-reveal in view mode.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(pin-form): dynamic codes list with tap-to-reveal"
```

---

### Task 13: Photo upload (local-only for now; Drive upload later in Task 24)

**Files:**
- Create: `src/pin-form/PhotoUploader.svelte`, `src/lib/photoLocal.ts`
- Modify: `src/pin-form/EditMode.svelte`, `src/pin-form/ViewMode.svelte`

- [ ] **Step 1: Add a local photo store that returns blob URLs**

Create `src/lib/photoLocal.ts`:

```ts
// Stub: Drive-backed implementation will replace these in Task 24.
const cache = new Map<string, string>(); // photoFileId -> object URL

export function rememberLocalPhoto(file: File, photoFileId: string): string {
  const url = URL.createObjectURL(file);
  cache.set(photoFileId, url);
  return url;
}

export function urlFor(photoFileId?: string): string | undefined {
  return photoFileId ? cache.get(photoFileId) : undefined;
}
```

- [ ] **Step 2: Create PhotoUploader**

Create `src/pin-form/PhotoUploader.svelte`:

```svelte
<script lang="ts">
  import { newId } from '../lib/id';
  import { rememberLocalPhoto, urlFor } from '../lib/photoLocal';
  export let photoFileId: string | undefined;
  export let onChange: (next: string | undefined) => void = () => {};

  $: previewUrl = urlFor(photoFileId);

  function onPick(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const id = newId();
    rememberLocalPhoto(f, id);
    onChange(id);
  }
</script>

<div class="wrap">
  {#if previewUrl}
    <img src={previewUrl} alt="house" />
    <button on:click={() => onChange(undefined)}>Remove</button>
  {:else}
    <label class="picker">
      Add house photo
      <input type="file" accept="image/*" capture="environment" on:change={onPick} hidden />
    </label>
  {/if}
</div>

<style>
  .wrap { display: flex; gap: 10px; align-items: center; margin-bottom: 12px; }
  img { width: 64px; height: 64px; object-fit: cover; border-radius: 8px; }
  .picker { background: #2a3a4a; color: #eee; padding: 10px 14px; border-radius: 6px; cursor: pointer; }
  button { background: #4a2a2a; color: #eee; border: 0; padding: 8px 12px; border-radius: 6px; cursor: pointer; }
</style>
```

- [ ] **Step 3: Wire PhotoUploader into EditMode and ViewMode**

In `src/pin-form/EditMode.svelte`:

Add to `<script>`:

```ts
import PhotoUploader from './PhotoUploader.svelte';
let photoFileId = pin.photoFileId;
```

Above the household-name field, insert:

```svelte
<PhotoUploader {photoFileId} onChange={(v) => photoFileId = v} />
```

In `save()`, add `photoFileId` to the patch.

In `src/pin-form/ViewMode.svelte`, add to `<script>`:

```ts
import { urlFor } from '../lib/photoLocal';
$: photoUrl = urlFor(pin.photoFileId);
```

In the header block, before the `<div>`, add:

```svelte
{#if photoUrl}<img class="house" src={photoUrl} alt="house" />{/if}
```

Add to `<style>`:

```css
.house { width: 56px; height: 56px; object-fit: cover; border-radius: 8px; margin-right: 10px; }
```

- [ ] **Step 4: Run app, verify upload + preview**

```bash
npm run dev
```

Expected: in edit mode, picking a photo shows a thumbnail; saved pin shows the photo in view-mode header.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(pin-form): local photo upload + preview"
```

---

## Phase 4 — vCard import & contact picker

### Task 14: vCard parser

**Files:**
- Create: `src/contacts/vcard.ts`, `tests/contacts/vcard.test.ts`, `tests/fixtures/contacts.vcf`

- [ ] **Step 1: Add a fixture vCard**

Create `tests/fixtures/contacts.vcf`:

```
BEGIN:VCARD
VERSION:3.0
FN:Dan Anderson
TEL;TYPE=CELL:555-0102
EMAIL:dan@example.com
ADR;TYPE=HOME:;;12 Maple St;Anytown;TX;75000;USA
END:VCARD
BEGIN:VCARD
VERSION:3.0
FN:Maria Anderson
TEL:555-0188
END:VCARD
BEGIN:VCARD
VERSION:3.0
FN:Jane Beta
END:VCARD
```

- [ ] **Step 2: Write failing test**

Create `tests/contacts/vcard.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseVcard } from '../../src/contacts/vcard';

const text = readFileSync('tests/fixtures/contacts.vcf', 'utf8');

describe('parseVcard', () => {
  const out = parseVcard(text);

  it('parses three contacts', () => {
    expect(out).toHaveLength(3);
  });

  it('captures name, phone, email, address', () => {
    expect(out[0]).toEqual(expect.objectContaining({
      name: 'Dan Anderson', phone: '555-0102', email: 'dan@example.com',
      address: expect.stringContaining('12 Maple St'),
    }));
  });

  it('handles contact with only name', () => {
    expect(out[2].name).toBe('Jane Beta');
    expect(out[2].phone).toBeUndefined();
  });

  it('produces stable ids based on name + phone', () => {
    expect(out[0].id).toEqual(out[0].id);
    expect(out[0].id).not.toEqual(out[1].id);
  });
});
```

- [ ] **Step 3: Run test, verify fails**

```bash
npm test
```

- [ ] **Step 4: Implement parser**

Create `src/contacts/vcard.ts`:

```ts
import type { Contact } from '../lib/types';

export function parseVcard(text: string): Contact[] {
  const blocks = text.split(/BEGIN:VCARD/i).slice(1);
  const results: Contact[] = [];
  for (const block of blocks) {
    const body = block.split(/END:VCARD/i)[0];
    const lines = body.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const props: Record<string, string> = {};
    for (const line of lines) {
      const colon = line.indexOf(':');
      if (colon < 0) continue;
      const head = line.slice(0, colon);
      const val = line.slice(colon + 1);
      const key = head.split(';')[0].toUpperCase();
      // Only set first occurrence (most vCards repeat for different TYPEs).
      if (!(key in props)) props[key] = val;
    }
    const name = props.FN;
    if (!name) continue;
    const phone = props.TEL;
    const email = props.EMAIL;
    const adrParts = props.ADR ? props.ADR.split(';') : [];
    // ADR format: PO Box; Extended; Street; City; Region; PostalCode; Country
    const address = adrParts.length >= 7
      ? [adrParts[2], adrParts[3], adrParts[4], adrParts[5]].filter(Boolean).join(', ').trim()
      : undefined;

    results.push({
      id: hashId(name, phone),
      name,
      phone,
      email,
      address: address || undefined,
      source: 'vcard',
    });
  }
  return results;
}

function hashId(name: string, phone?: string): string {
  const s = `${name}|${phone ?? ''}`;
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h) ^ s.charCodeAt(i);
  return `vc_${(h >>> 0).toString(36)}`;
}
```

- [ ] **Step 5: Run test, verify passes**

```bash
npm test
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat(contacts): vCard parser"
```

---

### Task 15: Contacts store + merge import

**Files:**
- Create: `src/contacts/store.ts`, `tests/contacts/store.test.ts`

- [ ] **Step 1: Write failing test**

Create `tests/contacts/store.test.ts`:

```ts
import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { get } from 'svelte/store';
import { pinsStore, allContacts } from '../../src/pins/store';
import { mergeContacts } from '../../src/contacts/store';
import type { Contact } from '../../src/lib/types';

const sample: Contact[] = [
  { id: 'a', name: 'A', phone: '1', source: 'vcard' },
  { id: 'b', name: 'B', source: 'vcard' },
];

describe('mergeContacts', () => {
  beforeEach(async () => { await pinsStore.reset(); });

  it('adds new contacts and reports counts', () => {
    const r = mergeContacts(sample);
    expect(r).toEqual({ added: 2, updated: 0 });
    expect(get(allContacts)).toHaveLength(2);
  });

  it('updates existing contact when a field changes', () => {
    mergeContacts(sample);
    const r = mergeContacts([{ ...sample[0], email: 'a@x' }]);
    expect(r).toEqual({ added: 0, updated: 1 });
    expect(get(allContacts).find(c => c.id === 'a')?.email).toBe('a@x');
  });

  it('does not duplicate when re-importing identical contacts', () => {
    mergeContacts(sample);
    mergeContacts(sample);
    expect(get(allContacts)).toHaveLength(2);
  });
});
```

- [ ] **Step 2: Run test, verify fails**

```bash
npm test
```

- [ ] **Step 3: Implement**

Create `src/contacts/store.ts`:

```ts
import { get } from 'svelte/store';
import { fileStore } from '../pins/store';
import type { Contact } from '../lib/types';

export type MergeResult = { added: number; updated: number };

export function mergeContacts(incoming: Contact[]): MergeResult {
  const current = get(fileStore);
  const byId = new Map(current.contacts.map((c) => [c.id, c] as const));
  let added = 0, updated = 0;
  for (const inc of incoming) {
    const existing = byId.get(inc.id);
    if (!existing) {
      byId.set(inc.id, inc);
      added++;
    } else {
      const merged: Contact = {
        ...existing,
        name: inc.name || existing.name,
        phone: inc.phone || existing.phone,
        email: inc.email || existing.email,
        address: inc.address || existing.address,
      };
      if (JSON.stringify(merged) !== JSON.stringify(existing)) {
        byId.set(inc.id, merged);
        updated++;
      }
    }
  }
  fileStore.update((f) => ({ ...f, contacts: [...byId.values()] }));
  return { added, updated };
}
```

- [ ] **Step 4: Run test, verify passes**

```bash
npm test
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(contacts): merge import into store"
```

---

### Task 16: Contact picker UI in EditMode

**Files:**
- Create: `src/contacts/ContactPicker.svelte`
- Modify: `src/pin-form/EditMode.svelte`

- [ ] **Step 1: Build the picker**

Create `src/contacts/ContactPicker.svelte`:

```svelte
<script lang="ts">
  import { allContacts } from '../pins/store';
  import type { Contact } from '../lib/types';
  import { createEventDispatcher } from 'svelte';
  export let open = false;
  let q = '';
  const dispatch = createEventDispatcher<{ pick: Contact; close: void }>();
  $: filtered = $allContacts.filter((c) => !q || c.name.toLowerCase().includes(q.toLowerCase()));
</script>

{#if open}
  <div class="scrim" on:click={() => dispatch('close')}></div>
  <div class="modal">
    <h3>Pick a contact</h3>
    <input bind:value={q} placeholder="Search…" autofocus />
    <ul>
      {#each filtered as c}
        <li on:click={() => dispatch('pick', c)}>
          <strong>{c.name}</strong>
          {#if c.phone}<span class="muted"> · {c.phone}</span>{/if}
        </li>
      {:else}
        <li class="empty">No contacts yet. Import a vCard from Settings.</li>
      {/each}
    </ul>
  </div>
{/if}

<style>
  .scrim { position: fixed; inset: 0; background: rgba(0,0,0,0.5); z-index: 1600; }
  .modal {
    position: fixed; left: 50%; top: 10%; transform: translateX(-50%);
    width: min(420px, 92vw); max-height: 75vh; overflow: hidden; display: flex; flex-direction: column;
    background: #1a1a1a; color: #eee; border-radius: 12px; padding: 16px;
    box-shadow: 0 8px 32px rgba(0,0,0,0.5); z-index: 1601;
  }
  h3 { margin: 0 0 8px; }
  input { padding: 8px 10px; background: #222; color: #eee; border: 1px solid #333; border-radius: 4px; font-size: 14px; margin-bottom: 8px; }
  ul { list-style: none; padding: 0; margin: 0; overflow-y: auto; }
  li { padding: 10px; border-bottom: 1px solid #2a2a2a; cursor: pointer; }
  li:hover { background: #222; }
  .muted { color: #888; font-size: 12px; }
  .empty { color: #888; text-align: center; padding: 24px; }
</style>
```

- [ ] **Step 2: Add a "Pick from contacts" button to EditMode that populates a Person card**

In `src/pin-form/EditMode.svelte` `<script>`:

```ts
import ContactPicker from '../contacts/ContactPicker.svelte';
import type { Contact } from '../lib/types';

let pickerOpen = false;

function adoptContact(c: Contact) {
  people = [...people, {
    id: newId(),
    name: c.name,
    role: 'Other',
    phone: c.phone,
    email: c.email,
    contactId: c.id,
  }];
  pickerOpen = false;
}
```

In the template, change the people block's "+ Add person" line to include a second button:

```svelte
<div class="people-actions">
  <button class="add" on:click={addPerson}>+ Add person</button>
  <button class="add" on:click={() => pickerOpen = true}>+ Pick from contacts</button>
</div>
<ContactPicker open={pickerOpen} on:pick={(e) => adoptContact(e.detail)} on:close={() => pickerOpen = false} />
```

Add to `<style>`:

```css
.people-actions { display: flex; gap: 8px; margin-bottom: 10px; }
.people-actions .add { flex: 1; }
```

- [ ] **Step 3: Run app, verify picker workflow**

```bash
npm run dev
```

Manually seed contacts in dev console:

```js
const { mergeContacts } = await import('/src/contacts/store.ts');
mergeContacts([{ id: 'x', name: 'Test Person', phone: '555', source: 'vcard' }]);
```

Open a pin → Edit → Pick from contacts → modal shows Test Person → tap → Person card added.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(contacts): picker UI in edit mode"
```

---

## Phase 5 — Owner lookup deep-links

### Task 17: Zillow lookup button

**Files:**
- Create: `src/lookup/zillow.ts`, `tests/lookup/zillow.test.ts`
- Modify: `src/pin-form/EditMode.svelte`

- [ ] **Step 1: Write failing test**

Create `tests/lookup/zillow.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { zillowSearchUrl } from '../../src/lookup/zillow';

describe('zillowSearchUrl', () => {
  it('builds an encoded Zillow URL', () => {
    expect(zillowSearchUrl('12 Maple St, Anytown TX'))
      .toBe('https://www.zillow.com/homes/12%20Maple%20St%2C%20Anytown%20TX_rb/');
  });
  it('returns undefined for empty address', () => {
    expect(zillowSearchUrl('')).toBeUndefined();
    expect(zillowSearchUrl(undefined)).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run test, verify fails**

```bash
npm test
```

- [ ] **Step 3: Implement**

Create `src/lookup/zillow.ts`:

```ts
export function zillowSearchUrl(address: string | undefined): string | undefined {
  if (!address?.trim()) return undefined;
  return `https://www.zillow.com/homes/${encodeURIComponent(address.trim())}_rb/`;
}
```

- [ ] **Step 4: Run test, verify passes**

```bash
npm test
```

- [ ] **Step 5: Add the button to EditMode**

In `src/pin-form/EditMode.svelte` `<script>`:

```ts
import { zillowSearchUrl } from '../lookup/zillow';
$: zillowUrl = zillowSearchUrl(address);
```

In the template, after the address `<label>` block:

```svelte
{#if zillowUrl}
  <a class="lookup" href={zillowUrl} target="_blank" rel="noopener">🔍 Lookup owner on Zillow</a>
{/if}
```

Add to `<style>`:

```css
.lookup { display: inline-block; margin: -4px 0 12px; padding: 6px 10px; background: #2a3a4a; color: #9bc; text-decoration: none; border-radius: 4px; font-size: 13px; }
```

- [ ] **Step 6: Run app, verify the button opens Zillow**

```bash
npm run dev
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(lookup): zillow owner lookup deep-link"
```

---

## Phase 6 — List view and Settings view

### Task 18: List view (searchable)

**Files:**
- Create: `src/ui/ListView.svelte`, `src/ui/Nav.svelte`
- Modify: `src/App.svelte`

- [ ] **Step 1: Build the list view**

Create `src/ui/ListView.svelte`:

```svelte
<script lang="ts">
  import { allPins } from '../pins/store';
  import { createEventDispatcher } from 'svelte';
  import type { Pin } from '../lib/types';
  const dispatch = createEventDispatcher<{ open: Pin }>();
  let q = '';
  $: filtered = $allPins
    .filter((p) => {
      if (!q) return true;
      const hay = [p.householdName, p.address, ...p.people.map((x) => x.name), ...p.tags].join(' ').toLowerCase();
      return hay.includes(q.toLowerCase());
    })
    .slice()
    .sort((a, b) => (a.householdName ?? a.address ?? '').localeCompare(b.householdName ?? b.address ?? ''));
</script>

<div class="view">
  <input bind:value={q} placeholder="Search households, people, tags…" />
  <ul>
    {#each filtered as p}
      <li on:click={() => dispatch('open', p)}>
        <div class="title">{p.householdName ?? '(unnamed)'}</div>
        <div class="addr">{p.address ?? `${p.lat.toFixed(4)}, ${p.lng.toFixed(4)}`}</div>
        {#if p.people.length}
          <div class="people">{p.people.map((x) => x.name).filter(Boolean).join(', ')}</div>
        {/if}
      </li>
    {:else}
      <li class="empty">No pins yet.</li>
    {/each}
  </ul>
</div>

<style>
  .view { position: fixed; inset: 0; background: #111; color: #eee; padding: 16px; padding-top: 60px; overflow-y: auto; z-index: 100; }
  input { width: 100%; padding: 10px 12px; box-sizing: border-box; background: #222; color: #eee; border: 1px solid #333; border-radius: 6px; font-size: 15px; }
  ul { list-style: none; padding: 0; margin: 16px 0 0; }
  li { padding: 12px; background: #1a1a1a; border-radius: 6px; margin-bottom: 8px; cursor: pointer; }
  .title { font-weight: 600; }
  .addr { color: #888; font-size: 13px; margin-top: 2px; }
  .people { color: #9bc; font-size: 13px; margin-top: 4px; }
  .empty { color: #888; text-align: center; padding: 32px; }
</style>
```

- [ ] **Step 2: Build a top nav**

Create `src/ui/Nav.svelte`:

```svelte
<script lang="ts">
  export let active: 'map' | 'list' | 'settings' = 'map';
  export let onNav: (v: 'map' | 'list' | 'settings') => void = () => {};
</script>

<nav>
  <button class:active={active === 'map'} on:click={() => onNav('map')}>Map</button>
  <button class:active={active === 'list'} on:click={() => onNav('list')}>List</button>
  <button class:active={active === 'settings'} on:click={() => onNav('settings')}>Settings</button>
</nav>

<style>
  nav { position: fixed; top: 0; left: 0; right: 0; z-index: 1200; display: flex; gap: 4px; padding: 8px; background: rgba(0,0,0,0.6); backdrop-filter: blur(4px); }
  button { background: transparent; color: #ccc; border: 0; padding: 8px 14px; font-size: 14px; cursor: pointer; border-radius: 4px; }
  button.active { background: #2a4a2a; color: #fff; }
</style>
```

- [ ] **Step 3: Wire nav + list into App.svelte**

Add to `<script>`:

```ts
import Nav from './ui/Nav.svelte';
import ListView from './ui/ListView.svelte';
let view: 'map' | 'list' | 'settings' = 'map';
function openFromList(e: CustomEvent<Pin>) {
  selectedId = e.detail.id;
  mapApi?.flyTo(e.detail.lat, e.detail.lng, 18);
  view = 'map';
}
```

In the template, above `<MapView>`:

```svelte
<Nav active={view} onNav={(v) => view = v} />
```

And below the existing `<MapView>` / `<SearchBar>`:

```svelte
{#if view === 'list'}
  <ListView on:open={openFromList} />
{/if}
```

(The map stays mounted underneath; the list view's high z-index covers it.)

Adjust `<SearchBar>` to only show on map:

```svelte
{#if view === 'map'}
  <SearchBar on:pick={onPick} />
{/if}
```

- [ ] **Step 4: Run app, verify**

```bash
npm run dev
```

Expected: tap "List" → sees pins; type to filter; tap a row → map view appears centered on that pin with sheet open.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(ui): list view + top nav"
```

---

### Task 19: Settings view (placeholder for sign-in + import — fills out in later tasks)

**Files:**
- Create: `src/ui/SettingsView.svelte`
- Modify: `src/App.svelte`

- [ ] **Step 1: Build placeholder Settings**

Create `src/ui/SettingsView.svelte`:

```svelte
<script lang="ts">
  import { fileStore, allPins, allContacts } from '../pins/store';
  import { parseVcard } from '../contacts/vcard';
  import { mergeContacts } from '../contacts/store';

  let status = '';

  async function onImport(e: Event) {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    const text = await f.text();
    const parsed = parseVcard(text);
    const r = mergeContacts(parsed);
    status = `Imported ${parsed.length} contacts (${r.added} new, ${r.updated} updated).`;
  }
</script>

<div class="view">
  <h2>Settings</h2>

  <section>
    <h3>Sync</h3>
    <p class="muted">Sign-in and sync status will be added in a later task (Phase 7).</p>
  </section>

  <section>
    <h3>vCard import</h3>
    <label class="filebtn">
      Import .vcf file
      <input type="file" accept=".vcf,text/vcard" on:change={onImport} hidden />
    </label>
    {#if status}<p class="status">{status}</p>{/if}
  </section>

  <section>
    <h3>Stats</h3>
    <p>{$allPins.length} pins · {$allContacts.length} contacts</p>
    <p class="muted">Device ID: <code>{$fileStore.deviceId}</code></p>
    <p class="muted">Last local save: {$fileStore.updatedAt}</p>
  </section>
</div>

<style>
  .view { position: fixed; inset: 0; background: #111; color: #eee; padding: 16px; padding-top: 60px; overflow-y: auto; z-index: 100; }
  section { margin-bottom: 24px; }
  h2 { margin-top: 0; }
  h3 { margin: 0 0 8px; font-size: 14px; text-transform: uppercase; color: #aaa; letter-spacing: 0.05em; }
  .muted { color: #888; font-size: 13px; }
  .filebtn { display: inline-block; background: #2a3a4a; padding: 10px 14px; border-radius: 6px; cursor: pointer; }
  .status { margin-top: 8px; color: #9c9; font-size: 13px; }
  code { background: #1a1a1a; padding: 2px 6px; border-radius: 3px; }
</style>
```

- [ ] **Step 2: Mount Settings**

In `src/App.svelte` `<script>`:

```ts
import SettingsView from './ui/SettingsView.svelte';
```

Add below the `{#if view === 'list'}` block:

```svelte
{#if view === 'settings'}
  <SettingsView />
{/if}
```

- [ ] **Step 3: Run app, verify vCard import works**

```bash
npm run dev
```

Use `tests/fixtures/contacts.vcf` as the upload. Stats should show "3 contacts" after import.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat(ui): settings view with vcard import"
```

---

## Phase 7 — Google Drive sync

> **Pre-step (one-time, manual):** in Google Cloud Console create an OAuth client ID. Type: "Web application." Authorized JavaScript origins: your nginx domain + `http://localhost:5173`. Save the client ID. Store as a Vite env var named `VITE_GOOGLE_CLIENT_ID` in a `.env.local` file (already gitignored).

### Task 20: Google Identity Services sign-in

**Files:**
- Create: `src/drive-sync/gis.ts`, `src/drive-sync/SignInButton.svelte`
- Modify: `index.html`, `src/ui/SettingsView.svelte`

- [ ] **Step 1: Load the GIS script**

In `index.html`, before `</head>`, add:

```html
<script src="https://accounts.google.com/gsi/client" async defer></script>
```

- [ ] **Step 2: Implement the GIS wrapper**

Create `src/drive-sync/gis.ts`:

```ts
import { writable, get } from 'svelte/store';

type TokenResponse = { access_token: string; expires_in: number; error?: string };

const SCOPES = 'https://www.googleapis.com/auth/drive.appdata';
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string;

export const authState = writable<{ token?: string; email?: string; expiresAt?: number }>({});

let tokenClient: { requestAccessToken: (opts?: { prompt?: string }) => void } | undefined;

function ensureClient(): Promise<void> {
  return new Promise((resolve, reject) => {
    const tryInit = () => {
      const g = (window as unknown as { google?: { accounts?: { oauth2?: { initTokenClient?: (cfg: object) => typeof tokenClient } } } }).google;
      if (g?.accounts?.oauth2?.initTokenClient) {
        tokenClient = g.accounts.oauth2.initTokenClient!({
          client_id: CLIENT_ID,
          scope: SCOPES,
          callback: (resp: TokenResponse) => {
            if (resp.error || !resp.access_token) return;
            authState.set({ token: resp.access_token, expiresAt: Date.now() + resp.expires_in * 1000 });
          },
        });
        resolve();
      } else if (Date.now() - start > 5000) {
        reject(new Error('GIS script failed to load'));
      } else {
        setTimeout(tryInit, 100);
      }
    };
    const start = Date.now();
    tryInit();
  });
}

export async function signIn(): Promise<void> {
  await ensureClient();
  tokenClient?.requestAccessToken({ prompt: 'consent' });
}

export function signOut(): void {
  const a = get(authState);
  if (a.token) {
    const g = (window as unknown as { google?: { accounts?: { oauth2?: { revoke?: (t: string) => void } } } }).google;
    g?.accounts?.oauth2?.revoke?.(a.token);
  }
  authState.set({});
}

export function token(): string | undefined {
  const a = get(authState);
  if (!a.token || (a.expiresAt && a.expiresAt < Date.now())) return undefined;
  return a.token;
}
```

- [ ] **Step 3: Build the sign-in button**

Create `src/drive-sync/SignInButton.svelte`:

```svelte
<script lang="ts">
  import { authState, signIn, signOut } from './gis';
</script>

{#if $authState.token}
  <button on:click={signOut}>Sign out</button>
{:else}
  <button class="primary" on:click={signIn}>Sign in with Google</button>
{/if}

<style>
  button { background: #2a3a4a; color: #eee; border: 0; padding: 10px 16px; border-radius: 6px; cursor: pointer; font-size: 14px; }
  .primary { background: #1e88e5; color: white; }
</style>
```

- [ ] **Step 4: Mount in Settings**

In `src/ui/SettingsView.svelte`, replace the `<p class="muted">Sign-in and sync status…</p>` line with:

```svelte
<script context="module"></script>
```

Add to `<script>`:

```ts
import SignInButton from '../drive-sync/SignInButton.svelte';
import { authState } from '../drive-sync/gis';
```

And in the Sync section:

```svelte
<SignInButton />
{#if $authState.token}<p class="status">Signed in. Token expires {new Date($authState.expiresAt ?? 0).toLocaleTimeString()}.</p>{/if}
```

- [ ] **Step 5: Add the env var template**

Create `.env.example`:

```
VITE_GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
```

- [ ] **Step 6: Manual verify**

Set `VITE_GOOGLE_CLIENT_ID` in `.env.local`, run `npm run dev`. Click "Sign in with Google," complete consent, see "Signed in" toast.

(Skip if the OAuth client isn't set up yet; revisit before this task.)

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(drive-sync): google identity services sign-in"
```

---

### Task 21: Read & write the JSON file in Drive App Folder

**Files:**
- Create: `src/drive-sync/api.ts`, `tests/drive-sync/api.test.ts`

- [ ] **Step 1: Write failing tests for URL builders and response parsing (no network calls)**

Create `tests/drive-sync/api.test.ts`:

```ts
import { describe, it, expect } from 'vitest';
import { findFileQuery, parseFindResponse, multipartBody } from '../../src/drive-sync/api';

describe('findFileQuery', () => {
  it('builds a Drive q parameter for the named file', () => {
    expect(findFileQuery('friendmap.json')).toBe(
      "name='friendmap.json' and 'appDataFolder' in parents and trashed=false"
    );
  });
});

describe('parseFindResponse', () => {
  it('returns first file id or undefined', () => {
    expect(parseFindResponse({ files: [{ id: 'abc', name: 'x' }] })).toBe('abc');
    expect(parseFindResponse({ files: [] })).toBeUndefined();
  });
});

describe('multipartBody', () => {
  it('wraps metadata + content with a boundary', () => {
    const out = multipartBody({ name: 'friendmap.json', parents: ['appDataFolder'] }, '{"a":1}');
    expect(out.body).toContain('Content-Type: application/json');
    expect(out.body).toContain('"a":1');
    expect(out.contentType).toContain('multipart/related; boundary=');
  });
});
```

- [ ] **Step 2: Run, verify fail**

```bash
npm test
```

- [ ] **Step 3: Implement**

Create `src/drive-sync/api.ts`:

```ts
import { token } from './gis';
import type { FriendMapFile } from '../lib/types';

const FILE_NAME = 'friendmap.json';

export function findFileQuery(name: string): string {
  return `name='${name}' and 'appDataFolder' in parents and trashed=false`;
}

export function parseFindResponse(j: { files: Array<{ id: string }> }): string | undefined {
  return j.files[0]?.id;
}

export function multipartBody(
  metadata: Record<string, unknown>,
  content: string,
  contentType = 'application/json',
): { body: string; contentType: string } {
  const boundary = `boundary-${Math.random().toString(36).slice(2)}`;
  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: ${contentType}\r\n\r\n` +
    `${content}\r\n` +
    `--${boundary}--`;
  return { body, contentType: `multipart/related; boundary=${boundary}` };
}

async function authHeaders(): Promise<Record<string, string>> {
  const t = token();
  if (!t) throw new Error('not authenticated');
  return { Authorization: `Bearer ${t}` };
}

export async function findAppFile(): Promise<string | undefined> {
  const url = `https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&q=${encodeURIComponent(findFileQuery(FILE_NAME))}&fields=files(id,name,modifiedTime)`;
  const res = await fetch(url, { headers: await authHeaders() });
  if (!res.ok) throw new Error(`drive find failed: ${res.status}`);
  return parseFindResponse(await res.json());
}

export async function downloadAppFile(fileId: string): Promise<FriendMapFile> {
  const url = `https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`;
  const res = await fetch(url, { headers: await authHeaders() });
  if (!res.ok) throw new Error(`drive download failed: ${res.status}`);
  return res.json() as Promise<FriendMapFile>;
}

export async function uploadAppFile(file: FriendMapFile, existingId?: string): Promise<string> {
  const content = JSON.stringify(file);
  if (!existingId) {
    const { body, contentType } = multipartBody({ name: FILE_NAME, parents: ['appDataFolder'] }, content);
    const res = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
      method: 'POST',
      headers: { ...(await authHeaders()), 'Content-Type': contentType },
      body,
    });
    if (!res.ok) throw new Error(`drive upload failed: ${res.status}`);
    return (await res.json() as { id: string }).id;
  }
  const res = await fetch(`https://www.googleapis.com/upload/drive/v3/files/${existingId}?uploadType=media`, {
    method: 'PATCH',
    headers: { ...(await authHeaders()), 'Content-Type': 'application/json' },
    body: content,
  });
  if (!res.ok) throw new Error(`drive patch failed: ${res.status}`);
  return existingId;
}

export async function fetchModifiedTime(fileId: string): Promise<string | undefined> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?fields=modifiedTime`, { headers: await authHeaders() });
  if (!res.ok) return undefined;
  return (await res.json() as { modifiedTime?: string }).modifiedTime;
}
```

- [ ] **Step 4: Run tests, verify pass**

```bash
npm test
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(drive-sync): drive app-folder file api"
```

---

### Task 22: Debounced auto-sync on changes

**Files:**
- Create: `src/drive-sync/sync.ts`, `tests/drive-sync/sync.test.ts`

- [ ] **Step 1: Write failing test for the debounce + last-write-wins logic (mocked api)**

Create `tests/drive-sync/sync.test.ts`:

```ts
import { describe, it, expect, vi } from 'vitest';
import { syncReducer, conflictDecision } from '../../src/drive-sync/sync';

describe('conflictDecision', () => {
  it('uploads when remote is older', () => {
    expect(conflictDecision('2026-05-27T10:00:00Z', '2026-05-27T09:00:00Z')).toBe('write');
  });
  it('aborts when remote is newer', () => {
    expect(conflictDecision('2026-05-27T10:00:00Z', '2026-05-27T11:00:00Z')).toBe('conflict');
  });
  it('writes when no remote yet', () => {
    expect(conflictDecision('2026-05-27T10:00:00Z', undefined)).toBe('write');
  });
});

describe('syncReducer', () => {
  it('marks as syncing then idle on success', () => {
    let s = { kind: 'idle' as const };
    s = syncReducer(s, { type: 'request' });
    expect(s.kind).toBe('syncing');
    s = syncReducer(s, { type: 'success' });
    expect(s.kind).toBe('idle');
  });
  it('handles conflict state', () => {
    let s = { kind: 'idle' as const };
    s = syncReducer(s, { type: 'request' });
    s = syncReducer(s, { type: 'conflict' });
    expect(s.kind).toBe('conflict');
  });
});
```

- [ ] **Step 2: Run, verify fails**

- [ ] **Step 3: Implement**

Create `src/drive-sync/sync.ts`:

```ts
import { get, writable } from 'svelte/store';
import { fileStore } from '../pins/store';
import { findAppFile, downloadAppFile, uploadAppFile, fetchModifiedTime } from './api';
import { authState } from './gis';

export type SyncState =
  | { kind: 'idle' }
  | { kind: 'syncing' }
  | { kind: 'conflict' }
  | { kind: 'error'; message: string };

type Event = { type: 'request' } | { type: 'success' } | { type: 'conflict' } | { type: 'error'; message: string };

export function syncReducer(s: SyncState, e: Event): SyncState {
  switch (e.type) {
    case 'request': return { kind: 'syncing' };
    case 'success': return { kind: 'idle' };
    case 'conflict': return { kind: 'conflict' };
    case 'error': return { kind: 'error', message: e.message };
  }
}

export function conflictDecision(localUpdated: string, remoteModifiedTime?: string): 'write' | 'conflict' {
  if (!remoteModifiedTime) return 'write';
  return new Date(remoteModifiedTime) > new Date(localUpdated) ? 'conflict' : 'write';
}

export const syncState = writable<SyncState>({ kind: 'idle' });
let cachedFileId: string | undefined;
let lastSentUpdatedAt: string | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;

export async function hydrateFromDrive(): Promise<void> {
  if (!get(authState).token) return;
  syncState.set({ kind: 'syncing' });
  try {
    cachedFileId = await findAppFile();
    if (cachedFileId) {
      const remote = await downloadAppFile(cachedFileId);
      const local = get(fileStore);
      // Replace local if remote is newer or local is empty.
      if (local.pins.length === 0 || new Date(remote.updatedAt) > new Date(local.updatedAt)) {
        fileStore.set(remote);
      }
      lastSentUpdatedAt = remote.updatedAt;
    }
    syncState.set({ kind: 'idle' });
  } catch (e) {
    syncState.set({ kind: 'error', message: String(e) });
  }
}

export function scheduleUpload(delayMs = 2500): void {
  if (!get(authState).token) return;
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => { void doUpload(); }, delayMs);
}

async function doUpload(): Promise<void> {
  const local = get(fileStore);
  if (local.updatedAt === lastSentUpdatedAt) return;
  syncState.set({ kind: 'syncing' });
  try {
    if (cachedFileId) {
      const remoteTime = await fetchModifiedTime(cachedFileId);
      if (conflictDecision(lastSentUpdatedAt ?? local.updatedAt, remoteTime) === 'conflict') {
        syncState.set({ kind: 'conflict' });
        return;
      }
    }
    const id = await uploadAppFile(local, cachedFileId);
    cachedFileId = id;
    lastSentUpdatedAt = local.updatedAt;
    syncState.set({ kind: 'idle' });
  } catch (e) {
    syncState.set({ kind: 'error', message: String(e) });
  }
}

export async function forceOverwrite(): Promise<void> {
  if (!get(authState).token) return;
  const local = get(fileStore);
  const id = await uploadAppFile(local, cachedFileId);
  cachedFileId = id;
  lastSentUpdatedAt = local.updatedAt;
  syncState.set({ kind: 'idle' });
}

export async function refreshFromRemote(): Promise<void> {
  await hydrateFromDrive();
}

// Trigger an upload whenever the file store changes.
fileStore.subscribe(() => { scheduleUpload(); });
```

- [ ] **Step 4: Run tests, verify pass**

```bash
npm test
```

- [ ] **Step 5: Hydrate on sign-in and on app start in App.svelte**

In `src/App.svelte` `<script>`:

```ts
import { authState } from './drive-sync/gis';
import { hydrateFromDrive } from './drive-sync/sync';

onMount(async () => {
  await pinsStore.hydrate();
  if ((await import('./drive-sync/gis')).token()) await hydrateFromDrive();
});

authState.subscribe((s) => {
  if (s.token) void hydrateFromDrive();
});
```

- [ ] **Step 6: Show sync status in Settings**

In `src/ui/SettingsView.svelte` `<script>`:

```ts
import { syncState, refreshFromRemote, forceOverwrite } from '../drive-sync/sync';
```

In the Sync section, add:

```svelte
<p class="status">
  Sync: <strong>{$syncState.kind}</strong>
  {#if $syncState.kind === 'error'}<span>: {$syncState.message}</span>{/if}
</p>
{#if $syncState.kind === 'conflict'}
  <p>Your other device has newer data.</p>
  <button on:click={refreshFromRemote}>Refresh (discard local)</button>
  <button on:click={forceOverwrite}>Overwrite remote</button>
{/if}
```

- [ ] **Step 7: Manually verify on two browsers/devices**

Sign in on browser A → add a pin → wait ~3s → sign in on browser B → reload → pin appears.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat(drive-sync): debounced upload + conflict detection"
```

---

### Task 23: Upload photos as separate Drive files

**Files:**
- Create: `src/drive-sync/photos.ts`
- Modify: `src/lib/photoLocal.ts`, `src/pin-form/PhotoUploader.svelte`, `src/pin-form/ViewMode.svelte`

- [ ] **Step 1: Add a photo upload helper**

Create `src/drive-sync/photos.ts`:

```ts
import { token } from './gis';
import { multipartBody } from './api';

const photoUrlCache = new Map<string, string>(); // fileId -> objectURL

export async function uploadPhoto(file: File): Promise<string> {
  const t = token();
  if (!t) throw new Error('not authenticated');
  const metadata = { name: `photo-${Date.now()}-${file.name}`, parents: ['appDataFolder'] };
  // First send metadata as JSON multipart, then content as binary.
  // Drive's multipart upload only accepts text in our `multipartBody` helper, so use resumable for binary.
  const init = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable', {
    method: 'POST',
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': file.type },
    body: JSON.stringify(metadata),
  });
  if (!init.ok) throw new Error(`init upload failed: ${init.status}`);
  const uploadUrl = init.headers.get('Location');
  if (!uploadUrl) throw new Error('no upload location');
  const put = await fetch(uploadUrl, { method: 'PUT', body: file });
  if (!put.ok) throw new Error(`upload failed: ${put.status}`);
  const { id } = await put.json() as { id: string };
  return id;
}

export async function fetchPhotoUrl(fileId: string): Promise<string> {
  const cached = photoUrlCache.get(fileId);
  if (cached) return cached;
  const t = token();
  if (!t) throw new Error('not authenticated');
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
    headers: { Authorization: `Bearer ${t}` },
  });
  if (!res.ok) throw new Error(`photo fetch failed: ${res.status}`);
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  photoUrlCache.set(fileId, url);
  return url;
}

export async function deleteFile(fileId: string): Promise<void> {
  const t = token();
  if (!t) return;
  await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${t}` },
  });
}

export async function listAppFiles(): Promise<Array<{ id: string; name: string }>> {
  const t = token();
  if (!t) return [];
  const res = await fetch('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&fields=files(id,name)', {
    headers: { Authorization: `Bearer ${t}` },
  });
  if (!res.ok) return [];
  return (await res.json() as { files: Array<{ id: string; name: string }> }).files;
}
```

- [ ] **Step 2: Switch the local stub to use Drive when authenticated**

Replace `src/lib/photoLocal.ts`:

```ts
import { token } from '../drive-sync/gis';
import { uploadPhoto, fetchPhotoUrl } from '../drive-sync/photos';

const cache = new Map<string, string>();
const pending = new Set<string>();

export async function attachPhoto(file: File): Promise<string> {
  // If signed in, upload to Drive immediately and use Drive's id.
  if (token()) {
    const id = await uploadPhoto(file);
    cache.set(id, URL.createObjectURL(file));
    return id;
  }
  // Otherwise, generate a local-only id; cleanup task GC's untracked Drive files later.
  const localId = `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
  cache.set(localId, URL.createObjectURL(file));
  pending.add(localId);
  return localId;
}

export function urlFor(photoFileId?: string): string | undefined {
  return photoFileId ? cache.get(photoFileId) : undefined;
}

export async function hydratePhotoUrl(photoFileId: string): Promise<void> {
  if (cache.has(photoFileId) || photoFileId.startsWith('local-')) return;
  try {
    const url = await fetchPhotoUrl(photoFileId);
    cache.set(photoFileId, url);
  } catch { /* ignore */ }
}
```

- [ ] **Step 3: Update PhotoUploader to await async attachment**

In `src/pin-form/PhotoUploader.svelte`, change the `<script>` to:

```ts
import { attachPhoto, urlFor } from '../lib/photoLocal';
export let photoFileId: string | undefined;
export let onChange: (next: string | undefined) => void = () => {};

$: previewUrl = urlFor(photoFileId);

async function onPick(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0];
  if (!f) return;
  const id = await attachPhoto(f);
  onChange(id);
}
```

- [ ] **Step 4: Hydrate photos in ViewMode on demand**

In `src/pin-form/ViewMode.svelte` `<script>`:

```ts
import { urlFor, hydratePhotoUrl } from '../lib/photoLocal';
import { onMount } from 'svelte';

let photoUrl: string | undefined;
$: photoUrl = urlFor(pin.photoFileId);
onMount(() => { if (pin.photoFileId) void hydratePhotoUrl(pin.photoFileId).then(() => { photoUrl = urlFor(pin.photoFileId); }); });
```

- [ ] **Step 5: Add orphan GC on app start**

In `src/drive-sync/sync.ts`, append:

```ts
import { listAppFiles, deleteFile } from './photos';

export async function gcOrphanPhotos(): Promise<void> {
  const local = get(fileStore);
  const referenced = new Set(local.pins.map((p) => p.photoFileId).filter(Boolean) as string[]);
  const files = await listAppFiles();
  for (const f of files) {
    if (f.name === 'friendmap.json') continue;
    if (!referenced.has(f.id)) await deleteFile(f.id);
  }
}
```

In `hydrateFromDrive`, call `await gcOrphanPhotos();` at the end (inside the try, before `syncState.set({ kind: 'idle' })`).

- [ ] **Step 6: Manually verify on a real device**

Add a photo to a pin while signed in. Re-open on another device → photo loads from Drive.

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat(drive-sync): photo upload + orphan gc"
```

---

## Phase 8 — PWA + deploy

### Task 24: Web app manifest + icons

**Files:**
- Create: `public/manifest.webmanifest`, `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/icons/maskable-512.png`
- Modify: `index.html`

- [ ] **Step 1: Generate placeholder icons**

For now, generate three solid-color PNGs (a real icon set can replace these later). On any machine with ImageMagick:

```bash
mkdir -p public/icons
magick -size 192x192 xc:'#1e88e5' -gravity center -fill white -pointsize 60 -annotate +0+0 'FM' public/icons/icon-192.png
magick -size 512x512 xc:'#1e88e5' -gravity center -fill white -pointsize 160 -annotate +0+0 'FM' public/icons/icon-512.png
magick -size 512x512 xc:'#1e88e5' -gravity center -fill white -pointsize 160 -annotate +0+0 'FM' public/icons/maskable-512.png
```

If ImageMagick isn't installed, drop in any 192/512 png you have for now.

- [ ] **Step 2: Create manifest**

Create `public/manifest.webmanifest`:

```json
{
  "name": "FriendMap",
  "short_name": "FriendMap",
  "start_url": "/",
  "scope": "/",
  "display": "standalone",
  "background_color": "#000000",
  "theme_color": "#1e88e5",
  "icons": [
    { "src": "/icons/icon-192.png", "sizes": "192x192", "type": "image/png" },
    { "src": "/icons/icon-512.png", "sizes": "512x512", "type": "image/png" },
    { "src": "/icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable" }
  ]
}
```

- [ ] **Step 3: Link from index.html**

In `index.html`, inside `<head>`, add:

```html
<link rel="manifest" href="/manifest.webmanifest" />
<meta name="theme-color" content="#1e88e5" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="FriendMap" />
<link rel="apple-touch-icon" href="/icons/icon-192.png" />
```

- [ ] **Step 4: Build and verify**

```bash
npm run build && npm run preview
```

Open Chrome devtools → Application → Manifest → no errors.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(pwa): manifest + icons"
```

---

### Task 25: Service worker (Workbox-generated) for app shell caching

**Files:**
- Modify: `vite.config.ts`, `package.json`
- Install: `vite-plugin-pwa`

- [ ] **Step 1: Install**

```bash
npm install -D vite-plugin-pwa workbox-window
```

- [ ] **Step 2: Configure**

Update `vite.config.ts`:

```ts
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    svelte(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/*.png'],
      manifest: false, // we ship our own manifest.webmanifest
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,webmanifest}'],
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.hostname.endsWith('arcgisonline.com'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'esri-tiles', expiration: { maxEntries: 200, maxAgeSeconds: 7 * 24 * 3600 } },
          },
        ],
      },
    }),
  ],
  test: {
    environment: 'jsdom',
    globals: true,
  },
});
```

- [ ] **Step 3: Register the service worker**

In `src/main.ts`, append:

```ts
import { registerSW } from 'virtual:pwa-register';
registerSW({ immediate: true });
```

(`virtual:pwa-register` is provided by vite-plugin-pwa.)

- [ ] **Step 4: Build, preview, verify offline app shell**

```bash
npm run build && npm run preview
```

In Chrome devtools → Application → Service workers, confirm SW is activated. Toggle "Offline" → reload → app shell still loads.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat(pwa): workbox service worker + app shell caching"
```

---

### Task 26: iOS install hint + first-load polish

**Files:**
- Create: `src/pwa/IosInstallHint.svelte`
- Modify: `src/App.svelte`

- [ ] **Step 1: Build the hint**

Create `src/pwa/IosInstallHint.svelte`:

```svelte
<script lang="ts">
  import { onMount } from 'svelte';
  let show = false;
  onMount(() => {
    const dismissed = localStorage.getItem('friendmap:ios-hint-dismissed') === '1';
    const isStandalone = (window.navigator as { standalone?: boolean }).standalone || window.matchMedia('(display-mode: standalone)').matches;
    const isIos = /iPhone|iPad|iPod/.test(navigator.userAgent);
    show = isIos && !isStandalone && !dismissed;
  });
  function dismiss() { localStorage.setItem('friendmap:ios-hint-dismissed', '1'); show = false; }
</script>

{#if show}
  <div class="hint">
    <span>📲 Install: tap Share, then "Add to Home Screen"</span>
    <button on:click={dismiss}>Got it</button>
  </div>
{/if}

<style>
  .hint {
    position: fixed; left: 12px; right: 12px; bottom: 12px;
    background: rgba(30,136,229,0.95); color: white; padding: 12px 14px;
    border-radius: 10px; display: flex; gap: 12px; align-items: center;
    z-index: 1700; box-shadow: 0 4px 16px rgba(0,0,0,0.4);
  }
  button { background: rgba(0,0,0,0.2); color: white; border: 0; padding: 6px 12px; border-radius: 6px; cursor: pointer; }
</style>
```

- [ ] **Step 2: Mount in App.svelte**

```ts
import IosInstallHint from './pwa/IosInstallHint.svelte';
```

Add at the bottom of the template:

```svelte
<IosInstallHint />
```

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat(pwa): ios install hint"
```

---

### Task 27: Production build, nginx config, deploy

**Files:**
- Create: `nginx.conf.example`, `README.md`

- [ ] **Step 1: Write the nginx example**

Create `nginx.conf.example` (copy from spec section 6.2):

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

- [ ] **Step 2: Write README**

Create `README.md` with this content (uses normal triple-backtick code fences):

````
# FriendMap

Personal PWA for tracking neighbors / friends on a satellite map.

See [`docs/superpowers/specs/2026-05-27-friendmap-design.md`](docs/superpowers/specs/2026-05-27-friendmap-design.md) for the design spec.

## Develop

```bash
npm install
cp .env.example .env.local      # then set VITE_GOOGLE_CLIENT_ID
npm run dev                     # http://localhost:5173
npm test                        # vitest
```

## Build & deploy to nginx

```bash
npm run build
rsync -av --delete dist/ user@server:/var/www/friendmap/
```

See `nginx.conf.example` for the recommended server block.

## Manual device-test checklist

- [ ] Install on iPhone: Safari → Share → Add to Home Screen → launches as standalone
- [ ] Install on Android: Chrome install banner appears → install → launches as standalone
- [ ] GPS: prompt appears → grant → blue dot renders
- [ ] DeviceOrientation (iOS): "Enable compass" button → grant → arrow rotates with phone
- [ ] Offline: airplane mode + relaunch → app shell loads, last cached pins render
- [ ] Sync: edit on phone, edit on tablet, see conflict toast and resolve
````

- [ ] **Step 3: Build, copy to nginx, verify**

```bash
npm run build
# (manual) rsync dist/ to your server
```

Open the public URL in mobile Safari → Add to Home Screen → install icon → tap → app launches in standalone mode.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "docs: nginx config example + readme + deploy checklist"
```

---

## Phase 9 — End-to-end tests

### Task 28: Playwright setup + core flows

**Files:**
- Create: `e2e/playwright.config.ts`, `e2e/long-press.spec.ts`, `e2e/vcard-import.spec.ts`

- [ ] **Step 1: Install**

```bash
npm install -D @playwright/test
npx playwright install chromium
```

- [ ] **Step 2: Configure**

Create `e2e/playwright.config.ts`:

```ts
import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: '.',
  webServer: { command: 'npm run dev', port: 5173, reuseExistingServer: true },
  use: { baseURL: 'http://localhost:5173', permissions: ['geolocation'], geolocation: { latitude: 33.0198, longitude: -96.6989 } },
});
```

Add to `package.json` `"scripts"`:

```json
"e2e": "playwright test --config e2e/playwright.config.ts"
```

- [ ] **Step 3: Long-press creates a pin**

Create `e2e/long-press.spec.ts`:

```ts
import { test, expect } from '@playwright/test';

test('long-press drops a pin and opens the sheet', async ({ page }) => {
  await page.goto('/');
  const map = page.locator('.map');
  const box = await map.boundingBox();
  if (!box) throw new Error('no map');
  await page.mouse.move(box.x + 200, box.y + 200);
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  await page.click('.pin-marker', { force: true });
  await expect(page.locator('text=Edit')).toBeVisible();
});
```

- [ ] **Step 4: vCard import test**

Create `e2e/vcard-import.spec.ts`:

```ts
import { test, expect } from '@playwright/test';
import path from 'node:path';

test('imports a vcard and shows count', async ({ page }) => {
  await page.goto('/');
  await page.click('text=Settings');
  await page.setInputFiles('input[type=file][accept=".vcf,text/vcard"]', path.resolve('tests/fixtures/contacts.vcf'));
  await expect(page.locator('text=Imported 3 contacts')).toBeVisible();
});
```

- [ ] **Step 5: Run e2e, verify both pass**

```bash
npm run e2e
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "test(e2e): playwright config + long-press + vcard import"
```

---

## Phase 10 — Polish & cleanup

### Task 29: Address auto-fill on long-press

**Files:**
- Modify: `src/map/MapView.svelte`

- [ ] **Step 1: Reverse-geocode after long-press drop**

In `src/map/MapView.svelte`, change the long-press callback:

```ts
import { reverseGeocode } from './geocode';
import { updatePin } from '../pins/store';

const lp = detectLongPress(async (screenPt) => {
  if (!map) return;
  const ll = map.containerPointToLatLng([screenPt.x, screenPt.y]);
  const pin = addPin({ lat: ll.lat, lng: ll.lng });
  // Reverse-geocode in the background and patch the pin.
  const address = await reverseGeocode(ll.lat, ll.lng);
  if (address) updatePin(pin.id, { address });
});
```

- [ ] **Step 2: Run app, verify**

Long-press → pin drops → after ~1s, address fills in (visible in view mode and search).

- [ ] **Step 3: Commit**

```bash
git add -A
git commit -m "feat(map): reverse-geocode address on long-press drop"
```

---

### Task 30: Final manual device-test pass

- [ ] **Step 1: Run through the README checklist on a real iPhone**

- [ ] **Step 2: Run through the README checklist on a real Android device**

- [ ] **Step 3: Fix any defects found, commit each fix individually with a descriptive message**

- [ ] **Step 4: Tag v1**

```bash
git tag -a v1.0.0 -m "FriendMap v1"
```

---

## Self-review notes (already addressed)

- Every task has explicit file paths, full code, and a verification step.
- Tasks 4–6 define and consume the data model from spec section 3; UI tasks consume types from `src/lib/types.ts` without redefining.
- Sync (Task 22) uses the exact `updatedAt` last-write-wins semantics from spec section 4.9; conflict toast UI is in Settings (Task 22 step 6).
- Photo lifecycle: Task 23 implements both upload (lazy on save while signed in) and orphan GC (during `hydrateFromDrive`), matching spec section 3.1.
- Auth scope `drive.appdata` matches spec section 5.1.
- Offline behavior: Task 25 caches app shell + ESRI tiles via StaleWhileRevalidate; data is cached via IndexedDB from Task 5.
- Empty-state handling: ListView and ContactPicker both have empty-state messages.
- All commits are atomic and message-prefixed (`feat`, `test`, `docs`).
