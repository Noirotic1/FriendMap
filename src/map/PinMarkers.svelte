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
    for (const [id, m] of markerById) {
      if (!ids.has(id)) { m.remove(); markerById.delete(id); }
    }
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
