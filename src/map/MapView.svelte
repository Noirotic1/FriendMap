<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import L from 'leaflet';
  import '../lib/leaflet-css';
  import { watchPosition, watchHeading, requestOrientationPermission, headingToCssRotation, type UserLocation } from './userLocation';
  import PinMarkers from './PinMarkers.svelte';
  import { detectLongPress } from './longPress';
  import { reverseGeocode } from './geocode';
  import { addPin, updatePin } from '../pins/store';

  let container: HTMLDivElement;
  let map: L.Map | undefined;
  let userMarker: L.Marker | undefined;
  let stopPos: (() => void) | undefined;
  let stopHeading: (() => void) | undefined;
  let needsCompassPermission = false;

  export const api = {
    flyTo: (lat: number, lng: number, zoom = 18) => { map?.flyTo([lat, lng], zoom); },
  };

  function makeIcon(): L.DivIcon {
    return L.divIcon({
      className: 'user-loc',
      html: '<div class="dot"></div><div class="arrow"></div>',
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    });
  }

  onMount(async () => {
    map = L.map(container, { zoomControl: false }).setView([33.0198, -96.6989], 17);
    L.control.zoom({ position: 'bottomleft' }).addTo(map);
    const mbToken = import.meta.env.VITE_MAPBOX_TOKEN;
    L.tileLayer(
      `https://api.mapbox.com/styles/v1/mapbox/satellite-streets-v12/tiles/{z}/{x}/{y}?access_token=${mbToken}`,
      {
        attribution: '&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; OpenStreetMap',
        tileSize: 512,
        zoomOffset: -1,
        maxZoom: 22,
      }
    ).addTo(map);

    const lp = detectLongPress(async (screenPt) => {
      if (!map) return;
      const ll = map.containerPointToLatLng([screenPt.x, screenPt.y]);
      const pin = addPin({ lat: ll.lat, lng: ll.lng });
      const address = await reverseGeocode(ll.lat, ll.lng);
      if (address) updatePin(pin.id, { address });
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

{#if map}
  <PinMarkers {map} on:tap />
{/if}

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
